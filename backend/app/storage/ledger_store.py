"""Durable SQLite WAL ledger, meaning-review, and telemetry calibration store."""

from __future__ import annotations

import copy
import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.core.config import DEFAULT_DEV_SIGNING_SECRET
from app.engines.audit import (
    GENESIS_PREV_HASH,
    GENESIS_TIMESTAMP_UTC,
    canonical_json,
    compute_entry_hash,
    make_receipt,
    sign_entry_hash,
    verify_chain,
)
from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)


class LedgerStore:
    """Thread-safe SQLite WAL store for hash-chained audit entries and governance records."""

    def __init__(
        self,
        db_path: str | Path = ":memory:",
        signing_secret: str = DEFAULT_DEV_SIGNING_SECRET,
        signing_mode: str = "dev_hmac_sha256",
        seed_genesis: bool = True,
    ) -> None:
        self.db_path = str(db_path)
        self.signing_secret = signing_secret
        self.signing_mode = signing_mode
        self._lock = threading.RLock()

        if self.db_path != ":memory:":
            parent = Path(self.db_path).parent
            parent.mkdir(parents=True, exist_ok=True)

        self._conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()
        if seed_genesis:
            self._seed_genesis_if_empty()

    @property
    def storage_mode(self) -> str:
        return "sqlite_memory" if self.db_path == ":memory:" else "sqlite_wal"

    def _ensure_workspace_column(self, cur: sqlite3.Cursor, table_name: str) -> None:
        cols = {str(r["name"]) for r in cur.execute(f"PRAGMA table_info({table_name})").fetchall()}
        if "workspace_id" not in cols:
            cur.execute(
                f"ALTER TABLE {table_name} ADD COLUMN workspace_id TEXT NOT NULL DEFAULT 'default'"
            )

    def _init_schema(self) -> None:
        with self._lock:
            cur = self._conn.cursor()
            if self.db_path != ":memory:":
                cur.execute("PRAGMA journal_mode=WAL;")
                cur.execute("PRAGMA synchronous=NORMAL;")
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS audit_entries (
                    idx INTEGER PRIMARY KEY,
                    prev_hash TEXT NOT NULL,
                    entry_hash TEXT NOT NULL,
                    signature TEXT NOT NULL,
                    receipt_json TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    workspace_id TEXT NOT NULL DEFAULT 'default'
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS meaning_reviews (
                    id TEXT PRIMARY KEY,
                    target_receipt_id TEXT NOT NULL,
                    decision TEXT NOT NULL,
                    reviewer_role TEXT NOT NULL,
                    note TEXT NOT NULL,
                    claims_allowed INTEGER NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    workspace_id TEXT NOT NULL DEFAULT 'default'
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS telemetry_calibrations (
                    id TEXT PRIMARY KEY,
                    source_kind TEXT NOT NULL,
                    summary_json TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    workspace_id TEXT NOT NULL DEFAULT 'default'
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS rollouts (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    candidate_label TEXT NOT NULL,
                    baseline_label TEXT NOT NULL,
                    stage TEXT NOT NULL,
                    status TEXT NOT NULL,
                    guardrails_json TEXT NOT NULL,
                    history_json TEXT NOT NULL,
                    receipt_id TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL,
                    workspace_id TEXT NOT NULL DEFAULT 'default'
                )
                """
            )
            for tbl in ("audit_entries", "meaning_reviews", "telemetry_calibrations", "rollouts"):
                self._ensure_workspace_column(cur, tbl)
            self._conn.commit()

    def _seed_genesis_if_empty(self) -> None:
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) AS cnt FROM audit_entries").fetchone()
            if not (row and int(row["cnt"]) > 0):
                llm_inputs = {
                    "qps": 12.0,
                    "prompt_tokens": 2048,
                    "kv_hit_rate": 0.6,
                    "mode": "disaggregated_xpyd",
                    "batch_size": 32,
                    "tp_size": 4,
                }
                self.append(
                    "llm",
                    llm_inputs,
                    simulate_llm_inference(**llm_inputs),
                    created_at_utc=GENESIS_TIMESTAMP_UTC,
                )

                slm_inputs = {
                    "slm_share_pct": 70.0,
                    "qps": 25.0,
                    "quant_bits": 4,
                    "eagle_alpha": 0.75,
                    "device_tier": "gpu_24gb",
                }
                self.append(
                    "slm",
                    slm_inputs,
                    simulate_slm_serving(**slm_inputs),
                    created_at_utc=GENESIS_TIMESTAMP_UTC,
                )

                fabric_inputs = {
                    "link_gbps": 400.0,
                    "buffer_bdp": 2.0,
                    "rtt_ms": 0.5,
                    "kv_gb": 4.0,
                    "cheater_beta": 0.85,
                    "rpki_enabled": True,
                }
                self.append(
                    "fabric",
                    fabric_inputs,
                    simulate_ai_fabric(**fabric_inputs),
                    created_at_utc=GENESIS_TIMESTAMP_UTC,
                )

            rollout_row = self._conn.execute("SELECT COUNT(*) AS cnt FROM rollouts").fetchone()
            if not (rollout_row and int(rollout_row["cnt"]) > 0):
                first_entry = self._conn.execute(
                    "SELECT receipt_json FROM audit_entries ORDER BY idx ASC LIMIT 1"
                ).fetchone()
                genesis_receipt_id = (
                    str(json.loads(first_entry["receipt_json"]).get("receipt_id", "rcpt_genesis_xpyd_slm"))
                    if first_entry
                    else "rcpt_genesis_xpyd_slm"
                )
                self.create_rollout(
                    name="Genesis xPyD + 70% SLM Cascade Shadow Rollout",
                    candidate_label="disaggregated_xpyd + 70% INT4 SLM + 400G RoCEv2",
                    baseline_label="colocated FP16 LLM + 100G Ethernet",
                    guardrails={
                        "max_ttft_ms": 400.0,
                        "max_tpot_ms": 35.0,
                        "max_error_rate_pct": 0.5,
                        "max_rdma_drop_pct": 0.1,
                    },
                    receipt_id=genesis_receipt_id,
                    rollout_id="rlt_genesis_xpyd_slm",
                    stage="SHADOW_0PCT",
                    status="ACTIVE",
                    history=[
                        {
                            "event": "created",
                            "action": "CREATED",
                            "stage": "SHADOW_0PCT",
                            "status": "ACTIVE",
                            "timestamp_utc": GENESIS_TIMESTAMP_UTC,
                            "note": "Deterministic genesis rollout seeded in SHADOW_0PCT.",
                        }
                    ],
                    created_at_utc=GENESIS_TIMESTAMP_UTC,
                )

    def append(
        self,
        plane: str,
        inputs: dict[str, Any],
        outputs: dict[str, Any],
        created_at_utc: str | None = None,
        workspace_id: str = "default",
    ) -> dict[str, Any]:
        """Append a new content-addressed, HMAC-signed receipt to the SQLite ledger."""
        ws = (workspace_id or "default").strip() or "default"
        with self._lock:
            last = self._conn.execute(
                "SELECT idx, entry_hash FROM audit_entries ORDER BY idx DESC LIMIT 1"
            ).fetchone()
            if last is None:
                index = 0
                prev_hash = GENESIS_PREV_HASH
            else:
                index = int(last["idx"]) + 1
                prev_hash = str(last["entry_hash"])

            receipt = make_receipt(plane, inputs, outputs, created_at_utc=created_at_utc)
            entry_hash = compute_entry_hash(index, prev_hash, receipt)
            signature = sign_entry_hash(entry_hash, self.signing_secret)
            receipt_json = canonical_json(receipt)
            ts = str(receipt["created_at_utc"])

            self._conn.execute(
                """
                INSERT INTO audit_entries (idx, prev_hash, entry_hash, signature, receipt_json, created_at_utc, workspace_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (index, prev_hash, entry_hash, signature, receipt_json, ts, ws),
            )
            self._conn.commit()

            return {
                "index": index,
                "prev_hash": prev_hash,
                "entry_hash": entry_hash,
                "signature": signature,
                "receipt": copy.deepcopy(receipt),
            }

    def entries(self, workspace_id: str | None = None) -> list[dict[str, Any]]:
        """Return ledger entries ordered by ascending index, optionally filtered by workspace_id."""
        with self._lock:
            if workspace_id is not None:
                rows = self._conn.execute(
                    "SELECT idx, prev_hash, entry_hash, signature, receipt_json "
                    "FROM audit_entries WHERE workspace_id = ? ORDER BY idx ASC",
                    (workspace_id,),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    "SELECT idx, prev_hash, entry_hash, signature, receipt_json "
                    "FROM audit_entries ORDER BY idx ASC"
                ).fetchall()
            return [
                {
                    "index": int(row["idx"]),
                    "prev_hash": str(row["prev_hash"]),
                    "entry_hash": str(row["entry_hash"]),
                    "signature": str(row["signature"]),
                    "receipt": json.loads(row["receipt_json"]),
                }
                for row in rows
            ]

    def head(self) -> dict[str, Any] | None:
        """Return the latest ledger head summary, or None if empty."""
        with self._lock:
            row = self._conn.execute(
                "SELECT idx, prev_hash, entry_hash, signature FROM audit_entries ORDER BY idx DESC LIMIT 1"
            ).fetchone()
            if row is None:
                return None
            return {
                "index": int(row["idx"]),
                "prev_hash": str(row["prev_hash"]),
                "entry_hash": str(row["entry_hash"]),
                "signature": str(row["signature"]),
            }

    @property
    def head_hash(self) -> str:
        latest = self.head()
        return latest["entry_hash"] if latest is not None else GENESIS_PREV_HASH

    def storage_backend_info(self) -> dict[str, Any]:
        """Return storage engine metadata including whether external Postgres is configured."""
        return {
            "engine": self.storage_mode,
            "postgres_url_configured": bool(os.getenv("PTS_DATABASE_URL")),
            "db_path": self.db_path,
        }

    def get_receipt_by_hash(self, entry_hash: str) -> dict[str, Any] | None:
        """Look up a receipt by exact entry_hash or unique prefix (>= 8 chars) with chain integrity."""
        needle = (entry_hash or "").strip()
        if not needle:
            return None

        with self._lock:
            row = self._conn.execute(
                "SELECT idx, prev_hash, entry_hash, signature, receipt_json, created_at_utc, workspace_id "
                "FROM audit_entries WHERE entry_hash = ?",
                (needle,),
            ).fetchone()

            if row is None and len(needle) >= 8:
                rows = self._conn.execute(
                    "SELECT idx, prev_hash, entry_hash, signature, receipt_json, created_at_utc, workspace_id "
                    "FROM audit_entries WHERE entry_hash LIKE ? LIMIT 2",
                    (f"{needle}%",),
                ).fetchall()
                if len(rows) == 1:
                    row = rows[0]

            if row is None:
                return None

            all_entries = self.entries()
            verification = verify_chain(all_entries, signing_secret=self.signing_secret)
            return {
                "index": int(row["idx"]),
                "prev_hash": str(row["prev_hash"]),
                "entry_hash": str(row["entry_hash"]),
                "signature": str(row["signature"]),
                "workspace_id": str(row["workspace_id"]),
                "created_at_utc": str(row["created_at_utc"]),
                "receipt": json.loads(row["receipt_json"]),
                "chain_intact": bool(verification["valid"]),
            }

    def __len__(self) -> int:
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) AS cnt FROM audit_entries").fetchone()
            return int(row["cnt"]) if row else 0

    def record_review(
        self,
        target_receipt_id: str,
        decision: str,
        reviewer_role: str,
        note: str,
        workspace_id: str = "default",
    ) -> dict[str, Any]:
        """Record a human Meaning Review decision (claims_allowed=True only on accept)."""
        normalized = decision.strip().lower()
        if normalized not in {"accept", "revise", "reject"}:
            raise ValueError(f"Unsupported review decision: {decision!r}. Expected accept, revise, or reject.")

        ws = (workspace_id or "default").strip() or "default"
        review_id = f"rev_{uuid.uuid4().hex[:12]}"
        claims_allowed = 1 if normalized == "accept" else 0
        created_at_utc = datetime.now(timezone.utc).isoformat()

        with self._lock:
            self._conn.execute(
                """
                INSERT INTO meaning_reviews (id, target_receipt_id, decision, reviewer_role, note, claims_allowed, created_at_utc, workspace_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (review_id, target_receipt_id, normalized, reviewer_role, note, claims_allowed, created_at_utc, ws),
            )
            self._conn.commit()

        return {
            "id": review_id,
            "target_receipt_id": target_receipt_id,
            "decision": normalized,
            "reviewer_role": reviewer_role,
            "note": note,
            "claims_allowed": bool(claims_allowed),
            "created_at_utc": created_at_utc,
            "workspace_id": ws,
        }

    def list_reviews(self, workspace_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            if workspace_id is not None:
                rows = self._conn.execute(
                    """
                    SELECT id, target_receipt_id, decision, reviewer_role, note, claims_allowed, created_at_utc, workspace_id
                    FROM meaning_reviews
                    WHERE workspace_id = ?
                    ORDER BY created_at_utc DESC, rowid DESC
                    """,
                    (workspace_id,),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    """
                    SELECT id, target_receipt_id, decision, reviewer_role, note, claims_allowed, created_at_utc, workspace_id
                    FROM meaning_reviews
                    ORDER BY created_at_utc DESC, rowid DESC
                    """
                ).fetchall()
            return [
                {
                    "id": str(row["id"]),
                    "target_receipt_id": str(row["target_receipt_id"]),
                    "decision": str(row["decision"]),
                    "reviewer_role": str(row["reviewer_role"]),
                    "note": str(row["note"]),
                    "claims_allowed": bool(row["claims_allowed"]),
                    "created_at_utc": str(row["created_at_utc"]),
                    "workspace_id": str(row["workspace_id"]),
                }
                for row in rows
            ]

    def record_calibration(
        self,
        source_kind: str,
        summary: dict[str, Any],
        workspace_id: str = "default",
    ) -> dict[str, Any]:
        """Persist a telemetry calibration summary record."""
        ws = (workspace_id or "default").strip() or "default"
        cal_id = f"cal_{uuid.uuid4().hex[:12]}"
        created_at_utc = datetime.now(timezone.utc).isoformat()
        summary_json = canonical_json(summary)

        with self._lock:
            self._conn.execute(
                """
                INSERT INTO telemetry_calibrations (id, source_kind, summary_json, created_at_utc, workspace_id)
                VALUES (?, ?, ?, ?, ?)
                """,
                (cal_id, source_kind, summary_json, created_at_utc, ws),
            )
            self._conn.commit()

        return {
            "id": cal_id,
            "source_kind": source_kind,
            "summary": copy.deepcopy(summary),
            "created_at_utc": created_at_utc,
            "workspace_id": ws,
        }

    def list_calibrations(self, workspace_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            if workspace_id is not None:
                rows = self._conn.execute(
                    """
                    SELECT id, source_kind, summary_json, created_at_utc, workspace_id
                    FROM telemetry_calibrations
                    WHERE workspace_id = ?
                    ORDER BY created_at_utc DESC, rowid DESC
                    """,
                    (workspace_id,),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    """
                    SELECT id, source_kind, summary_json, created_at_utc, workspace_id
                    FROM telemetry_calibrations
                    ORDER BY created_at_utc DESC, rowid DESC
                    """
                ).fetchall()
            return [
                {
                    "id": str(row["id"]),
                    "source_kind": str(row["source_kind"]),
                    "summary": json.loads(row["summary_json"]),
                    "created_at_utc": str(row["created_at_utc"]),
                    "workspace_id": str(row["workspace_id"]),
                }
                for row in rows
            ]

    @staticmethod
    def _row_to_rollout(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": str(row["id"]),
            "name": str(row["name"]),
            "candidate_label": str(row["candidate_label"]),
            "baseline_label": str(row["baseline_label"]),
            "stage": str(row["stage"]),
            "status": str(row["status"]),
            "guardrails": json.loads(row["guardrails_json"]),
            "history": json.loads(row["history_json"]),
            "receipt_id": str(row["receipt_id"]),
            "created_at_utc": str(row["created_at_utc"]),
            "updated_at_utc": str(row["updated_at_utc"]),
            "workspace_id": str(row["workspace_id"]),
        }

    def create_rollout(
        self,
        name: str,
        candidate_label: str,
        baseline_label: str,
        guardrails: dict[str, Any],
        receipt_id: str,
        rollout_id: str | None = None,
        stage: str = "SHADOW_0PCT",
        status: str = "ACTIVE",
        history: list[dict[str, Any]] | None = None,
        created_at_utc: str | None = None,
        workspace_id: str = "default",
    ) -> dict[str, Any]:
        """Persist a new staged fleet rollout record."""
        ws = (workspace_id or "default").strip() or "default"
        rid = rollout_id or f"rlt_{uuid.uuid4().hex[:12]}"
        ts = created_at_utc or datetime.now(timezone.utc).isoformat()
        initial_history = (
            copy.deepcopy(history)
            if history is not None
            else [
                {
                    "event": "created",
                    "action": "CREATED",
                    "stage": stage,
                    "status": status,
                    "timestamp_utc": ts,
                }
            ]
        )
        guardrails_json = canonical_json(guardrails)
        history_json = canonical_json(initial_history)

        with self._lock:
            self._conn.execute(
                """
                INSERT INTO rollouts (
                    id, name, candidate_label, baseline_label, stage, status,
                    guardrails_json, history_json, receipt_id, created_at_utc, updated_at_utc, workspace_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rid,
                    name,
                    candidate_label,
                    baseline_label,
                    stage,
                    status,
                    guardrails_json,
                    history_json,
                    receipt_id,
                    ts,
                    ts,
                    ws,
                ),
            )
            self._conn.commit()

        return {
            "id": rid,
            "name": name,
            "candidate_label": candidate_label,
            "baseline_label": baseline_label,
            "stage": stage,
            "status": status,
            "guardrails": copy.deepcopy(guardrails),
            "history": initial_history,
            "receipt_id": receipt_id,
            "created_at_utc": ts,
            "updated_at_utc": ts,
            "workspace_id": ws,
        }

    def list_rollouts(self, workspace_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            if workspace_id is not None:
                rows = self._conn.execute(
                    """
                    SELECT id, name, candidate_label, baseline_label, stage, status,
                           guardrails_json, history_json, receipt_id, created_at_utc, updated_at_utc, workspace_id
                    FROM rollouts
                    WHERE workspace_id = ?
                    ORDER BY updated_at_utc DESC, rowid DESC
                    """,
                    (workspace_id,),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    """
                    SELECT id, name, candidate_label, baseline_label, stage, status,
                           guardrails_json, history_json, receipt_id, created_at_utc, updated_at_utc, workspace_id
                    FROM rollouts
                    ORDER BY updated_at_utc DESC, rowid DESC
                    """
                ).fetchall()
            return [self._row_to_rollout(row) for row in rows]

    def get_rollout(self, rollout_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                """
                SELECT id, name, candidate_label, baseline_label, stage, status,
                       guardrails_json, history_json, receipt_id, created_at_utc, updated_at_utc, workspace_id
                FROM rollouts
                WHERE id = ?
                """,
                (rollout_id,),
            ).fetchone()
            return self._row_to_rollout(row) if row is not None else None

    def update_rollout(
        self,
        rollout_id: str,
        stage: str,
        status: str,
        history: list[dict[str, Any]],
    ) -> dict[str, Any] | None:
        """Update stage, status, and history of an existing rollout."""
        updated_at_utc = datetime.now(timezone.utc).isoformat()
        history_json = canonical_json(history)
        with self._lock:
            cur = self._conn.execute(
                """
                UPDATE rollouts
                SET stage = ?, status = ?, history_json = ?, updated_at_utc = ?
                WHERE id = ?
                """,
                (stage, status, history_json, updated_at_utc, rollout_id),
            )
            self._conn.commit()
            if cur.rowcount == 0:
                return None
            return self.get_rollout(rollout_id)

    def export_bundle(self) -> dict[str, Any]:
        """Export a self-contained verifiable audit bundle for offline CLI verification."""
        all_entries = self.entries()
        return {
            "schema_version": "2.0.0",
            "exported_at_utc": datetime.now(timezone.utc).isoformat(),
            "storage_mode": self.storage_mode,
            "signing_mode": self.signing_mode,
            "entry_count": len(all_entries),
            "head_hash": self.head_hash,
            "entries": all_entries,
            "reviews": self.list_reviews(),
            "calibrations": self.list_calibrations(),
            "rollouts": self.list_rollouts(),
            "hardware_validated": False,
            "claims_allowed": False,
        }

    def close(self) -> None:
        with self._lock:
            self._conn.close()
