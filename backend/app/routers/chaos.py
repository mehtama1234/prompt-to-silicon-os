"""6-Plane Fault-Injection & Blast-Radius Chaos Engine endpoints (v10.0)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.chaos import list_chaos_scenarios, simulate_chaos_fault
from app.state import REVIEW_STATUS, AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["chaos"])


class ChaosSimulateRequest(BaseModel):
    fault_id: str = Field(..., min_length=1, max_length=128)
    severity: float = Field(1.0, ge=0.1, le=1.0)
    workspace_id: str = Field("default", min_length=1, max_length=64)


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


@router.get("/chaos/catalog")
def get_chaos_catalog() -> dict[str, Any]:
    scenarios = list_chaos_scenarios()
    return {
        "total_scenarios": len(scenarios),
        "scenarios": scenarios,
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": REVIEW_STATUS,
    }


@router.post("/chaos/simulate", dependencies=[Depends(require_write_auth)])
def post_chaos_simulate(
    payload: ChaosSimulateRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    inputs = payload.model_dump()
    try:
        chaos = simulate_chaos_fault(**inputs)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    entry = state.ledger.append(
        "chaos_fault",
        inputs,
        chaos,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_bench_run("chaos_fault")
    return {
        "chaos": chaos,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }
