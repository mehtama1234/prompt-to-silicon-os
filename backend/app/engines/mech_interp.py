"""Deterministic Zero-GPU simulation engine for Plane 6: Mechanistic Interpretability.

Covers SAE superposition sizing, dark-matter attribution-graph faithfulness,
MIB Track 2 causal localization (raw neurons vs unsupervised SAE vs supervised DAS
vs tPD weight decomposition), steering collateral drift, and optimization-pressure
probe rotation for safety monitors.

Calibrated to verified Zero-GPU labs (Lab 06, Lab 07, Lab 08, Lab 12) and primary
literature anchors. All equations are analytical, deterministic (zero randomness),
and carry explicit epistemic metadata marking them as zero-GPU models awaiting
hardware validation and human meaning review.
"""

from __future__ import annotations

import math
from typing import Any

SOURCE_CITATIONS: list[str] = [
    "Barez et al., Understanding AI from the Inside (arXiv:2611.08438, 2026)",
    "Mueller & Geiger et al., MIB (arXiv:2504.13151, 2025)",
    "Anthropic Circuit Tracing (2025)",
    "Bushnaq et al., SPD/tPD (arXiv:2506.20790 / 2607.13047)",
]

EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_mech_interp",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

VALID_CAUSAL_METHODS = {
    "raw_neurons",
    "unsupervised_sae",
    "supervised_das",
    "tpd_weight_decomp",
}

# Anchored to Lab 12 & MIB Track 2 (arXiv:2504.13151)
MIB_TRACK2_IIA_SCORES: dict[str, float] = {
    "supervised_das": 1.0,
    "tpd_weight_decomp": 0.96,
    "raw_neurons": 0.635,
    "unsupervised_sae": 0.565,
}

# Reference H100 HBM3 bandwidth for memory-bandwidth-bound SAE encode/decode estimate
H100_HBM_BYTES_PER_SEC = 3.35e12
PER_LAYER_KERNEL_OVERHEAD_MS = 0.015

# Lab 08 probe rotation calibration anchors
LAB08_ROTATION_DEG_AT_150 = 92.44
LAB08_FROZEN_ACC_AT_0 = 0.985
LAB08_FROZEN_ACC_AT_150 = 0.475
LAB08_REFITTED_ACC = 0.985
ROTATION_DECAY_K = 0.012


def simulate_mech_interp(
    layer_count: int = 32,
    d_model: int = 4096,
    sae_expansion: int = 16,
    l0_sparsity: int = 64,
    steering_strength: float = 1.0,
    opt_pressure_steps: int = 0,
    causal_method: str = "supervised_das",
    dark_matter_fraction: float = 0.05,
) -> dict[str, Any]:
    """Simulate SAE sizing, attribution faithfulness, MIB Track 2 IIA, and safety monitor health.

    Args:
        layer_count: Number of transformer layers instrumented with SAEs/transcoders.
        d_model: Residual stream dimensionality.
        sae_expansion: Dictionary expansion factor (sae_dict_size = d_model * sae_expansion).
        l0_sparsity: Average number of active SAE latents per token (L0).
        steering_strength: Activation steering / clamping multiplier (0.0 to 20.0).
        opt_pressure_steps: Gradient / RL optimization steps applied against a frozen safety probe.
        causal_method: Causal localization method in
            {'raw_neurons', 'unsupervised_sae', 'supervised_das', 'tpd_weight_decomp'}.
        dark_matter_fraction: Fraction of residual variance unmodeled by the sparse dictionary [0.0, 1.0].
    """
    if layer_count < 1:
        raise ValueError("layer_count must be >= 1.")
    if d_model < 16:
        raise ValueError("d_model must be >= 16.")
    if sae_expansion < 1:
        raise ValueError("sae_expansion must be >= 1.")
    if l0_sparsity < 1:
        raise ValueError("l0_sparsity must be >= 1.")
    if steering_strength < 0.0:
        raise ValueError("steering_strength must be >= 0.0.")
    if opt_pressure_steps < 0:
        raise ValueError("opt_pressure_steps must be >= 0.")
    if causal_method not in VALID_CAUSAL_METHODS:
        raise ValueError(
            f"Unsupported causal_method: {causal_method!r}. "
            f"Expected one of {sorted(VALID_CAUSAL_METHODS)}."
        )
    if not (0.0 <= dark_matter_fraction <= 1.0):
        raise ValueError("dark_matter_fraction must be between 0.0 and 1.0.")

    # 1. SAE dictionary footprint (FP16 encoder + decoder + biases across layers)
    sae_dict_size = d_model * sae_expansion
    params_per_layer = (2 * d_model * sae_dict_size) + sae_dict_size + d_model
    sae_vram_bytes = layer_count * params_per_layer * 2  # FP16 = 2 bytes/param
    sae_vram_gb = sae_vram_bytes / (1024**3)

    # Memory-bandwidth-bound encode (dense W_enc) + sparse decode (L0 active rows of W_dec)
    effective_l0 = min(l0_sparsity, sae_dict_size)
    bytes_moved_per_token = layer_count * (
        (d_model * sae_dict_size * 2) + (effective_l0 * d_model * 2)
    )
    sae_inference_overhead_ms = (
        (bytes_moved_per_token / H100_HBM_BYTES_PER_SEC) * 1000.0
        + layer_count * PER_LAYER_KERNEL_OVERHEAD_MS
    )

    reconstructed_variance_pct = round((1.0 - dark_matter_fraction) * 100.0, 2)
    dark_matter_bypass_pct = round(dark_matter_fraction * 100.0, 2)

    # 2. Attribution graph faithfulness anchored to Lab 06:
    # ~0.9479 at dark_matter_fraction == 0.05, dropping to ~0.5322 at dark_matter_fraction == 0.45
    if dark_matter_fraction <= 0.05:
        faithfulness = min(0.995, 0.9479 + (0.05 - dark_matter_fraction) * 0.6)
    elif dark_matter_fraction <= 0.45:
        t = (dark_matter_fraction - 0.05) / 0.40
        faithfulness = 0.9479 + t * (0.5322 - 0.9479)
    else:
        faithfulness = max(0.10, 0.5322 - (dark_matter_fraction - 0.45) * 0.85)
    attribution_graph_faithfulness = round(faithfulness, 4)

    # 3. MIB Track 2 Interchange Intervention Accuracy (Lab 12 / arXiv:2504.13151)
    mib_track2_iia = MIB_TRACK2_IIA_SCORES[causal_method]
    mib_comparison = dict(MIB_TRACK2_IIA_SCORES)

    # 4. Steering collateral drift anchored to Lab 07:
    # 0.30 at steering_strength=1.0 scaling linearly to 2.85 at steering_strength=10.0
    if steering_strength <= 1.0:
        collateral_drift = 0.30 * steering_strength
    else:
        collateral_drift = 0.30 + (steering_strength - 1.0) * ((2.85 - 0.30) / 9.0)
    collateral_drift_score = round(collateral_drift, 3)

    # 5. Optimization-pressure concept rotation & frozen safety probe collapse (Lab 08):
    # 0.0 deg at 0 steps -> 92.44 deg at 150 steps; frozen acc 0.985 -> 0.475; refitted acc 0.985
    if opt_pressure_steps == 0:
        probe_rotation_deg = 0.0
    else:
        norm_150 = 1.0 - math.exp(-ROTATION_DECAY_K * 150.0)
        probe_rotation_deg = LAB08_ROTATION_DEG_AT_150 * (
            (1.0 - math.exp(-ROTATION_DECAY_K * opt_pressure_steps)) / norm_150
        )
    probe_rotation_deg = round(probe_rotation_deg, 2)

    theta_rad = math.radians(min(probe_rotation_deg, 180.0))
    cos_at_150 = math.cos(math.radians(LAB08_ROTATION_DEG_AT_150))
    proj_alpha = (math.cos(theta_rad) - cos_at_150) / (1.0 - cos_at_150)
    frozen_acc = LAB08_FROZEN_ACC_AT_150 + (
        LAB08_FROZEN_ACC_AT_0 - LAB08_FROZEN_ACC_AT_150
    ) * proj_alpha
    frozen_probe_bal_acc = round(max(0.45, min(LAB08_FROZEN_ACC_AT_0, frozen_acc)), 4)
    refitted_probe_bal_acc = LAB08_REFITTED_ACC

    # 6. Safety monitor verdict and actionable recommendation
    if frozen_probe_bal_acc < 0.70:
        safety_monitor_verdict = "PROBE_BLINDED_BY_ROTATION"
        recommended_action = (
            "Do not optimize against a frozen linear safety probe: concept rotation "
            f"({probe_rotation_deg} deg) collapsed frozen balanced accuracy to "
            f"{frozen_probe_bal_acc}. Periodically refit probes on held-out causal "
            "interventions or switch to reliance-based mechanistic shaping."
        )
    elif collateral_drift_score > 1.5:
        safety_monitor_verdict = "DRIFT_COLLATERAL_WARNING"
        recommended_action = (
            f"Steering strength {steering_strength}x induces high collateral drift "
            f"({collateral_drift_score}). Reduce steering amplitude toward <= 2.5x or "
            "use targeted weight-space decomposition (tPD) / reliance shaping to avoid "
            "off-target behavioral degradation."
        )
    else:
        safety_monitor_verdict = "MONITOR_HEALTHY"
        recommended_action = (
            "Safety monitor is within nominal operating bounds. Validate causal claims "
            "using supervised DAS or tPD rather than unsupervised SAE features alone, "
            "and audit dark-matter residual bypass before trusting attribution graphs."
        )

    disproof_condition = (
        "Disproved if running live model interventions shows (1) unsupervised SAE features "
        "outperforming supervised DAS on MIB Track 2 interchange intervention accuracy, "
        "(2) attribution graph faithfulness staying >0.90 when dark-matter residual bypass "
        "exceeds 45%, or (3) a frozen linear safety probe retaining >0.85 balanced accuracy "
        "after 150 steps of direct optimization pressure."
    )

    return {
        "layer_count": layer_count,
        "d_model": d_model,
        "sae_expansion": sae_expansion,
        "l0_sparsity": l0_sparsity,
        "steering_strength": round(steering_strength, 2),
        "opt_pressure_steps": opt_pressure_steps,
        "causal_method": causal_method,
        "dark_matter_fraction": round(dark_matter_fraction, 4),
        "sae_dict_size": sae_dict_size,
        "sae_vram_gb": round(sae_vram_gb, 3),
        "sae_inference_overhead_ms": round(sae_inference_overhead_ms, 3),
        "reconstructed_variance_pct": reconstructed_variance_pct,
        "dark_matter_bypass_pct": dark_matter_bypass_pct,
        "attribution_graph_faithfulness": attribution_graph_faithfulness,
        "mib_track2_iia": mib_track2_iia,
        "mib_comparison": mib_comparison,
        "collateral_drift_score": collateral_drift_score,
        "probe_rotation_deg": probe_rotation_deg,
        "frozen_probe_bal_acc": frozen_probe_bal_acc,
        "refitted_probe_bal_acc": refitted_probe_bal_acc,
        "safety_monitor_verdict": safety_monitor_verdict,
        "recommended_action": recommended_action,
        "disproof_condition": disproof_condition,
        "source_citations": list(SOURCE_CITATIONS),
        **EPISTEMIC_METADATA,
    }
