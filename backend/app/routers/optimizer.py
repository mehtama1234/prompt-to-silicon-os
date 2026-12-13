"""Counterfactual architecture optimizer and Pareto frontier sweep endpoints (v3.0)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.optimizer import compare_architectures, sweep_pareto_frontier
from app.routers.bench import PipelineSimulateRequest
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["optimizer"])


class OptimizerCompareRequest(BaseModel):
    baseline: PipelineSimulateRequest
    candidate: PipelineSimulateRequest


class OptimizerParetoRequest(BaseModel):
    qps: float = Field(20.0, gt=0.0, le=100000.0)
    prompt_tokens: int = Field(2048, ge=16, le=262144)
    kv_hit_rate: float = Field(0.5, ge=0.0, le=1.0)
    slo_ttft_ms: float = Field(400.0, gt=0.0, le=60000.0)
    slo_tpot_ms: float = Field(35.0, gt=0.0, le=5000.0)


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


@router.post("/optimizer/compare", dependencies=[Depends(require_write_auth)])
def post_optimizer_compare(
    payload: OptimizerCompareRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    baseline_inputs = payload.baseline.model_dump()
    candidate_inputs = payload.candidate.model_dump()
    comparison = compare_architectures(baseline_inputs, candidate_inputs)
    entry = state.ledger.append(
        "optimizer_diff",
        {"baseline": baseline_inputs, "candidate": candidate_inputs},
        comparison,
    )
    state.metrics.inc_bench_run("optimizer_diff")
    return {
        "comparison": comparison,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.post("/optimizer/pareto", dependencies=[Depends(require_write_auth)])
def post_optimizer_pareto(
    payload: OptimizerParetoRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    inputs = payload.model_dump()
    frontier = sweep_pareto_frontier(**inputs)
    entry = state.ledger.append("optimizer_pareto", inputs, frontier)
    state.metrics.inc_bench_run("optimizer_pareto")
    return {
        "frontier": frontier,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }
