"""Pure-Python deterministic zero-GPU simulation engines for Prompt-to-Silicon OS.

All equations are analytical, deterministic (zero randomness), and carry explicit
epistemic metadata marking them as zero-GPU models awaiting hardware validation
and human meaning review.
"""

from __future__ import annotations

import math
from typing import Any

EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

# H100 SXM reference constants (dense FP16 Tensor Core peak & HBM3 bandwidth)
H100_FP16_TFLOPS = 989.0
H100_HBM3_TB_S = 3.35
H100_RIDGE_POINT_FLOPS_PER_BYTE = H100_FP16_TFLOPS / H100_HBM3_TB_S  # ~295.22 FLOPs/byte

# 70B-class FP16 reference model constants
LLM_PARAMS = 70e9
LLM_WEIGHT_BYTES = LLM_PARAMS * 2.0  # 140 GB FP16
LLM_KV_BYTES_PER_TOKEN = 320_000.0  # ~0.32 MB/token FP16 with GQA
H100_HOURLY_USD = 3.50

DEVICE_VRAM_CAPS_GB: dict[str, float] = {
    "phone_8gb": 5.5,
    "laptop_16gb": 12.0,
    "gpu_24gb": 22.5,
    "h100_80gb": 76.0,
}

DEVICE_HOURLY_USD: dict[str, float] = {
    "phone_8gb": 0.15,
    "laptop_16gb": 0.35,
    "gpu_24gb": 0.90,
    "h100_80gb": 3.50,
}


def simulate_llm_inference(
    qps: float,
    prompt_tokens: int,
    kv_hit_rate: float,
    mode: str,
    batch_size: int,
    tp_size: int,
) -> dict[str, Any]:
    """Simulate LLM inference roofline, KV fragmentation, SLO goodput, and cost.

    Args:
        qps: Incoming request rate (queries per second).
        prompt_tokens: Input prompt length in tokens.
        kv_hit_rate: Prefix/KV cache hit fraction in [0.0, 1.0].
        mode: Serving topology, either 'colocated' or 'disaggregated_xpyd'.
        batch_size: Concurrent decode batch size.
        tp_size: Tensor-parallel GPU count (>= 1).
    """
    if mode not in {"colocated", "disaggregated_xpyd"}:
        raise ValueError(f"Unsupported mode: {mode!r}. Expected 'colocated' or 'disaggregated_xpyd'.")
    if qps <= 0:
        raise ValueError("qps must be > 0.")
    if prompt_tokens < 1:
        raise ValueError("prompt_tokens must be >= 1.")
    if not (0.0 <= kv_hit_rate <= 1.0):
        raise ValueError("kv_hit_rate must be in [0.0, 1.0].")
    if batch_size < 1:
        raise ValueError("batch_size must be >= 1.")
    if tp_size < 1:
        raise ValueError("tp_size must be >= 1.")

    effective_prompt_tokens = max(1.0, prompt_tokens * (1.0 - kv_hit_rate))
    weight_bytes_per_gpu = LLM_WEIGHT_BYTES / tp_size
    kv_bytes_per_token_per_gpu = LLM_KV_BYTES_PER_TOKEN / tp_size

    # Prefill arithmetic intensity (FLOPs / HBM byte)
    prefill_flops_per_gpu = 2.0 * (LLM_PARAMS / tp_size) * effective_prompt_tokens
    prefill_bytes_per_gpu = weight_bytes_per_gpu + effective_prompt_tokens * kv_bytes_per_token_per_gpu
    prefill_ai = prefill_flops_per_gpu / prefill_bytes_per_gpu

    # Decode arithmetic intensity (FLOPs / HBM byte) for 1 output token across batch_size
    decode_flops_per_gpu = 2.0 * (LLM_PARAMS / tp_size) * batch_size
    decode_bytes_per_gpu = weight_bytes_per_gpu + batch_size * prompt_tokens * kv_bytes_per_token_per_gpu
    decode_ai = decode_flops_per_gpu / decode_bytes_per_gpu

    ridge = H100_RIDGE_POINT_FLOPS_PER_BYTE
    prefill_regime = "compute_bound" if prefill_ai >= ridge else "memory_bandwidth_bound"
    decode_regime = "compute_bound" if decode_ai >= ridge else "memory_bandwidth_bound"
    bottleneck_regime = decode_regime

    # PagedAttention (16-token blocks) vs contiguous max-length reservation
    max_reserved_tokens = max(4096.0, prompt_tokens * 2.5)
    contiguous_kv_waste_pct = min(82.0, max(38.0, (1.0 - prompt_tokens / max_reserved_tokens) * 100.0))
    paged_kv_waste_pct = min(12.0, (8.0 / max(16.0, float(prompt_tokens))) * 100.0 + 1.2)
    kv_waste_reduction_pct = contiguous_kv_waste_pct - paged_kv_waste_pct

    # Roofline-bounded execution times with TP all-reduce overhead
    tp_comm_factor = 1.0 + 0.06 * math.log2(tp_size)
    peak_compute_ops = H100_FP16_TFLOPS * 1e12
    peak_mem_bytes_s = H100_HBM3_TB_S * 1e12

    prefill_achievable_ops = min(peak_compute_ops, prefill_ai * peak_mem_bytes_s) * 0.55
    base_prefill_ms = (prefill_flops_per_gpu / prefill_achievable_ops) * 1000.0 * tp_comm_factor

    decode_achievable_ops = min(peak_compute_ops, decode_ai * peak_mem_bytes_s) * 0.72
    base_decode_ms = (decode_flops_per_gpu / decode_achievable_ops) * 1000.0 * tp_comm_factor

    if mode == "colocated":
        utilization = min(0.97, (qps * (base_prefill_ms / 1000.0)) / max(1.0, tp_size * 0.85))
        queue_delay_ms = (utilization / max(0.05, 1.0 - utilization)) * base_prefill_ms * 0.35
        ttft_p99_ms = base_prefill_ms * 1.15 + queue_delay_ms
        # Prefill chunks interrupt decode iterations in colocated engines
        prefill_interference_ms = (qps * effective_prompt_tokens / (12_000.0 * tp_size)) * 14.0
        tpot_p99_ms = base_decode_ms * (1.0 + 0.008 * batch_size) + prefill_interference_ms
        kv_transfer_ms = 0.0
        effective_gpu_pool = float(tp_size)
    else:
        # Disaggregated xPyD: isolated prefill/decode pools plus RDMA KV handoff
        kv_gb = (prompt_tokens * LLM_KV_BYTES_PER_TOKEN) / 1e9
        kv_transfer_ms = (kv_gb / 44.0) * 1000.0 + 4.5  # 400GbE ~44 GB/s goodput + handshake
        utilization = min(0.95, (qps * (base_prefill_ms / 1000.0)) / max(1.0, tp_size * 1.15))
        queue_delay_ms = (utilization / max(0.08, 1.0 - utilization)) * base_prefill_ms * 0.22
        ttft_p99_ms = base_prefill_ms * 1.05 + queue_delay_ms + kv_transfer_ms
        tpot_p99_ms = base_decode_ms * (1.0 + 0.006 * batch_size)
        effective_gpu_pool = float(tp_size) * 1.25

    # SLO goodput % (targets: TTFT <= 400ms, TPOT <= 35ms)
    ttft_target_ms = 400.0
    tpot_target_ms = 35.0
    worst_slo_ratio = max(ttft_p99_ms / ttft_target_ms, tpot_p99_ms / tpot_target_ms)
    if worst_slo_ratio <= 0.85:
        slo_goodput_pct = 99.5
    else:
        slo_goodput_pct = max(5.0, min(99.5, 99.5 * math.exp(-2.4 * (worst_slo_ratio - 0.85))))

    avg_output_tokens = 256.0
    good_tokens_per_sec = max(1.0, qps * (prompt_tokens + avg_output_tokens) * (slo_goodput_pct / 100.0))
    cost_per_sec_usd = (effective_gpu_pool * H100_HOURLY_USD) / 3600.0
    cost_per_million_good_tokens_usd = (cost_per_sec_usd / good_tokens_per_sec) * 1e6

    return {
        "plane": "llm",
        "reference_hardware": "H100-class (989 TFLOPS FP16, 3.35 TB/s HBM3)",
        "ridge_point_flops_per_byte": round(ridge, 2),
        "prefill_arithmetic_intensity": round(prefill_ai, 2),
        "decode_arithmetic_intensity": round(decode_ai, 2),
        "prefill_regime": prefill_regime,
        "decode_regime": decode_regime,
        "bottleneck_regime": bottleneck_regime,
        "contiguous_kv_waste_pct": round(contiguous_kv_waste_pct, 2),
        "paged_kv_waste_pct": round(paged_kv_waste_pct, 2),
        "kv_waste_reduction_pct": round(kv_waste_reduction_pct, 2),
        "kv_transfer_ms": round(kv_transfer_ms, 2),
        "ttft_p99_ms": round(ttft_p99_ms, 2),
        "tpot_p99_ms": round(tpot_p99_ms, 2),
        "slo_targets_ms": {"ttft_p99_ms": ttft_target_ms, "tpot_p99_ms": tpot_target_ms},
        "slo_goodput_pct": round(slo_goodput_pct, 2),
        "cost_per_million_good_tokens_usd": round(cost_per_million_good_tokens_usd, 4),
        "disproof_condition": (
            "Disproved if H100 profiler counters show decode arithmetic intensity below 295 FLOPs/byte "
            "yet TPOT scales with Tensor Core clock rather than HBM3 bandwidth, or if disaggregated xPyD "
            "still breaches the 35 ms TPOT SLO under zero prefill traffic."
        ),
        **EPISTEMIC_METADATA,
    }


def simulate_slm_serving(
    slm_share_pct: float,
    qps: float,
    quant_bits: int,
    eagle_alpha: float,
    device_tier: str,
) -> dict[str, Any]:
    """Simulate RouteLLM cascade economics, EAGLE-3 speculative decoding, and VRAM fit.

    Args:
        slm_share_pct: Percentage of traffic routed to the 7B SLM (0 to 100).
        qps: Request rate (queries per second).
        quant_bits: Weight quantization precision in {4, 8, 16}.
        eagle_alpha: EAGLE-3 per-token acceptance probability in [0.0, 1.0).
        device_tier: Hardware tier in {'phone_8gb', 'laptop_16gb', 'gpu_24gb', 'h100_80gb'}.
    """
    if not (0.0 <= slm_share_pct <= 100.0):
        raise ValueError("slm_share_pct must be in [0.0, 100.0].")
    if qps <= 0:
        raise ValueError("qps must be > 0.")
    if quant_bits not in {4, 8, 16}:
        raise ValueError(f"Unsupported quant_bits: {quant_bits}. Expected 4, 8, or 16.")
    if not (0.0 <= eagle_alpha < 1.0):
        raise ValueError("eagle_alpha must be in [0.0, 1.0).")
    if device_tier not in DEVICE_VRAM_CAPS_GB:
        raise ValueError(f"Unsupported device_tier: {device_tier!r}.")

    frontier_cost_per_m_usd = 12.00
    slm_cost_table = {4: 0.25, 8: 0.42, 16: 0.78}
    slm_base_quality_table = {4: 85.2, 8: 86.8, 16: 87.5}
    quant_label_table = {4: "AWQ/INT4", 8: "FP8/INT8", 16: "FP16"}

    slm_cost_per_m = slm_cost_table[quant_bits]
    slm_frac = slm_share_pct / 100.0
    router_overhead_per_m = 0.08 if 0.0 < slm_frac < 1.0 else 0.0

    blended_cost_per_m_usd = (
        slm_frac * slm_cost_per_m
        + (1.0 - slm_frac) * frontier_cost_per_m_usd
        + router_overhead_per_m
    )
    cost_savings_vs_frontier_pct = (
        (frontier_cost_per_m_usd - blended_cost_per_m_usd) / frontier_cost_per_m_usd
    ) * 100.0

    # Blended quality score (0-100): routing easy queries first preserves quality until hard spillover
    frontier_quality = 95.0
    slm_base_quality = slm_base_quality_table[quant_bits]
    hard_spillover_penalty = (max(0.0, slm_frac - 0.65) ** 2) * 28.0
    blended_quality_score = max(
        0.0,
        min(
            100.0,
            frontier_quality - slm_frac * (frontier_quality - slm_base_quality) * 0.55 - hard_spillover_penalty,
        ),
    )

    # EAGLE-3 speculative decoding with draft horizon K = 4
    draft_k = 4
    expected_accepted_tokens = (1.0 - (eagle_alpha ** (draft_k + 1))) / (1.0 - eagle_alpha)
    draft_overhead_factor = 1.0 + draft_k * 0.06
    effective_decode_speedup_x = expected_accepted_tokens / draft_overhead_factor

    # 7B SLM weights + KV cache VRAM footprint vs device tier cap
    weights_vram_gb = 7.0 * (quant_bits / 8.0) + 0.45
    active_seqs = max(1, min(64, math.ceil(qps * 0.5)))
    kv_precision_scale = {4: 0.5, 8: 0.75, 16: 1.0}[quant_bits]
    kv_cache_vram_gb = active_seqs * 0.125 * kv_precision_scale
    total_vram_gb = weights_vram_gb + kv_cache_vram_gb
    device_vram_cap_gb = DEVICE_VRAM_CAPS_GB[device_tier]
    fits_device = total_vram_gb <= device_vram_cap_gb

    # Dedicated GPU vs serverless API breakeven QPS (512 tokens/request)
    dedicated_hourly_usd = DEVICE_HOURLY_USD[device_tier]
    serverless_slm_per_m_usd = slm_cost_per_m * 2.2
    tokens_per_req = 512.0
    breakeven_qps = (dedicated_hourly_usd / 3600.0) / ((tokens_per_req / 1e6) * serverless_slm_per_m_usd)
    deployment_recommendation = "dedicated_gpu" if qps >= breakeven_qps else "serverless_api"

    return {
        "plane": "slm",
        "quant_format": quant_label_table[quant_bits],
        "frontier_only_cost_per_m_usd": frontier_cost_per_m_usd,
        "blended_cost_per_m_usd": round(blended_cost_per_m_usd, 4),
        "cost_savings_vs_frontier_pct": round(cost_savings_vs_frontier_pct, 2),
        "blended_quality_score": round(blended_quality_score, 2),
        "eagle_draft_steps_k": draft_k,
        "eagle_expected_accepted_tokens": round(expected_accepted_tokens, 4),
        "eagle_effective_speedup_x": round(effective_decode_speedup_x, 3),
        "weights_vram_gb": round(weights_vram_gb, 2),
        "kv_cache_vram_gb": round(kv_cache_vram_gb, 2),
        "total_vram_gb": round(total_vram_gb, 2),
        "device_tier": device_tier,
        "device_vram_cap_gb": device_vram_cap_gb,
        "fits_device": fits_device,
        "dedicated_breakeven_qps": round(breakeven_qps, 2),
        "deployment_recommendation": deployment_recommendation,
        "disproof_condition": (
            "Disproved if out-of-distribution prompt drift pushes RouteLLM misrouting above 25% so "
            "blended quality falls below the standalone SLM baseline, or if EAGLE-3 draft-and-verify "
            "overhead reduces effective decode throughput below 1.0x."
        ),
        **EPISTEMIC_METADATA,
    }


def simulate_ai_fabric(
    link_gbps: float,
    buffer_bdp: float,
    rtt_ms: float,
    kv_gb: float,
    cheater_beta: float,
    rpki_enabled: bool,
) -> dict[str, Any]:
    """Simulate RoCEv2 KV transfer crossover, bufferbloat vs L4S, AIMD fairness, and RPKI ROV.

    Args:
        link_gbps: Fabric link speed in Gbps.
        buffer_bdp: Switch buffer depth in multiples of Bandwidth-Delay Product (BDP).
        rtt_ms: Base fabric round-trip time in milliseconds.
        kv_gb: KV cache payload size to transfer in gigabytes.
        cheater_beta: Multiplicative decrease factor of an aggressive flow in [0.1, 0.99].
        rpki_enabled: Whether RPKI Route Origin Validation (ROV) is enforced.
    """
    if link_gbps <= 0:
        raise ValueError("link_gbps must be > 0.")
    if buffer_bdp < 0.1:
        raise ValueError("buffer_bdp must be >= 0.1.")
    if rtt_ms <= 0:
        raise ValueError("rtt_ms must be > 0.")
    if kv_gb <= 0:
        raise ValueError("kv_gb must be > 0.")
    if not (0.1 <= cheater_beta <= 0.99):
        raise ValueError("cheater_beta must be in [0.1, 0.99].")

    # RoCEv2/RDMA KV transfer time vs local H100 prefill recompute (~125 ms per GB of KV)
    effective_rdma_gb_s = (link_gbps * 0.88) / 8.0
    kv_transfer_ms = (kv_gb / effective_rdma_gb_s) * 1000.0 + rtt_ms
    local_recompute_ms = kv_gb * 125.0
    crossover_verdict = "transfer_wins" if kv_transfer_ms < local_recompute_ms else "recompute_wins"
    transfer_speedup_x = local_recompute_ms / max(0.01, kv_transfer_ms)

    # Bufferbloat standing queue delay vs L4S/DualPI2 AQM target delay
    bufferbloat_queue_delay_ms = buffer_bdp * rtt_ms
    l4s_aqm_target_delay_ms = max(0.05, min(2.0, 0.08 * rtt_ms))
    queue_delay_reduction_x = bufferbloat_queue_delay_ms / l4s_aqm_target_delay_ms

    # AIMD (honest beta=0.5) vs aggressive flow (cheater_beta) Jain fairness index
    honest_beta = 0.5
    honest_weight = 1.0 / (1.0 - honest_beta)
    cheater_weight = 1.0 / max(0.01, 1.0 - cheater_beta)
    total_weight = honest_weight + cheater_weight
    honest_share = honest_weight / total_weight
    cheater_share = cheater_weight / total_weight
    jain_fairness_index = ((honest_share + cheater_share) ** 2) / (
        2.0 * (honest_share**2 + cheater_share**2)
    )

    # RPKI Route Origin Validation hijack drop rate
    rpki_hijack_drop_rate_pct = 100.0 if rpki_enabled else 0.0

    return {
        "plane": "fabric",
        "effective_rdma_gb_s": round(effective_rdma_gb_s, 3),
        "kv_transfer_ms": round(kv_transfer_ms, 2),
        "local_recompute_ms": round(local_recompute_ms, 2),
        "crossover_verdict": crossover_verdict,
        "transfer_speedup_x": round(transfer_speedup_x, 3),
        "bufferbloat_queue_delay_ms": round(bufferbloat_queue_delay_ms, 3),
        "l4s_aqm_target_delay_ms": round(l4s_aqm_target_delay_ms, 3),
        "queue_delay_reduction_x": round(queue_delay_reduction_x, 2),
        "honest_aimd_share_pct": round(honest_share * 100.0, 2),
        "cheater_flow_share_pct": round(cheater_share * 100.0, 2),
        "jain_fairness_index": round(jain_fairness_index, 4),
        "rpki_enabled": rpki_enabled,
        "rpki_hijack_drop_rate_pct": rpki_hijack_drop_rate_pct,
        "disproof_condition": (
            "Disproved if RoCEv2 PFC pause storms or incast collapse effective link goodput below 20% "
            "of line rate so KV transfer loses to local recompute on 400GbE links, or if an adversary "
            "uses valid-origin AS-path manipulation that bypasses RPKI ROV."
        ),
        **EPISTEMIC_METADATA,
    }
