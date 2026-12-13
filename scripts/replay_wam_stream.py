#!/usr/bin/env python3
"""Zero-dependency ReCoSplat / DriveMoT multi-frame stream replay CLI (v7.0).

Replays a multi-frame embodied stream descriptor JSON (or built-in canonical profile)
against Prompt-to-Silicon OS `POST /api/v1/pipeline/embodied` (or a WorldOS
`/api/v1/verification/render-compare` endpoint). With `--dry-run`, validates and prints
the canonical request payload without making network calls.
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_STREAM_PAYLOAD: dict[str, Any] = {
    "workspace_id": "default",
    "qps": 10.0,
    "prompt_tokens": 1024,
    "slm_share_pct": 80.0,
    "link_gbps": 400.0,
    "rtt_ms": 0.5,
    "num_views": 256,
    "kv_compression_mode": "hybrid_selective",
    "render_compare_enabled": True,
    "expert_mode": "plugin_pruned_at_inference",
    "teacher_type": "dinov3",
    "unlabeled_video_hours": 1000,
    "corruption_severity": 0.0,
    "target_hz": 10.0,
    "gpu_tier": "thor_128gb",
}


def _canonical_json(payload: dict[str, Any]) -> str:
    return json.dumps(payload, sort_keys=True, indent=2, ensure_ascii=False)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="replay_wam_stream.py",
        description="Replay a ReCoSplat/DriveMoT JSON stream against /api/v1/pipeline/embodied.",
    )
    parser.add_argument(
        "--stream-file",
        default=None,
        help="Optional path to a JSON file overriding default embodied stream parameters.",
    )
    parser.add_argument(
        "--endpoint",
        default="http://127.0.0.1:8100/api/v1/pipeline/embodied",
        help="Target /api/v1/pipeline/embodied (or WorldOS render-compare) URL.",
    )
    parser.add_argument("--api-key", default=None, help="Optional X-PTS-API-Key header.")
    parser.add_argument("--workspace-id", default=None, help="Override workspace_id in payload.")
    parser.add_argument(
        "--gpu-tier",
        choices=("orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"),
        default=None,
        help="Override edge GPU tier.",
    )
    parser.add_argument("--target-hz", type=float, default=None, help="Override target control Hz.")
    parser.add_argument("--timeout", type=float, default=10.0, help="HTTP request timeout in seconds.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print the verified request payload without sending a network request.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    payload = dict(DEFAULT_STREAM_PAYLOAD)

    if args.stream_file:
        stream_path = Path(args.stream_file)
        if not stream_path.is_file():
            print(f"Error: stream file not found: {stream_path}", file=sys.stderr)
            return 2
        try:
            loaded = json.loads(stream_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            print(f"Error: invalid JSON stream file {stream_path}: {exc}", file=sys.stderr)
            return 2
        if not isinstance(loaded, dict):
            print("Error: stream JSON must be an object.", file=sys.stderr)
            return 2
        payload.update(loaded)

    if args.workspace_id:
        payload["workspace_id"] = args.workspace_id
    if args.gpu_tier:
        payload["gpu_tier"] = args.gpu_tier
    if args.target_hz is not None:
        payload["target_hz"] = args.target_hz

    if args.dry_run:
        output = {
            "mode": "dry_run",
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "endpoint": args.endpoint,
            "request_payload": payload,
            "hardware_validated": False,
        }
        print(_canonical_json(output))
        return 0

    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if args.api_key:
        headers["X-PTS-API-Key"] = args.api_key

    req = urllib.request.Request(
        args.endpoint,
        data=_canonical_json(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=args.timeout) as resp:
            print(resp.read().decode("utf-8"))
            return 0
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError) as exc:
        print(f"Error: failed to replay stream to {args.endpoint}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
