"""Unified end-to-end coupled Prompt-to-Silicon deterministic solver."""

from __future__ import annotations

from typing import Any

from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)

COUPLED_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_coupled",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

_LAYER_LABELS: dict[str, str] = {
    "wire_and_queue_ms": "L1",
    "router_and_cascade_ms": "L2",
    "prefill_compute_ms": "L3",
    "rdma_kv_transfer_ms": "L4",
    "decode_first_step_ms": "L5",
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
