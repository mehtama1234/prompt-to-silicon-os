"""Unified end-to-end coupled Prompt-to-Silicon deterministic solver."""

from __future__ import annotations

from typing import Any

from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)
from app.engines.streaming_3d import simulate_streaming_3d
from app.engines.wam_mot import simulate_wam_mot

COUPLED_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_coupled",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

EMBODIED_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_5plane_embodied",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

GPU_VRAM_CAP_GB: dict[str, float] = {
    "orin_agx_64gb": 64.0,
    "thor_128gb": 128.0,
    "rtx_6000_ada": 48.0,
    "h100_80gb": 80.0,
}

_LAYER_LABELS: dict[str, str] = {
    "wire_and_queue_ms": "L1",
    "router_and_cascade_ms": "L2",
    "prefill_compute_ms": "L3",
    "rdma_kv_transfer_ms": "L4",
    "decode_first_step_ms": "L5",
}

_EMBODIED_LAYER_LABELS: dict[str, str] = {
    "wire_and_fabric_ms": "L1 Wire & RoCEv2 Fabric",
    "slm_router_ms": "L2 SLM Command Router",
    "streaming_3d_update_ms": "L3 ReCoSplat Streaming 3D",
    "wam_backbone_ms": "L4 DriveMoT WAM Backbone",
    "wam_expert_tax_ms": "L5 DriveMoT Visual Expert Tax",
}


def simulate_end_to_end_pipeline(
    qps: float = 20.0,
    prompt_tokens: int = 2048,
    kv_hit_rate: float = 0.5,
    mode: str = "disaggregated_xpyd",
    slm_share_pct: float = 70.0,
    quant_bits: int = 4,
    eagle_alpha: float = 0.75,
    link_gbps: float = 400.0,
    buffer_bdp: float = 2.0,
    rtt_ms: float = 0.5,
    kv_gb: float = 4.0,
    rpki_enabled: bool = True,
    slo_ttft_ms: float = 400.0,
    slo_tpot_ms: float = 35.0,
) -> dict[str, Any]:
    """Run all three coupled planes and compute a 5-stage end-to-end latency waterfall.

    The SLM cascade offloads routine traffic so the frontier LLM pool only serves
    `effective_llm_qps = qps * (1 - slm_share_pct / 100)`.
    """
    if mode not in {"colocated", "disaggregated_xpyd"}:
        raise ValueError(f"Unsupported mode: {mode!r}.")
    if qps <= 0:
        raise ValueError("qps must be > 0.")
    if not (0.0 <= slm_share_pct <= 100.0):
        raise ValueError("slm_share_pct must be in [0.0, 100.0].")
    if slo_ttft_ms <= 0 or slo_tpot_ms <= 0:
        raise ValueError("SLO targets must be > 0.")

    slm_frac = slm_share_pct / 100.0
    llm_frac = 1.0 - slm_frac
    effective_llm_qps = max(0.05, qps * llm_frac)

    fabric_res = simulate_ai_fabric(
        link_gbps=link_gbps,
        buffer_bdp=buffer_bdp,
        rtt_ms=rtt_ms,
        kv_gb=kv_gb,
        cheater_beta=0.85,
        rpki_enabled=rpki_enabled,
    )
    slm_res = simulate_slm_serving(
        slm_share_pct=slm_share_pct,
        qps=qps,
        quant_bits=quant_bits,
        eagle_alpha=eagle_alpha,
        device_tier="gpu_24gb",
    )
    llm_res = simulate_llm_inference(
        qps=effective_llm_qps,
        prompt_tokens=prompt_tokens,
        kv_hit_rate=kv_hit_rate,
        mode=mode,
        batch_size=32,
        tp_size=4,
    )

    # 5-stage End-to-End Latency Waterfall (ms)
    # 1. Wire propagation + L4S/bufferbloat tail contribution
    wire_and_queue_ms = (
        rtt_ms
        + fabric_res["l4s_aqm_target_delay_ms"]
        + 0.25 * fabric_res["bufferbloat_queue_delay_ms"]
    )

    # 2. Prefix cache index lookup + RouteLLM cascade classifier overhead
    cascade_classifier_ms = 2.8 if 0.0 < slm_share_pct < 100.0 else 0.0
    prefix_lookup_ms = 0.8 + (0.6 if kv_hit_rate > 0.0 else 0.0)
    router_and_cascade_ms = prefix_lookup_ms + cascade_classifier_ms

    # 3. LLM/SLM blended prefill compute latency
    llm_prefill_only_ms = max(1.0, llm_res["ttft_p99_ms"] - llm_res["kv_transfer_ms"])
    effective_prompt_tokens = max(1.0, prompt_tokens * (1.0 - kv_hit_rate))
    slm_prefill_ms = max(2.0, (effective_prompt_tokens / 24_000.0) * 1000.0 * (quant_bits / 8.0))
    prefill_compute_ms = llm_frac * llm_prefill_only_ms + slm_frac * slm_prefill_ms

    # 4. RDMA KV handoff (0 if colocated or local recompute wins)
    if mode == "colocated" or fabric_res["crossover_verdict"] == "recompute_wins":
        rdma_kv_transfer_ms = 0.0
    else:
        rdma_kv_transfer_ms = fabric_res["kv_transfer_ms"] * max(0.2, llm_frac)

    # 5. EAGLE-3 accelerated decode first step
    eagle_speedup = max(1.0, slm_res["eagle_effective_speedup_x"])
    decode_first_step_ms = llm_res["tpot_p99_ms"] / eagle_speedup

    waterfall_ms = {
        "wire_and_queue_ms": round(wire_and_queue_ms, 2),
        "router_and_cascade_ms": round(router_and_cascade_ms, 2),
        "prefill_compute_ms": round(prefill_compute_ms, 2),
        "rdma_kv_transfer_ms": round(rdma_kv_transfer_ms, 2),
        "decode_first_step_ms": round(decode_first_step_ms, 2),
    }

    e2e_ttft_p99_ms = round(sum(waterfall_ms.values()), 2)
    e2e_tpot_p99_ms = round(decode_first_step_ms, 2)
    e2e_blended_cost_per_m_usd = round(slm_res["blended_cost_per_m_usd"], 4)

    slo_pass = e2e_ttft_p99_ms <= slo_ttft_ms and e2e_tpot_p99_ms <= slo_tpot_ms
    slo_verdict = "PASS_SIMULATED_SLO" if slo_pass else "BREACH_SIMULATED_SLO"

    dominant_stage_key = max(waterfall_ms, key=lambda k: waterfall_ms[k])
    dominant_bottleneck_layer = _LAYER_LABELS[dominant_stage_key]

    if not rpki_enabled:
        recommended_action = (
            "Enable RPKI Route Origin Validation immediately to close the 0% hijack drop exposure, "
            "then address the primary latency stage."
        )
    elif dominant_bottleneck_layer == "L1":
        recommended_action = (
            "Enable L4S/DualPI2 AQM and trim switch buffer depth in BDP to cut standing queue delay."
        )
    elif dominant_bottleneck_layer == "L2":
        recommended_action = (
            "Cache hot prefix hashes at the ingress gateway and distill the RouteLLM router to cut triage latency."
        )
    elif dominant_bottleneck_layer == "L3":
        recommended_action = (
            "Raise prefix KV cache hit rate, route more routine queries to the quantized SLM tier, "
            "or scale prefill TP workers to shorten prefill compute."
        )
    elif dominant_bottleneck_layer == "L4":
        recommended_action = (
            "Upgrade fabric link bandwidth (400GbE->800GbE) or fall back to local KV recompute when "
            "RDMA transfer time exceeds local prefill time."
        )
    else:
        recommended_action = (
            "Increase EAGLE-3 speculative acceptance or isolate decode in disaggregated xPyD pools "
            "to keep decode step latency within the HBM bandwidth envelope."
        )

    return {
        "plane": "pipeline",
        "effective_llm_qps": round(effective_llm_qps, 3),
        "slm_offloaded_qps": round(qps * slm_frac, 3),
        "waterfall_ms": waterfall_ms,
        "e2e_ttft_p99_ms": e2e_ttft_p99_ms,
        "e2e_tpot_p99_ms": e2e_tpot_p99_ms,
        "e2e_blended_cost_per_m_usd": e2e_blended_cost_per_m_usd,
        "slo_targets_ms": {
            "ttft_p99_ms": slo_ttft_ms,
            "tpot_p99_ms": slo_tpot_ms,
        },
        "slo_verdict": slo_verdict,
        "dominant_bottleneck_layer": dominant_bottleneck_layer,
        "dominant_bottleneck_stage": dominant_stage_key,
        "recommended_action": recommended_action,
        "plane_snapshots": {
            "llm": {
                "ttft_p99_ms": llm_res["ttft_p99_ms"],
                "tpot_p99_ms": llm_res["tpot_p99_ms"],
                "slo_goodput_pct": llm_res["slo_goodput_pct"],
                "bottleneck_regime": llm_res["bottleneck_regime"],
            },
            "slm": {
                "blended_cost_per_m_usd": slm_res["blended_cost_per_m_usd"],
                "blended_quality_score": slm_res["blended_quality_score"],
                "eagle_effective_speedup_x": slm_res["eagle_effective_speedup_x"],
                "fits_device": slm_res["fits_device"],
            },
            "fabric": {
                "kv_transfer_ms": fabric_res["kv_transfer_ms"],
                "crossover_verdict": fabric_res["crossover_verdict"],
                "bufferbloat_queue_delay_ms": fabric_res["bufferbloat_queue_delay_ms"],
                "rpki_hijack_drop_rate_pct": fabric_res["rpki_hijack_drop_rate_pct"],
            },
        },
        "disproof_condition": (
            "Disproved if an instrumented cluster trace at the same QPS, prompt length, and SLM share "
            "shows end-to-end p99 TTFT or TPOT deviating by more than 15% from the 5-stage waterfall "
            "or identifies a different dominant bottleneck layer."
        ),
        **COUPLED_EPISTEMIC_METADATA,
    }


def simulate_embodied_pipeline(
    workspace_id: str = "default",
    qps: float = 10.0,
    prompt_tokens: int = 1024,
    slm_share_pct: float = 80.0,
    link_gbps: float = 400.0,
    rtt_ms: float = 0.5,
    num_views: int = 256,
    kv_compression_mode: str = "hybrid_selective",
    render_compare_enabled: bool = True,
    expert_mode: str = "plugin_pruned_at_inference",
    teacher_type: str = "dinov3",
    unlabeled_video_hours: int = 1000,
    corruption_severity: float = 0.0,
    target_hz: float = 10.0,
    gpu_tier: str = "thor_128gb",
) -> dict[str, Any]:
    """Couple all 5 planes (Fabric + SLM + Streaming 3D ReCoSplat + DriveMoT WAM) into one embodied control-cycle budget."""
    if not workspace_id or not workspace_id.strip():
        raise ValueError("workspace_id must be a non-empty string.")
    if qps <= 0:
        raise ValueError("qps must be > 0.")
    if not (0.0 <= slm_share_pct <= 100.0):
        raise ValueError("slm_share_pct must be in [0.0, 100.0].")
    if target_hz <= 0:
        raise ValueError("target_hz must be > 0.")
    if gpu_tier not in GPU_VRAM_CAP_GB:
        raise ValueError(
            f"Unsupported gpu_tier: {gpu_tier!r}. Expected one of {sorted(GPU_VRAM_CAP_GB)}."
        )

    gpu_vram_cap_gb = GPU_VRAM_CAP_GB[gpu_tier]
    control_budget_ms = round(1000.0 / target_hz, 2)

    # Couple all 5 underlying deterministic engines
    fabric_res = simulate_ai_fabric(
        link_gbps=link_gbps,
        buffer_bdp=2.0,
        rtt_ms=rtt_ms,
        kv_gb=1.0,
        cheater_beta=0.85,
        rpki_enabled=True,
    )
    slm_res = simulate_slm_serving(
        slm_share_pct=slm_share_pct,
        qps=qps,
        quant_bits=4,
        eagle_alpha=0.75,
        device_tier="gpu_24gb",
    )
    streaming_3d_res = simulate_streaming_3d(
        num_views=num_views,
        chunk_size=8,
        kv_compression_mode=kv_compression_mode,
        render_compare_enabled=render_compare_enabled,
        pose_mode="unposed_uncalibrated",
        gpu_vram_gb=gpu_vram_cap_gb,
    )
    wam_res = simulate_wam_mot(
        expert_mode=expert_mode,
        teacher_type=teacher_type,
        unlabeled_video_hours=unlabeled_video_hours,
        corruption_severity=corruption_severity,
        target_hz=target_hz,
        gpu_tier=gpu_tier,
    )

    # 5-stage Embodied Control-Cycle Waterfall (ms)
    # 1. Sensor/camera ingress + RoCEv2 fabric sync
    wire_and_fabric_ms = (
        rtt_ms
        + fabric_res["l4s_aqm_target_delay_ms"]
        + 0.25 * fabric_res["bufferbloat_queue_delay_ms"]
        + 0.10 * fabric_res["kv_transfer_ms"]
    )
    # 2. On-vehicle SLM command & intent router triage
    slm_frac = slm_share_pct / 100.0
    eagle_speedup = max(1.0, slm_res["eagle_effective_speedup_x"])
    slm_router_ms = max(
        1.2,
        ((prompt_tokens / 1024.0) * (1.0 - 0.45 * slm_frac) * 6.5) / eagle_speedup,
    )
    # 3. ReCoSplat online feed-forward 3D Gaussian update (tail frame time)
    streaming_3d_update_ms = 1000.0 / max(0.1, streaming_3d_res["tail_fps"])
    # 4. DriveMoT Mixture-of-Transformers backbone planning pass
    wam_backbone_ms = float(wam_res["backbone_latency_ms"])
    # 5. DriveMoT visual expert inference tax (strictly 0.0 ms when pruned at inference)
    wam_expert_tax_ms = float(wam_res["expert_inference_tax_ms"])

    embodied_waterfall_ms = {
        "wire_and_fabric_ms": round(wire_and_fabric_ms, 2),
        "slm_router_ms": round(slm_router_ms, 2),
        "streaming_3d_update_ms": round(streaming_3d_update_ms, 2),
        "wam_backbone_ms": round(wam_backbone_ms, 2),
        "wam_expert_tax_ms": round(wam_expert_tax_ms, 2),
    }

    e2e_control_cycle_ms = round(sum(embodied_waterfall_ms.values()), 2)
    achieved_control_hz = round(1000.0 / max(0.01, e2e_control_cycle_ms), 2)
    meets_control_hz = e2e_control_cycle_ms <= control_budget_ms

    # Combined edge VRAM footprint: INT4 SLM router + ReCoSplat 3D + DriveMoT WAM
    slm_router_vram_gb = round(3.8 + 0.012 * slm_share_pct, 2)
    combined_peak_vram_gb = round(
        slm_router_vram_gb + streaming_3d_res["peak_vram_gb"] + wam_res["inference_vram_gb"],
        2,
    )
    fits_edge_vram = combined_peak_vram_gb <= gpu_vram_cap_gb

    if not fits_edge_vram:
        embodied_verdict = "BREACH_EDGE_VRAM"
    elif not meets_control_hz:
        embodied_verdict = "BREACH_CONTROL_HZ"
    else:
        embodied_verdict = "PASS_EMBODIED_BUDGET"

    dominant_stage_key = max(embodied_waterfall_ms, key=lambda k: embodied_waterfall_ms[k])
    dominant_bottleneck_layer = _EMBODIED_LAYER_LABELS[dominant_stage_key]

    if embodied_verdict == "BREACH_EDGE_VRAM":
        recommended_action = (
            "Enable ReCoSplat hybrid_selective KV compression (>90% KV reduction) and prune the "
            "DriveMoT visual expert at inference to fit inside the edge GPU VRAM ceiling."
        )
    elif dominant_stage_key == "wam_expert_tax_ms":
        recommended_action = (
            "Switch DriveMoT expert_mode to plugin_pruned_at_inference to eliminate the visual "
            "expert inference latency tax (0.0 ms) while preserving distilled planning quality."
        )
    elif dominant_stage_key == "wam_backbone_ms":
        recommended_action = (
            "Upgrade edge compute tier (e.g., Orin AGX -> Thor 128 GB) or lower target control Hz "
            "so the DriveMoT MoT backbone stays inside the closed-loop control budget."
        )
    elif dominant_stage_key == "streaming_3d_update_ms":
        recommended_action = (
            "Use hybrid_selective KV compression to bound attention scan overhead and keep "
            "ReCoSplat tail FPS within the control-cycle envelope."
        )
    elif dominant_stage_key == "wire_and_fabric_ms":
        recommended_action = (
            "Upgrade sensor/cluster RoCEv2 link bandwidth or tighten L4S AQM queuing to cut "
            "frame-ingress and KV fabric synchronization delay."
        )
    else:
        recommended_action = (
            "Increase INT4 SLM cascade share and EAGLE-3 speculative acceptance to shorten "
            "on-vehicle command router triage latency."
        )

    return {
        "plane": "embodied_5plane",
        "workspace_id": workspace_id.strip(),
        "gpu_tier": gpu_tier,
        "target_hz": round(target_hz, 2),
        "control_budget_ms": control_budget_ms,
        "embodied_waterfall_ms": embodied_waterfall_ms,
        "e2e_control_cycle_ms": e2e_control_cycle_ms,
        "achieved_control_hz": achieved_control_hz,
        "meets_control_hz": meets_control_hz,
        "combined_peak_vram_gb": combined_peak_vram_gb,
        "gpu_vram_cap_gb": gpu_vram_cap_gb,
        "fits_edge_vram": fits_edge_vram,
        "estimated_navhard_epdms": wam_res["estimated_navhard_epdms"],
        "estimated_psnr_db": streaming_3d_res["estimated_psnr_db"],
        "kv_reduction_pct": streaming_3d_res["kv_reduction_pct"],
        "embodied_verdict": embodied_verdict,
        "dominant_bottleneck_layer": dominant_bottleneck_layer,
        "dominant_bottleneck_stage": dominant_stage_key,
        "recommended_action": recommended_action,
        "plane_snapshots": {
            "fabric": {
                "link_gbps": link_gbps,
                "kv_transfer_ms": fabric_res["kv_transfer_ms"],
                "crossover_verdict": fabric_res["crossover_verdict"],
            },
            "slm": {
                "slm_share_pct": slm_share_pct,
                "eagle_effective_speedup_x": slm_res["eagle_effective_speedup_x"],
                "router_vram_gb": slm_router_vram_gb,
            },
            "streaming_3d": {
                "num_views": num_views,
                "kv_compression_mode": kv_compression_mode,
                "peak_vram_gb": streaming_3d_res["peak_vram_gb"],
                "kv_reduction_pct": streaming_3d_res["kv_reduction_pct"],
                "tail_fps": streaming_3d_res["tail_fps"],
                "estimated_psnr_db": streaming_3d_res["estimated_psnr_db"],
            },
            "wam_mot": {
                "expert_mode": expert_mode,
                "teacher_type": teacher_type,
                "backbone_latency_ms": wam_res["backbone_latency_ms"],
                "expert_inference_tax_ms": wam_res["expert_inference_tax_ms"],
                "inference_vram_gb": wam_res["inference_vram_gb"],
                "estimated_navhard_epdms": wam_res["estimated_navhard_epdms"],
            },
        },
        "disproof_condition": (
            "Disproved if an instrumented edge/vehicle run at the same GPU tier, view count, and "
            "expert mode shows closed-loop control cycle latency or combined peak VRAM deviating "
            "by more than 15% from the 5-stage embodied waterfall or flips the PASS/BREACH verdict."
        ),
        **EMBODIED_EPISTEMIC_METADATA,
    }

