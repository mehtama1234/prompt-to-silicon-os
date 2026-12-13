#!/usr/bin/env python3
"""Standalone zero-dependency offline verifier for Prompt-to-Silicon OS audit bundles.

Usage:
    python3 scripts/verify_receipts.py --bundle path/to/bundle.json
    python3 scripts/verify_receipts.py --bundle path/to/bundle.json --signing-secret <secret>
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import sys
from pathlib import Path
from typing import Any

GENESIS_PREV_HASH = "0" * 64
EXPECTED_ENTRY_KEYS = {"index", "prev_hash", "entry_hash", "receipt"}
EXPECTED_SIGNED_ENTRY_KEYS = {"index", "prev_hash", "entry_hash", "signature", "receipt"}


def canonical_json(data: Any) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sha256_hex(payload: Any) -> str:
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).hexdigest()


def sign_entry_hash(entry_hash: str, signing_secret: str) -> str:
    return hmac.new(
        signing_secret.encode("utf-8"),
        entry_hash.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def compute_entry_hash(index: int, prev_hash: str, receipt: dict[str, Any]) -> str:
    return sha256_hex({"index": index, "prev_hash": prev_hash, "receipt": receipt})


def verify_bundle(bundle: Any, signing_secret: str | None = None) -> dict[str, Any]:
    if isinstance(bundle, dict) and "entries" in bundle:
        entries = bundle["entries"]
        declared_head = bundle.get("head_hash")
    elif isinstance(bundle, list):
        entries = bundle
        declared_head = None
    else:
        return {
            "valid": False,
            "checked_count": 0,
            "first_broken_index": 0,
            "reason": "Bundle must be a JSON object with an 'entries' list or a JSON list of entries.",
        }

    if not isinstance(entries, list):
        return {
            "valid": False,
            "checked_count": 0,
            "first_broken_index": 0,
            "reason": "'entries' must be a list.",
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

        keys = set(entry.keys())
        if keys not in (EXPECTED_ENTRY_KEYS, EXPECTED_SIGNED_ENTRY_KEYS):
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

        required = {"plane", "inputs", "outputs", "sha256", "input_sha256", "output_sha256"}
        if not required.issubset(receipt.keys()):
            return {
                "valid": False,
                "checked_count": idx,
                "first_broken_index": idx,
                "reason": f"Receipt at index {idx} missing required digest fields.",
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

    if declared_head is not None and declared_head != expected_prev:
        return {
            "valid": False,
            "checked_count": len(entries),
            "first_broken_index": max(0, len(entries) - 1),
            "reason": "Bundle head_hash does not match final entry_hash.",
        }

    return {
        "valid": True,
        "checked_count": len(entries),
        "first_broken_index": None,
        "head_hash": expected_prev,
        "reason": "Bundle intact: all prev_hash links, entry hashes, and receipt digests verified.",
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Verify a Prompt-to-Silicon OS exported audit bundle offline."
    )
    parser.add_argument(
        "--bundle",
        required=True,
        help="Path to the exported audit bundle JSON file.",
    )
    parser.add_argument(
        "--signing-secret",
        default=None,
        help="Optional HMAC-SHA256 signing secret to verify entry signatures.",
    )
    args = parser.parse_args(argv)

    bundle_path = Path(args.bundle)
    if not bundle_path.exists():
        print(json.dumps({"valid": False, "reason": f"Bundle file not found: {bundle_path}"}))
        return 1

    try:
        raw = json.loads(bundle_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(json.dumps({"valid": False, "reason": f"Failed to parse bundle JSON: {exc}"}))
        return 1

    report = verify_bundle(raw, signing_secret=args.signing_secret)
    print(json.dumps(report, indent=2))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
