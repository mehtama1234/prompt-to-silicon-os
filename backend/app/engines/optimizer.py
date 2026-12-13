"""Counterfactual architecture diff optimizer and Pareto frontier sweep engine (v3.0)."""

from __future__ import annotations

from typing import Any

from app.engines.pipeline import simulate_end_to_end_pipeline

SECONDS_PER_YEAR = 31_536_000

OPTIMIZER_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_counterfactual",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

PARETO_MODES: tuple[str, ...] = ("colocated", "disaggregated_xpyd")
PARETO_SLM_SHARES: tuple[int, ...] = (0, 40, 75)
PARETO_QUANT_BITS: tuple[int, ...] = (4, 16)
PARETO_LINK_GBPS: tuple[int, ...] = (100, 400)


def _pct_change(delta: float, baseline_value: float) -> float:
    if baseline_value == 0.0:
        return 0.0
    return round((delta / baseline_value) * 100.0, 2)


def _slo_short(verdict: str) -> str:
    return "PASS" if verdict == "PASS_SIMULATED_SLO" else "BREACH"


def _format_candidate_label(
    mode: str,
    slm_share_pct: int,
    quant_bits: int,
    link_gbps: int,
) -> str:
    mode_tag = "xPyD" if mode == "disaggregated_xpyd" else "Colocated"
    quant_tag = f"INT{quant_bits}" if quant_bits <= 8 else f"FP{quant_bits}"
    return f"{mode_tag} · {slm_share_pct}% SLM · {quant_tag} · {link_gbps}GbE"


def _build_compare_experiment(baseline: dict[str, Any], candidate: dict[str, Any]) -> str:
    cand_mode = candidate.get("mode", "disaggregated_xpyd")
    cand_link = int(round(float(candidate.get("link_gbps", 400.0))))
    cand_quant = int(candidate.get("quant_bits", 4))
    cand_slm = float(candidate.get("slm_share_pct", 70.0))
    base_mode = baseline.get("mode", "colocated")
    return (
        f"Run a 15-minute shadow replay on a 2xH100 + {cand_link}GbE node pair comparing "
        f"{base_mode} against {cand_mode} (INT{cand_quant} if quantized / {cand_slm:.0f}% SLM share) "
        f"while measuring P99 TTFT, P99 TPOT, and GPU-seconds per 1M tokens."
    )


def compare_architectures(
    baseline: dict[str, Any],
    candidate: dict[str, Any],
) -> dict[str, Any]:
    """Run deterministic counterfactual A/B comparison between two full-stack configs."""
    baseline_result = simulate_end_to_end_pipeline(**baseline)
    candidate_result = simulate_end_to_end_pipeline(**candidate)

    base_ttft = float(baseline_result["e2e_ttft_p99_ms"])
    cand_ttft = float(candidate_result["e2e_ttft_p99_ms"])
    ttft_delta_ms = round(cand_ttft - base_ttft, 2)
    ttft_change_pct = _pct_change(ttft_delta_ms, base_ttft)

    base_tpot = float(baseline_result["e2e_tpot_p99_ms"])
    cand_tpot = float(candidate_result["e2e_tpot_p99_ms"])
    tpot_delta_ms = round(cand_tpot - base_tpot, 2)
    tpot_change_pct = _pct_change(tpot_delta_ms, base_tpot)

    base_cost = float(baseline_result["e2e_blended_cost_per_m_usd"])
    cand_cost = float(candidate_result["e2e_blended_cost_per_m_usd"])
    cost_delta_usd_per_m = round(cand_cost - base_cost, 4)
    cost_change_pct = _pct_change(cost_delta_usd_per_m, base_cost)

    cand_qps = float(candidate.get("qps", 20.0))
    cand_prompt_tokens = int(candidate.get("prompt_tokens", 2048))
    annualized_tokens_m = round((cand_qps * cand_prompt_tokens * SECONDS_PER_YEAR) / 1e6, 2)
    estimated_annual_cost_delta_usd = round(cost_delta_usd_per_m * annualized_tokens_m, 2)

    base_slo = _slo_short(str(baseline_result["slo_verdict"]))
    cand_slo = _slo_short(str(candidate_result["slo_verdict"]))
    slo_transition = f"{base_slo}_TO_{cand_slo}"

    if slo_transition == "BREACH_TO_PASS" and cost_delta_usd_per_m <= 0.0:
        winner_verdict = "CANDIDATE_DOMINATES"
    elif slo_transition == "PASS_TO_BREACH" and cost_delta_usd_per_m >= 0.0:
        winner_verdict = "BASELINE_PREFERABLE"
    elif (
        ttft_delta_ms <= 0.0
        and tpot_delta_ms <= 0.0
        and cost_delta_usd_per_m <= 0.0
        and (ttft_delta_ms < 0.0 or tpot_delta_ms < 0.0 or cost_delta_usd_per_m < 0.0)
    ):
        winner_verdict = "CANDIDATE_DOMINATES"
    elif ttft_delta_ms >= 0.0 and tpot_delta_ms >= 0.0 and cost_delta_usd_per_m >= 0.0:
        winner_verdict = "BASELINE_PREFERABLE"
    else:
        winner_verdict = "TRADEOFF_COST_VS_LATENCY"

    return {
        "ttft_delta_ms": ttft_delta_ms,
        "ttft_change_pct": ttft_change_pct,
        "tpot_delta_ms": tpot_delta_ms,
        "tpot_change_pct": tpot_change_pct,
        "cost_delta_usd_per_m": cost_delta_usd_per_m,
        "cost_change_pct": cost_change_pct,
        "annualized_tokens_m": annualized_tokens_m,
        "estimated_annual_cost_delta_usd": estimated_annual_cost_delta_usd,
        "annual_cost_extrapolation_mode": "simulated_constant_qps_extrapolation",
        "slo_transition": slo_transition,
        "winner_verdict": winner_verdict,
        "smallest_physical_experiment": _build_compare_experiment(baseline, candidate),
        "baseline_result": baseline_result,
        "candidate_result": candidate_result,
        **OPTIMIZER_EPISTEMIC_METADATA,
    }


def sweep_pareto_frontier(
    qps: float = 20.0,
    prompt_tokens: int = 2048,
    kv_hit_rate: float = 0.5,
    slo_ttft_ms: float = 400.0,
    slo_tpot_ms: float = 35.0,
) -> dict[str, Any]:
    """Sweep 24 representative architectures and extract the (cost, TTFT) Pareto frontier."""
    candidates: list[dict[str, Any]] = []
    for mode in PARETO_MODES:
        for slm_share_pct in PARETO_SLM_SHARES:
            for quant_bits in PARETO_QUANT_BITS:
                for link_gbps in PARETO_LINK_GBPS:
                    sim = simulate_end_to_end_pipeline(
                        qps=qps,
                        prompt_tokens=prompt_tokens,
                        kv_hit_rate=kv_hit_rate,
                        mode=mode,
                        slm_share_pct=float(slm_share_pct),
                        quant_bits=quant_bits,
                        link_gbps=float(link_gbps),
                        slo_ttft_ms=slo_ttft_ms,
                        slo_tpot_ms=slo_tpot_ms,
                    )
                    candidates.append(
                        {
                            "id": f"{mode}_slm{slm_share_pct}_q{quant_bits}_{link_gbps}gbe",
                            "label": _format_candidate_label(mode, slm_share_pct, quant_bits, link_gbps),
                            "config": {
                                "mode": mode,
                                "slm_share_pct": float(slm_share_pct),
                                "quant_bits": quant_bits,
                                "link_gbps": float(link_gbps),
                                "qps": qps,
                                "prompt_tokens": prompt_tokens,
                                "kv_hit_rate": kv_hit_rate,
                                "slo_ttft_ms": slo_ttft_ms,
                                "slo_tpot_ms": slo_tpot_ms,
                            },
                            "e2e_ttft_p99_ms": sim["e2e_ttft_p99_ms"],
                            "e2e_tpot_p99_ms": sim["e2e_tpot_p99_ms"],
                            "e2e_blended_cost_per_m_usd": sim["e2e_blended_cost_per_m_usd"],
                            "slo_verdict": sim["slo_verdict"],
                            "dominant_bottleneck_layer": sim["dominant_bottleneck_layer"],
                            "is_pareto_optimal": False,
                        }
                    )

    # Mark non-dominated points in (e2e_blended_cost_per_m_usd, e2e_ttft_p99_ms)
    for i, cand in enumerate(candidates):
        cost_i = cand["e2e_blended_cost_per_m_usd"]
        ttft_i = cand["e2e_ttft_p99_ms"]
        dominated = False
        for j, other in enumerate(candidates):
            if i == j:
                continue
            cost_j = other["e2e_blended_cost_per_m_usd"]
            ttft_j = other["e2e_ttft_p99_ms"]
            if cost_j <= cost_i and ttft_j <= ttft_i and (cost_j < cost_i or ttft_j < ttft_i):
                dominated = True
                break
        cand["is_pareto_optimal"] = not dominated

    candidates.sort(
        key=lambda c: (c["e2e_blended_cost_per_m_usd"], c["e2e_ttft_p99_ms"], c["id"])
    )
    pareto_frontier = [c for c in candidates if c["is_pareto_optimal"]]
    passing = [c for c in candidates if c["slo_verdict"] == "PASS_SIMULATED_SLO"]

    if passing:
        recommended_candidate = min(
            passing,
            key=lambda c: (c["e2e_blended_cost_per_m_usd"], c["e2e_ttft_p99_ms"], c["id"]),
        )
    else:
        recommended_candidate = min(
            candidates,
            key=lambda c: (c["e2e_ttft_p99_ms"], c["e2e_blended_cost_per_m_usd"], c["id"]),
        )

    rec_label = recommended_candidate["label"]
    smallest_physical_experiment = (
        f"Benchmark '{rec_label}' against a colocated 0% SLM FP16 baseline over a 15-minute "
        f"replay at {qps:g} QPS ({prompt_tokens} prompt tokens) on a 2xH100 pair to confirm "
        f"P99 TTFT <= {slo_ttft_ms:g} ms and P99 TPOT <= {slo_tpot_ms:g} ms."
    )

    return {
        "workload": {
            "qps": qps,
            "prompt_tokens": prompt_tokens,
            "kv_hit_rate": kv_hit_rate,
            "slo_ttft_ms": slo_ttft_ms,
            "slo_tpot_ms": slo_tpot_ms,
        },
        "total_candidates": len(candidates),
        "pareto_count": len(pareto_frontier),
        "passing_count": len(passing),
        "recommended_candidate": recommended_candidate,
        "candidates": candidates,
        "pareto_frontier": pareto_frontier,
        "smallest_physical_experiment": smallest_physical_experiment,
        **OPTIMIZER_EPISTEMIC_METADATA,
    }
