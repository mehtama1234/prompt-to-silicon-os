"""Deterministic Zero-GPU simulation engine for Plane 4: Streaming 3D (ReCoSplat).

Calibrated to published primary source anchors from:
Cheng et al., "ReCoSplat: Online Feed-Forward Gaussian Splatting via Render-and-Compare
and Hybrid KV-Cache Compression" (arXiv:2603.09968, 2026).

All equations are analytical, deterministic (zero randomness), and carry explicit
epistemic metadata marking them as zero-GPU models awaiting hardware validation
and human meaning review.
"""

from __future__ import annotations

import math
from typing import Any

SOURCE_CITATION = "Cheng et al., ReCoSplat (arXiv:2603.09968, 2026)"

EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_recosplat_model",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

VALID_KV_MODES = {"full_kv", "early_truncation", "hybrid_selective"}
VALID_POSE_MODES = {"unposed_uncalibrated", "unposed_calibrated", "posed_calibrated"}

# Published DL3DV unposed-uncalibrated PSNR anchors (dB) from arXiv:2603.09968
RECOSPLAT_DL3DV_ANCHORS: tuple[tuple[int, float], ...] = (
    (32, 22.097),
    (64, 21.774),
    (128, 21.284),
    (256, 20.220),
)

BASELINE_KV_DL3DV_ANCHORS: tuple[tuple[int, float], ...] = (
    (32, 21.705),
    (64, 21.302),
    (128, 20.784),
    (256, 19.819),
)

# Memory constants calibrated to 224x224 chunk-8 RTX 6000 Ada profile:
# - Full KV exceeds 48 GB OOM around 256 views (matching AnySplat OOM at 256v)
# - Hybrid selective keeps peak VRAM < 12 GiB at 600 views with >90% KV reduction on 100+ views
BASE_WEIGHTS_AND_RUNTIME_GB = 3.20
ACTIVATION_GB_PER_CHUNK_FRAME = 0.28
GAUSSIAN_SCENE_GB_PER_VIEW = 0.0055
FULL_KV_GB_PER_VIEW = 0.175

# Throughput constants calibrated to RTX 6000 Ada (224x224, chunk size 8):
# 45.1 FPS average across 256 views; 41.1 FPS tail at end of 256 views.
BASE_FRAME_COMPUTE_MS = 17.13
RENDER_COMPARE_OVERHEAD_MS = 1.80
KV_SCAN_MS_PER_GB = 3.396


def _interpolate_psnr(num_views: int, anchors: tuple[tuple[int, float], ...]) -> float:
    """Piecewise linear interpolation in log2(views) over published DL3DV anchors."""
    v = float(num_views)
    if v <= anchors[0][0]:
        v0, y0 = anchors[0]
        v1, y1 = anchors[1]
        slope = (y1 - y0) / (math.log2(v1) - math.log2(v0))
        return y0 + slope * (math.log2(max(1.0, v)) - math.log2(v0))

    for idx in range(len(anchors) - 1):
        v0, y0 = anchors[idx]
        v1, y1 = anchors[idx + 1]
        if v0 <= v <= v1:
            t = (math.log2(v) - math.log2(v0)) / (math.log2(v1) - math.log2(v0))
            return y0 + t * (y1 - y0)

    # Smooth log-domain extrapolation beyond 256 views
    v_prev, y_prev = anchors[-2]
    v_last, y_last = anchors[-1]
    slope = (y_last - y_prev) / (math.log2(v_last) - math.log2(v_prev))
    return y_last + slope * (math.log2(v) - math.log2(v_last))


def simulate_streaming_3d(
    num_views: int,
    chunk_size: int,
    kv_compression_mode: str,
    render_compare_enabled: bool,
    pose_mode: str,
    gpu_vram_gb: float,
) -> dict[str, Any]:
    """Simulate online feed-forward 3D Gaussian Splatting (ReCoSplat) memory, FPS, and drift.

    Args:
        num_views: Number of incoming streaming frames (e.g. 32 to 600).
        chunk_size: Frames processed per causal streaming chunk (e.g. 8).
        kv_compression_mode: One of 'full_kv', 'early_truncation', 'hybrid_selective'.
        render_compare_enabled: Whether Render-and-Compare conditioning is active.
        pose_mode: One of 'unposed_uncalibrated', 'unposed_calibrated', 'posed_calibrated'.
        gpu_vram_gb: Available GPU VRAM capacity in GiB (e.g. 24.0 or 48.0).
    """
    if num_views < 1:
        raise ValueError("num_views must be >= 1.")
    if chunk_size < 1:
        raise ValueError("chunk_size must be >= 1.")
    if kv_compression_mode not in VALID_KV_MODES:
        raise ValueError(
            f"Unsupported kv_compression_mode: {kv_compression_mode!r}. "
            f"Expected one of {sorted(VALID_KV_MODES)}."
        )
    if pose_mode not in VALID_POSE_MODES:
        raise ValueError(
            f"Unsupported pose_mode: {pose_mode!r}. "
            f"Expected one of {sorted(VALID_POSE_MODES)}."
        )
    if gpu_vram_gb <= 0.0:
        raise ValueError("gpu_vram_gb must be > 0.")

    # 1. KV cache footprint and hybrid compression
    full_kv_gb = num_views * FULL_KV_GB_PER_VIEW

    if kv_compression_mode == "full_kv":
        compressed_kv_gb = full_kv_gb
    elif kv_compression_mode == "early_truncation":
        # Early transformer layers truncated; all historical chunks still retained
        compressed_kv_gb = full_kv_gb * 0.52
    else:
        # hybrid_selective: early-layer truncation (25% layers kept) + chunk-level selective retention
        retained_views = min(
            float(num_views),
            float(chunk_size) + 10.0 * math.log1p(num_views / 16.0),
        )
        effective_ratio = 0.25 * (retained_views / float(num_views))
        compressed_kv_gb = full_kv_gb * effective_ratio

    kv_reduction_pct = (
        max(0.0, (1.0 - compressed_kv_gb / full_kv_gb) * 100.0) if full_kv_gb > 0 else 0.0
    )

    # 2. Peak VRAM breakdown (weights + chunk activations + explicit Gaussian scene + KV)
    chunk_activations_gb = ACTIVATION_GB_PER_CHUNK_FRAME * chunk_size
    gaussian_scene_gb = GAUSSIAN_SCENE_GB_PER_VIEW * num_views
    weights_and_scene_vram_gb = (
        BASE_WEIGHTS_AND_RUNTIME_GB + chunk_activations_gb + gaussian_scene_gb
    )
    peak_vram_gb = weights_and_scene_vram_gb + compressed_kv_gb
    fits_gpu_vram = peak_vram_gb <= gpu_vram_gb

    # 3. Throughput (avg_fps & tail_fps calibrated to RTX 6000 Ada 224x224 chunk-8 profile)
    chunk_factor = 1.0 + 0.06 * abs(math.log2(max(1.0, float(chunk_size)) / 8.0))
    render_ms = RENDER_COMPARE_OVERHEAD_MS if render_compare_enabled else 0.0
    fixed_frame_ms = (BASE_FRAME_COMPUTE_MS + render_ms) * chunk_factor

    avg_kv_gb = 0.60 * compressed_kv_gb
    avg_frame_ms = fixed_frame_ms + KV_SCAN_MS_PER_GB * avg_kv_gb
    tail_frame_ms = fixed_frame_ms + KV_SCAN_MS_PER_GB * compressed_kv_gb

    avg_fps = 1000.0 / avg_frame_ms
    tail_fps = 1000.0 / tail_frame_ms

    # 4. Reconstruction PSNR (calibrated to published DL3DV unposed-uncalibrated anchors)
    anchors = RECOSPLAT_DL3DV_ANCHORS if render_compare_enabled else BASELINE_KV_DL3DV_ANCHORS
    base_psnr_db = _interpolate_psnr(num_views, anchors)

    pose_bonus_db = {
        "unposed_uncalibrated": 0.0,
        "unposed_calibrated": 0.45,
        "posed_calibrated": 1.15,
    }[pose_mode]

    kv_mode_delta_db = {
        "hybrid_selective": 0.0,
        "early_truncation": -0.12,
        "full_kv": 0.05,
    }[kv_compression_mode]

    estimated_psnr_db = max(10.0, base_psnr_db + pose_bonus_db + kv_mode_delta_db)

    # 5. Pose drift residual index (0.0 = zero drift, 1.0 = severe drift)
    view_growth = math.log1p(num_views / 32.0)
    if pose_mode == "posed_calibrated":
        raw_drift = (0.03 + 0.008 * view_growth) if render_compare_enabled else (0.07 + 0.02 * view_growth)
    elif pose_mode == "unposed_calibrated":
        raw_drift = (0.08 + 0.04 * view_growth) if render_compare_enabled else (0.24 + 0.14 * view_growth)
    else:
        raw_drift = (0.11 + 0.055 * view_growth) if render_compare_enabled else (0.32 + 0.19 * view_growth)
    pose_drift_residual_index = min(1.0, max(0.0, raw_drift))

    disproof_condition = (
        "Disproved if profiling ReCoSplat on a real RTX 6000 Ada at 224x224 (chunk_size=8, 600 views) "
        "exceeds 12 GiB peak VRAM under hybrid selective KV compression, drops below 90% KV reduction "
        "on 100+ frame streams, or shows no DL3DV PSNR gain from Render-and-Compare conditioning."
    )

    return {
        "num_views": num_views,
        "chunk_size": chunk_size,
        "kv_compression_mode": kv_compression_mode,
        "render_compare_enabled": render_compare_enabled,
        "pose_mode": pose_mode,
        "gpu_vram_gb": round(gpu_vram_gb, 2),
        "weights_and_scene_vram_gb": round(weights_and_scene_vram_gb, 2),
        "full_kv_gb": round(full_kv_gb, 2),
        "compressed_kv_gb": round(compressed_kv_gb, 2),
        "kv_reduction_pct": round(kv_reduction_pct, 2),
        "peak_vram_gb": round(peak_vram_gb, 2),
        "fits_gpu_vram": fits_gpu_vram,
        "avg_fps": round(avg_fps, 2),
        "tail_fps": round(tail_fps, 2),
        "estimated_psnr_db": round(estimated_psnr_db, 3),
        "pose_drift_residual_index": round(pose_drift_residual_index, 3),
        "anytime_renderable": True,
        "source_citation": SOURCE_CITATION,
        "disproof_condition": disproof_condition,
        **EPISTEMIC_METADATA,
    }
