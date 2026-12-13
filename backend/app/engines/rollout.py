"""Deterministic Staged Fleet Rollout, Canary SLO/Drift Watchdog, and Evidence Passport engine (v4.0)."""

from __future__ import annotations

import copy
from datetime import datetime, timezone
from typing import Any

STAGES: list[str] = [
    "SHADOW_0PCT",
    "CANARY_5PCT",
    "CANARY_25PCT",
    "FLEET_100PCT",
]

REVIEW_STATUS = "draft_awaiting_meaning_review"


def _build_follow_up_task(breached_keys: list[str]) -> str:
    """Return a concrete plain-language measurement task before retrying rollout."""
    tasks: list[str] = []
    if "ttft" in breached_keys:
        tasks.append(
            "capture 5-minute prefill queue depth and KV-cache prefix hit rate traces on the candidate pool"
        )
    if "tpot" in breached_keys:
        tasks.append(
            "measure active decode batch size and HBM bandwidth utilization per GPU during peak token generation"
        )
    if "error_rate" in breached_keys:
        tasks.append(
            "inspect worker error logs to separate OOM evictions, timeout aborts, and routing failures"
        )
    if "rdma_drop" in breached_keys:
        tasks.append(
            "collect switch ECN/PFC counters and NIC RDMA packet drop telemetry across KV transfer links"
        )
    if not tasks:
        return "Re-run baseline vs candidate shadow telemetry before attempting another promotion."
    return "Before retrying promotion, " + "; and ".join(tasks) + "."


def evaluate_canary_gate(
    current_stage: str,
    guardrails: dict[str, Any],
    telemetry: dict[str, Any],
) -> dict[str, Any]:
    """Deterministically evaluate canary telemetry against SLO and fabric guardrails.

    If any guardrail is breached, immediately triggers AUTO_ROLLBACK to ROLLED_BACK
    with a concrete follow-up evidence task. Otherwise advances to the next stage in
    STAGES (or holds at FLEET_100PCT with action HOLD_HEALTHY).
    """
    max_ttft_ms = float(guardrails["max_ttft_ms"])
    max_tpot_ms = float(guardrails["max_tpot_ms"])
    max_error_rate_pct = float(guardrails["max_error_rate_pct"])
    max_rdma_drop_pct = float(guardrails["max_rdma_drop_pct"])

    observed_ttft_ms = float(telemetry["observed_ttft_ms"])
    observed_tpot_ms = float(telemetry["observed_tpot_ms"])
    error_rate_pct = float(telemetry["error_rate_pct"])
    rdma_drop_rate_pct = float(telemetry["rdma_drop_rate_pct"])
    source_kind = str(telemetry.get("source_kind", "synthetic_replay"))

    breached_invariants: list[str] = []
    breached_keys: list[str] = []
    passed_guardrails: list[str] = []

    if observed_ttft_ms > max_ttft_ms:
        breached_keys.append("ttft")
        breached_invariants.append(
            f"TTFT p99 {observed_ttft_ms:.2f}ms exceeded guardrail {max_ttft_ms:.2f}ms"
        )
    else:
        passed_guardrails.append(
            f"TTFT p99 {observed_ttft_ms:.2f}ms <= {max_ttft_ms:.2f}ms"
        )

    if observed_tpot_ms > max_tpot_ms:
        breached_keys.append("tpot")
        breached_invariants.append(
            f"TPOT p99 {observed_tpot_ms:.2f}ms exceeded guardrail {max_tpot_ms:.2f}ms"
        )
    else:
        passed_guardrails.append(
            f"TPOT p99 {observed_tpot_ms:.2f}ms <= {max_tpot_ms:.2f}ms"
        )

    if error_rate_pct > max_error_rate_pct:
        breached_keys.append("error_rate")
        breached_invariants.append(
            f"Error rate {error_rate_pct:.2f}% exceeded guardrail {max_error_rate_pct:.2f}%"
        )
    else:
        passed_guardrails.append(
            f"Error rate {error_rate_pct:.2f}% <= {max_error_rate_pct:.2f}%"
        )

    if rdma_drop_rate_pct > max_rdma_drop_pct:
        breached_keys.append("rdma_drop")
        breached_invariants.append(
            f"RDMA drop rate {rdma_drop_rate_pct:.2f}% exceeded guardrail {max_rdma_drop_pct:.2f}%"
        )
    else:
        passed_guardrails.append(
            f"RDMA drop rate {rdma_drop_rate_pct:.2f}% <= {max_rdma_drop_pct:.2f}%"
        )

    if breached_invariants:
        action = "AUTO_ROLLBACK"
        next_stage = "ROLLED_BACK"
        status = "ROLLED_BACK"
        follow_up_evidence_task: str | None = _build_follow_up_task(breached_keys)
    elif current_stage == "ROLLED_BACK":
        action = "HOLD_ROLLED_BACK"
        next_stage = "ROLLED_BACK"
        status = "ROLLED_BACK"
        follow_up_evidence_task = (
            "Rollout is already ROLLED_BACK; create a new rollout from SHADOW_0PCT after remediation."
        )
    elif current_stage not in STAGES:
        raise ValueError(f"Unknown rollout stage: {current_stage!r}. Expected one of {STAGES} or 'ROLLED_BACK'.")
    else:
        idx = STAGES.index(current_stage)
        if idx < len(STAGES) - 1:
            next_stage = STAGES[idx + 1]
            action = "PROMOTE"
            status = "COMPLETED" if next_stage == "FLEET_100PCT" else "ACTIVE"
        else:
            next_stage = "FLEET_100PCT"
            action = "HOLD_HEALTHY"
            status = "COMPLETED"
        follow_up_evidence_task = None

    return {
        "previous_stage": current_stage,
        "next_stage": next_stage,
        "action": action,
        "status": status,
        "breached_invariants": breached_invariants,
        "passed_guardrails": passed_guardrails,
        "follow_up_evidence_task": follow_up_evidence_task,
        "guardrails": {
            "max_ttft_ms": max_ttft_ms,
            "max_tpot_ms": max_tpot_ms,
            "max_error_rate_pct": max_error_rate_pct,
            "max_rdma_drop_pct": max_rdma_drop_pct,
        },
        "telemetry": {
            "observed_ttft_ms": observed_ttft_ms,
            "observed_tpot_ms": observed_tpot_ms,
            "error_rate_pct": error_rate_pct,
            "rdma_drop_rate_pct": rdma_drop_rate_pct,
            "source_kind": source_kind,
        },
        "evaluated_at_utc": datetime.now(timezone.utc).isoformat(),
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": REVIEW_STATUS,
    }


def build_evidence_passport(rollout: dict[str, Any], ledger_head: str) -> dict[str, Any]:
    """Build a self-contained Deployment Evidence Passport (JSON + rendered Markdown)."""
    rollout_id = str(rollout["id"])
    name = str(rollout["name"])
    candidate_label = str(rollout["candidate_label"])
    baseline_label = str(rollout["baseline_label"])
    stage = str(rollout["stage"])
    status = str(rollout["status"])
    receipt_id = str(rollout["receipt_id"])
    guardrails = copy.deepcopy(rollout["guardrails"])
    history = copy.deepcopy(rollout.get("history", []))
    created_at_utc = str(rollout["created_at_utc"])
    updated_at_utc = str(rollout["updated_at_utc"])
    exported_at_utc = datetime.now(timezone.utc).isoformat()

    epistemic_boundaries = [
        "hardware_validated: false — rollout decisions are gated on supplied telemetry or deterministic replay, not independently audited cluster hardware.",
        "claims_allowed: false — draft_awaiting_meaning_review; external production claims require a recorded human Meaning Review acceptance.",
        "SHA-256 ledger head pins the exact append-only audit chain state at passport export time.",
    ]

    md_lines: list[str] = [
        f"# Deployment Evidence Passport — `{rollout_id}`",
        "",
        f"- **Rollout Name:** {name}",
        f"- **Candidate Spec:** `{candidate_label}`",
        f"- **Baseline Spec:** `{baseline_label}`",
        f"- **Current Stage:** `{stage}`",
        f"- **Status:** `{status}`",
        f"- **Genesis Receipt ID:** `{receipt_id}`",
        f"- **SHA-256 Ledger Head:** `{ledger_head}`",
        f"- **Created (UTC):** `{created_at_utc}`",
        f"- **Updated (UTC):** `{updated_at_utc}`",
        f"- **Exported (UTC):** `{exported_at_utc}`",
        "",
        "## Guardrails",
        "",
        "| Invariant | Threshold |",
        "| --- | --- |",
        f"| Max TTFT p99 | {guardrails.get('max_ttft_ms')} ms |",
        f"| Max TPOT p99 | {guardrails.get('max_tpot_ms')} ms |",
        f"| Max Error Rate | {guardrails.get('max_error_rate_pct')} % |",
        f"| Max RDMA Drop Rate | {guardrails.get('max_rdma_drop_pct')} % |",
        "",
        "## Stage & Evaluation History",
        "",
    ]

    if not history:
        md_lines.append("_No stage transitions recorded yet._")
    else:
        for idx, item in enumerate(history, start=1):
            event = item.get("event", "event")
            ts = item.get("timestamp_utc", "")
            action = item.get("action", event)
            prev_s = item.get("previous_stage")
            next_s = item.get("next_stage") or item.get("stage", "")
            transition = f"`{prev_s}` -> `{next_s}`" if prev_s else f"`{next_s}`"
            md_lines.append(f"{idx}. **{action}** ({transition}) at `{ts}`")
            breaches = item.get("breached_invariants") or []
            if breaches:
                for b in breaches:
                    md_lines.append(f"   - Breached: {b}")
            if item.get("follow_up_evidence_task"):
                md_lines.append(f"   - Follow-up Evidence Task: {item['follow_up_evidence_task']}")
            if item.get("reason"):
                md_lines.append(f"   - Operator Reason: {item['reason']}")
            if item.get("note"):
                md_lines.append(f"   - Note: {item['note']}")

    md_lines.extend(
        [
            "",
            "## Epistemic Boundaries",
            "",
            "- `hardware_validated`: `false`",
            "- `claims_allowed`: `false`",
            f"- `review_status`: `{REVIEW_STATUS}`",
            "",
        ]
    )
    for boundary in epistemic_boundaries:
        md_lines.append(f"- {boundary}")

    passport_markdown = "\n".join(md_lines) + "\n"

    return {
        "passport_version": "4.0.0",
        "rollout_id": rollout_id,
        "name": name,
        "candidate_label": candidate_label,
        "baseline_label": baseline_label,
        "stage": stage,
        "status": status,
        "receipt_id": receipt_id,
        "guardrails": guardrails,
        "history": history,
        "evaluation_count": sum(1 for item in history if item.get("event") == "evaluate"),
        "ledger_head": ledger_head,
        "created_at_utc": created_at_utc,
        "updated_at_utc": updated_at_utc,
        "exported_at_utc": exported_at_utc,
        "epistemic_boundaries": epistemic_boundaries,
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": REVIEW_STATUS,
        "passport_markdown": passport_markdown,
    }
