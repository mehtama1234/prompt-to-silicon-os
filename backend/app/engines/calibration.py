"""Predicted-vs-observed cluster telemetry residual analyzer for Prompt-to-Silicon OS."""

from __future__ import annotations

from typing import Any

VALID_SOURCE_KINDS: frozenset[str] = frozenset(
    {"synthetic_replay", "vllm_trace", "sglang_trace", "dcgm_nic_trace"}
)


def calibrate_telemetry(
    predicted_ttft_ms: float,
    predicted_tpot_ms: float,
    observed_ttft_ms: float,
    observed_tpot_ms: float,
    observed_gpu_util_pct: float,
    observed_rdma_gbps: float,
    source_kind: str,
    cluster_label: str = "unspecified-cluster",
) -> dict[str, Any]:
    """Compare analytical zero-GPU predictions against observed cluster telemetry."""
    if source_kind not in VALID_SOURCE_KINDS:
        raise ValueError(
            f"Unsupported source_kind {source_kind!r}. Must be one of {sorted(VALID_SOURCE_KINDS)}."
        )
    if predicted_ttft_ms <= 0 or predicted_tpot_ms <= 0:
        raise ValueError("Predicted latencies must be > 0.")
    if observed_ttft_ms < 0 or observed_tpot_ms < 0:
        raise ValueError("Observed latencies must be >= 0.")
    if not (0.0 <= observed_gpu_util_pct <= 100.0):
        raise ValueError("observed_gpu_util_pct must be in [0.0, 100.0].")
    if observed_rdma_gbps < 0:
        raise ValueError("observed_rdma_gbps must be >= 0.")

    ttft_residual_ms = observed_ttft_ms - predicted_ttft_ms
    ttft_error_pct = (ttft_residual_ms / predicted_ttft_ms) * 100.0

    tpot_residual_ms = observed_tpot_ms - predicted_tpot_ms
    tpot_error_pct = (tpot_residual_ms / predicted_tpot_ms) * 100.0

    max_abs_error_pct = max(abs(ttft_error_pct), abs(tpot_error_pct))
    calibration_status = (
        "WITHIN_15PCT_TOLERANCE" if max_abs_error_pct <= 15.0 else "MODEL_DRIFT_DETECTED"
    )

    if calibration_status == "WITHIN_15PCT_TOLERANCE":
        diagnosis = (
            "Analytical zero-GPU model tracks observed TTFT and TPOT within 15% tolerance; "
            "no immediate parameter recalibration required."
        )
    elif ttft_error_pct > 15.0 and observed_rdma_gbps < 150.0:
        diagnosis = (
            "Observed TTFT exceeds prediction while RDMA goodput is depressed, pointing to "
            "under-modeled network queueing, incast, or KV transfer stalls."
        )
    elif tpot_error_pct > 15.0 and observed_gpu_util_pct >= 85.0:
        diagnosis = (
            "Observed TPOT exceeds prediction under high GPU utilization, indicating HBM memory "
            "bandwidth saturation or decode batching contention beyond the roofline estimate."
        )
    elif ttft_error_pct > 15.0 or tpot_error_pct > 15.0:
        diagnosis = (
            "Observed latency is higher than predicted without full GPU saturation, suggesting "
            "scheduler queueing, host CPU tokenization, or batching overhead."
        )
    else:
        diagnosis = (
            "Observed latency is faster than predicted, suggesting stronger prefix cache locality "
            "or kernel fusion efficiency than the conservative analytical baseline."
        )

    is_synthetic = source_kind == "synthetic_replay"
    evidence_class = "synthetic_replay" if is_synthetic else "external_trace_unverified"

    return {
        "cluster_label": cluster_label,
        "source_kind": source_kind,
        "evidence_class": evidence_class,
        "predicted_ttft_ms": round(predicted_ttft_ms, 2),
        "observed_ttft_ms": round(observed_ttft_ms, 2),
        "ttft_residual_ms": round(ttft_residual_ms, 2),
        "ttft_error_pct": round(ttft_error_pct, 2),
        "predicted_tpot_ms": round(predicted_tpot_ms, 2),
        "observed_tpot_ms": round(observed_tpot_ms, 2),
        "tpot_residual_ms": round(tpot_residual_ms, 2),
        "tpot_error_pct": round(tpot_error_pct, 2),
        "max_abs_error_pct": round(max_abs_error_pct, 2),
        "observed_gpu_util_pct": round(observed_gpu_util_pct, 2),
        "observed_rdma_gbps": round(observed_rdma_gbps, 2),
        "calibration_status": calibration_status,
        "diagnosis": diagnosis,
        "hardware_validated": False,
        "awaiting_independent_verification": not is_synthetic,
        "review_status": "draft_awaiting_meaning_review",
        "claims_allowed": False,
    }
