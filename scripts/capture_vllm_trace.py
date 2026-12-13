#!/usr/bin/env python3
"""Zero-dependency vLLM / SGLang /metrics capture & calibration CLI (v7.0).

Scrapes a live vLLM/SGLang Prometheus `/metrics` endpoint (or reads `--sample-file`),
extracts canonical TTFT p99, TPOT p99, GPU utilization, and RDMA throughput metrics,
and optionally POSTs the raw payload to `/api/v1/telemetry/ingest` (or prints canonical
JSON with `--dry-run`).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_PROM_LINE_RE = re.compile(
    r"^(?P<name>[a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{(?P<labels>[^}]*)\})?\s+(?P<value>[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)"
)


def _canonical_json(payload: dict[str, Any]) -> str:
    return json.dumps(payload, sort_keys=True, indent=2, ensure_ascii=False)


def extract_vllm_metrics(raw_text: str) -> dict[str, Any]:
    """Parse canonical TTFT, TPOT, GPU util, and RDMA metrics from Prometheus exposition."""
    ttft_ms: float | None = None
    tpot_ms: float | None = None
    gpu_util_pct: float | None = None
    rdma_gbps: float | None = None
    parsed_count = 0

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        match = _PROM_LINE_RE.match(line)
        if not match:
            continue
        name = match.group("name").lower()
        labels = (match.group("labels") or "").lower()
        value = float(match.group("value"))

        if "time_to_first_token_seconds" in name or "ttft_seconds" in name:
            if 'quantile="0.99"' in labels or ttft_ms is None:
                ttft_ms = round(value * 1000.0, 3)
                parsed_count += 1
        elif "time_per_output_token_seconds" in name or "tpot_seconds" in name:
            if 'quantile="0.99"' in labels or tpot_ms is None:
                tpot_ms = round(value * 1000.0, 3)
                parsed_count += 1
        elif "dcgm_fi_dev_gpu_util" in name or "gpu_utilization" in name:
            gpu_util_pct = round(value, 2)
            parsed_count += 1
        elif "rdma_gbps" in name or "pts_rdma_gbps" in name:
            rdma_gbps = round(value, 2)
            parsed_count += 1

    return {
        "observed_ttft_ms": ttft_ms,
        "observed_tpot_ms": tpot_ms,
        "observed_gpu_util_pct": gpu_util_pct if gpu_util_pct is not None else 0.0,
        "observed_rdma_gbps": rdma_gbps if rdma_gbps is not None else 0.0,
        "parsed_metric_count": parsed_count,
    }


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="capture_vllm_trace.py",
        description="Scrape a vLLM/SGLang /metrics URL (or --sample-file) and calibrate against Prompt-to-Silicon OS.",
    )
    src = parser.add_mutually_exclusive_group(required=False)
    src.add_argument(
        "--metrics-url",
        default="http://127.0.0.1:8000/metrics",
        help="Live vLLM/SGLang Prometheus /metrics URL.",
    )
    src.add_argument(
        "--sample-file",
        default=None,
        help="Read Prometheus exposition text from a local file instead of scraping HTTP.",
    )
    parser.add_argument(
        "--endpoint",
        default="http://127.0.0.1:8100/api/v1/telemetry/ingest",
        help="Prompt-to-Silicon OS /api/v1/telemetry/ingest URL.",
    )
    parser.add_argument("--api-key", default=None, help="Optional X-PTS-API-Key header.")
    parser.add_argument("--predicted-ttft", type=float, default=200.0, help="Predicted TTFT p99 (ms).")
    parser.add_argument("--predicted-tpot", type=float, default=20.0, help="Predicted TPOT p99 (ms).")
    parser.add_argument(
        "--source-kind",
        choices=("vllm_trace", "sglang_trace", "dcgm_nic_trace", "synthetic_replay"),
        default="vllm_trace",
        help="Telemetry source provenance kind.",
    )
    parser.add_argument("--cluster", default="unspecified-cluster", help="Cluster label.")
    parser.add_argument("--workspace-id", default="default", help="Target workspace_id.")
    parser.add_argument("--timeout", type=float, default=10.0, help="HTTP timeout in seconds.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Extract metrics and print canonical ingest payload without POSTing.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    if args.sample_file:
        sample_path = Path(args.sample_file)
        if not sample_path.is_file():
            print(f"Error: sample file not found: {sample_path}", file=sys.stderr)
            return 2
        raw_text = sample_path.read_text(encoding="utf-8")
        source_origin = str(sample_path)
    else:
        try:
            with urllib.request.urlopen(args.metrics_url, timeout=args.timeout) as resp:
                raw_text = resp.read().decode("utf-8")
            source_origin = args.metrics_url
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError) as exc:
            print(f"Error: failed to scrape {args.metrics_url}: {exc}", file=sys.stderr)
            return 1

    extracted = extract_vllm_metrics(raw_text)
    ingest_payload: dict[str, Any] = {
        "raw_payload": raw_text,
        "format_hint": "prometheus_vllm",
        "predicted_ttft_ms": args.predicted_ttft,
        "predicted_tpot_ms": args.predicted_tpot,
        "source_kind": args.source_kind,
        "cluster_label": args.cluster,
        "workspace_id": args.workspace_id,
    }

    if args.dry_run:
        output = {
            "mode": "dry_run",
            "captured_at_utc": datetime.now(timezone.utc).isoformat(),
            "source_origin": source_origin,
            "extracted_metrics": extracted,
            "ingest_payload": ingest_payload,
            "hardware_validated": False,
        }
        print(_canonical_json(output))
        return 0

    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if args.api_key:
        headers["X-PTS-API-Key"] = args.api_key

    req = urllib.request.Request(
        args.endpoint,
        data=_canonical_json(ingest_payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=args.timeout) as resp:
            print(resp.read().decode("utf-8"))
            return 0
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError) as exc:
        print(f"Error: failed to POST to {args.endpoint}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
