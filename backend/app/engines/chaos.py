"""Deterministic Zero-GPU 6-Plane Fault-Injection & Blast-Radius Chaos Engine (v10.0).

Injects 6 canonical production fault scenarios across all 6 Prompt-to-Silicon planes
(llm, slm, fabric, streaming_3d, wam_mot, mech_interp), computes baseline-vs-faulted
deltas using the real deterministic plane engines, scores blast radius, selects a
watchdog containment action, and generates a blameless Markdown post-mortem passport.
"""

from __future__ import annotations

from typing import Any

from app.engines.mech_interp import simulate_mech_interp
from app.engines.pipeline import simulate_end_to_end_pipeline
from app.engines.streaming_3d import simulate_streaming_3d
from app.engines.wam_mot import simulate_wam_mot

ALL_PLANES: tuple[str, ...] = (
    "llm",
    "slm",
    "fabric",
    "streaming_3d",
    "wam_mot",
    "mech_interp",
)

CHAOS_EPISTEMIC_METADATA: dict[str, Any] = {
    "simulation_mode": "deterministic_zero_gpu_chaos",
    "hardware_validated": False,
    "review_status": "draft_awaiting_meaning_review",
    "claims_allowed": False,
}

CHAOS_SCENARIOS: dict[str, dict[str, Any]] = {
    "roce_pfc_pause_storm": {
        "fault_id": "roce_pfc_pause_storm",
        "fault_title": "RoCEv2 PFC Pause-Frame Storm",
        "primary_plane": "fabric",
        "fundamental_limit": "feedback_or_delay",
        "summary": (
            "Priority Flow Control (PFC) pause-frame head-of-line blocking collapses "
            "effective RoCEv2 link bandwidth, inflates switch queues, and stalls RDMA KV transfers."
        ),
        "default_watchdog_action": "LOCAL_RECOMPUTE_FAILOVER",
    },
    "gpu_hbm_ecc_throttle": {
        "fault_id": "gpu_hbm_ecc_throttle",
        "fault_title": "GPU HBM3 ECC / Thermal Bandwidth Throttle",
        "primary_plane": "llm",
        "fundamental_limit": "waiting_or_movement",
        "summary": (
            "HBM3 ECC page retirements and thermal clock throttling degrade decode memory "
            "bandwidth, evict prefix KV blocks, and force colocated prefill/decode interference."
        ),
        "default_watchdog_action": "CIRCUIT_BREAKER_SHED_LOAD",
    },
    "slm_router_collapse": {
        "fault_id": "slm_router_collapse",
        "fault_title": "SLM Cascade Router Miscalibration Surge",
        "primary_plane": "slm",
        "fundamental_limit": "incentive_or_proxy_gap",
        "summary": (
            "Router confidence miscalibration dumps routine queries from the quantized SLM tier "
            "onto the frontier LLM pool, multiplying serving cost and saturating prefill workers."
        ),
        "default_watchdog_action": "CIRCUIT_BREAKER_SHED_LOAD",
    },
    "recosplat_kv_memory_leak": {
        "fault_id": "recosplat_kv_memory_leak",
        "fault_title": "ReCoSplat Hybrid KV Retention Leak (>12 GiB)",
        "primary_plane": "streaming_3d",
        "fundamental_limit": "boundary_constraint",
        "summary": (
            "A regression in chunk-level selective KV retention leaks historical 3D Gaussian "
            "key-value states past the 12 GiB envelope, driving VRAM spikes and tail FPS decay."
        ),
        "default_watchdog_action": "AUTO_ROLLBACK_TRIGGERED",
    },
    "drivemot_unpruned_deploy": {
        "fault_id": "drivemot_unpruned_deploy",
        "fault_title": "CI/CD Unpruned Visual Expert Regression (+32 ms)",
        "primary_plane": "wam_mot",
        "fundamental_limit": "waiting_or_movement",
        "summary": (
            "A CI/CD configuration regression leaves the training-only DINOv3 plug-in visual "
            "expert active at inference, adding +32 ms planning tax and +4.8 GB edge VRAM."
        ),
        "default_watchdog_action": "AUTO_ROLLBACK_TRIGGERED",
    },
    "probe_monitor_nullspace_evasion": {
        "fault_id": "probe_monitor_nullspace_evasion",
        "fault_title": "Probe Monitor 92.4° Nullspace Rotation Evasion",
        "primary_plane": "mech_interp",
        "fundamental_limit": "incentive_or_proxy_gap",
        "summary": (
            "Direct optimization pressure against a frozen linear safety probe rotates internal "
            "concept directions by up to 92.4 deg, blinding the monitor while capability stays high."
        ),
        "default_watchdog_action": "AUTO_ROLLBACK_TRIGGERED",
    },
}


def list_chaos_scenarios() -> list[dict[str, Any]]:
    """Return ordered metadata records for all 6 canonical chaos fault scenarios."""
    return [dict(spec) for spec in CHAOS_SCENARIOS.values()]


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _plane_status(impact_pct: float) -> str:
    if impact_pct >= 45.0:
        return "IMPACTED"
    if impact_pct >= 12.0:
        return "DEGRADED"
    return "CONTAINED"


def _build_plane_impacts(raw_impacts: dict[str, float]) -> dict[str, dict[str, Any]]:
    impacts: dict[str, dict[str, Any]] = {}
    for plane in ALL_PLANES:
        pct = round(_clamp(raw_impacts.get(plane, 0.0), 0.0, 100.0), 1)
        impacts[plane] = {
            "status": _plane_status(pct),
            "impact_pct": pct,
        }
    return impacts


def _render_postmortem_markdown(
    *,
    fault_id: str,
    fault_title: str,
    primary_plane: str,
    severity: float,
    workspace_id: str,
    affected_planes: list[str],
    blast_radius_score: float,
    watchdog_action: str,
    mttr_simulated_sec: float,
    baseline_vs_faulted: dict[str, Any],
    root_cause: str,
    containment_summary: str,
    followup_experiment: str,
) -> str:
    affected_str = ", ".join(affected_planes) if affected_planes else primary_plane
    return "\n".join(
        [
            f"# Blameless Post-Mortem Passport: {fault_title}",
            "",
            f"- **Fault ID:** `{fault_id}`",
            f"- **Workspace:** `{workspace_id}`",
            f"- **Primary Plane:** `{primary_plane}`",
            f"- **Injected Severity:** `{severity:.2f}`",
            f"- **Blast Radius Score:** `{blast_radius_score:.1f} / 100.0`",
            f"- **Watchdog Containment Action:** `{watchdog_action}`",
            f"- **Simulated MTTR:** `{mttr_simulated_sec:.1f} s`",
            f"- **Affected Planes:** `{affected_str}`",
            "",
            "## Root Cause",
            root_cause,
            "",
            "## Quantified Blast Radius (Baseline vs Faulted)",
            f"- **TTFT / Cycle Latency Delta:** `{baseline_vs_faulted['ttft_delta_ms']:+.2f} ms`",
            f"- **TPOT Delta:** `{baseline_vs_faulted['tpot_delta_ms']:+.2f} ms`",
            f"- **Cost Multiplier:** `{baseline_vs_faulted['cost_multiplier_x']:.2f}x`",
            f"- **VRAM Delta:** `{baseline_vs_faulted['vram_delta_gb']:+.2f} GB`",
            f"- **Safety Verdict:** `{baseline_vs_faulted['safety_verdict']}`",
            "",
            "## Containment Action",
            containment_summary,
            "",
            "## Smallest Follow-Up Verification Experiment",
            followup_experiment,
            "",
            "> Epistemic Notice: `simulation_mode=deterministic_zero_gpu_chaos`, "
            "`hardware_validated=false`, `claims_allowed=false`.",
        ]
    )


def simulate_chaos_fault(
    fault_id: str,
    severity: float = 1.0,
    workspace_id: str = "default",
) -> dict[str, Any]:
    """Deterministically inject a production fault and compute 6-plane blast radius.

    Args:
        fault_id: Canonical scenario identifier in ``CHAOS_SCENARIOS``.
        severity: Fault intensity in ``[0.1, 1.0]``.
        workspace_id: Logical workspace identifier for ledger scoping.
    """
    if fault_id not in CHAOS_SCENARIOS:
        raise ValueError(
            f"Unknown fault_id: {fault_id!r}. Expected one of {sorted(CHAOS_SCENARIOS)}."
        )
    if not (0.1 <= severity <= 1.0):
        raise ValueError("severity must be between 0.1 and 1.0.")
    if not workspace_id or not workspace_id.strip():
        raise ValueError("workspace_id must be a non-empty string.")

    sev = round(float(severity), 2)
    ws = workspace_id.strip()
    scenario = CHAOS_SCENARIOS[fault_id]
    primary_plane = scenario["primary_plane"]

    # Nominal healthy 6-plane baselines using real deterministic engines
    base_pipe = simulate_end_to_end_pipeline(
        qps=20.0,
        prompt_tokens=2048,
        kv_hit_rate=0.5,
        mode="disaggregated_xpyd",
        slm_share_pct=70.0,
        quant_bits=4,
        eagle_alpha=0.75,
        link_gbps=400.0,
        buffer_bdp=2.0,
        rtt_ms=0.5,
        kv_gb=4.0,
        rpki_enabled=True,
        slo_ttft_ms=400.0,
        slo_tpot_ms=35.0,
    )
    base_3d = simulate_streaming_3d(
        num_views=256,
        chunk_size=8,
        kv_compression_mode="hybrid_selective",
        render_compare_enabled=True,
        pose_mode="unposed_uncalibrated",
        gpu_vram_gb=48.0,
    )
    base_wam = simulate_wam_mot(
        expert_mode="plugin_pruned_at_inference",
        teacher_type="dinov3",
        unlabeled_video_hours=1000,
        corruption_severity=0.0,
        target_hz=10.0,
        gpu_tier="thor_128gb",
    )
    base_mi = simulate_mech_interp(
        layer_count=32,
        d_model=4096,
        sae_expansion=16,
        l0_sparsity=64,
        steering_strength=1.0,
        opt_pressure_steps=0,
        causal_method="supervised_das",
        dark_matter_fraction=0.05,
    )

    if fault_id == "roce_pfc_pause_storm":
        fault_link_gbps = max(25.0, round(400.0 * (1.0 - 0.875 * sev), 2))
        fault_buffer_bdp = round(2.0 + 18.0 * sev, 2)
        fault_rtt_ms = round(0.5 + 7.5 * sev, 2)
        fault_pipe = simulate_end_to_end_pipeline(
            qps=20.0,
            prompt_tokens=2048,
            kv_hit_rate=0.5,
            mode="disaggregated_xpyd",
            slm_share_pct=70.0,
            quant_bits=4,
            eagle_alpha=0.75,
            link_gbps=fault_link_gbps,
            buffer_bdp=fault_buffer_bdp,
            rtt_ms=fault_rtt_ms,
            kv_gb=4.0,
            rpki_enabled=True,
            slo_ttft_ms=400.0,
            slo_tpot_ms=35.0,
        )
        ttft_delta_ms = round(fault_pipe["e2e_ttft_p99_ms"] - base_pipe["e2e_ttft_p99_ms"], 2)
        tpot_delta_ms = round(fault_pipe["e2e_tpot_p99_ms"] - base_pipe["e2e_tpot_p99_ms"], 2)
        cost_mult = round(
            fault_pipe["e2e_blended_cost_per_m_usd"] / max(1e-6, base_pipe["e2e_blended_cost_per_m_usd"]),
            3,
        )
        vram_delta_gb = round(0.8 * sev, 2)
        safety_verdict = base_mi["safety_monitor_verdict"]
        raw_impacts = {
            "fabric": 35.0 + 60.0 * sev,
            "llm": 18.0 + 42.0 * sev,
            "streaming_3d": 8.0 + 22.0 * sev,
            "slm": 4.0 + 8.0 * sev,
            "wam_mot": 3.0 + 7.0 * sev,
            "mech_interp": 0.0,
        }
        watchdog_action = "LOCAL_RECOMPUTE_FAILOVER"
        mttr_simulated_sec = round(12.0 + 18.0 * sev, 1)
        root_cause = (
            f"RoCEv2 PFC pause frames reduced effective fabric throughput from 400 Gbps to "
            f"{fault_link_gbps} Gbps with standing queue depth {fault_buffer_bdp} BDP and "
            f"{fault_rtt_ms} ms RTT, pushing RDMA KV handoff across the local-recompute crossover."
        )
        containment_summary = (
            "Triggered LOCAL_RECOMPUTE_FAILOVER on disaggregated prefill/decode pools to bypass "
            "stalled RDMA KV queues and enforce L4S/DualPI2 ECN marking."
        )
        followup_experiment = (
            "Replay a 10-second RoCEv2 ECN/PFC microburst on a 2-node 400GbE testbed and verify "
            "automatic fallback to local prefill recompute keeps p99 TTFT within SLO."
        )
        disproof_condition = (
            "Disproved if an instrumented RoCEv2 PFC storm at the same link throttling ratio shows "
            "zero RDMA KV transfer tail inflation or fails to cross the local-recompute threshold."
        )

    elif fault_id == "gpu_hbm_ecc_throttle":
        fault_kv_hit = round(max(0.05, 0.5 * (1.0 - 0.85 * sev)), 3)
        fault_qps = round(20.0 * (1.0 + 1.5 * sev), 2)
        fault_mode = "colocated" if sev >= 0.5 else "disaggregated_xpyd"
        fault_alpha = round(max(0.35, 0.75 - 0.30 * sev), 3)
        fault_pipe = simulate_end_to_end_pipeline(
            qps=fault_qps,
            prompt_tokens=2048,
            kv_hit_rate=fault_kv_hit,
            mode=fault_mode,
            slm_share_pct=70.0,
            quant_bits=4,
            eagle_alpha=fault_alpha,
            link_gbps=400.0,
            buffer_bdp=2.0,
            rtt_ms=0.5,
            kv_gb=4.0,
            rpki_enabled=True,
            slo_ttft_ms=400.0,
            slo_tpot_ms=35.0,
        )
        ttft_delta_ms = round(fault_pipe["e2e_ttft_p99_ms"] - base_pipe["e2e_ttft_p99_ms"], 2)
        tpot_delta_ms = round(fault_pipe["e2e_tpot_p99_ms"] - base_pipe["e2e_tpot_p99_ms"], 2)
        cost_mult = round(
            (fault_pipe["e2e_blended_cost_per_m_usd"] / max(1e-6, base_pipe["e2e_blended_cost_per_m_usd"]))
            * (1.0 + 0.25 * sev),
            3,
        )
        vram_delta_gb = round(4.5 * sev, 2)
        safety_verdict = base_mi["safety_monitor_verdict"]
        raw_impacts = {
            "llm": 38.0 + 57.0 * sev,
            "slm": 10.0 + 25.0 * sev,
            "fabric": 8.0 + 18.0 * sev,
            "streaming_3d": 4.0 + 8.0 * sev,
            "wam_mot": 2.0 + 6.0 * sev,
            "mech_interp": 0.0,
        }
        watchdog_action = "CIRCUIT_BREAKER_SHED_LOAD"
        mttr_simulated_sec = round(18.0 + 24.0 * sev, 1)
        root_cause = (
            f"HBM3 ECC row-remapping and thermal bandwidth throttling lowered effective prefix KV "
            f"hit rate to {fault_kv_hit:.2f}, amplified effective decode load to {fault_qps} QPS, "
            f"and forced {fault_mode} contention."
        )
        containment_summary = (
            "Activated CIRCUIT_BREAKER_SHED_LOAD to cordon affected HBM3 ranks, drain in-flight "
            "decode batches, and shed lowest-priority traffic until DCGM Xid/ECC counters stabilize."
        )
        followup_experiment = (
            "Run a synthetic HBM clock-cap test via nvidia-smi on a single H100 node to verify "
            "TPOT slope and circuit-breaker drain latency match simulated bounds within 15%."
        )
        disproof_condition = (
            "Disproved if throttling HBM3 bandwidth on a real GPU node under memory-bandwidth-bound "
            "decode does not increase p99 TPOT proportionally to bandwidth reduction."
        )

    elif fault_id == "slm_router_collapse":
        fault_slm_share = round(max(0.0, 70.0 * (1.0 - 0.90 * sev)), 2)
        fault_alpha = round(max(0.40, 0.75 - 0.25 * sev), 3)
        fault_pipe = simulate_end_to_end_pipeline(
            qps=20.0,
            prompt_tokens=2048,
            kv_hit_rate=0.5,
            mode="disaggregated_xpyd",
            slm_share_pct=fault_slm_share,
            quant_bits=4,
            eagle_alpha=fault_alpha,
            link_gbps=400.0,
            buffer_bdp=2.0,
            rtt_ms=0.5,
            kv_gb=4.0,
            rpki_enabled=True,
            slo_ttft_ms=400.0,
            slo_tpot_ms=35.0,
        )
        ttft_delta_ms = round(fault_pipe["e2e_ttft_p99_ms"] - base_pipe["e2e_ttft_p99_ms"], 2)
        tpot_delta_ms = round(fault_pipe["e2e_tpot_p99_ms"] - base_pipe["e2e_tpot_p99_ms"], 2)
        cost_mult = round(
            fault_pipe["e2e_blended_cost_per_m_usd"] / max(1e-6, base_pipe["e2e_blended_cost_per_m_usd"]),
            3,
        )
        vram_delta_gb = round(2.4 * sev, 2)
        safety_verdict = base_mi["safety_monitor_verdict"]
        raw_impacts = {
            "slm": 40.0 + 55.0 * sev,
            "llm": 28.0 + 50.0 * sev,
            "fabric": 10.0 + 20.0 * sev,
            "streaming_3d": 0.0,
            "wam_mot": 0.0,
            "mech_interp": 5.0 + 6.0 * sev,
        }
        watchdog_action = "CIRCUIT_BREAKER_SHED_LOAD"
        mttr_simulated_sec = round(10.0 + 15.0 * sev, 1)
        root_cause = (
            f"SLM cascade router miscalibration dropped SLM offload share from 70.0% to "
            f"{fault_slm_share:.1f}%, surging effective frontier LLM traffic from "
            f"{base_pipe['effective_llm_qps']} to {fault_pipe['effective_llm_qps']} QPS and "
            f"multiplying blended token cost by {cost_mult:.2f}x."
        )
        containment_summary = (
            "Engaged CIRCUIT_BREAKER_SHED_LOAD with static fallback threshold pinning on the "
            "RouteLLM gateway to cap frontier LLM escalation rate and protect TTFT SLO."
        )
        followup_experiment = (
            "Replay 1,000 labeled production prompts with perturbed router calibration temperature "
            "to verify escalation rate capping triggers before frontier QPS doubles."
        )
        disproof_condition = (
            "Disproved if collapsing SLM offload share from 70% to <10% at fixed total QPS fails "
            "to raise frontier LLM prefill queue latency and blended cost per million tokens."
        )

    elif fault_id == "recosplat_kv_memory_leak":
        fault_kv_mode = "full_kv" if sev >= 0.5 else "early_truncation"
        fault_views = int(round(256 + 244 * sev))
        fault_3d = simulate_streaming_3d(
            num_views=fault_views,
            chunk_size=8,
            kv_compression_mode=fault_kv_mode,
            render_compare_enabled=True,
            pose_mode="unposed_uncalibrated",
            gpu_vram_gb=48.0,
        )
        base_frame_ms = 1000.0 / max(0.1, base_3d["tail_fps"])
        fault_frame_ms = 1000.0 / max(0.1, fault_3d["tail_fps"])
        ttft_delta_ms = round(fault_frame_ms - base_frame_ms, 2)
        tpot_delta_ms = 0.0
        cost_mult = round(1.0 + 0.35 * sev, 3)
        vram_delta_gb = round(fault_3d["peak_vram_gb"] - base_3d["peak_vram_gb"], 2)
        safety_verdict = base_mi["safety_monitor_verdict"]
        raw_impacts = {
            "streaming_3d": 42.0 + 56.0 * sev,
            "wam_mot": 15.0 + 38.0 * sev,
            "fabric": 6.0 + 10.0 * sev,
            "llm": 0.0,
            "slm": 2.0 + 5.0 * sev,
            "mech_interp": 0.0,
        }
        watchdog_action = "AUTO_ROLLBACK_TRIGGERED"
        mttr_simulated_sec = round(15.0 + 20.0 * sev, 1)
        root_cause = (
            f"ReCoSplat KV retention regressed from hybrid_selective to {fault_kv_mode} across "
            f"{fault_views} streaming views, inflating peak VRAM from {base_3d['peak_vram_gb']} GB "
            f"to {fault_3d['peak_vram_gb']} GB (+{vram_delta_gb} GB) and dropping tail FPS from "
            f"{base_3d['tail_fps']} to {fault_3d['tail_fps']}."
        )
        containment_summary = (
            "Executed AUTO_ROLLBACK_TRIGGERED to revert the streaming 3D worker image to the last "
            "verified hybrid_selective KV compression build (<12 GiB envelope)."
        )
        followup_experiment = (
            "Run a 600-view DL3DV soak test on an RTX 6000 Ada or Thor edge node asserting peak "
            "allocated VRAM stays below 12 GiB and KV reduction exceeds 90%."
        )
        disproof_condition = (
            "Disproved if disabling chunk-level selective KV eviction on a 256+ view stream keeps "
            "peak VRAM under 12 GiB without tail frame-time growth."
        )

    elif fault_id == "drivemot_unpruned_deploy":
        fault_corr = round(0.4 * sev, 2)
        fault_wam = simulate_wam_mot(
            expert_mode="always_on_visual_expert",
            teacher_type="dinov3",
            unlabeled_video_hours=1000,
            corruption_severity=fault_corr,
            target_hz=10.0,
            gpu_tier="thor_128gb",
        )
        ttft_delta_ms = round(
            fault_wam["total_planning_latency_ms"] - base_wam["total_planning_latency_ms"], 2
        )
        tpot_delta_ms = 0.0
        cost_mult = round(1.0 + 0.20 * sev, 3)
        vram_delta_gb = round(
            fault_wam["inference_vram_gb"] - base_wam["inference_vram_gb"], 2
        )
        safety_verdict = "CONTROL_BUDGET_REGRESSION" if sev >= 0.4 else base_mi["safety_monitor_verdict"]
        raw_impacts = {
            "wam_mot": 45.0 + 50.0 * sev,
            "streaming_3d": 14.0 + 24.0 * sev,
            "slm": 4.0 + 6.0 * sev,
            "fabric": 0.0,
            "llm": 0.0,
            "mech_interp": 0.0,
        }
        watchdog_action = "AUTO_ROLLBACK_TRIGGERED"
        mttr_simulated_sec = round(8.0 + 12.0 * sev, 1)
        root_cause = (
            f"CI/CD deployed DriveMoT with expert_mode='always_on_visual_expert' instead of "
            f"'plugin_pruned_at_inference', adding +{ttft_delta_ms} ms visual expert inference tax "
            f"and +{vram_delta_gb} GB VRAM on thor_128gb (achieved rate {fault_wam['achieved_hz']} Hz)."
        )
        containment_summary = (
            "Executed AUTO_ROLLBACK_TRIGGERED to restore the pruned-expert inference checkpoint "
            "and blocked promotion in the pre-flight deployment gate."
        )
        followup_experiment = (
            "Add a CI ONNX/TensorRT graph assertion checking that zero DINOv3 visual-expert "
            "parameters remain attached to the exported inference artifact."
        )
        disproof_condition = (
            "Disproved if retaining the DINOv3 plug-in visual expert at inference adds 0 ms "
            "planning latency and 0 GB VRAM on vehicle/edge hardware."
        )

    else:
        # probe_monitor_nullspace_evasion
        fault_steps = max(25, int(round(150 * sev)))
        fault_dark_matter = round(0.05 + 0.35 * sev, 4)
        fault_steering = round(1.0 + 2.5 * sev, 2)
        fault_mi = simulate_mech_interp(
            layer_count=32,
            d_model=4096,
            sae_expansion=16,
            l0_sparsity=64,
            steering_strength=fault_steering,
            opt_pressure_steps=fault_steps,
            causal_method="supervised_das",
            dark_matter_fraction=fault_dark_matter,
        )
        ttft_delta_ms = round(
            fault_mi["sae_inference_overhead_ms"] - base_mi["sae_inference_overhead_ms"], 2
        )
        tpot_delta_ms = 0.0
        cost_mult = 1.0
        vram_delta_gb = 0.0
        safety_verdict = fault_mi["safety_monitor_verdict"]
        raw_impacts = {
            "mech_interp": 48.0 + 50.0 * sev,
            "llm": 20.0 + 40.0 * sev,
            "slm": 12.0 + 22.0 * sev,
            "wam_mot": 6.0 + 10.0 * sev,
            "fabric": 0.0,
            "streaming_3d": 0.0,
        }
        watchdog_action = "AUTO_ROLLBACK_TRIGGERED"
        mttr_simulated_sec = round(6.0 + 10.0 * sev, 1)
        root_cause = (
            f"{fault_steps} optimization steps against a frozen linear safety probe rotated the "
            f"monitored concept subspace by {fault_mi['probe_rotation_deg']} deg, collapsing frozen "
            f"probe balanced accuracy from {base_mi['frozen_probe_bal_acc']} to "
            f"{fault_mi['frozen_probe_bal_acc']} while attribution faithfulness fell to "
            f"{fault_mi['attribution_graph_faithfulness']}."
        )
        containment_summary = (
            "Executed AUTO_ROLLBACK_TRIGGERED to halt policy promotion, revert to the last "
            "independently audited checkpoint, and require held-out probe refitting."
        )
        followup_experiment = (
            "Evaluate held-out causal intervention probes after every 25 RL/SFT steps and fail "
            "the safety gate if frozen-vs-refitted balanced accuracy diverges by >10 points."
        )
        disproof_condition = (
            "Disproved if a frozen linear safety probe retains >0.85 balanced accuracy under "
            "150 steps of direct optimization pressure without refitting."
        )

    plane_impacts = _build_plane_impacts(raw_impacts)
    affected_planes = [
        plane
        for plane in ALL_PLANES
        if plane_impacts[plane]["status"] in {"IMPACTED", "DEGRADED"}
    ]

    # Deterministic blast-radius score in [0, 100]:
    # weighted combination of peak plane impact and breadth across all 6 planes.
    max_impact = max(item["impact_pct"] for item in plane_impacts.values())
    mean_impact = sum(item["impact_pct"] for item in plane_impacts.values()) / len(ALL_PLANES)
    blast_radius_score = round(_clamp(0.65 * max_impact + 0.35 * mean_impact, 0.0, 100.0), 1)

    baseline_vs_faulted = {
        "ttft_delta_ms": ttft_delta_ms,
        "tpot_delta_ms": tpot_delta_ms,
        "cost_multiplier_x": cost_mult,
        "vram_delta_gb": vram_delta_gb,
        "safety_verdict": safety_verdict,
    }

    postmortem_markdown = _render_postmortem_markdown(
        fault_id=fault_id,
        fault_title=scenario["fault_title"],
        primary_plane=primary_plane,
        severity=sev,
        workspace_id=ws,
        affected_planes=affected_planes,
        blast_radius_score=blast_radius_score,
        watchdog_action=watchdog_action,
        mttr_simulated_sec=mttr_simulated_sec,
        baseline_vs_faulted=baseline_vs_faulted,
        root_cause=root_cause,
        containment_summary=containment_summary,
        followup_experiment=followup_experiment,
    )

    return {
        "fault_id": fault_id,
        "fault_title": scenario["fault_title"],
        "severity": sev,
        "workspace_id": ws,
        "primary_plane": primary_plane,
        "affected_planes": affected_planes,
        "plane_impacts": plane_impacts,
        "baseline_vs_faulted": baseline_vs_faulted,
        "blast_radius_score": blast_radius_score,
        "watchdog_action": watchdog_action,
        "mttr_simulated_sec": mttr_simulated_sec,
        "postmortem_markdown": postmortem_markdown,
        "disproof_condition": disproof_condition,
        **CHAOS_EPISTEMIC_METADATA,
    }
