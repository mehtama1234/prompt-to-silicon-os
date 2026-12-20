"""Unified 6-Plane Pre-Flight Deployment Decision Gate endpoint (v9.0)."""

from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.audit import verify_chain
from app.engines.decision_gate import evaluate_preflight_decision
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["decision"])


class PreflightDecisionRequest(BaseModel):
    candidate_name: str = Field("xPyD-70pct-SLM-Thor-Pruned-Safe", min_length=1, max_length=160)
    workspace_id: str = Field("default", min_length=1, max_length=64)
    qps: float = Field(20.0, gt=0.0, le=100000.0)
    prompt_tokens: int = Field(2048, ge=16, le=262144)
    slm_share_pct: float = Field(70.0, ge=0.0, le=100.0)
    mode: Literal["colocated", "disaggregated_xpyd"] = "disaggregated_xpyd"
    link_gbps: float = Field(400.0, gt=0.0, le=3200.0)
    rtt_ms: float = Field(0.5, gt=0.0, le=500.0)
    rpki_enabled: bool = True
    num_views: int = Field(256, ge=1, le=2000)
    kv_compression_mode: Literal[
        "full_kv", "early_truncation", "hybrid_selective"
    ] = "hybrid_selective"
    expert_mode: Literal[
        "no_visual_expert",
        "always_on_visual_expert",
        "plugin_pruned_at_inference",
    ] = "plugin_pruned_at_inference"
    target_hz: float = Field(10.0, gt=0.0, le=120.0)
    gpu_tier: Literal[
        "orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"
    ] = "thor_128gb"
    steering_strength: float = Field(1.0, ge=0.0, le=20.0)
    opt_pressure_steps: int = Field(0, ge=0, le=1000)
    dark_matter_fraction: float = Field(0.05, ge=0.0, le=1.0)


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


@router.post("/decision/preflight", dependencies=[Depends(require_write_auth)])
def post_decision_preflight(
    payload: PreflightDecisionRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    chain_check = verify_chain(
        state.ledger.entries(),
        signing_secret=state.settings.signing_secret,
    )
    inputs = payload.model_dump()
    decision = evaluate_preflight_decision(
        **inputs,
        audit_chain_valid=bool(chain_check["valid"]),
    )
    receipt_inputs = {
        **inputs,
        "audit_chain_valid": bool(chain_check["valid"]),
    }
    entry = state.ledger.append(
        "decision_preflight",
        receipt_inputs,
        decision,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_bench_run("decision_preflight")
    return {
        "decision": decision,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }
