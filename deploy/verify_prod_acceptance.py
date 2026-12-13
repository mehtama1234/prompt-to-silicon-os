#!/usr/bin/env python3
"""Production Stack & Security Acceptance Verifier for Prompt-to-Silicon OS.

Verifies a running production-mode deployment (e.g. deploy/docker-compose.prod.yml):
1. Frontend serves Sheet 01 (/) and proxies /api/v1/health/ready -> 200 OK.
2. Security headers (X-Request-ID, X-Content-Type-Options, X-Frame-Options) are set.
3. PTS_AUTH_MODE=token rejects unauthenticated writes with HTTP 401 and accepts
   gateway-injected X-PTS-API-Key with HTTP 200.
4. Audit chain reports valid=true, hardware_validated=false, claims_allowed=false.
5. Optional --expect-review-id checks SQLite WAL persistence across container restarts.
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request


def _req(url: str, *, method: str = "GET", body: dict | None = None, headers: dict | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req_headers = {"Accept": "application/json"}
    if data is not None:
        req_headers["Content-Type"] = "application/json"
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, dict(resp.headers.items()), raw
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        return exc.code, dict(exc.headers.items()), raw


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Prompt-to-Silicon OS production stack acceptance.")
    parser.add_argument("--base-url", default="http://127.0.0.1:3000", help="Frontend ingress URL")
    parser.add_argument("--write-token", required=True, help="Configured PTS_WRITE_TOKEN value")
    parser.add_argument("--expect-review-note", default=None, help="Verify this review note survived restart")
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    checks: list[dict] = []

    # 1. Root page
    status, _, body = _req(f"{base}/")
    assert status == 200 and "Prompt-to-Silicon" in body, f"Root page check failed: status={status}"
    checks.append({"check": "frontend_root_200", "ok": True})

    # 2. Proxied health + security headers
    status, headers, raw = _req(f"{base}/api/v1/health")
    assert status == 200, f"Health check failed: status={status}"
    h_lower = {k.lower(): v for k, v in headers.items()}
    assert h_lower.get("x-content-type-options") == "nosniff", f"Missing nosniff: {h_lower}"
    assert h_lower.get("x-frame-options") == "DENY", f"Missing X-Frame-Options: {h_lower}"
    assert "x-request-id" in h_lower, f"Missing X-Request-ID: {h_lower}"
    health = json.loads(raw)
    assert health.get("auth_mode") == "token", f"Expected auth_mode=token, got {health.get('auth_mode')}"
    assert health.get("hardware_validated") is False
    assert health.get("claims_allowed") is False
    checks.append({"check": "health_and_security_headers", "ok": True, "version": health.get("version")})

    # 3. Unauthenticated write MUST be rejected (401)
    review_payload = {
        "target_receipt_id": "rcpt_prod_acceptance",
        "decision": "revise",
        "reviewer_role": "acceptance_verifier",
        "note": args.expect_review_note or "prod-acceptance-persistence-check",
    }
    status_unauth, _, _ = _req(f"{base}/api/v1/reviews", method="POST", body=review_payload)
    assert status_unauth == 401, f"Expected 401 for unauthenticated write, got {status_unauth}"
    checks.append({"check": "unauthenticated_write_rejected_401", "ok": True})

    # 4. Authorized write (gateway-injected X-PTS-API-Key) MUST succeed (200)
    if args.expect_review_note is None:
        status_auth, _, raw_auth = _req(
            f"{base}/api/v1/reviews",
            method="POST",
            body=review_payload,
            headers={"X-PTS-API-Key": args.write_token},
        )
        assert status_auth == 200, f"Expected 200 for authorized write, got {status_auth}: {raw_auth}"
        checks.append({"check": "authorized_write_accepted_200", "ok": True})
    else:
        # Post-restart persistence verification
        status_list, _, raw_list = _req(f"{base}/api/v1/reviews")
        assert status_list == 200, f"List reviews failed: {status_list}"
        reviews = json.loads(raw_list).get("reviews", [])
        notes = [r.get("note") for r in reviews]
        assert args.expect_review_note in notes, f"Persisted review note not found after restart: {notes}"
        checks.append({"check": "sqlite_wal_restart_persistence", "ok": True, "reviews_count": len(reviews)})

    # 5. Audit chain intact
    status_chain, _, raw_chain = _req(f"{base}/api/v1/audit/chain")
    assert status_chain == 200
    chain = json.loads(raw_chain)
    assert chain.get("valid") is True, f"Audit chain invalid: {chain}"
    checks.append({"check": "audit_chain_valid", "ok": True, "entries": chain.get("checked_count")})

    print(json.dumps({"acceptance": "PASS", "checks": checks}, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except AssertionError as exc:
        print(json.dumps({"acceptance": "FAIL", "error": str(exc)}, indent=2), file=sys.stderr)
        raise SystemExit(1)
