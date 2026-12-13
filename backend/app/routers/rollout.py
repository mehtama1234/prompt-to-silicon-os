"""Staged fleet rollout, canary SLO/drift watchdog, rollback, and evidence passport endpoints (v4.0)."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.rollout import STAGES, build_evidence_passport, evaluate_canary_gate
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["rollout"])


class RolloutGuardrails(BaseModel):
    max_ttft_ms: float = Field(400.0, gt=0.0, le=60000.0)
    max_tpot_ms: float = Field(35.0, gt=0.0, le=5000.0)
    max_error_rate_pct: float = Field(0.5, ge=0.0, le=100.0)
    max_rdma_drop_pct: float = Field(0.1, ge=0.0, le=100.0)


class RolloutCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    candidate_label: str = Field(..., min_length=1, max_length=200)
    baseline_label: str = Field(..., min_length=1, max_length=200)
    guardrails: RolloutGuardrails = Field(default_factory=RolloutGuardrails)
    workspace_id: str = Field("default", min_length=1, max_length=64)


class RolloutEvaluateRequest(BaseModel):
    observed_ttft_ms: float = Field(..., ge=0.0)
    observed_tpot_ms: float = Field(..., ge=0.0)
    error_rate_pct: float = Field(0.0, ge=0.0, le=100.0)
    rdma_drop_rate_pct: float = Field(0.0, ge=0.0, le=100.0)
    source_kind: str = Field("synthetic_replay", min_length=1, max_length=64)


class RolloutRollbackRequest(BaseModel):
    reason: str = Field("Manual operator kill-switch triggered.", min_length=1, max_length=1000)


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


@router.get("/rollouts")
def list_rollouts(
    workspace_id: str | None = None,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    rollouts = state.ledger.list_rollouts(workspace_id=workspace_id)
    resp: dict[str, Any] = {
        "total_rollouts": len(rollouts),
        "stages": list(STAGES),
        "rollouts": rollouts,
        "hardware_validated": False,
        "claims_allowed": False,
    }
    if workspace_id is not None:
        resp["workspace_id"] = workspace_id
    return resp


@router.post("/rollouts", dependencies=[Depends(require_write_auth)])
def create_rollout(
    payload: RolloutCreateRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    rollout_id = f"rlt_{uuid.uuid4().hex[:12]}"
    guardrails = payload.guardrails.model_dump()
    created_at_utc = datetime.now(timezone.utc).isoformat()

    receipt_inputs = {
        "rollout_id": rollout_id,
        "name": payload.name,
        "candidate_label": payload.candidate_label,
        "baseline_label": payload.baseline_label,
        "guardrails": guardrails,
        "workspace_id": payload.workspace_id,
    }
    receipt_outputs = {
        "rollout_id": rollout_id,
        "stage": "SHADOW_0PCT",
        "status": "ACTIVE",
        "hardware_validated": False,
        "claims_allowed": False,
    }
    entry = state.ledger.append(
        "rollout_create",
        receipt_inputs,
        receipt_outputs,
        created_at_utc=created_at_utc,
        workspace_id=payload.workspace_id,
    )
    rollout = state.ledger.create_rollout(
        name=payload.name,
        candidate_label=payload.candidate_label,
        baseline_label=payload.baseline_label,
        guardrails=guardrails,
        receipt_id=entry["receipt"]["receipt_id"],
        rollout_id=rollout_id,
        stage="SHADOW_0PCT",
        status="ACTIVE",
        created_at_utc=created_at_utc,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_bench_run("rollout_create")
    return {
        "rollout": rollout,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.post("/rollouts/{rollout_id}/evaluate", dependencies=[Depends(require_write_auth)])
def evaluate_rollout(
    rollout_id: str,
    payload: RolloutEvaluateRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    rollout = state.ledger.get_rollout(rollout_id)
    if rollout is None:
        raise HTTPException(status_code=404, detail=f"Rollout '{rollout_id}' not found.")

    telemetry = payload.model_dump()
    evaluation = evaluate_canary_gate(
        current_stage=rollout["stage"],
        guardrails=rollout["guardrails"],
        telemetry=telemetry,
    )

    history = list(rollout["history"])
    history.append(
        {
            "event": "evaluate",
            "action": evaluation["action"],
            "previous_stage": evaluation["previous_stage"],
            "next_stage": evaluation["next_stage"],
            "status": evaluation["status"],
            "telemetry": evaluation["telemetry"],
            "breached_invariants": evaluation["breached_invariants"],
            "follow_up_evidence_task": evaluation["follow_up_evidence_task"],
            "timestamp_utc": evaluation["evaluated_at_utc"],
        }
    )

    updated_rollout = state.ledger.update_rollout(
        rollout_id=rollout_id,
        stage=evaluation["next_stage"],
        status=evaluation["status"],
        history=history,
    )
    entry = state.ledger.append(
        "rollout_eval",
        {
            "rollout_id": rollout_id,
            "current_stage": rollout["stage"],
            "guardrails": rollout["guardrails"],
            "telemetry": telemetry,
        },
        evaluation,
    )
    state.metrics.inc_bench_run("rollout_eval")
    return {
        "rollout": updated_rollout,
        "evaluation": evaluation,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.post("/rollouts/{rollout_id}/rollback", dependencies=[Depends(require_write_auth)])
def rollback_rollout(
    rollout_id: str,
    payload: RolloutRollbackRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    rollout = state.ledger.get_rollout(rollout_id)
    if rollout is None:
        raise HTTPException(status_code=404, detail=f"Rollout '{rollout_id}' not found.")

    ts = datetime.now(timezone.utc).isoformat()
    history = list(rollout["history"])
    history.append(
        {
            "event": "manual_rollback",
            "action": "MANUAL_ROLLBACK",
            "previous_stage": rollout["stage"],
            "next_stage": "ROLLED_BACK",
            "status": "ROLLED_BACK",
            "reason": payload.reason,
            "timestamp_utc": ts,
        }
    )
    updated_rollout = state.ledger.update_rollout(
        rollout_id=rollout_id,
        stage="ROLLED_BACK",
        status="ROLLED_BACK",
        history=history,
    )
    entry = state.ledger.append(
        "rollout_rollback",
        {
            "rollout_id": rollout_id,
            "previous_stage": rollout["stage"],
            "reason": payload.reason,
        },
        {
            "rollout_id": rollout_id,
            "previous_stage": rollout["stage"],
            "next_stage": "ROLLED_BACK",
            "status": "ROLLED_BACK",
            "action": "MANUAL_ROLLBACK",
            "reason": payload.reason,
            "hardware_validated": False,
            "claims_allowed": False,
        },
        created_at_utc=ts,
    )
    state.metrics.inc_bench_run("rollout_rollback")
    return {
        "rollout": updated_rollout,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.get("/rollouts/{rollout_id}/passport")
def get_rollout_passport(
    rollout_id: str,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    rollout = state.ledger.get_rollout(rollout_id)
    if rollout is None:
        raise HTTPException(status_code=404, detail=f"Rollout '{rollout_id}' not found.")
    return build_evidence_passport(rollout, state.ledger.head_hash)
