#!/usr/bin/env python3
"""Zero-dependency concurrent HTTP load-test CLI for Prompt-to-Silicon OS (v10.0).

Uses only Python standard library modules (`concurrent.futures.ThreadPoolExecutor`,
`urllib.request`, `time.perf_counter`) to exercise API endpoints concurrently and
report canonical JSON latency percentiles (`p50_ms`, `p95_ms`, `p99_ms`) and `rps`.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any

DEFAULT_ENDPOINTS: tuple[tuple[str, str, dict[str, Any] | None], ...] = (
    ("GET", "/api/v1/health", None),
    ("GET", "/api/v1/chaos/catalog", None),
    (
        "POST",
        "/api/v1/chaos/simulate",
        {
            "fault_id": "roce_pfc_pause_storm",
            "severity": 0.8,
            "workspace_id": "load-test",
        },
    ),
)


def _percentile(sorted_values: list[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return round(sorted_values[0], 3)
    rank = (pct / 100.0) * (len(sorted_values) - 1)
    lo = math.floor(rank)
    hi = math.ceil(rank)
    if lo == hi:
        return round(sorted_values[lo], 3)
    weight = rank - lo
    interp = sorted_values[lo] * (1.0 - weight) + sorted_values[hi] * weight
    return round(interp, 3)


def _execute_request(
    base_url: str,
    method: str,
    path: str,
    body: dict[str, Any] | None,
    timeout: float,
) -> tuple[float, int | None, str | None]:
    url = f"{base_url.rstrip('/')}{path}"
    data = json.dumps(body, sort_keys=True).encode("utf-8") if body is not None else None
    headers = {"Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url=url, data=data, headers=headers, method=method)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            resp.read()
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            return elapsed_ms, int(resp.status), None
    except urllib.error.HTTPError as exc:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        return elapsed_ms, int(exc.code), f"HTTP {exc.code}: {exc.reason}"
    except Exception as exc:  # noqa: BLE001
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        return elapsed_ms, None, str(exc)


def build_plan(base_url: str, total_requests: int, concurrency: int) -> list[dict[str, Any]]:
    plan: list[dict[str, Any]] = []
    for idx in range(total_requests):
        method, path, body = DEFAULT_ENDPOINTS[idx % len(DEFAULT_ENDPOINTS)]
        plan.append(
            {
                "index": idx,
                "method": method,
                "url": f"{base_url.rstrip('/')}{path}",
                "path": path,
                "has_body": body is not None,
            }
        )
    return plan


def run_load_test(
    base_url: str,
    total_requests: int = 30,
    concurrency: int = 5,
    timeout: float = 10.0,
    dry_run: bool = False,
) -> dict[str, Any]:
    if total_requests < 1:
        raise ValueError("--requests must be >= 1.")
    if concurrency < 1:
        raise ValueError("--concurrency must be >= 1.")
    if timeout <= 0.0:
        raise ValueError("--timeout must be > 0.")
    if not base_url.startswith(("http://", "https://")):
        raise ValueError("--base-url must start with http:// or https://.")

    plan = build_plan(base_url, total_requests, concurrency)
    if dry_run:
        return {
            "base_url": base_url.rstrip("/"),
            "dry_run": True,
            "total_requests": total_requests,
            "concurrency": concurrency,
            "errors": 0,
            "p50_ms": 0.0,
            "p95_ms": 0.0,
            "p99_ms": 0.0,
            "rps": 0.0,
            "endpoints": sorted({item["path"] for item in plan}),
            "hardware_validated": False,
            "claims_allowed": False,
        }

    latencies_ms: list[float] = []
    errors = 0
    status_counts: dict[str, int] = {}

    wall_start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=concurrency) as executor:
        futures = []
        for idx in range(total_requests):
            method, path, body = DEFAULT_ENDPOINTS[idx % len(DEFAULT_ENDPOINTS)]
            futures.append(
                executor.submit(_execute_request, base_url, method, path, body, timeout)
            )
        for fut in as_completed(futures):
            elapsed_ms, status_code, err = fut.result()
            latencies_ms.append(elapsed_ms)
            key = str(status_code) if status_code is not None else "connection_error"
            status_counts[key] = status_counts.get(key, 0) + 1
            if err is not None or (status_code is not None and status_code >= 400):
                errors += 1

    wall_elapsed_sec = max(1e-6, time.perf_counter() - wall_start)
    latencies_ms.sort()

    return {
        "base_url": base_url.rstrip("/"),
        "dry_run": False,
        "total_requests": total_requests,
        "concurrency": concurrency,
        "errors": errors,
        "p50_ms": _percentile(latencies_ms, 50.0),
        "p95_ms": _percentile(latencies_ms, 95.0),
        "p99_ms": _percentile(latencies_ms, 99.0),
        "rps": round(total_requests / wall_elapsed_sec, 2),
        "status_counts": status_counts,
        "endpoints": sorted({item["path"] for item in plan}),
        "hardware_validated": False,
        "claims_allowed": False,
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Concurrent zero-dependency HTTP load tester for Prompt-to-Silicon OS."
    )
    parser.add_argument(
        "--base-url",
        default="http://127.0.0.1:8100",
        help="Base URL of the running FastAPI backend (default: http://127.0.0.1:8100).",
    )
    parser.add_argument(
        "--requests",
        type=int,
        default=30,
        help="Total HTTP requests to execute (default: 30).",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=5,
        help="Number of concurrent worker threads (default: 5).",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=10.0,
        help="Per-request HTTP timeout in seconds (default: 10.0).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate request plan and print canonical JSON without network traffic.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        report = run_load_test(
            base_url=args.base_url,
            total_requests=args.requests,
            concurrency=args.concurrency,
            timeout=args.timeout,
            dry_run=args.dry_run,
        )
    except ValueError as exc:
        print(json.dumps({"error": str(exc)}, sort_keys=True), file=sys.stderr)
        return 2

    print(json.dumps(report, sort_keys=True, indent=2))
    return 0 if report["errors"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
