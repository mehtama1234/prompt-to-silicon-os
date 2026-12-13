#!/usr/bin/env python3
"""Standalone zero-dependency edge telemetry shipper CLI for Prompt-to-Silicon OS v3.0.

Reads real Prometheus exposition (vLLM/SGLang/DCGM) or JSON trace files and ships them
to `POST /api/v1/telemetry/ingest`. If the network request fails and `--spool-dir` is
provided, the canonical JSON payload is atomically spooled to disk so zero traces are lost.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any


def _canonical_json(payload: dict[str, Any]) -> str:
    return json.dumps(payload, sort_keys=True, indent=2, ensure_ascii=False)


def _atomic_spool_write(spool_dir: Path, payload: dict[str, Any]) -> Path:
    spool_dir.mkdir(parents=True, exist_ok=True)
    ts = int(time.time() * 1000)
    final_path = spool_dir / f"pending_{ts}.json"
    tmp_path = spool_dir / f".pending_{ts}_{os.getpid()}.tmp"
    tmp_path.write_text(_canonical_json(payload) + "\n", encoding="utf-8")
    os.replace(tmp_path, final_path)
    return final_path


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="ship_telemetry.py",
        description=(
            "Ship Prometheus (vLLM/SGLang/DCGM) or JSON trace files to "
            "Prompt-to-Silicon OS /api/v1/telemetry/ingest with atomic failure spooling."
        ),
    )
    parser.add_argument(
        "--input",
        required=True,
        help="Path to raw telemetry file (metrics.prom or trace.json).",
    )
    parser.add_argument(
        "--endpoint",
        default="http://127.0.0.1:8100/api/v1/telemetry/ingest",
        help="Target /api/v1/telemetry/ingest URL.",
    )
    parser.add_argument(
        "--api-key",
        default=None,
        help="Optional X-PTS-API-Key header for token-protected gateways.",
    )
    parser.add_argument(
        "--format-hint",
        choices=("auto", "prometheus_vllm", "json_trace"),
        default="auto",
        help="Telemetry format hint (default: auto).",
    )
    parser.add_argument(
        "--predicted-ttft",
        type=float,
        required=True,
        help="Predicted P99 TTFT in milliseconds from the analytical simulator.",
    )
    parser.add_argument(
        "--predicted-tpot",
        type=float,
        required=True,
        help="Predicted P99 TPOT in milliseconds from the analytical simulator.",
    )
    parser.add_argument(
        "--cluster",
        default="edge-cluster",
        help="Cluster label for telemetry provenance.",
    )
    parser.add_argument(
        "--source-kind",
        choices=("vllm_trace", "sglang_trace", "dcgm_nic_trace", "synthetic_replay"),
        default="vllm_trace",
        help="Telemetry source kind (default: vllm_trace).",
    )
    parser.add_argument(
        "--spool-dir",
        default=None,
        help="Directory to atomically spool pending_<ts>.json payloads if HTTP POST fails.",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=10.0,
        help="HTTP request timeout in seconds (default: 10.0).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate file readability and print canonical JSON payload without making a network request.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    input_path = Path(args.input)
    if not input_path.is_file():
        print(f"Error: input file not found: {input_path}", file=sys.stderr)
        return 2

    try:
        raw_payload = input_path.read_text(encoding="utf-8")
    except OSError as exc:
        print(f"Error: failed to read input file {input_path}: {exc}", file=sys.stderr)
        return 2

    if not raw_payload.strip():
        print(f"Error: input file is empty: {input_path}", file=sys.stderr)
        return 2

    payload: dict[str, Any] = {
        "raw_payload": raw_payload,
        "format_hint": args.format_hint,
        "predicted_ttft_ms": args.predicted_ttft,
        "predicted_tpot_ms": args.predicted_tpot,
        "source_kind": args.source_kind,
        "cluster_label": args.cluster,
    }

    canonical_body = _canonical_json(payload)
    if args.dry_run:
        print(canonical_body)
        return 0

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    if args.api_key:
        headers["X-PTS-API-Key"] = args.api_key

    req = urllib.request.Request(
        args.endpoint,
        data=canonical_body.encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=args.timeout) as resp:
            response_text = resp.read().decode("utf-8")
            print(response_text)
            return 0
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError) as exc:
        if args.spool_dir:
            spooled_path = _atomic_spool_write(Path(args.spool_dir), payload)
            print(
                f"Warning: failed to ship telemetry ({exc}); spooled atomically to {spooled_path}",
                file=sys.stderr,
            )
            return 1
        print(f"Error: failed to ship telemetry to {args.endpoint}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
