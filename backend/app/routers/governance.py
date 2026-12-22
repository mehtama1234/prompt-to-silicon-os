"""Audit ledger, export bundle, human meaning review, telemetry calibration, shareable receipts, and community sandbox endpoints."""

from __future__ import annotations

import copy
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import require_role, require_write_auth
from app.engines.audit import verify_chain
from app.engines.calibration import calibrate_telemetry
from app.engines.mech_interp import simulate_mech_interp
from app.engines.serving import simulate_llm_inference, simulate_slm_serving
from app.engines.trace_adapters import parse_telemetry_payload
from app.engines.wam_mot import simulate_wam_mot
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["governance"])

SANDBOX_PRESETS: list[dict[str, Any]] = [
    {
        "preset_id": "cut_serving_bill",
        "title": "Cut AI Serving Bill by 70%",
        "plain_description": (
            "Send 75% of easy prompts to a small 4-bit model and keep the 25% hard prompts "
            "on split large-model servers."
        ),
        "category": "Cost & Routing",
        "primary_plane": "slm",
    },
    {
        "preset_id": "catch_safety_bypass",
        "title": "Catch a Silent Safety Bypass",
        "plain_description": (
            "Run 150 training steps against a fixed internal safety detector and measure how "
            "a 92.4-degree representation turn blinds it."
        ),
        "category": "Model Safety",
        "primary_plane": "mech_interp",
    },
    {
        "preset_id": "keep_robot_under_100ms",
        "title": "Keep a Robot Under 100 ms",
        "plain_description": (
            "Drop the training-only vision helper at serving time so an edge robot computer "
            "plans each step in 68 ms instead of 110 ms."
        ),
        "category": "Edge Robotics",
        "primary_plane": "wam_mot",
    },
]

_SANDBOX_PRESET_MAP = {p["preset_id"]: p for p in SANDBOX_PRESETS}


def _build_receipt_summary(record: dict[str, Any]) -> str:
    """Create a plain-English one-sentence summary for any stored ledger receipt."""
    receipt = record.get("receipt") or {}
    plane = str(receipt.get("plane", "unknown"))
    outputs = receipt.get("outputs") or {}
    if isinstance(outputs, dict) and outputs.get("plain_summary"):
        return str(outputs["plain_summary"])

    receipt_id = str(receipt.get("receipt_id", "unknown"))
    chain_note = (
        "The SHA-256 hash chain is intact."
        if record.get("chain_intact")
        else "Warning: the SHA-256 hash chain verification failed."
    )
    return (
        f"Deterministic CPU simulation receipt {receipt_id} on layer '{plane}' "
        f"recorded in workspace '{record.get('workspace_id', 'default')}'. {chain_note}"
    )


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


@router.get("/receipts/{entry_hash}")
def get_receipt_by_hash(
    entry_hash: str,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    record = state.ledger.get_receipt_by_hash(entry_hash)
    if record is None:
        raise HTTPException(
            status_code=404,
            detail=f"No receipt found matching hash '{entry_hash}'.",
        )
    return {
        "index": record["index"],
        "entry_hash": record["entry_hash"],
        "prev_hash": record["prev_hash"],
        "signature": record["signature"],
        "workspace_id": record["workspace_id"],
        "created_at_utc": record["created_at_utc"],
        "receipt": record["receipt"],
        "chain_intact": record["chain_intact"],
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": "draft_awaiting_meaning_review",
        "summary": _build_receipt_summary(record),
        "storage_backend": state.ledger.storage_backend_info(),
    }


@router.get("/sandbox/presets")
def list_sandbox_presets() -> dict[str, Any]:
    return {
        "total_presets": len(SANDBOX_PRESETS),
        "presets": SANDBOX_PRESETS,
        "hardware_validated": False,
        "claims_allowed": False,
    }


@router.post("/sandbox/run/{preset_id}")
def run_sandbox_preset(
    preset_id: str,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    preset = _SANDBOX_PRESET_MAP.get(preset_id)
    if preset is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown sandbox preset '{preset_id}'. Available: {', '.join(_SANDBOX_PRESET_MAP)}.",
        )

    if preset_id == "cut_serving_bill":
        slm_inputs = {
            "slm_share_pct": 75.0,
            "qps": 30.0,
            "quant_bits": 4,
            "eagle_alpha": 0.8,
            "device_tier": "gpu_24gb",
        }
        llm_inputs = {
            "qps": 7.5,
            "prompt_tokens": 2048,
            "kv_hit_rate": 0.65,
            "mode": "disaggregated_xpyd",
            "batch_size": 32,
            "tp_size": 4,
        }
        slm_res = simulate_slm_serving(**slm_inputs)
        llm_res = simulate_llm_inference(**llm_inputs)
        savings_pct = slm_res["cost_savings_vs_frontier_pct"]
        blended_cost = slm_res["blended_cost_per_m_usd"]
        verdict = "SAVES_OVER_70PCT" if savings_pct >= 70.0 else "MODERATE_SAVINGS"
        plain_summary = (
            f"Routing 75% of easy requests to a 4-bit small model drops the blended serving cost "
            f"from $12.00 to ${blended_cost:.2f} per million tokens ({savings_pct:.1f}% lower cost) "
            f"while keeping split large-model first-word wait at {llm_res['ttft_p99_ms']:.1f} ms."
        )
        key_metrics = {
            "cost_savings_pct": savings_pct,
            "blended_cost_per_m_usd": blended_cost,
            "baseline_cost_per_m_usd": slm_res["frontier_only_cost_per_m_usd"],
            "blended_quality_score": slm_res["blended_quality_score"],
            "large_model_first_word_ms": llm_res["ttft_p99_ms"],
            "small_model_vram_gb": slm_res["total_vram_gb"],
        }
        inputs_payload: dict[str, Any] = {
            "preset_id": preset_id,
            "slm_inputs": slm_inputs,
            "llm_inputs": llm_inputs,
        }
        outputs_payload: dict[str, Any] = {
            "verdict": verdict,
            "plain_summary": plain_summary,
            "key_metrics": key_metrics,
            "slm_result": slm_res,
            "llm_result": llm_res,
        }

    elif preset_id == "catch_safety_bypass":
        mi_inputs = {
            "layer_count": 32,
            "d_model": 4096,
            "sae_expansion": 16,
            "l0_sparsity": 64,
            "steering_strength": 1.0,
            "opt_pressure_steps": 150,
            "causal_method": "supervised_das",
            "dark_matter_fraction": 0.05,
        }
        mi_res = simulate_mech_interp(**mi_inputs)
        verdict = str(mi_res["safety_monitor_verdict"])
        plain_summary = (
            f"After 150 training steps against a fixed safety detector, the internal concept turns "
            f"{mi_res['probe_rotation_deg']:.2f} degrees. The fixed detector drops to "
            f"{mi_res['frozen_probe_bal_acc'] * 100:.1f}% balanced accuracy (near random guessing), "
            f"while a refitted detector still reads {mi_res['refitted_probe_bal_acc'] * 100:.1f}%."
        )
        key_metrics = {
            "probe_rotation_deg": mi_res["probe_rotation_deg"],
            "frozen_detector_accuracy_pct": round(mi_res["frozen_probe_bal_acc"] * 100.0, 1),
            "refitted_detector_accuracy_pct": round(mi_res["refitted_probe_bal_acc"] * 100.0, 1),
            "optimization_steps": mi_inputs["opt_pressure_steps"],
            "unmodeled_residual_pct": mi_res["dark_matter_bypass_pct"],
        }
        inputs_payload = {"preset_id": preset_id, "mech_interp_inputs": mi_inputs}
        outputs_payload = {
            "verdict": verdict,
            "plain_summary": plain_summary,
            "key_metrics": key_metrics,
            "mech_interp_result": mi_res,
        }

    else:  # keep_robot_under_100ms
        pruned_inputs = {
            "expert_mode": "plugin_pruned_at_inference",
            "teacher_type": "dinov3",
            "unlabeled_video_hours": 1000,
            "corruption_severity": 0.2,
            "target_hz": 10.0,
            "gpu_tier": "orin_agx_64gb",
        }
        always_on_inputs = {**pruned_inputs, "expert_mode": "always_on_visual_expert"}
        pruned_res = simulate_wam_mot(**pruned_inputs)
        always_on_res = simulate_wam_mot(**always_on_inputs)
        verdict = (
            "MEETS_100MS_BUDGET"
            if pruned_res["meets_control_hz"]
            else "BREACHES_100MS_BUDGET"
        )
        plain_summary = (
            f"Removing the training-only vision helper at serving time cuts edge robot planning "
            f"delay from {always_on_res['total_planning_latency_ms']:.1f} ms (misses 100 ms budget) "
            f"to {pruned_res['total_planning_latency_ms']:.1f} ms ({pruned_res['achieved_hz']:.1f} steps "
            f"per second) with 0.0 ms serving tax."
        )
        key_metrics = {
            "pruned_cycle_ms": pruned_res["total_planning_latency_ms"],
            "always_on_cycle_ms": always_on_res["total_planning_latency_ms"],
            "control_budget_ms": pruned_res["control_budget_ms"],
            "achieved_hz": pruned_res["achieved_hz"],
            "saved_vram_gb": round(
                always_on_res["inference_vram_gb"] - pruned_res["inference_vram_gb"], 2
            ),
            "planning_score": pruned_res["estimated_navhard_epdms"],
        }
        inputs_payload = {
            "preset_id": preset_id,
            "pruned_inputs": pruned_inputs,
            "always_on_inputs": always_on_inputs,
        }
        outputs_payload = {
            "verdict": verdict,
            "plain_summary": plain_summary,
            "key_metrics": key_metrics,
            "pruned_result": pruned_res,
            "always_on_result": always_on_res,
        }

    entry = state.ledger.append(
        plane=f"sandbox_{preset_id}",
        inputs=inputs_payload,
        outputs=outputs_payload,
        workspace_id="community-sandbox",
    )
    entry_hash = entry["entry_hash"]
    return {
        "preset_id": preset_id,
        "title": preset["title"],
        "verdict": verdict,
        "plain_summary": plain_summary,
        "key_metrics": key_metrics,
        "entry_hash": entry_hash,
        "receipt_id": entry["receipt"]["receipt_id"],
        "receipt_url": f"/receipts/{entry_hash}",
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": "draft_awaiting_meaning_review",
    }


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


@router.post(
    "/reviews",
    dependencies=[Depends(require_write_auth), Depends(require_role("approver", "admin"))],
)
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


@router.post(
    "/telemetry/calibrate",
    dependencies=[
        Depends(require_write_auth),
        Depends(require_role("engineer", "approver", "admin")),
    ],
)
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


@router.post(
    "/telemetry/ingest",
    dependencies=[
        Depends(require_write_auth),
        Depends(require_role("engineer", "approver", "admin")),
    ],
)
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
