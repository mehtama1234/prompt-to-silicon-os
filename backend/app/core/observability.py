"""Request-ID, security headers middleware, and thread-safe Prometheus metrics."""

from __future__ import annotations

import threading
import uuid
from collections import defaultdict
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware


def _escape_label(value: str) -> str:
    return value.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")


class MetricsCollector:
    """Thread-safe in-memory Prometheus metrics collector."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._http_requests: dict[tuple[str, str, str], int] = defaultdict(int)
        self._bench_runs: dict[str, int] = defaultdict(int)
        self._pipeline_runs: int = 0
        self._telemetry_calibrations: int = 0

    def inc_http_request(self, method: str, path: str, status_code: int) -> None:
        with self._lock:
            self._http_requests[(method.upper(), path, str(status_code))] += 1

    def inc_bench_run(self, plane: str) -> None:
        with self._lock:
            self._bench_runs[plane] += 1

    def inc_pipeline_run(self) -> None:
        with self._lock:
            self._pipeline_runs += 1

    def inc_telemetry_calibration(self) -> None:
        with self._lock:
            self._telemetry_calibrations += 1

    def render_prometheus(self, ledger_entries: int) -> str:
        """Render metrics in standard Prometheus text exposition format 0.0.4."""
        with self._lock:
            http_snapshot = sorted(self._http_requests.items())
            bench_snapshot = sorted(self._bench_runs.items())
            pipeline_runs = self._pipeline_runs
            calibrations = self._telemetry_calibrations

        lines: list[str] = [
            "# HELP pts_http_requests_total Total HTTP requests handled by Prompt-to-Silicon OS.",
            "# TYPE pts_http_requests_total counter",
        ]
        for (method, path, status_code), count in http_snapshot:
            lines.append(
                f'pts_http_requests_total{{method="{_escape_label(method)}",'
                f'path="{_escape_label(path)}",'
                f'status="{_escape_label(status_code)}"}} {count}'
            )

        lines.extend(
            [
                "# HELP pts_bench_runs_total Total deterministic benchmark runs executed per plane.",
                "# TYPE pts_bench_runs_total counter",
            ]
        )
        for plane, count in bench_snapshot:
            lines.append(f'pts_bench_runs_total{{plane="{_escape_label(plane)}"}} {count}')

        lines.extend(
            [
                "# HELP pts_pipeline_runs_total Total end-to-end coupled pipeline simulations executed.",
                "# TYPE pts_pipeline_runs_total counter",
                f"pts_pipeline_runs_total {pipeline_runs}",
                "# HELP pts_telemetry_calibrations_total Total predicted-vs-observed telemetry calibrations recorded.",
                "# TYPE pts_telemetry_calibrations_total counter",
                f"pts_telemetry_calibrations_total {calibrations}",
                "# HELP pts_audit_ledger_entries Current number of entries in the SHA-256 hash-chained audit ledger.",
                "# TYPE pts_audit_ledger_entries gauge",
                f"pts_audit_ledger_entries {ledger_entries}",
            ]
        )
        return "\n".join(lines) + "\n"


class ObservabilityMiddleware(BaseHTTPMiddleware):
    """Attach X-Request-ID, security headers, and record HTTP request metrics."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id

        response = await call_next(request)

        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        pts_state = getattr(request.app.state, "pts", None)
        if pts_state is not None:
            route = request.scope.get("route")
            path_label = getattr(route, "path", request.url.path)
            pts_state.metrics.inc_http_request(request.method, path_label, response.status_code)

        return response
