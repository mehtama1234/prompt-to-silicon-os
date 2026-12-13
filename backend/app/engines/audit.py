"""Content-addressed SHA-256 receipts and append-only hash-chained audit ledger."""

from __future__ import annotations

import copy
import hashlib
import hmac
import json
from datetime import datetime, timezone
from typing import Any

from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)

GENESIS_PREV_HASH = "0" * 64
GENESIS_TIMESTAMP_UTC = "2026-01-01T00:00:00+00:00"
EXPECTED_ENTRY_KEYS = {"index", "prev_hash", "entry_hash", "receipt"}
EXPECTED_SIGNED_ENTRY_KEYS = {"index", "prev_hash", "entry_hash", "signature", "receipt"}


def canonical_json(data: Any) -> str:
    """Serialize any JSON-compatible object into deterministic canonical JSON."""
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sha256_hex(payload: Any) -> str:
    """Return lowercase SHA-256 hex digest of canonical JSON payload."""
    encoded = canonical_json(payload).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def sign_entry_hash(entry_hash: str, signing_secret: str) -> str:
    """Compute HMAC-SHA256 hex signature over a ledger entry_hash."""
    return hmac.new(
        signing_secret.encode("utf-8"),
        entry_hash.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def make_receipt(
    plane: str,
    inputs: dict[str, Any],
    outputs: dict[str, Any],
    created_at_utc: str | None = None,
) -> dict[str, Any]:
    """Create a content-addressed SHA-256 benchmark receipt."""
    input_sha256 = sha256_hex(inputs)
    output_sha256 = sha256_hex(outputs)
    digest = sha256_hex({"plane": plane, "inputs": inputs, "outputs": outputs})
    return {
        "receipt_id": f"rcpt_{plane}_{digest[:12]}",
        "sha256": digest,
        "input_sha256": input_sha256,
        "output_sha256": output_sha256,
        "plane": plane,
        "inputs": copy.deepcopy(inputs),
        "outputs": copy.deepcopy(outputs),
        "created_at_utc": created_at_utc or datetime.now(timezone.utc).isoformat(),
        "hardware_validated": False,
        "claims_allowed": False,
    }


def compute_entry_hash(index: int, prev_hash: str, receipt: dict[str, Any]) -> str:
    """Compute the SHA-256 chain hash for a single ledger entry."""
    return sha256_hex(
        {
            "index": index,
            "prev_hash": prev_hash,
            "receipt": receipt,
        }
    )


def verify_chain(
    entries: list[dict[str, Any]],
    signing_secret: str | None = None,
) -> dict[str, Any]:
    """Verify hash-chain integrity and receipt content digests across all entries.

    Detects any 1-byte mutation in any field of any entry. Supports both v1 unsigned
    entries and v2 HMAC-SHA256 signed entries.
    """
    if not isinstance(entries, list):
        return {
            "valid": False,
            "checked_count": 0,
            "first_broken_index": 0,
            "reason": "Ledger entries payload must be a list.",
        }

    expected_prev = GENESIS_PREV_HASH
    for idx, entry in enumerate(entries):
        if not isinstance(entry, dict):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Entry at index {idx} is not a JSON object.",
            }

        entry_keys = set(entry.keys())
        if entry_keys not in (EXPECTED_ENTRY_KEYS, EXPECTED_SIGNED_ENTRY_KEYS):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Entry at index {idx} has unexpected or missing keys.",
            }

        if entry["index"] != idx:
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Index mismatch at {idx}: found {entry['index']!r}.",
            }

        if entry["prev_hash"] != expected_prev:
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Broken prev_hash link at index {idx}.",
            }

        receipt = entry["receipt"]
        if not isinstance(receipt, dict):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Receipt at index {idx} is not a JSON object.",
            }

        # Verify receipt content-addressed digests
        required_rcpt_fields = {"plane", "inputs", "outputs", "sha256", "input_sha256", "output_sha256"}
        if not required_rcpt_fields.issubset(receipt.keys()):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Receipt at index {idx} is missing required digest fields.",
            }

        expected_rcpt_sha = sha256_hex(
            {
                "plane": receipt["plane"],
                "inputs": receipt["inputs"],
                "outputs": receipt["outputs"],
            }
        )
        expected_input_sha = sha256_hex(receipt["inputs"])
        expected_output_sha = sha256_hex(receipt["outputs"])
        if (
            receipt["sha256"] != expected_rcpt_sha
            or receipt["input_sha256"] != expected_input_sha
            or receipt["output_sha256"] != expected_output_sha
        ):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Receipt content hash mismatch at index {idx}.",
            }

        expected_entry_hash = compute_entry_hash(idx, expected_prev, receipt)
        if entry["entry_hash"] != expected_entry_hash:
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Entry hash mismatch at index {idx}.",
            }

        if signing_secret is not None and "signature" in entry:
            expected_sig = sign_entry_hash(expected_entry_hash, signing_secret)
            if not isinstance(entry["signature"], str) or not hmac.compare_digest(
                entry["signature"], expected_sig
            ):
                return {
                    "valid": False,
                    "checked_count": idx,
                    "first_broken_index": idx,
                    "reason": f"HMAC signature mismatch at index {idx}.",
                }

        expected_prev = entry["entry_hash"]

    return {
        "valid": True,
        "checked_count": len(entries),
        "first_broken_index": None,
        "reason": "Chain intact: all entry hashes, prev_hash links, and receipt digests verified.",
    }


class AuditLedger:
    """Append-only hash-chained ledger of deterministic benchmark receipts."""

    def __init__(self, seed_genesis: bool = True) -> None:
        self._entries: list[dict[str, Any]] = []
        if seed_genesis:
            self._seed_genesis_receipts()

    def _seed_genesis_receipts(self) -> None:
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
        receipt = make_receipt(plane, inputs, outputs, created_at_utc=created_at_utc)
        index = len(self._entries)
        prev_hash = GENESIS_PREV_HASH if index == 0 else self._entries[-1]["entry_hash"]
        entry_hash = compute_entry_hash(index, prev_hash, receipt)
        entry = {
            "index": index,
            "prev_hash": prev_hash,
            "entry_hash": entry_hash,
            "receipt": receipt,
        }
        self._entries.append(entry)
        return copy.deepcopy(entry)

    def entries(self) -> list[dict[str, Any]]:
        return copy.deepcopy(self._entries)

    @property
    def head_hash(self) -> str:
        return self._entries[-1]["entry_hash"] if self._entries else GENESIS_PREV_HASH

    def __len__(self) -> int:
        return len(self._entries)
