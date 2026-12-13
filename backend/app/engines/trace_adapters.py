"""Real-format Prometheus (vLLM/SGLang/DCGM) and JSON trace telemetry parsers (v3.0)."""

from __future__ import annotations

import json
import re
from typing import Any

VALID_FORMAT_HINTS: frozenset[str] = frozenset({"auto", "prometheus_vllm", "json_trace"})

DEFAULT_GPU_UTIL_PCT = 75.0
DEFAULT_RDMA_GBPS = 280.0

_PROM_SAMPLE_RE = re.compile(
    r"^\s*([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{([^}]*)\})?\s+"
    r"([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)(?:\s+\d+)?\s*$"
)
_QUANTILE_RE = re.compile(r'quantile\s*=\s*"([^"]+)"')

_PROM_TTFT_SECONDS_METRICS: frozenset[str] = frozenset(
    {
        "vllm:time_to_first_token_seconds",
        "vllm:time_to_first_token_seconds_p99",
        "sglang:time_to_first_token_seconds",
        "sglang:time_to_first_token_seconds_p99",
    }
)
_PROM_TTFT_MS_METRICS: frozenset[str] = frozenset(
    {
        "vllm_ttft_p99_ms",
        "vllm:ttft_p99_ms",
        "sglang_ttft_p99_ms",
        "pts_ttft_p99_ms",
    }
)
_PROM_TPOT_SECONDS_METRICS: frozenset[str] = frozenset(
    {
        "vllm:time_per_output_token_seconds",
        "vllm:time_per_output_token_seconds_p99",
        "sglang:time_per_output_token_seconds",
        "sglang:time_per_output_token_seconds_p99",
    }
)
_PROM_TPOT_MS_METRICS: frozenset[str] = frozenset(
    {
        "vllm_tpot_p99_ms",
        "vllm:tpot_p99_ms",
        "sglang_tpot_p99_ms",
        "pts_tpot_p99_ms",
    }
)
_PROM_GPU_UTIL_METRICS: frozenset[str] = frozenset(
    {
        "DCGM_FI_DEV_GPU_UTIL",
        "dcgm_gpu_util_pct",
        "pts_gpu_util_pct",
    }
)
_PROM_RDMA_GBPS_METRICS: frozenset[str] = frozenset(
    {
        "pts_rdma_gbps",
        "rdma_effective_gbps",
        "nccl_rdma_gbps",
    }
)


def _as_non_negative_float(value: Any, field_name: str) -> float:
    try:
        parsed = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Metric {field_name!r} must be a valid number.") from exc
    if parsed < 0.0:
        raise ValueError(f"Metric {field_name!r} must be >= 0.0.")
    return parsed


def _parse_json_trace(raw_text: str) -> dict[str, Any]:
    try:
        data = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON trace payload: {exc.msg}") from exc

    if not isinstance(data, dict):
        raise ValueError("JSON trace payload must be a JSON object.")

    ttft_ms: float | None = None
    tpot_ms: float | None = None
    gpu_util_pct: float = DEFAULT_GPU_UTIL_PCT
    rdma_gbps: float = DEFAULT_RDMA_GBPS
    parsed_count = 0

    for key in ("ttft_p99_ms", "ttft_ms", "observed_ttft_ms", "p99_ttft_ms"):
        if key in data and data[key] is not None:
            ttft_ms = _as_non_negative_float(data[key], key)
            parsed_count += 1
            break
    if ttft_ms is None:
        for key in ("ttft_p99_s", "ttft_seconds"):
            if key in data and data[key] is not None:
                ttft_ms = _as_non_negative_float(data[key], key) * 1000.0
                parsed_count += 1
                break

    for key in ("tpot_p99_ms", "tpot_ms", "observed_tpot_ms", "p99_tpot_ms"):
        if key in data and data[key] is not None:
            tpot_ms = _as_non_negative_float(data[key], key)
            parsed_count += 1
            break
    if tpot_ms is None:
        for key in ("tpot_p99_s", "tpot_seconds"):
            if key in data and data[key] is not None:
                tpot_ms = _as_non_negative_float(data[key], key) * 1000.0
                parsed_count += 1
                break

    for key in ("gpu_util_pct", "observed_gpu_util_pct", "dcgm_gpu_util_pct"):
        if key in data and data[key] is not None:
            gpu_util_pct = _as_non_negative_float(data[key], key)
            if gpu_util_pct > 100.0:
                raise ValueError(f"Metric {key!r} must be <= 100.0.")
            parsed_count += 1
            break

    for key in ("rdma_gbps", "observed_rdma_gbps", "rdma_effective_gbps"):
        if key in data and data[key] is not None:
            rdma_gbps = _as_non_negative_float(data[key], key)
            parsed_count += 1
            break

    if ttft_ms is None and tpot_ms is None:
        raise ValueError(
            "JSON trace payload does not contain recognizable TTFT or TPOT fields "
            "(expected ttft_p99_ms/ttft_ms or tpot_p99_ms/tpot_ms)."
        )

    return {
        "detected_format": "json_trace",
        "observed_ttft_ms": round(ttft_ms if ttft_ms is not None else 0.0, 3),
        "observed_tpot_ms": round(tpot_ms if tpot_ms is not None else 0.0, 3),
        "observed_gpu_util_pct": round(gpu_util_pct, 2),
        "observed_rdma_gbps": round(rdma_gbps, 2),
        "parsed_metric_count": parsed_count,
    }


def _parse_prometheus_vllm(raw_text: str) -> dict[str, Any]:
    ttft_ms: float | None = None
    ttft_is_p99 = False
    tpot_ms: float | None = None
    tpot_is_p99 = False
    gpu_util_pct: float = DEFAULT_GPU_UTIL_PCT
    rdma_gbps: float = DEFAULT_RDMA_GBPS
    parsed_count = 0

    for line in raw_text.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        match = _PROM_SAMPLE_RE.match(stripped)
        if not match:
            continue

        metric_name, labels_str, raw_val = match.groups()
        val = _as_non_negative_float(raw_val, metric_name)

        quantile_match = _QUANTILE_RE.search(labels_str or "")
        quantile = quantile_match.group(1) if quantile_match else None
        is_p99 = quantile in {"0.99", "0.990"} or "p99" in metric_name

        if metric_name in _PROM_TTFT_SECONDS_METRICS:
            parsed_count += 1
            if ttft_ms is None or is_p99 or not ttft_is_p99:
                ttft_ms = val * 1000.0
                ttft_is_p99 = ttft_is_p99 or is_p99
        elif metric_name in _PROM_TTFT_MS_METRICS:
            parsed_count += 1
            if ttft_ms is None or is_p99 or not ttft_is_p99:
                ttft_ms = val
                ttft_is_p99 = ttft_is_p99 or is_p99
        elif metric_name in _PROM_TPOT_SECONDS_METRICS:
            parsed_count += 1
            if tpot_ms is None or is_p99 or not tpot_is_p99:
                tpot_ms = val * 1000.0
                tpot_is_p99 = tpot_is_p99 or is_p99
        elif metric_name in _PROM_TPOT_MS_METRICS:
            parsed_count += 1
            if tpot_ms is None or is_p99 or not tpot_is_p99:
                tpot_ms = val
                tpot_is_p99 = tpot_is_p99 or is_p99
        elif metric_name in _PROM_GPU_UTIL_METRICS:
            if val > 100.0:
                raise ValueError(f"Metric {metric_name!r} must be <= 100.0.")
            gpu_util_pct = val
            parsed_count += 1
        elif metric_name in _PROM_RDMA_GBPS_METRICS:
            rdma_gbps = val
            parsed_count += 1

    if ttft_ms is None and tpot_ms is None:
        raise ValueError(
            "Prometheus payload does not contain recognizable TTFT or TPOT metrics "
            "(expected vllm:time_to_first_token_seconds, vllm_ttft_p99_ms, "
            "vllm:time_per_output_token_seconds, or vllm_tpot_p99_ms)."
        )

    return {
        "detected_format": "prometheus_vllm",
        "observed_ttft_ms": round(ttft_ms if ttft_ms is not None else 0.0, 3),
        "observed_tpot_ms": round(tpot_ms if tpot_ms is not None else 0.0, 3),
        "observed_gpu_util_pct": round(gpu_util_pct, 2),
        "observed_rdma_gbps": round(rdma_gbps, 2),
        "parsed_metric_count": parsed_count,
    }


def parse_telemetry_payload(raw_text: str, format_hint: str = "auto") -> dict[str, Any]:
    """Parse real-world Prometheus (vLLM/SGLang/DCGM) or JSON benchmark telemetry."""
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise ValueError("Telemetry payload must be a non-empty string.")
    if format_hint not in VALID_FORMAT_HINTS:
        raise ValueError(
            f"Unsupported format_hint {format_hint!r}. Expected one of {sorted(VALID_FORMAT_HINTS)}."
        )

    stripped = raw_text.strip()
    if format_hint == "json_trace" or (format_hint == "auto" and stripped.startswith("{")):
        return _parse_json_trace(stripped)
    return _parse_prometheus_vllm(stripped)
