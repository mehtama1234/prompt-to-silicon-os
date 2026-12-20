#!/usr/bin/env python3
"""Zero-dependency CLI to export a SHA-256-sealed Markdown Executive Architecture & Safety Dossier.

Runs offline directly against local Prompt-to-Silicon OS backend engines by default,
or against a running FastAPI backend when --endpoint is provided.

Usage:
    python3 scripts/export_executive_dossier.py --out dossier.md
    python3 scripts/export_executive_dossier.py --endpoint http://127.0.0.1:8100 --out dossier.md
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"


def _canonical_json(data: Any) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def _sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _http_post_json(
    url: str,
    payload: dict[str, Any],
    token: str | None = None,
    timeout_sec: float = 15.0,
) -> dict[str, Any]:
    body = json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} from {url}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Failed to reach {url}: {exc.reason}") from exc


def _collect_offline(preflight_inputs: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    if str(BACKEND_DIR) not in sys.path:
        sys.path.insert(0, str(BACKEND_DIR))

    from app.engines.audit import make_receipt
    from app.engines.decision_gate import evaluate_preflight_decision
    from app.engines.optimizer import sweep_pareto_frontier

    decision = evaluate_preflight_decision(**preflight_inputs, audit_chain_valid=True)
    receipt = make_receipt(
        "decision_preflight",
        {**preflight_inputs, "audit_chain_valid": True},
        decision,
    )
    pareto = sweep_pareto_frontier(
        qps=float(preflight_inputs["qps"]),
        prompt_tokens=int(preflight_inputs["prompt_tokens"]),
        kv_hit_rate=0.5,
        slo_ttft_ms=400.0,
        slo_tpot_ms=35.0,
    )
    return decision, receipt, pareto


def _collect_online(
    endpoint: str,
    preflight_inputs: dict[str, Any],
    token: str | None = None,
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    base = endpoint.rstrip("/")
    preflight_resp = _http_post_json(
        f"{base}/api/v1/decision/preflight",
        preflight_inputs,
        token=token,
    )
    pareto_resp = _http_post_json(
        f"{base}/api/v1/optimizer/pareto",
        {
            "qps": float(preflight_inputs["qps"]),
            "prompt_tokens": int(preflight_inputs["prompt_tokens"]),
            "kv_hit_rate": 0.5,
            "slo_ttft_ms": 400.0,
            "slo_tpot_ms": 35.0,
        },
        token=token,
    )
    decision = preflight_resp["decision"]
    receipt = preflight_resp["receipt"]
    pareto = pareto_resp.get("result", pareto_resp)
    return decision, receipt, pareto


def render_executive_dossier(
    decision: dict[str, Any],
    receipt: dict[str, Any],
    pareto: dict[str, Any],
    source_mode: str,
    generated_at_utc: str | None = None,
) -> str:
    """Render a deterministic, SHA-256-sealed Markdown Executive Architecture & Safety Dossier."""
    ts = generated_at_utc or datetime.now(timezone.utc).isoformat()
    ps = decision["plane_summaries"]
    rec = pareto["recommended_candidate"]
    frontier = pareto.get("pareto_frontier", [])

    lines: list[str] = [
        "# Prompt-to-Silicon OS v9.0 — Executive Architecture & Safety Dossier",
        "",
        f"- **Candidate:** `{decision['candidate_name']}`",
        f"- **Workspace:** `{decision['workspace_id']}`",
        f"- **Generated At (UTC):** `{ts}`",
        f"- **Execution Mode:** `{source_mode}`",
        f"- **Simulation Mode:** `{decision['simulation_mode']}`",
        f"- **Receipt ID:** `{receipt['receipt_id']}`",
        f"- **Receipt SHA-256:** `{receipt['sha256']}`",
        "- **Epistemic Status:** `hardware_validated: false` | `claims_allowed: false` | `review_status: draft_awaiting_meaning_review`",
        "",
        "---",
        "",
        "## 1. 6-Plane Pre-Flight Deployment Decision",
        "",
        f"- **Overall Verdict:** `{decision['overall_verdict']}`",
        f"- **Can Launch Canary:** `{str(decision['can_launch_canary']).lower()}`",
        f"- **Invariants Passed:** `{decision['passed_invariants_count']} / {decision['total_invariants']}`",
        f"- **Composite Score:** `{decision['overall_score_0_to_100']} / 100.0`",
        f"- **Failed Invariants:** `{', '.join(decision['failed_invariants']) if decision['failed_invariants'] else 'none'}`",
        "",
        "### Smallest Unblocking / Validation Physical Experiment",
        "",
        f"> {decision['smallest_unblocking_experiment']}",
        "",
        "### Recommended Canary Guardrails (`POST /api/v1/rollouts`)",
        "",
        "```json",
        json.dumps(decision["recommended_guardrails"], indent=2, sort_keys=True),
        "```",
        "",
        "---",
        "",
        "## 2. 5-Invariant Deployment Scorecard",
        "",
        "| Invariant | Status | Score (0-100) | Summary |",
        "| --- | --- | ---: | --- |",
    ]

    for inv in decision["invariants"]:
        status = "PASS" if inv["ok"] else "FAIL"
        lines.append(
            f"| `{inv['name']}` | **{status}** | {inv['score_0_to_100']:.1f} | {inv['summary']} |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 3. 6-Plane Analytical Snapshot",
            "",
            "| Plane | Key Simulated Metrics |",
            "| --- | --- |",
            (
                f"| Plane 1 & 2 — LLM/SLM Serving | mode=`{ps['serving_llm_slm']['mode']}`, "
                f"QPS={ps['serving_llm_slm']['qps']}, SLM={ps['serving_llm_slm']['slm_share_pct']}%, "
                f"TTFT p99={ps['serving_llm_slm']['e2e_ttft_p99_ms']} ms, "
                f"TPOT p99={ps['serving_llm_slm']['e2e_tpot_p99_ms']} ms, "
                f"cost=${ps['serving_llm_slm']['e2e_blended_cost_per_m_usd']}/1M tok, "
                f"bottleneck=`{ps['serving_llm_slm']['dominant_bottleneck_layer']}` |"
            ),
            (
                f"| Plane 3 — AI Fabric | link={ps['ai_fabric']['link_gbps']} GbE, "
                f"RTT={ps['ai_fabric']['rtt_ms']} ms, RPKI=`{ps['ai_fabric']['rpki_enabled']}`, "
                f"KV transfer={ps['ai_fabric']['kv_transfer_ms']} ms, "
                f"verdict=`{ps['ai_fabric']['crossover_verdict']}` |"
            ),
            (
                f"| Plane 4 — Streaming 3D (ReCoSplat) | views={ps['streaming_3d']['num_views']}, "
                f"KV mode=`{ps['streaming_3d']['kv_compression_mode']}`, "
                f"KV reduction={ps['streaming_3d']['kv_reduction_pct']}%, "
                f"peak VRAM={ps['streaming_3d']['peak_vram_gb']} GB, "
                f"tail FPS={ps['streaming_3d']['tail_fps']}, "
                f"PSNR={ps['streaming_3d']['estimated_psnr_db']} dB |"
            ),
            (
                f"| Plane 5 — WAM MoT (DriveMoT) | expert=`{ps['wam_mot']['expert_mode']}`, "
                f"GPU=`{ps['wam_mot']['gpu_tier']}`, cycle={ps['wam_mot']['e2e_control_cycle_ms']} ms "
                f"({ps['wam_mot']['achieved_control_hz']}/{ps['wam_mot']['target_hz']} Hz), "
                f"expert tax={ps['wam_mot']['expert_inference_tax_ms']} ms, "
                f"combined VRAM={ps['wam_mot']['combined_peak_vram_gb']} GB, "
                f"NAVSIM EPDMS={ps['wam_mot']['estimated_navhard_epdms']} |"
            ),
            (
                f"| Plane 6 — Mechanistic Safety | verdict=`{ps['mech_interp']['safety_monitor_verdict']}`, "
                f"faithfulness={ps['mech_interp']['attribution_graph_faithfulness']}, "
                f"probe rotation={ps['mech_interp']['probe_rotation_deg']} deg, "
                f"frozen acc={ps['mech_interp']['frozen_probe_bal_acc']}, "
                f"drift={ps['mech_interp']['collateral_drift_score']} |"
            ),
            (
                f"| Governance — Audit Chain | audit_chain_valid=`{ps['audit_governance']['audit_chain_valid']}` |"
            ),
            "",
            "---",
            "",
            "## 4. 24-Point Pareto Frontier Recommendation",
            "",
            f"- **Candidates Evaluated:** `{pareto['total_candidates']}`",
            f"- **Pareto-Optimal Candidates:** `{pareto['pareto_count']}`",
            f"- **SLO-Passing Candidates:** `{pareto['passing_count']}`",
            f"- **Recommended Architecture:** `{rec['label']}` (`{rec['id']}`)",
            f"  - Simulated E2E p99 TTFT: `{rec['e2e_ttft_p99_ms']} ms`",
            f"  - Simulated E2E p99 TPOT: `{rec['e2e_tpot_p99_ms']} ms`",
            f"  - Simulated Blended Cost: `${rec['e2e_blended_cost_per_m_usd']} / 1M tokens`",
            f"  - SLO Verdict: `{rec['slo_verdict']}` | Bottleneck: `{rec['dominant_bottleneck_layer']}`",
            "",
            "| Candidate | Cost ($/1M tok) | TTFT p99 (ms) | TPOT p99 (ms) | SLO | Bottleneck |",
            "| --- | ---: | ---: | ---: | --- | --- |",
        ]
    )

    for item in frontier:
        lines.append(
            f"| {item['label']} | {item['e2e_blended_cost_per_m_usd']:.4f} | "
            f"{item['e2e_ttft_p99_ms']:.2f} | {item['e2e_tpot_p99_ms']:.2f} | "
            f"`{item['slo_verdict']}` | `{item['dominant_bottleneck_layer']}` |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 5. Live-Hardware Validation Boundaries (`NOT_RUN`)",
            "",
            "All metrics in this dossier originate from deterministic Zero-GPU analytical models. "
            "No production SLA or hardware claim is permitted until live telemetry calibration and "
            "human Meaning Review are completed.",
            "",
            "| Validation Gate | Status | Required Evidence Before Promotion |",
            "| --- | --- | --- |",
            "| Live H100/B200 vLLM or SGLang Trace Capture | `NOT_RUN` | Run `scripts/capture_vllm_trace.py` and ingest via `POST /api/v1/telemetry/ingest` with <15% TTFT/TPOT residual. |",
            "| Live RoCEv2 / InfiniBand NIC & DCGM Capture | `NOT_RUN` | Run `scripts/capture_dcgm_nic.py` to verify RDMA drop rate, PFC pause frames, and RPKI ROV enforcement. |",
            "| Edge Vehicle / Robot Closed-Loop Replay | `NOT_RUN` | Run `scripts/replay_wam_stream.py` on target edge silicon to verify ReCoSplat + pruned DriveMoT Hz and VRAM. |",
            "| Live Causal Intervention & Probe Refit Audit | `NOT_RUN` | Run held-out supervised DAS / tPD causal patching and probe rotation refit on production checkpoint. |",
            "| Human Meaning Review Sign-Off | `NOT_RUN` | Record `accept` decision via `POST /api/v1/reviews` for receipt `"
            + receipt["receipt_id"]
            + "`. |",
            "",
            "### Disproof Condition",
            "",
            f"> {decision['disproof_condition']}",
            "",
        ]
    )

    body_without_seal = "\n".join(lines)
    dossier_sha256 = _sha256_text(body_without_seal)

    seal_block = "\n".join(
        [
            "---",
            "",
            "## 6. Cryptographic Seal",
            "",
            f"- **dossier_sha256:** `{dossier_sha256}`",
            f"- **receipt_sha256:** `{receipt['sha256']}`",
            "- **claims_allowed:** `false`",
            "- **hardware_validated:** `false`",
            "- **review_status:** `draft_awaiting_meaning_review`",
            "",
        ]
    )
    return body_without_seal + "\n" + seal_block


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Export a SHA-256-sealed Markdown Executive Architecture & Safety Dossier."
    )
    parser.add_argument(
        "--out",
        default=None,
        help="Optional output Markdown path. Prints to stdout if omitted.",
    )
    parser.add_argument(
        "--endpoint",
        default=None,
        help="Optional live backend base URL (e.g. http://127.0.0.1:8100). Runs offline if omitted.",
    )
    parser.add_argument(
        "--token",
        default=None,
        help="Optional bearer write token when calling a token-protected --endpoint.",
    )
    parser.add_argument("--candidate-name", default="xPyD-70pct-SLM-Thor-Pruned-Safe")
    parser.add_argument("--workspace-id", default="default")
    parser.add_argument("--qps", type=float, default=20.0)
    parser.add_argument("--prompt-tokens", type=int, default=2048)
    parser.add_argument("--slm-share-pct", type=float, default=70.0)
    parser.add_argument(
        "--mode",
        choices=["colocated", "disaggregated_xpyd"],
        default="disaggregated_xpyd",
    )
    parser.add_argument("--link-gbps", type=float, default=400.0)
    parser.add_argument("--rtt-ms", type=float, default=0.5)
    parser.add_argument("--no-rpki", action="store_true", help="Disable RPKI Route Origin Validation.")
    parser.add_argument("--num-views", type=int, default=256)
    parser.add_argument(
        "--kv-compression-mode",
        choices=["full_kv", "early_truncation", "hybrid_selective"],
        default="hybrid_selective",
    )
    parser.add_argument(
        "--expert-mode",
        choices=["no_visual_expert", "always_on_visual_expert", "plugin_pruned_at_inference"],
        default="plugin_pruned_at_inference",
    )
    parser.add_argument("--target-hz", type=float, default=10.0)
    parser.add_argument(
        "--gpu-tier",
        choices=["orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"],
        default="thor_128gb",
    )
    parser.add_argument("--steering-strength", type=float, default=1.0)
    parser.add_argument("--opt-pressure-steps", type=int, default=0)
    parser.add_argument("--dark-matter-fraction", type=float, default=0.05)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    preflight_inputs: dict[str, Any] = {
        "candidate_name": args.candidate_name,
        "workspace_id": args.workspace_id,
        "qps": args.qps,
        "prompt_tokens": args.prompt_tokens,
        "slm_share_pct": args.slm_share_pct,
        "mode": args.mode,
        "link_gbps": args.link_gbps,
        "rtt_ms": args.rtt_ms,
        "rpki_enabled": not args.no_rpki,
        "num_views": args.num_views,
        "kv_compression_mode": args.kv_compression_mode,
        "expert_mode": args.expert_mode,
        "target_hz": args.target_hz,
        "gpu_tier": args.gpu_tier,
        "steering_strength": args.steering_strength,
        "opt_pressure_steps": args.opt_pressure_steps,
        "dark_matter_fraction": args.dark_matter_fraction,
    }

    if args.endpoint:
        decision, receipt, pareto = _collect_online(
            args.endpoint,
            preflight_inputs,
            token=args.token,
        )
        source_mode = f"live_api_endpoint ({args.endpoint.rstrip('/')})"
    else:
        decision, receipt, pareto = _collect_offline(preflight_inputs)
        source_mode = "offline_local_engines"

    markdown = render_executive_dossier(
        decision=decision,
        receipt=receipt,
        pareto=pareto,
        source_mode=source_mode,
    )

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(markdown, encoding="utf-8")
    else:
        sys.stdout.write(markdown)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
