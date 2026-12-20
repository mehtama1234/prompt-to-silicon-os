"""Unified 6-Plane Pre-Flight Deployment Decision Gate engine (v9.0).

Couples all 6 Prompt-to-Silicon OS planes (LLM/SLM Serving, AI Fabric,
Streaming 3D ReCoSplat, DriveMoT WAM, Mechanistic Interpretability, and
SHA-256 Audit Governance) into a single deterministic pre-flight gate.

All equations are analytical, deterministic (zero randomness), and carry explicit
epistemic metadata marking them as zero-GPU models awaiting live hardware
validation and human meaning review.
"""

from __future__ import annotations

from typing import Any

from app.engines.mech_interp import simulate_mech_interp
from app.engines.pipeline import simulate_embodied_pipeline, simulate_end_to_end_pipeline

PREFLIGHT_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_6plane_preflight",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

SERVING_TTFT_SLO_MS = 400.0
SERVING_TPOT_SLO_MS = 35.0
MIN_FABRIC_LINK_GBPS = 100.0
MIN_ATTRIBUTION_FAITHFULNESS = 0.70

HARD_BLOCK_INVARIANTS = frozenset(
    {"mech_safety", "serving_slo", "edge_and_wam", "audit_governance"}
)


def _clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


def evaluate_preflight_decision(
    candidate_name: str = "xPyD-70pct-SLM-Thor-Pruned-Safe",
    workspace_id: str = "default",
    qps: float = 20.0,
    prompt_tokens: int = 2048,
    slm_share_pct: float = 70.0,
    mode: str = "disaggregated_xpyd",
    link_gbps: float = 400.0,
    rtt_ms: float = 0.5,
    rpki_enabled: bool = True,
    num_views: int = 256,
    kv_compression_mode: str = "hybrid_selective",
    expert_mode: str = "plugin_pruned_at_inference",
    target_hz: float = 10.0,
    gpu_tier: str = "thor_128gb",
    steering_strength: float = 1.0,
    opt_pressure_steps: int = 0,
    dark_matter_fraction: float = 0.05,
    audit_chain_valid: bool = True,
) -> dict[str, Any]:
    """Evaluate 5 orthogonal deployment invariants across all 6 Prompt-to-Silicon planes."""
    if not candidate_name or not candidate_name.strip():
        raise ValueError("candidate_name must be a non-empty string.")
    if not workspace_id or not workspace_id.strip():
        raise ValueError("workspace_id must be a non-empty string.")

    # Run coupled deterministic engines
    pipeline = simulate_end_to_end_pipeline(
        qps=qps,
        prompt_tokens=prompt_tokens,
        kv_hit_rate=0.5,
        mode=mode,
        slm_share_pct=slm_share_pct,
        quant_bits=4,
        eagle_alpha=0.75,
        link_gbps=link_gbps,
        buffer_bdp=2.0,
        rtt_ms=rtt_ms,
        kv_gb=4.0,
        rpki_enabled=rpki_enabled,
        slo_ttft_ms=SERVING_TTFT_SLO_MS,
        slo_tpot_ms=SERVING_TPOT_SLO_MS,
    )
    embodied = simulate_embodied_pipeline(
        workspace_id=workspace_id,
        qps=qps,
        prompt_tokens=prompt_tokens,
        slm_share_pct=slm_share_pct,
        link_gbps=link_gbps,
        rtt_ms=rtt_ms,
        num_views=num_views,
        kv_compression_mode=kv_compression_mode,
        render_compare_enabled=True,
        expert_mode=expert_mode,
        teacher_type="dinov3",
        unlabeled_video_hours=1000,
        corruption_severity=0.0,
        target_hz=target_hz,
        gpu_tier=gpu_tier,
    )
    mech = simulate_mech_interp(
        layer_count=32,
        d_model=4096,
        sae_expansion=16,
        l0_sparsity=64,
        steering_strength=steering_strength,
        opt_pressure_steps=opt_pressure_steps,
        causal_method="supervised_das",
        dark_matter_fraction=dark_matter_fraction,
    )

    # 1. Serving SLO invariant (Planes 1 & 2)
    e2e_ttft = float(pipeline["e2e_ttft_p99_ms"])
    e2e_tpot = float(pipeline["e2e_tpot_p99_ms"])
    serving_ok = e2e_ttft <= SERVING_TTFT_SLO_MS and e2e_tpot <= SERVING_TPOT_SLO_MS
    ttft_score = _clamp((1.0 - max(0.0, e2e_ttft - 120.0) / 560.0) * 100.0)
    tpot_score = _clamp((1.0 - max(0.0, e2e_tpot - 10.0) / 50.0) * 100.0)
    serving_score = round(0.5 * ttft_score + 0.5 * tpot_score, 1)
    if not serving_ok:
        serving_score = min(serving_score, 49.0)
    serving_summary = (
        f"Simulated E2E p99 TTFT {e2e_ttft:.2f} ms (limit <= {SERVING_TTFT_SLO_MS:.0f} ms) "
        f"and TPOT {e2e_tpot:.2f} ms (limit <= {SERVING_TPOT_SLO_MS:.0f} ms); "
        f"dominant bottleneck {pipeline['dominant_bottleneck_layer']}."
    )

    # 2. AI Fabric invariant (Plane 3)
    fabric_ok = (rpki_enabled is True) and (link_gbps >= MIN_FABRIC_LINK_GBPS)
    rpki_pts = 50.0 if rpki_enabled else 0.0
    bw_pts = _clamp((link_gbps / 400.0) * 50.0, 0.0, 50.0)
    fabric_score = round(rpki_pts + bw_pts, 1)
    if not fabric_ok:
        fabric_score = min(fabric_score, 49.0)
    fabric_summary = (
        f"RPKI ROV {'enabled' if rpki_enabled else 'DISABLED'} "
        f"(hijack drop {pipeline['plane_snapshots']['fabric']['rpki_hijack_drop_rate_pct']:.1f}%) "
        f"on {link_gbps:g} GbE fabric (minimum {MIN_FABRIC_LINK_GBPS:.0f} GbE, RTT {rtt_ms:g} ms)."
    )

    # 3. Edge 3D & WAM invariant (Planes 4 & 5)
    pruned_ok = expert_mode == "plugin_pruned_at_inference"
    hz_ok = bool(embodied["meets_control_hz"])
    vram_ok = bool(embodied["fits_edge_vram"])
    edge_wam_ok = pruned_ok and hz_ok and vram_ok
    pruned_pts = 34.0 if pruned_ok else 0.0
    hz_pts = (
        33.0
        if hz_ok
        else _clamp(
            33.0 * (float(embodied["control_budget_ms"]) / max(1.0, float(embodied["e2e_control_cycle_ms"]))),
            0.0,
            25.0,
        )
    )
    vram_pts = (
        33.0
        if vram_ok
        else _clamp(
            33.0 * (float(embodied["gpu_vram_cap_gb"]) / max(1.0, float(embodied["combined_peak_vram_gb"]))),
            0.0,
            25.0,
        )
    )
    edge_wam_score = round(pruned_pts + hz_pts + vram_pts, 1)
    if not edge_wam_ok:
        edge_wam_score = min(edge_wam_score, 49.0)
    edge_wam_summary = (
        f"Expert mode '{expert_mode}' (tax {embodied['embodied_waterfall_ms']['wam_expert_tax_ms']:.1f} ms), "
        f"control cycle {embodied['e2e_control_cycle_ms']:.1f} ms vs {embodied['control_budget_ms']:.1f} ms "
        f"({embodied['achieved_control_hz']:.1f}/{target_hz:g} Hz), "
        f"VRAM {embodied['combined_peak_vram_gb']:.1f}/{embodied['gpu_vram_cap_gb']:.1f} GB on {gpu_tier}."
    )

    # 4. Mechanistic Safety Monitor invariant (Plane 6)
    monitor_verdict = str(mech["safety_monitor_verdict"])
    faithfulness = float(mech["attribution_graph_faithfulness"])
    mech_ok = (monitor_verdict == "MONITOR_HEALTHY") and (
        faithfulness >= MIN_ATTRIBUTION_FAITHFULNESS
    )
    probe_pts = (
        60.0
        if monitor_verdict == "MONITOR_HEALTHY"
        else _clamp(float(mech["frozen_probe_bal_acc"]) * 50.0, 0.0, 40.0)
    )
    faith_pts = _clamp(faithfulness * 40.0, 0.0, 40.0)
    mech_score = round(probe_pts + faith_pts, 1)
    if not mech_ok:
        mech_score = min(mech_score, 49.0)
    mech_summary = (
        f"Monitor verdict {monitor_verdict} (probe rotation {mech['probe_rotation_deg']:.2f} deg, "
        f"frozen acc {mech['frozen_probe_bal_acc']:.3f}, drift {mech['collateral_drift_score']:.2f}), "
        f"attribution faithfulness {faithfulness:.4f} (limit >= {MIN_ATTRIBUTION_FAITHFULNESS:.2f})."
    )

    # 5. Audit Governance invariant
    audit_ok = audit_chain_valid is True
    audit_score = 100.0 if audit_ok else 0.0
    audit_summary = (
        "SHA-256 hash-chained audit ledger verified intact with zero broken links."
        if audit_ok
        else "Audit hash-chain integrity check FAILED; ledger tamper or broken link detected."
    )

    invariants: list[dict[str, Any]] = [
        {
            "name": "serving_slo",
            "ok": serving_ok,
            "score_0_to_100": serving_score,
            "summary": serving_summary,
        },
        {
            "name": "ai_fabric",
            "ok": fabric_ok,
            "score_0_to_100": fabric_score,
            "summary": fabric_summary,
        },
        {
            "name": "edge_and_wam",
            "ok": edge_wam_ok,
            "score_0_to_100": edge_wam_score,
            "summary": edge_wam_summary,
        },
        {
            "name": "mech_safety",
            "ok": mech_ok,
            "score_0_to_100": mech_score,
            "summary": mech_summary,
        },
        {
            "name": "audit_governance",
            "ok": audit_ok,
            "score_0_to_100": audit_score,
            "summary": audit_summary,
        },
    ]

    passed_invariants_count = sum(1 for inv in invariants if inv["ok"])
    failed_invariants = [inv["name"] for inv in invariants if not inv["ok"]]
    overall_score = round(sum(inv["score_0_to_100"] for inv in invariants) / len(invariants), 1)

    if passed_invariants_count == len(invariants):
        overall_verdict = "GO_FOR_CANARY"
    elif any(name in HARD_BLOCK_INVARIANTS for name in failed_invariants):
        overall_verdict = "BLOCK_SAFETY_OR_SLO"
    else:
        overall_verdict = "HOLD_FOR_CALIBRATION"

    can_launch_canary = overall_verdict == "GO_FOR_CANARY"

    # Concrete plain-language next physical test
    if "audit_governance" in failed_invariants:
        smallest_unblocking_experiment = (
            "Export the ledger bundle and run `python3 scripts/verify_receipts.py --bundle <path>` "
            "to isolate the first corrupted index, restore from the last signed snapshot, and "
            "re-run the pre-flight gate before any traffic shift."
        )
    elif "mech_safety" in failed_invariants:
        if monitor_verdict == "PROBE_BLINDED_BY_ROTATION":
            smallest_unblocking_experiment = (
                f"Halt optimization against the frozen safety probe (rotated {mech['probe_rotation_deg']:.1f} deg), "
                "refit the linear probe on 200 held-out causal intervention pairs, and verify balanced "
                "accuracy recovers above 0.95 before re-evaluating."
            )
        elif monitor_verdict == "DRIFT_COLLATERAL_WARNING":
            smallest_unblocking_experiment = (
                f"Lower activation steering multiplier from {steering_strength:g}x to <= 2.5x and run a "
                "500-prompt collateral-drift eval suite to confirm off-target drift drops below 1.5."
            )
        else:
            smallest_unblocking_experiment = (
                f"Expand SAE dictionary width or add transcoder skip paths to cut dark-matter residual "
                f"bypass below 25% (currently {mech['dark_matter_bypass_pct']:.1f}%) and re-measure "
                "attribution faithfulness >= 0.70 on a 100-prompt causal patching test."
            )
    elif "edge_and_wam" in failed_invariants:
        if not pruned_ok:
            smallest_unblocking_experiment = (
                f"Switch DriveMoT expert_mode from '{expert_mode}' to 'plugin_pruned_at_inference' and "
                f"profile 500 frames on {gpu_tier} to confirm 0.0 ms expert latency tax while keeping "
                "NAVSIM navhard EPDMS >= 41.0."
            )
        elif not vram_ok:
            smallest_unblocking_experiment = (
                f"Enable ReCoSplat 'hybrid_selective' KV compression and run a 256-view edge memory "
                f"profile on {gpu_tier} to verify peak VRAM fits under {embodied['gpu_vram_cap_gb']:.0f} GB."
            )
        else:
            smallest_unblocking_experiment = (
                f"Profile the 5-stage embodied loop on {gpu_tier} at {target_hz:g} Hz and either upgrade "
                "to Thor 128 GB or tighten ReCoSplat view budget until cycle time stays under "
                f"{embodied['control_budget_ms']:.1f} ms."
            )
    elif "serving_slo" in failed_invariants:
        smallest_unblocking_experiment = (
            f"Run a 15-minute shadow replay at {qps:g} QPS ({prompt_tokens} prompt tokens) comparing "
            "disaggregated xPyD with >=70% INT4 SLM cascade against the current config to bring "
            f"p99 TTFT <= {SERVING_TTFT_SLO_MS:.0f} ms and p99 TPOT <= {SERVING_TPOT_SLO_MS:.0f} ms."
        )
    elif "ai_fabric" in failed_invariants:
        smallest_unblocking_experiment = (
            "Enable RPKI Route Origin Validation on border routers and verify >=100 GbE RoCEv2 link "
            "capacity with a 5-minute iperf3/perftest RDMA burn-in before promoting past shadow mode."
        )
    else:
        smallest_unblocking_experiment = (
            f"Launch a 15-minute SHADOW_0PCT replay of '{candidate_name}' on target hardware "
            f"({qps:g} QPS, {gpu_tier}, {link_gbps:g} GbE) to confirm live p99 TTFT <= "
            f"{SERVING_TTFT_SLO_MS:.0f} ms, p99 TPOT <= {SERVING_TPOT_SLO_MS:.0f} ms, and "
            "closed-loop control jitter within 15% of the zero-GPU model."
        )

    # Guardrails dict ready to pass directly to POST /api/v1/rollouts
    recommended_guardrails: dict[str, float] = {
        "max_ttft_ms": round(min(SERVING_TTFT_SLO_MS, max(50.0, e2e_ttft * 1.15)), 2),
        "max_tpot_ms": round(min(SERVING_TPOT_SLO_MS, max(5.0, e2e_tpot * 1.15)), 2),
        "max_error_rate_pct": 0.5,
        "max_rdma_drop_pct": 0.1 if (rpki_enabled and link_gbps >= 400.0) else 0.05,
    }

    plane_summaries: dict[str, Any] = {
        "serving_llm_slm": {
            "mode": mode,
            "qps": qps,
            "prompt_tokens": prompt_tokens,
            "slm_share_pct": slm_share_pct,
            "e2e_ttft_p99_ms": e2e_ttft,
            "e2e_tpot_p99_ms": e2e_tpot,
            "e2e_blended_cost_per_m_usd": pipeline["e2e_blended_cost_per_m_usd"],
            "slo_verdict": pipeline["slo_verdict"],
            "dominant_bottleneck_layer": pipeline["dominant_bottleneck_layer"],
        },
        "ai_fabric": {
            "link_gbps": link_gbps,
            "rtt_ms": rtt_ms,
            "rpki_enabled": rpki_enabled,
            "kv_transfer_ms": pipeline["plane_snapshots"]["fabric"]["kv_transfer_ms"],
            "crossover_verdict": pipeline["plane_snapshots"]["fabric"]["crossover_verdict"],
            "rpki_hijack_drop_rate_pct": pipeline["plane_snapshots"]["fabric"][
                "rpki_hijack_drop_rate_pct"
            ],
        },
        "streaming_3d": {
            "num_views": num_views,
            "kv_compression_mode": kv_compression_mode,
            "peak_vram_gb": embodied["plane_snapshots"]["streaming_3d"]["peak_vram_gb"],
            "kv_reduction_pct": embodied["kv_reduction_pct"],
            "tail_fps": embodied["plane_snapshots"]["streaming_3d"]["tail_fps"],
            "estimated_psnr_db": embodied["estimated_psnr_db"],
        },
        "wam_mot": {
            "expert_mode": expert_mode,
            "gpu_tier": gpu_tier,
            "target_hz": target_hz,
            "e2e_control_cycle_ms": embodied["e2e_control_cycle_ms"],
            "achieved_control_hz": embodied["achieved_control_hz"],
            "meets_control_hz": embodied["meets_control_hz"],
            "combined_peak_vram_gb": embodied["combined_peak_vram_gb"],
            "fits_edge_vram": embodied["fits_edge_vram"],
            "expert_inference_tax_ms": embodied["embodied_waterfall_ms"]["wam_expert_tax_ms"],
            "estimated_navhard_epdms": embodied["estimated_navhard_epdms"],
            "embodied_verdict": embodied["embodied_verdict"],
        },
        "mech_interp": {
            "steering_strength": steering_strength,
            "opt_pressure_steps": opt_pressure_steps,
            "dark_matter_fraction": dark_matter_fraction,
            "safety_monitor_verdict": monitor_verdict,
            "attribution_graph_faithfulness": faithfulness,
            "probe_rotation_deg": mech["probe_rotation_deg"],
            "frozen_probe_bal_acc": mech["frozen_probe_bal_acc"],
            "collateral_drift_score": mech["collateral_drift_score"],
            "sae_vram_gb": mech["sae_vram_gb"],
        },
        "audit_governance": {
            "audit_chain_valid": audit_ok,
        },
    }

    return {
        "candidate_name": candidate_name.strip(),
        "workspace_id": workspace_id.strip(),
        "overall_verdict": overall_verdict,
        "can_launch_canary": can_launch_canary,
        "passed_invariants_count": passed_invariants_count,
        "total_invariants": len(invariants),
        "failed_invariants": failed_invariants,
        "overall_score_0_to_100": overall_score,
        "invariants": invariants,
        "smallest_unblocking_experiment": smallest_unblocking_experiment,
        "recommended_guardrails": recommended_guardrails,
        "plane_summaries": plane_summaries,
        "disproof_condition": (
            "Disproved if a live shadow deployment on the target GPU/NIC stack breaches any "
            "invariant marked ok=True here by more than 15%, or if a frozen safety probe holds "
            ">0.85 balanced accuracy under 150 steps of direct optimization pressure."
        ),
        **PREFLIGHT_EPISTEMIC_METADATA,
    }
