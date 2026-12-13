"""Comprehensive pytest suite for Prompt-to-Silicon OS FastAPI backend."""

from __future__ import annotations

import copy
import sys
from pathlib import Path

from fastapi.testclient import TestClient

# Ensure backend/ is importable when pytest is invoked from repo root or backend/
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["sota_topics"] == 24
    assert body["sota_subtopics"] == 96
    assert body["verified_labs"] == 24
    assert body["ledger_entries"] >= 3
    assert body["hardware_validated"] is False
    assert body["claims_allowed"] is False
    assert body["review_status"] == "draft_awaiting_meaning_review"


def test_sota_catalog_and_filters() -> None:
    # Full catalog: 24 topics, 96 subtopics
    resp = client.get("/api/v1/sota")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_topics"] == 24
    assert body["total_subtopics"] == 96
    assert body["claims_allowed"] is False
    assert body["review_status"] == "draft_awaiting_meaning_review"

    # Plane filtering: 8 topics / 32 subtopics per plane
    for plane in ("llm", "slm", "fabric"):
        p_resp = client.get(f"/api/v1/sota?plane={plane}")
        assert p_resp.status_code == 200
        p_body = p_resp.json()
        assert p_body["total_topics"] == 8
        assert p_body["total_subtopics"] == 32
        assert all(item["plane"] == plane for item in p_body["items"])

    # Fundamental limit filter
    l_resp = client.get("/api/v1/sota?limit=waiting_or_movement")
    assert l_resp.status_code == 200
    l_body = l_resp.json()
    assert l_body["total_topics"] > 0
    assert all(item["fundamental_limit"] == "waiting_or_movement" for item in l_body["items"])

    # Case-insensitive substring search query q
    q_resp = client.get("/api/v1/sota?q=pagedattention")
    assert q_resp.status_code == 200
    q_body = q_resp.json()
    assert q_body["total_topics"] >= 1
    assert q_body["total_subtopics"] >= 1


def test_labs_endpoint() -> None:
    resp = client.get("/api/v1/labs")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_labs"] == 24
    assert len(body["labs"]) == 24
    assert body["hardware_validated"] is False
    assert body["claims_allowed"] is False

    for plane in ("llm", "slm", "fabric"):
        p_resp = client.get(f"/api/v1/labs?plane={plane}")
        assert p_resp.status_code == 200
        p_body = p_resp.json()
        assert p_body["total_labs"] == 8
        assert all(lab["plane"] == plane for lab in p_body["labs"])
        for lab in p_body["labs"]:
            for required_key in ("plane", "plane_label", "lab_id", "topic", "fundamental_limit", "metrics", "takeaway"):
                assert required_key in lab


def test_bench_llm_deterministic_and_receipts() -> None:
    payload = {
        "qps": 15.0,
        "prompt_tokens": 4096,
        "kv_hit_rate": 0.65,
        "mode": "disaggregated_xpyd",
        "batch_size": 32,
        "tp_size": 4,
    }
    r1 = client.post("/api/v1/bench/llm", json=payload)
    r2 = client.post("/api/v1/bench/llm", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200

    b1, b2 = r1.json(), r2.json()
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]
    assert b1["receipt"]["input_sha256"] == b2["receipt"]["input_sha256"]
    assert b1["receipt"]["output_sha256"] == b2["receipt"]["output_sha256"]
    assert b1["result"]["simulation_mode"] == "deterministic_zero_gpu"
    assert b1["result"]["hardware_validated"] is False
    assert b1["result"]["claims_allowed"] is False
    assert b1["result"]["bottleneck_regime"] in {"compute_bound", "memory_bandwidth_bound"}
    assert b1["result"]["disproof_condition"]
    assert b2["ledger_head"]["index"] == b1["ledger_head"]["index"] + 1
    assert b2["ledger_head"]["prev_hash"] == b1["ledger_head"]["entry_hash"]


def test_bench_slm_deterministic_and_receipts() -> None:
    payload = {
        "slm_share_pct": 75.0,
        "qps": 30.0,
        "quant_bits": 4,
        "eagle_alpha": 0.8,
        "device_tier": "phone_8gb",
    }
    r1 = client.post("/api/v1/bench/slm", json=payload)
    r2 = client.post("/api/v1/bench/slm", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200

    b1, b2 = r1.json(), r2.json()
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]
    # Verify exact EAGLE-3 geometric series (1 - 0.8^5) / (1 - 0.8) = 3.3616
    assert abs(b1["result"]["eagle_expected_accepted_tokens"] - 3.3616) < 1e-4
    assert b1["result"]["blended_cost_per_m_usd"] < 12.0
    assert isinstance(b1["result"]["fits_device"], bool)
    assert b1["result"]["hardware_validated"] is False
    assert b1["result"]["claims_allowed"] is False


def test_bench_fabric_deterministic_and_receipts() -> None:
    payload = {
        "link_gbps": 400.0,
        "buffer_bdp": 4.0,
        "rtt_ms": 0.5,
        "kv_gb": 8.0,
        "cheater_beta": 0.9,
        "rpki_enabled": True,
    }
    r1 = client.post("/api/v1/bench/fabric", json=payload)
    r2 = client.post("/api/v1/bench/fabric", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200

    b1, b2 = r1.json(), r2.json()
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]
    assert b1["result"]["crossover_verdict"] == "transfer_wins"
    assert b1["result"]["rpki_hijack_drop_rate_pct"] == 100.0
    assert 0.5 <= b1["result"]["jain_fairness_index"] < 1.0
    assert b1["result"]["hardware_validated"] is False
    assert b1["result"]["claims_allowed"] is False


def test_audit_chain_integrity_and_1byte_tamper_detection() -> None:
    chain_resp = client.get("/api/v1/audit/chain")
    assert chain_resp.status_code == 200
    chain = chain_resp.json()
    assert chain["valid"] is True
    assert chain["checked_count"] == len(chain["entries"])
    assert chain["checked_count"] >= 3
    assert chain["hardware_validated"] is False
    assert chain["claims_allowed"] is False

    # Direct verify of unmodified chain passes
    ok_resp = client.post("/api/v1/audit/verify", json={"entries": chain["entries"]})
    assert ok_resp.status_code == 200
    assert ok_resp.json()["valid"] is True

    # Mutate 1 byte in entry index 1 (output value) and verify failure at index 1
    mutated = copy.deepcopy(chain["entries"])
    mutated[1]["receipt"]["outputs"]["blended_quality_score"] += 0.01
    bad_resp = client.post("/api/v1/audit/verify", json={"entries": mutated})
    assert bad_resp.status_code == 200
    bad_body = bad_resp.json()
    assert bad_body["valid"] is False
    assert bad_body["first_broken_index"] == 1

    # Simulate 1-byte tamper via tamper_index without corrupting live ledger
    sim_resp = client.post("/api/v1/audit/verify", json={"tamper_index": 2})
    assert sim_resp.status_code == 200
    sim_body = sim_resp.json()
    assert sim_body["valid"] is False
    assert sim_body["first_broken_index"] == 2

    # Confirm live ledger is still intact after tamper simulation
    after_resp = client.get("/api/v1/audit/chain")
    assert after_resp.status_code == 200
    assert after_resp.json()["valid"] is True
