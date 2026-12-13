"""Deterministic Zero-GPU simulation engine for Plane 5: WAM MoT & Expert Pruning (DriveMoT).

Calibrated to published primary source anchors from:
"DriveMoT: A Mixture of Transformers with Plug-in Visual Experts for Driving World Action Modeling"
(arXiv:2612.12541, Dec 2026).

All equations are analytical, deterministic (zero randomness), and carry explicit
epistemic metadata marking them as zero-GPU models awaiting hardware validation
and human meaning review.
"""

from __future__ import annotations

import math
from typing import Any

SOURCE_CITATION = "DriveMoT (arXiv:2612.12541, 2026)"

EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_drivemot_model",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

VALID_EXPERT_MODES = {
    "no_visual_expert",
    "always_on_visual_expert",
    "plugin_pruned_at_inference",
}
VALID_TEACHER_TYPES = {"dinov3", "metric_depth"}
VALID_GPU_TIERS = {"orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"}

# Mixture-of-Transformers (MoT) backbone latency (ms) by hardware tier
BACKBONE_LATENCY_MS_BY_GPU: dict[str, float] = {
    "orin_agx_64gb": 68.0,
    "thor_128gb": 34.0,
    "rtx_6000_ada": 28.5,
    "h100_80gb": 19.0,
}

# Inference latency tax (ms) when visual expert is kept active at inference
ALWAYS_ON_EXPERT_TAX_MS: dict[str, dict[str, float]] = {
    "dinov3": {
        "orin_agx_64gb": 42.0,
        "thor_128gb": 32.0,
        "rtx_6000_ada": 28.0,
        "h100_80gb": 24.0,
    },
    "metric_depth": {
        "orin_agx_64gb": 38.0,
        "thor_128gb": 29.0,
        "rtx_6000_ada": 25.5,
        "h100_80gb": 24.0,
    },
}

# Inference VRAM (GB) for MoT backbone and optional always-on visual expert
BACKBONE_INFERENCE_VRAM_GB = 14.2
EXPERT_INFERENCE_VRAM_GB: dict[str, float] = {
    "dinov3": 4.8,
    "metric_depth": 3.9,
}

# Training-time compute overhead (%) for visual expert supervision
TRAINING_OVERHEAD_PCT: dict[str, dict[str, float]] = {
    "no_visual_expert": {"dinov3": 0.0, "metric_depth": 0.0},
    "plugin_pruned_at_inference": {"dinov3": 18.5, "metric_depth": 15.0},
    "always_on_visual_expert": {"dinov3": 24.0, "metric_depth": 20.5},
}

# Published NAVSIM navhard EPDMS anchors (arXiv:2612.12541):
# - Baseline WAM without plug-in visual expert: ~38.1 (+7.6% gain -> 41.0)
# - DriveMoT-DINO (NAVSIM-only, 0 extra unlabeled hrs): 41.0 EPDMS
# - DriveMoT-DINO (+1,000 extra unlabeled driving video hrs): 43.9 EPDMS (+7.1%)
NAVHARD_BASE_EPDMS = 38.1
DRIVEMOT_DINO_BASE_EPDMS = 41.0
DRIVEMOT_DINO_1000H_GAIN = 2.9  # 41.0 -> 43.9


def simulate_wam_mot(
    expert_mode: str,
    teacher_type: str,
    unlabeled_video_hours: int,
    corruption_severity: float,
    target_hz: float,
    gpu_tier: str,
) -> dict[str, Any]:
    """Simulate DriveMoT planning latency, control-rate fit, and NAVSIM navhard EPDMS.

    Args:
        expert_mode: One of 'no_visual_expert', 'always_on_visual_expert',
            'plugin_pruned_at_inference'.
        teacher_type: Frozen visual teacher ('dinov3' or 'metric_depth').
        unlabeled_video_hours: Additional unlabeled driving video hours (e.g. 0 to 2000).
        corruption_severity: Visual corruption severity in [0.0, 1.0].
        target_hz: Closed-loop ego planning control rate target in Hz (e.g. 5.0 to 30.0).
        gpu_tier: Vehicle/edge or datacenter GPU tier ('orin_agx_64gb', 'thor_128gb',
            'rtx_6000_ada', 'h100_80gb').
    """
    if expert_mode not in VALID_EXPERT_MODES:
        raise ValueError(
            f"Unsupported expert_mode: {expert_mode!r}. "
            f"Expected one of {sorted(VALID_EXPERT_MODES)}."
        )
    if teacher_type not in VALID_TEACHER_TYPES:
        raise ValueError(
            f"Unsupported teacher_type: {teacher_type!r}. "
            f"Expected one of {sorted(VALID_TEACHER_TYPES)}."
        )
    if unlabeled_video_hours < 0:
        raise ValueError("unlabeled_video_hours must be >= 0.")
    if not (0.0 <= corruption_severity <= 1.0):
        raise ValueError("corruption_severity must be between 0.0 and 1.0.")
    if target_hz <= 0.0:
        raise ValueError("target_hz must be > 0.")
    if gpu_tier not in VALID_GPU_TIERS:
        raise ValueError(
            f"Unsupported gpu_tier: {gpu_tier!r}. "
            f"Expected one of {sorted(VALID_GPU_TIERS)}."
        )

    # 1. Inference latency breakdown: pruned plug-in expert adds strictly 0.0 ms at inference
    backbone_latency_ms = BACKBONE_LATENCY_MS_BY_GPU[gpu_tier]
    if expert_mode == "always_on_visual_expert":
        expert_inference_tax_ms = ALWAYS_ON_EXPERT_TAX_MS[teacher_type][gpu_tier]
    else:
        expert_inference_tax_ms = 0.0

    total_planning_latency_ms = backbone_latency_ms + expert_inference_tax_ms
    control_budget_ms = round(1000.0 / target_hz, 2)
    achieved_hz = 1000.0 / total_planning_latency_ms
    meets_control_hz = total_planning_latency_ms <= (1000.0 / target_hz)

    # 2. Inference VRAM and training compute overhead
    inference_vram_gb = BACKBONE_INFERENCE_VRAM_GB + (
        EXPERT_INFERENCE_VRAM_GB[teacher_type]
        if expert_mode == "always_on_visual_expert"
        else 0.0
    )
    training_compute_overhead_pct = TRAINING_OVERHEAD_PCT[expert_mode][teacher_type]

    # 3. NAVSIM navhard EPDMS with unlabeled video scaling and visual corruption retention
    # Log-saturating curve calibrated so 0 hrs -> +0.0 and 1,000 hrs -> +2.9 (41.0 -> 43.9)
    unlabeled_scale_unit = math.log1p(unlabeled_video_hours / 250.0) / math.log1p(1000.0 / 250.0)

    if expert_mode == "no_visual_expert":
        base_epdms = NAVHARD_BASE_EPDMS
        video_gain = DRIVEMOT_DINO_1000H_GAIN * 0.55 * unlabeled_scale_unit
        corruption_drop = 9.5 * corruption_severity
    elif expert_mode == "plugin_pruned_at_inference":
        if teacher_type == "dinov3":
            base_epdms = DRIVEMOT_DINO_BASE_EPDMS
            video_gain = DRIVEMOT_DINO_1000H_GAIN * unlabeled_scale_unit
            corruption_drop = 4.2 * corruption_severity
        else:
            base_epdms = 40.4
            video_gain = DRIVEMOT_DINO_1000H_GAIN * 0.92 * unlabeled_scale_unit
            corruption_drop = 5.0 * corruption_severity
    else:
        # always_on_visual_expert: near-identical planning quality but pays full inference latency tax
        if teacher_type == "dinov3":
            base_epdms = 41.1
            video_gain = DRIVEMOT_DINO_1000H_GAIN * unlabeled_scale_unit
            corruption_drop = 4.1 * corruption_severity
        else:
            base_epdms = 40.5
            video_gain = DRIVEMOT_DINO_1000H_GAIN * 0.92 * unlabeled_scale_unit
            corruption_drop = 4.9 * corruption_severity

    estimated_navhard_epdms = max(10.0, base_epdms + video_gain - corruption_drop)

    disproof_condition = (
        "Disproved if profiling DriveMoT on vehicle/edge hardware shows >0 ms planning latency "
        "difference after pruning the training-only plug-in visual expert, or if scaling with "
        "1,000 hours of unlabeled driving video fails to lift NAVSIM navhard EPDMS above the "
        "41.0 NAVSIM-only baseline or fails to retain planning stability under visual corruptions."
    )

    return {
        "expert_mode": expert_mode,
        "teacher_type": teacher_type,
        "unlabeled_video_hours": unlabeled_video_hours,
        "corruption_severity": round(corruption_severity, 2),
        "target_hz": round(target_hz, 2),
        "gpu_tier": gpu_tier,
        "backbone_latency_ms": round(backbone_latency_ms, 2),
        "expert_inference_tax_ms": round(expert_inference_tax_ms, 2),
        "total_planning_latency_ms": round(total_planning_latency_ms, 2),
        "control_budget_ms": control_budget_ms,
        "achieved_hz": round(achieved_hz, 2),
        "meets_control_hz": meets_control_hz,
        "inference_vram_gb": round(inference_vram_gb, 2),
        "training_compute_overhead_pct": round(training_compute_overhead_pct, 1),
        "estimated_navhard_epdms": round(estimated_navhard_epdms, 2),
        "source_citation": SOURCE_CITATION,
        "disproof_condition": disproof_condition,
        **EPISTEMIC_METADATA,
    }
