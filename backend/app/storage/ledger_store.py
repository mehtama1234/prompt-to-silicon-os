"""Durable SQLite WAL ledger, meaning-review, and telemetry calibration store."""

from __future__ import annotations

import copy
import json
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
                    created_at_utc TEXT NOT NULL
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
                    created_at_utc TEXT NOT NULL
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS telemetry_calibrations (
                    id TEXT PRIMARY KEY,
                    source_kind TEXT NOT NULL,
                    summary_json TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL
                )
                """
            )
            self._conn.commit()

    def _seed_genesis_if_empty(self) -> None:
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) AS cnt FROM audit_entries").fetchone()
            if row and int(row["cnt"]) > 0:
                return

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

    def append(
        self,
        plane: str,
        inputs: dict[str, Any],
        outputs: dict[str, Any],
        created_at_utc: str | None = None,
    ) -> dict[str, Any]:
        """Append a new content-addressed, HMAC-signed receipt to the SQLite ledger."""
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
                INSERT INTO audit_entries (idx, prev_hash, entry_hash, signature, receipt_json, created_at_utc)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (index, prev_hash, entry_hash, signature, receipt_json, ts),
            )
            self._conn.commit()

            return {
                "index": index,
                "prev_hash": prev_hash,
                "entry_hash": entry_hash,
                "signature": signature,
                "receipt": copy.deepcopy(receipt),
            }

    def entries(self) -> list[dict[str, Any]]:
        """Return all ledger entries ordered by ascending index."""
        with self._lock:
            rows = self._conn.execute(
                "SELECT idx, prev_hash, entry_hash, signature, receipt_json FROM audit_entries ORDER BY idx ASC"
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
    ) -> dict[str, Any]:
        """Record a human Meaning Review decision (claims_allowed=True only on accept)."""
        normalized = decision.strip().lower()
        if normalized not in {"accept", "revise", "reject"}:
            raise ValueError(f"Unsupported review decision: {decision!r}. Expected accept, revise, or reject.")

        review_id = f"rev_{uuid.uuid4().hex[:12]}"
        claims_allowed = 1 if normalized == "accept" else 0
        created_at_utc = datetime.now(timezone.utc).isoformat()

        with self._lock:
            self._conn.execute(
                """
                INSERT INTO meaning_reviews (id, target_receipt_id, decision, reviewer_role, note, claims_allowed, created_at_utc)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (review_id, target_receipt_id, normalized, reviewer_role, note, claims_allowed, created_at_utc),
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
        }

    def list_reviews(self) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                """
                SELECT id, target_receipt_id, decision, reviewer_role, note, claims_allowed, created_at_utc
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
                }
                for row in rows
            ]

    def record_calibration(self, source_kind: str, summary: dict[str, Any]) -> dict[str, Any]:
        """Persist a telemetry calibration summary record."""
        cal_id = f"cal_{uuid.uuid4().hex[:12]}"
        created_at_utc = datetime.now(timezone.utc).isoformat()
        summary_json = canonical_json(summary)

        with self._lock:
            self._conn.execute(
                """
                INSERT INTO telemetry_calibrations (id, source_kind, summary_json, created_at_utc)
                VALUES (?, ?, ?, ?)
                """,
                (cal_id, source_kind, summary_json, created_at_utc),
            )
            self._conn.commit()

        return {
            "id": cal_id,
            "source_kind": source_kind,
            "summary": copy.deepcopy(summary),
            "created_at_utc": created_at_utc,
        }

    def list_calibrations(self) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                """
                SELECT id, source_kind, summary_json, created_at_utc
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
                }
                for row in rows
            ]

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
            "hardware_validated": False,
            "claims_allowed": False,
        }

    def close(self) -> None:
        with self._lock:
            self._conn.close()
