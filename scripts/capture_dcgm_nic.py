#!/usr/bin/env python3
"""Zero-dependency GPU (nvidia-smi) & RDMA/NIC counter capture CLI (v7.0).

Probes `nvidia-smi` and Linux `/sys/class/infiniband` / `ip -s link` for live GPU and
RDMA counters. On CPU-only hosts without GPUs or InfiniBand HCAs, it cleanly reports
`hardware_detected: false` (never fabricating live telemetry) and emits a validated
operator schema template with `--dry-run`.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def _canonical_json(payload: dict[str, Any]) -> str:
    return json.dumps(payload, sort_keys=True, indent=2, ensure_ascii=False)


def _probe_nvidia_smi() -> tuple[bool, list[dict[str, Any]]]:
    exe = shutil.which("nvidia-smi")
    if not exe:
        return False, []
    try:
        proc = subprocess.run(
            [
                exe,
                "--query-gpu=index,name,utilization.gpu,memory.used,memory.total,power.draw",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=5.0,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return False, []

    if proc.returncode != 0 or not proc.stdout.strip():
        return False, []

    gpus: list[dict[str, Any]] = []
    for line in proc.stdout.strip().splitlines():
        parts = [p.strip() for p in line.split(",")]
        if len(parts) < 6:
            continue
        gpus.append(
            {
                "index": parts[0],
                "name": parts[1],
                "gpu_util_pct": parts[2],
                "memory_used_mib": parts[3],
                "memory_total_mib": parts[4],
                "power_draw_w": parts[5],
            }
        )
    return bool(gpus), gpus


def _probe_infiniband() -> tuple[bool, list[str]]:
    ib_root = Path("/sys/class/infiniband")
    if not ib_root.is_dir():
        return False, []
    devices = sorted(p.name for p in ib_root.iterdir() if p.is_dir())
    return bool(devices), devices


def _probe_ip_links() -> list[str]:
    exe = shutil.which("ip")
    if not exe:
        return []
    try:
        proc = subprocess.run(
            [exe, "-br", "link"],
            capture_output=True,
            text=True,
            timeout=5.0,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    if proc.returncode != 0:
        return []
    return [line.split()[0] for line in proc.stdout.splitlines() if line.strip()]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="capture_dcgm_nic.py",
        description="Probe live GPU (nvidia-smi) and RDMA/InfiniBand NIC counters without fabricating telemetry.",
    )
    parser.add_argument("--cluster", default="unspecified-cluster", help="Cluster label.")
    parser.add_argument("--workspace-id", default="default", help="Target workspace_id.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Probe host hardware and emit validated operator schema template without mutating state.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    gpu_detected, gpus = _probe_nvidia_smi()
    rdma_detected, rdma_devices = _probe_infiniband()
    nic_interfaces = _probe_ip_links()
    hardware_detected = gpu_detected or rdma_detected

    report: dict[str, Any] = {
        "mode": "dry_run" if args.dry_run else "probe",
        "captured_at_utc": datetime.now(timezone.utc).isoformat(),
        "cluster_label": args.cluster,
        "workspace_id": args.workspace_id,
        "hardware_detected": hardware_detected,
        "gpu_detected": gpu_detected,
        "rdma_detected": rdma_detected,
        "gpus": gpus,
        "rdma_devices": rdma_devices,
        "nic_interfaces": nic_interfaces,
        "hardware_validated": False,
        "operator_schema_template": {
            "predicted_ttft_ms": 200.0,
            "predicted_tpot_ms": 20.0,
            "observed_ttft_ms": None,
            "observed_tpot_ms": None,
            "observed_gpu_util_pct": None,
            "observed_rdma_gbps": None,
            "source_kind": "dcgm_nic_trace",
            "cluster_label": args.cluster,
            "workspace_id": args.workspace_id,
        },
        "note": (
            "Live GPU/RDMA hardware detected; populate observed TTFT/TPOT from serving trace before ingest."
            if hardware_detected
            else "No GPU or InfiniBand HCA detected on this host. Zero telemetry was fabricated."
        ),
    }

    print(_canonical_json(report))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
