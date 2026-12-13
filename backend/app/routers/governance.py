"""Audit ledger, export bundle, human meaning review, and telemetry calibration endpoints."""

from __future__ import annotations

import copy
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.audit import verify_chain
from app.engines.calibration import calibrate_telemetry
from app.engines.trace_adapters import parse_telemetry_payload
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["governance"])


class AuditVerifyRequest(BaseModel):
    entries: list[dict[str, Any]] | None = None
    tamper_index: int | None = Field(default=None, ge=0)


class MeaningReviewRequest(BaseModel):
    target_receipt_id: str = Field(..., min_length=1, max_length=128)
    decision: Literal["accept", "revise", "reject"]
    reviewer_role: str = Field("domain_reviewer", min_length=1, max_length=128)
    note: str = Field(..., min_length=1, max_length=2000)
    workspace_id: str = Field("default", min_length=1, max_length=64)


class TelemetryCalibrateRequest(BaseModel):
    predicted_ttft_ms: float = Field(..., gt=0.0)
    predicted_tpot_ms: float = Field(..., gt=0.0)
    observed_ttft_ms: float = Field(..., ge=0.0)
    observed_tpot_ms: float = Field(..., ge=0.0)
    observed_gpu_util_pct: float = Field(..., ge=0.0, le=100.0)
    observed_rdma_gbps: float = Field(..., ge=0.0)
    source_kind: Literal["synthetic_replay", "vllm_trace", "sglang_trace", "dcgm_nic_trace"]
    cluster_label: str = Field("unspecified-cluster", min_length=1, max_length=128)
    workspace_id: str = Field("default", min_length=1, max_length=64)


class TelemetryIngestRequest(BaseModel):
    raw_payload: str = Field(..., min_length=1)
    format_hint: Literal["auto", "prometheus_vllm", "json_trace"] = "auto"
    predicted_ttft_ms: float = Field(..., gt=0.0)
    predicted_tpot_ms: float = Field(..., gt=0.0)
    source_kind: Literal["synthetic_replay", "vllm_trace", "sglang_trace", "dcgm_nic_trace"] = "vllm_trace"
    cluster_label: str = Field("unspecified-cluster", min_length=1, max_length=128)
    workspace_id: str = Field("default", min_length=1, max_length=64)


@router.get("/audit/chain")
def get_audit_chain(
    workspace_id: str | None = None,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    all_entries = state.ledger.entries()
    verification = verify_chain(all_entries, signing_secret=state.settings.signing_secret)
    entries = state.ledger.entries(workspace_id=workspace_id) if workspace_id is not None else all_entries
    resp: dict[str, Any] = {
        "valid": verification["valid"],
        "checked_count": len(entries) if workspace_id is not None else verification["checked_count"],
        "entries": entries,
        "head_hash": state.ledger.head_hash,
        "signing_mode": state.settings.signing_mode,
        "hardware_validated": False,
        "claims_allowed": False,
    }
    if workspace_id is not None:
        resp["workspace_id"] = workspace_id
    return resp


@router.post("/audit/verify")
def post_audit_verify(
    payload: AuditVerifyRequest | None = None,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    if payload and payload.entries is not None:
        return verify_chain(payload.entries)

    entries = state.ledger.entries()
    if payload and payload.tamper_index is not None:
        idx = payload.tamper_index
        if idx >= len(entries):
            raise HTTPException(
                status_code=400,
                detail=f"tamper_index {idx} out of range for ledger of length {len(entries)}.",
            )
        tampered = copy.deepcopy(entries)
        orig_plane = str(tampered[idx]["receipt"].get("plane", "x"))
        flipped = ("X" if orig_plane[0] != "X" else "Y") + orig_plane[1:]
        tampered[idx]["receipt"]["plane"] = flipped
        return verify_chain(tampered, signing_secret=state.settings.signing_secret)

    return verify_chain(entries, signing_secret=state.settings.signing_secret)


@router.get("/audit/export")
def get_audit_export(state: AppState = Depends(get_app_state)) -> dict[str, Any]:
    return state.ledger.export_bundle()


@router.get("/reviews")
def list_meaning_reviews(
    workspace_id: str | None = None,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    reviews = state.ledger.list_reviews(workspace_id=workspace_id)
    resp: dict[str, Any] = {
        "total_reviews": len(reviews),
        "reviews": reviews,
    }
    if workspace_id is not None:
        resp["workspace_id"] = workspace_id
    return resp


@router.post("/reviews", dependencies=[Depends(require_write_auth)])
def create_meaning_review(
    payload: MeaningReviewRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    review = state.ledger.record_review(
        target_receipt_id=payload.target_receipt_id,
        decision=payload.decision,
        reviewer_role=payload.reviewer_role,
        note=payload.note,
        workspace_id=payload.workspace_id,
    )
    return {
        **review,
        "review": review,
        "total_reviews": len(state.ledger.list_reviews()),
    }


@router.get("/telemetry/calibrations")
def list_telemetry_calibrations(
    workspace_id: str | None = None,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    calibrations = state.ledger.list_calibrations(workspace_id=workspace_id)
    resp: dict[str, Any] = {
        "total_calibrations": len(calibrations),
        "calibrations": calibrations,
        "hardware_validated": False,
        "claims_allowed": False,
    }
    if workspace_id is not None:
        resp["workspace_id"] = workspace_id
    return resp


@router.post("/telemetry/calibrate", dependencies=[Depends(require_write_auth)])
def post_telemetry_calibrate(
    payload: TelemetryCalibrateRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    cal_inputs = payload.model_dump(exclude={"workspace_id"})
    summary = calibrate_telemetry(**cal_inputs)
    record = state.ledger.record_calibration(
        payload.source_kind,
        summary,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_telemetry_calibration()
    return {
        **summary,
        "id": record["id"],
        "workspace_id": record["workspace_id"],
        "created_at_utc": record["created_at_utc"],
        "calibration": record,
        "summary": summary,
    }


@router.post("/telemetry/ingest", dependencies=[Depends(require_write_auth)])
def post_telemetry_ingest(
    payload: TelemetryIngestRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    try:
        parsed = parse_telemetry_payload(payload.raw_payload, format_hint=payload.format_hint)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    summary = calibrate_telemetry(
        predicted_ttft_ms=payload.predicted_ttft_ms,
        predicted_tpot_ms=payload.predicted_tpot_ms,
        observed_ttft_ms=parsed["observed_ttft_ms"],
        observed_tpot_ms=parsed["observed_tpot_ms"],
        observed_gpu_util_pct=parsed["observed_gpu_util_pct"],
        observed_rdma_gbps=parsed["observed_rdma_gbps"],
        source_kind=payload.source_kind,
        cluster_label=payload.cluster_label,
    )
    record = state.ledger.record_calibration(
        payload.source_kind,
        summary,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_telemetry_calibration()
    return {
        **summary,
        "id": record["id"],
        "workspace_id": record["workspace_id"],
        "created_at_utc": record["created_at_utc"],
        "parsed": parsed,
        "calibration": record,
        "summary": summary,
    }
