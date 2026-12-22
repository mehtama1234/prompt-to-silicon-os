"""Comprehensive pytest suite for Prompt-to-Silicon OS FastAPI backend v2.0."""

from __future__ import annotations

import copy
import json
import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient

# Ensure backend/ is importable when pytest is invoked from repo root or backend/
BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import Settings  # noqa: E402
from app.engines.audit import verify_chain  # noqa: E402
from app.main import app, create_app  # noqa: E402
from app.storage.ledger_store import LedgerStore  # noqa: E402

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["sota_topics"] == 36
    assert body["sota_subtopics"] == 144
    assert body["verified_labs"] == 36
    assert body["ledger_entries"] >= 3
    assert body["hardware_validated"] is False
    assert body["claims_allowed"] is False
    assert body["review_status"] == "draft_awaiting_meaning_review"
    # v10.0 metadata fields
    assert body["version"] == "10.0.0"
    assert body["storage_mode"] in {"sqlite_memory", "sqlite_wal"}
    assert body["auth_mode"] in {"open", "token"}
    assert set(body["registered_planes"]) >= {
        "llm",
        "slm",
        "fabric",
        "streaming_3d",
        "wam_mot",
        "mech_interp",
    }
    # Security and observability headers
    assert resp.headers.get("X-Request-ID")
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


def test_sota_catalog_and_filters() -> None:
    # Full catalog: 36 topics, 144 subtopics
    resp = client.get("/api/v1/sota")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_topics"] == 36
    assert body["total_subtopics"] == 144
    assert body["claims_allowed"] is False
    assert body["review_status"] == "draft_awaiting_meaning_review"

    # Plane filtering: 8 topics / 32 subtopics for llm/slm/fabric
    for plane in ("llm", "slm", "fabric"):
        p_resp = client.get(f"/api/v1/sota?plane={plane}")
        assert p_resp.status_code == 200
        p_body = p_resp.json()
        assert p_body["total_topics"] == 8
        assert p_body["total_subtopics"] == 32
        assert all(item["plane"] == plane for item in p_body["items"])

    # Plane filtering: 12 topics / 48 subtopics for mech_interp
    mi_resp = client.get("/api/v1/sota?plane=mech_interp")
    assert mi_resp.status_code == 200
    mi_body = mi_resp.json()
    assert mi_body["total_topics"] == 12
    assert mi_body["total_subtopics"] == 48
    assert all(item["plane"] == "mech_interp" for item in mi_body["items"])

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
    assert body["total_labs"] == 36
    assert len(body["labs"]) == 36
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

    mi_resp = client.get("/api/v1/labs?plane=mech_interp")
    assert mi_resp.status_code == 200
    mi_body = mi_resp.json()
    assert mi_body["total_labs"] == 12
    assert all(lab["plane"] == "mech_interp" for lab in mi_body["labs"])
    for lab in mi_body["labs"]:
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


def test_health_probes_metrics_and_planes() -> None:
    live = client.get("/api/v1/health/live", headers={"X-Request-ID": "req-probe-123"})
    assert live.status_code == 200
    assert live.json()["status"] == "alive"
    assert live.headers["X-Request-ID"] == "req-probe-123"

    ready = client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    r_body = ready.json()
    assert r_body["status"] == "ready"
    assert r_body["catalog_loaded"] is True
    assert r_body["ledger_entries"] >= 3

    planes_resp = client.get("/api/v1/planes")
    assert planes_resp.status_code == 200
    p_body = planes_resp.json()
    assert p_body["total_planes"] >= 3
    plane_ids = {p["id"] for p in p_body["planes"]}
    assert {"llm", "slm", "fabric"}.issubset(plane_ids)

    metrics_resp = client.get("/metrics")
    assert metrics_resp.status_code == 200
    text = metrics_resp.text
    assert "pts_http_requests_total" in text
    assert "pts_bench_runs_total" in text
    assert "pts_pipeline_runs_total" in text
    assert "pts_telemetry_calibrations_total" in text
    assert "pts_audit_ledger_entries" in text


def test_coupled_end_to_end_pipeline_simulate() -> None:
    before_count = client.get("/api/v1/health").json()["ledger_entries"]
    payload = {
        "qps": 40.0,
        "prompt_tokens": 2048,
        "kv_hit_rate": 0.5,
        "mode": "disaggregated_xpyd",
        "slm_share_pct": 70.0,
        "quant_bits": 4,
        "eagle_alpha": 0.75,
        "link_gbps": 400.0,
        "buffer_bdp": 2.0,
        "rtt_ms": 0.5,
        "kv_gb": 4.0,
        "rpki_enabled": True,
        "slo_ttft_ms": 400.0,
        "slo_tpot_ms": 35.0,
    }
    resp = client.post("/api/v1/pipeline/simulate", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    result = body["result"]

    assert result["simulation_mode"] == "deterministic_zero_gpu_coupled"
    assert result["hardware_validated"] is False
    assert result["review_status"] == "draft_awaiting_meaning_review"
    assert result["claims_allowed"] is False
    assert abs(result["effective_llm_qps"] - 12.0) < 1e-3

    waterfall = result["waterfall_ms"]
    expected_stages = {
        "wire_and_queue_ms",
        "router_and_cascade_ms",
        "prefill_compute_ms",
        "rdma_kv_transfer_ms",
        "decode_first_step_ms",
    }
    assert set(waterfall.keys()) == expected_stages
    assert abs(sum(waterfall.values()) - result["e2e_ttft_p99_ms"]) < 0.05
    assert result["slo_verdict"] in {"PASS_SIMULATED_SLO", "BREACH_SIMULATED_SLO"}
    assert result["dominant_bottleneck_layer"] in {"L1", "L2", "L3", "L4", "L5"}
    assert result["recommended_action"]
    assert result["disproof_condition"]

    after_count = client.get("/api/v1/health").json()["ledger_entries"]
    assert after_count == before_count + 1
    assert body["receipt"]["plane"] == "pipeline"


def test_telemetry_calibrate_residuals_and_drift() -> None:
    # Within 15% tolerance (synthetic_replay)
    ok_payload = {
        "predicted_ttft_ms": 200.0,
        "predicted_tpot_ms": 20.0,
        "observed_ttft_ms": 215.0,
        "observed_tpot_ms": 21.0,
        "observed_gpu_util_pct": 72.0,
        "observed_rdma_gbps": 320.0,
        "source_kind": "synthetic_replay",
        "cluster_label": "sim-replay-01",
    }
    r_ok = client.post("/api/v1/telemetry/calibrate", json=ok_payload)
    assert r_ok.status_code == 200
    s_ok = r_ok.json()["summary"]
    assert s_ok["ttft_residual_ms"] == 15.0
    assert s_ok["ttft_error_pct"] == 7.5
    assert s_ok["calibration_status"] == "WITHIN_15PCT_TOLERANCE"
    assert s_ok["hardware_validated"] is False
    assert s_ok["awaiting_independent_verification"] is False

    # Model drift detected (vllm_trace)
    drift_payload = {
        "predicted_ttft_ms": 180.0,
        "predicted_tpot_ms": 20.0,
        "observed_ttft_ms": 270.0,
        "observed_tpot_ms": 29.0,
        "observed_gpu_util_pct": 91.0,
        "observed_rdma_gbps": 95.0,
        "source_kind": "vllm_trace",
        "cluster_label": "h100-prod-west",
    }
    r_drift = client.post("/api/v1/telemetry/calibrate", json=drift_payload)
    assert r_drift.status_code == 200
    s_drift = r_drift.json()["summary"]
    assert s_drift["ttft_residual_ms"] == 90.0
    assert s_drift["ttft_error_pct"] == 50.0
    assert s_drift["calibration_status"] == "MODEL_DRIFT_DETECTED"
    assert s_drift["hardware_validated"] is False
    assert s_drift["awaiting_independent_verification"] is True
    assert s_drift["diagnosis"]

    list_resp = client.get("/api/v1/telemetry/calibrations")
    assert list_resp.status_code == 200
    assert list_resp.json()["total_calibrations"] >= 2


def test_meaning_reviews_and_token_auth_mode() -> None:
    # Open mode allows review creation directly
    review_payload = {
        "target_receipt_id": "rcpt_llm_genesis",
        "decision": "accept",
        "reviewer_role": "principal_systems_architect",
        "note": "Verified roofline equations against H100 spec.",
    }
    r_open = client.post("/api/v1/reviews", json=review_payload)
    assert r_open.status_code == 200
    assert r_open.json()["review"]["claims_allowed"] is True

    list_resp = client.get("/api/v1/reviews")
    assert list_resp.status_code == 200
    assert list_resp.json()["total_reviews"] >= 1

    # Token-protected app rejects unauthorized writes with 401 and accepts X-PTS-API-Key & Bearer
    protected_settings = Settings(
        data_dir=REPO_ROOT / "data",
        db_path=":memory:",
        auth_mode="token",
        write_token="super-secret-write-token",
    )
    protected_app = create_app(protected_settings)
    protected_client = TestClient(protected_app)

    unauth = protected_client.post("/api/v1/reviews", json=review_payload)
    assert unauth.status_code == 401

    wrong_key = protected_client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers={"X-PTS-API-Key": "wrong-token"},
    )
    assert wrong_key.status_code == 401

    ok_api_key = protected_client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers={"X-PTS-API-Key": "super-secret-write-token"},
    )
    assert ok_api_key.status_code == 200
    assert ok_api_key.json()["review"]["decision"] == "accept"

    ok_bearer = protected_client.post(
        "/api/v1/reviews",
        json={**review_payload, "decision": "revise"},
        headers={"Authorization": "Bearer super-secret-write-token"},
    )
    assert ok_bearer.status_code == 200
    assert ok_bearer.json()["review"]["claims_allowed"] is False


def test_sqlite_wal_persistence_across_instances(tmp_path: Path) -> None:
    db_file = tmp_path / "pts_wal_test.db"

    store1 = LedgerStore(db_path=db_file, seed_genesis=True)
    assert store1.storage_mode == "sqlite_wal"
    assert len(store1) == 3
    appended = store1.append("llm", {"qps": 10.0}, {"ttft_p99_ms": 120.0})
    assert len(store1) == 4
    head_before = store1.head_hash
    store1.record_review("rcpt_test_1", "revise", "reviewer", "Needs trace data")
    store1.close()

    # Re-open a brand-new LedgerStore against the same SQLite file:
    # must NOT re-seed genesis entries and must preserve the exact hash chain.
    store2 = LedgerStore(db_path=db_file, seed_genesis=True)
    assert len(store2) == 4
    assert store2.head_hash == head_before
    entries = store2.entries()
    assert entries[-1]["entry_hash"] == appended["entry_hash"]
    assert verify_chain(entries, signing_secret=store2.signing_secret)["valid"] is True
    assert len(store2.list_reviews()) == 1
    store2.close()


def test_offline_verify_receipts_cli(tmp_path: Path) -> None:
    export_resp = client.get("/api/v1/audit/export")
    assert export_resp.status_code == 200
    bundle = export_resp.json()
    assert bundle["entry_count"] >= 3

    intact_path = tmp_path / "intact_bundle.json"
    intact_path.write_text(json.dumps(bundle), encoding="utf-8")

    cli_script = REPO_ROOT / "scripts" / "verify_receipts.py"
    ok_proc = subprocess.run(
        [sys.executable, str(cli_script), "--bundle", str(intact_path)],
        capture_output=True,
        text=True,
        check=False,
    )
    assert ok_proc.returncode == 0, ok_proc.stdout + ok_proc.stderr
    ok_report = json.loads(ok_proc.stdout)
    assert ok_report["valid"] is True
    assert ok_report["checked_count"] == bundle["entry_count"]

    # Tamper 1 byte in receipt output and verify CLI exits 1
    tampered = copy.deepcopy(bundle)
    tampered["entries"][0]["receipt"]["outputs"]["ttft_p99_ms"] += 0.01
    tampered_path = tmp_path / "tampered_bundle.json"
    tampered_path.write_text(json.dumps(tampered), encoding="utf-8")

    bad_proc = subprocess.run(
        [sys.executable, str(cli_script), "--bundle", str(tampered_path)],
        capture_output=True,
        text=True,
        check=False,
    )
    assert bad_proc.returncode == 1
    bad_report = json.loads(bad_proc.stdout)
    assert bad_report["valid"] is False
    assert bad_report["first_broken_index"] == 0


def test_optimizer_compare_counterfactual_and_receipt() -> None:
    before_count = client.get("/api/v1/health").json()["ledger_entries"]
    payload = {
        "baseline": {
            "qps": 40.0,
            "prompt_tokens": 2048,
            "kv_hit_rate": 0.4,
            "mode": "colocated",
            "slm_share_pct": 0.0,
            "quant_bits": 16,
            "eagle_alpha": 0.5,
            "link_gbps": 100.0,
            "buffer_bdp": 4.0,
            "rtt_ms": 0.5,
            "kv_gb": 4.0,
            "rpki_enabled": True,
            "slo_ttft_ms": 400.0,
            "slo_tpot_ms": 35.0,
        },
        "candidate": {
            "qps": 40.0,
            "prompt_tokens": 2048,
            "kv_hit_rate": 0.6,
            "mode": "disaggregated_xpyd",
            "slm_share_pct": 75.0,
            "quant_bits": 4,
            "eagle_alpha": 0.75,
            "link_gbps": 400.0,
            "buffer_bdp": 2.0,
            "rtt_ms": 0.5,
            "kv_gb": 4.0,
            "rpki_enabled": True,
            "slo_ttft_ms": 400.0,
            "slo_tpot_ms": 35.0,
        },
    }
    resp = client.post("/api/v1/optimizer/compare", json=payload)
    assert resp.status_code == 200
    body = resp.json()

    comp = body["comparison"]
    assert comp["ttft_delta_ms"] < 0.0
    assert comp["cost_delta_usd_per_m"] < 0.0
    assert comp["annualized_tokens_m"] > 0.0
    assert comp["estimated_annual_cost_delta_usd"] < 0.0
    assert comp["slo_transition"] in {
        "BREACH_TO_PASS",
        "PASS_TO_PASS",
        "PASS_TO_BREACH",
        "BREACH_TO_BREACH",
    }
    assert comp["winner_verdict"] == "CANDIDATE_DOMINATES"
    assert comp["smallest_physical_experiment"]
    assert comp["simulation_mode"] == "deterministic_zero_gpu_counterfactual"
    assert comp["hardware_validated"] is False
    assert comp["review_status"] == "draft_awaiting_meaning_review"
    assert comp["claims_allowed"] is False

    assert body["receipt"]["plane"] == "optimizer_diff"
    assert body["ledger_head"]["index"] >= 3
    after_count = client.get("/api/v1/health").json()["ledger_entries"]
    assert after_count == before_count + 1
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_optimizer_pareto_frontier_sweep() -> None:
    before_count = client.get("/api/v1/health").json()["ledger_entries"]
    payload = {
        "qps": 30.0,
        "prompt_tokens": 2048,
        "kv_hit_rate": 0.5,
        "slo_ttft_ms": 400.0,
        "slo_tpot_ms": 35.0,
    }
    resp = client.post("/api/v1/optimizer/pareto", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    frontier = body["frontier"]

    assert frontier["total_candidates"] == 24
    assert len(frontier["candidates"]) == 24
    assert frontier["pareto_count"] >= 1
    assert frontier["pareto_count"] == len(frontier["pareto_frontier"])
    assert frontier["hardware_validated"] is False
    assert frontier["claims_allowed"] is False
    assert frontier["smallest_physical_experiment"]

    # Verify non-dominance invariant across all 24 candidates
    cands = frontier["candidates"]
    for cand in cands:
        dominated = any(
            other["e2e_blended_cost_per_m_usd"] <= cand["e2e_blended_cost_per_m_usd"]
            and other["e2e_ttft_p99_ms"] <= cand["e2e_ttft_p99_ms"]
            and (
                other["e2e_blended_cost_per_m_usd"] < cand["e2e_blended_cost_per_m_usd"]
                or other["e2e_ttft_p99_ms"] < cand["e2e_ttft_p99_ms"]
            )
            for other in cands
        )
        assert cand["is_pareto_optimal"] is (not dominated)

    # Verify recommended candidate is cheapest SLO-passing candidate (when any pass)
    rec = frontier["recommended_candidate"]
    passing = [c for c in cands if c["slo_verdict"] == "PASS_SIMULATED_SLO"]
    if passing:
        assert rec["slo_verdict"] == "PASS_SIMULATED_SLO"
        assert rec["e2e_blended_cost_per_m_usd"] == min(
            c["e2e_blended_cost_per_m_usd"] for c in passing
        )
    else:
        assert rec["e2e_ttft_p99_ms"] == min(c["e2e_ttft_p99_ms"] for c in cands)

    assert body["receipt"]["plane"] == "optimizer_pareto"
    after_count = client.get("/api/v1/health").json()["ledger_entries"]
    assert after_count == before_count + 1


def test_telemetry_ingest_prometheus_json_and_errors() -> None:
    prom_text = "\n".join(
        [
            "# HELP vllm:time_to_first_token_seconds Time to first token",
            "# TYPE vllm:time_to_first_token_seconds summary",
            'vllm:time_to_first_token_seconds{model="llama3-70b",quantile="0.50"} 0.120',
            'vllm:time_to_first_token_seconds{model="llama3-70b",quantile="0.99"} 0.210',
            'vllm:time_per_output_token_seconds{model="llama3-70b",quantile="0.99"} 0.022',
            'DCGM_FI_DEV_GPU_UTIL{gpu="0"} 84.5',
            'pts_rdma_gbps{nic="mlx5_0"} 340.0',
        ]
    )
    r_prom = client.post(
        "/api/v1/telemetry/ingest",
        json={
            "raw_payload": prom_text,
            "format_hint": "auto",
            "predicted_ttft_ms": 200.0,
            "predicted_tpot_ms": 20.0,
            "source_kind": "vllm_trace",
            "cluster_label": "h100-prom-west",
        },
    )
    assert r_prom.status_code == 200
    b_prom = r_prom.json()
    assert b_prom["parsed"]["detected_format"] == "prometheus_vllm"
    assert b_prom["parsed"]["observed_ttft_ms"] == 210.0
    assert b_prom["parsed"]["observed_tpot_ms"] == 22.0
    assert b_prom["parsed"]["observed_gpu_util_pct"] == 84.5
    assert b_prom["parsed"]["observed_rdma_gbps"] == 340.0
    assert b_prom["parsed"]["parsed_metric_count"] >= 4
    assert b_prom["calibration_status"] == "WITHIN_15PCT_TOLERANCE"
    assert b_prom["id"].startswith("cal_")
    assert b_prom["summary"]["observed_ttft_ms"] == 210.0

    # JSON benchmark trace (SGLang style)
    json_trace = json.dumps(
        {
            "ttft_p99_ms": 280.0,
            "tpot_p99_ms": 31.0,
            "gpu_util_pct": 92.0,
            "rdma_gbps": 110.0,
        }
    )
    r_json = client.post(
        "/api/v1/telemetry/ingest",
        json={
            "raw_payload": json_trace,
            "format_hint": "auto",
            "predicted_ttft_ms": 190.0,
            "predicted_tpot_ms": 20.0,
            "source_kind": "sglang_trace",
            "cluster_label": "h100-sglang-east",
        },
    )
    assert r_json.status_code == 200
    b_json = r_json.json()
    assert b_json["parsed"]["detected_format"] == "json_trace"
    assert b_json["parsed"]["observed_ttft_ms"] == 280.0
    assert b_json["parsed"]["observed_tpot_ms"] == 31.0
    assert b_json["calibration_status"] == "MODEL_DRIFT_DETECTED"
    assert b_json["awaiting_independent_verification"] is True

    # Malformed payload without TTFT/TPOT returns HTTP 422
    r_bad = client.post(
        "/api/v1/telemetry/ingest",
        json={
            "raw_payload": "# just a comment\nunrelated_metric 42\n",
            "format_hint": "auto",
            "predicted_ttft_ms": 200.0,
            "predicted_tpot_ms": 20.0,
            "source_kind": "vllm_trace",
            "cluster_label": "broken-node",
        },
    )
    assert r_bad.status_code == 422


def test_ship_telemetry_cli_dry_run_and_spool(tmp_path: Path) -> None:
    metrics_file = tmp_path / "vllm_metrics.prom"
    metrics_file.write_text(
        'vllm:time_to_first_token_seconds{quantile="0.99"} 0.215\n'
        'vllm:time_per_output_token_seconds{quantile="0.99"} 0.021\n'
        'DCGM_FI_DEV_GPU_UTIL{gpu="0"} 79.0\n',
        encoding="utf-8",
    )
    cli_script = REPO_ROOT / "scripts" / "ship_telemetry.py"

    proc = subprocess.run(
        [
            sys.executable,
            str(cli_script),
            "--input",
            str(metrics_file),
            "--predicted-ttft",
            "200.0",
            "--predicted-tpot",
            "20.0",
            "--cluster",
            "edge-h100-01",
            "--source-kind",
            "vllm_trace",
            "--dry-run",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stdout + proc.stderr
    emitted = json.loads(proc.stdout)
    assert emitted["predicted_ttft_ms"] == 200.0
    assert emitted["predicted_tpot_ms"] == 20.0
    assert emitted["cluster_label"] == "edge-h100-01"
    assert emitted["source_kind"] == "vllm_trace"
    assert "vllm:time_to_first_token_seconds" in emitted["raw_payload"]

    # Verify atomic failure spooling when endpoint is unreachable
    spool_dir = tmp_path / "spool"
    spool_proc = subprocess.run(
        [
            sys.executable,
            str(cli_script),
            "--input",
            str(metrics_file),
            "--endpoint",
            "http://127.0.0.1:1/api/v1/telemetry/ingest",
            "--predicted-ttft",
            "200.0",
            "--predicted-tpot",
            "20.0",
            "--cluster",
            "edge-h100-01",
            "--spool-dir",
            str(spool_dir),
            "--timeout",
            "1.0",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert spool_proc.returncode == 1
    spooled_files = list(spool_dir.glob("pending_*.json"))
    assert len(spooled_files) == 1
    spooled_payload = json.loads(spooled_files[0].read_text(encoding="utf-8"))
    assert spooled_payload["cluster_label"] == "edge-h100-01"


def test_rollouts_genesis_present() -> None:
    resp = client.get("/api/v1/rollouts")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_rollouts"] >= 1
    assert body["hardware_validated"] is False
    assert body["claims_allowed"] is False

    genesis = next((r for r in body["rollouts"] if r["id"] == "rlt_genesis_xpyd_slm"), None)
    assert genesis is not None
    assert genesis["stage"] == "SHADOW_0PCT"
    assert genesis["status"] == "ACTIVE"
    assert genesis["guardrails"]["max_ttft_ms"] == 400.0


def test_rollout_create_promote_and_auto_rollback() -> None:
    before_count = client.get("/api/v1/health").json()["ledger_entries"]

    create_resp = client.post(
        "/api/v1/rollouts",
        json={
            "name": "xPyD + INT4 SLM Canary Wave 1",
            "candidate_label": "disaggregated_xpyd_int4_slm",
            "baseline_label": "colocated_fp16_llm",
            "guardrails": {
                "max_ttft_ms": 350.0,
                "max_tpot_ms": 30.0,
                "max_error_rate_pct": 0.5,
                "max_rdma_drop_pct": 0.1,
            },
        },
    )
    assert create_resp.status_code == 200
    created = create_resp.json()
    rollout = created["rollout"]
    rollout_id = rollout["id"]
    assert rollout_id.startswith("rlt_")
    assert rollout["stage"] == "SHADOW_0PCT"
    assert rollout["status"] == "ACTIVE"
    assert created["receipt"]["plane"] == "rollout_create"
    assert rollout["receipt_id"] == created["receipt"]["receipt_id"]

    # Healthy telemetry promotes SHADOW_0PCT -> CANARY_5PCT
    promo_resp = client.post(
        f"/api/v1/rollouts/{rollout_id}/evaluate",
        json={
            "observed_ttft_ms": 220.0,
            "observed_tpot_ms": 19.5,
            "error_rate_pct": 0.1,
            "rdma_drop_rate_pct": 0.02,
            "source_kind": "vllm_trace",
        },
    )
    assert promo_resp.status_code == 200
    promo = promo_resp.json()
    assert promo["evaluation"]["action"] == "PROMOTE"
    assert promo["evaluation"]["previous_stage"] == "SHADOW_0PCT"
    assert promo["evaluation"]["next_stage"] == "CANARY_5PCT"
    assert promo["evaluation"]["status"] == "ACTIVE"
    assert promo["evaluation"]["breached_invariants"] == []
    assert promo["evaluation"]["hardware_validated"] is False
    assert promo["evaluation"]["claims_allowed"] is False
    assert promo["evaluation"]["review_status"] == "draft_awaiting_meaning_review"
    assert promo["rollout"]["stage"] == "CANARY_5PCT"
    assert promo["receipt"]["plane"] == "rollout_eval"

    # Breached telemetry triggers AUTO_ROLLBACK -> ROLLED_BACK with follow-up evidence task
    breach_resp = client.post(
        f"/api/v1/rollouts/{rollout_id}/evaluate",
        json={
            "observed_ttft_ms": 480.0,
            "observed_tpot_ms": 41.0,
            "error_rate_pct": 1.2,
            "rdma_drop_rate_pct": 0.4,
            "source_kind": "dcgm_nic_trace",
        },
    )
    assert breach_resp.status_code == 200
    breach = breach_resp.json()
    assert breach["evaluation"]["action"] == "AUTO_ROLLBACK"
    assert breach["evaluation"]["next_stage"] == "ROLLED_BACK"
    assert breach["evaluation"]["status"] == "ROLLED_BACK"
    assert len(breach["evaluation"]["breached_invariants"]) == 4
    assert breach["evaluation"]["follow_up_evidence_task"]
    assert breach["rollout"]["stage"] == "ROLLED_BACK"
    assert breach["rollout"]["status"] == "ROLLED_BACK"
    assert len(breach["rollout"]["history"]) == 3

    # Unknown rollout returns 404
    missing = client.post(
        "/api/v1/rollouts/rlt_does_not_exist/evaluate",
        json={
            "observed_ttft_ms": 200.0,
            "observed_tpot_ms": 20.0,
            "error_rate_pct": 0.1,
            "rdma_drop_rate_pct": 0.0,
            "source_kind": "synthetic_replay",
        },
    )
    assert missing.status_code == 404

    after_count = client.get("/api/v1/health").json()["ledger_entries"]
    assert after_count == before_count + 3
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_rollout_manual_rollback_and_evidence_passport() -> None:
    create_resp = client.post(
        "/api/v1/rollouts",
        json={
            "name": "Operator Kill-Switch & Passport Test",
            "candidate_label": "eagle3_spec_decode_v2",
            "baseline_label": "autoregressive_fp16",
            "guardrails": {
                "max_ttft_ms": 400.0,
                "max_tpot_ms": 35.0,
                "max_error_rate_pct": 0.5,
                "max_rdma_drop_pct": 0.1,
            },
        },
    )
    assert create_resp.status_code == 200
    rollout_id = create_resp.json()["rollout"]["id"]

    rb_resp = client.post(
        f"/api/v1/rollouts/{rollout_id}/rollback",
        json={"reason": "On-call operator observed unexpected KV cache eviction spike."},
    )
    assert rb_resp.status_code == 200
    rb = rb_resp.json()
    assert rb["rollout"]["stage"] == "ROLLED_BACK"
    assert rb["rollout"]["status"] == "ROLLED_BACK"
    assert rb["receipt"]["plane"] == "rollout_rollback"
    assert rb["ledger_head"]["entry_hash"]

    passport_resp = client.get(f"/api/v1/rollouts/{rollout_id}/passport")
    assert passport_resp.status_code == 200
    passport = passport_resp.json()
    assert passport["rollout_id"] == rollout_id
    assert passport["stage"] == "ROLLED_BACK"
    assert passport["status"] == "ROLLED_BACK"
    assert passport["hardware_validated"] is False
    assert passport["claims_allowed"] is False
    assert passport["review_status"] == "draft_awaiting_meaning_review"
    assert passport["ledger_head"] == rb["ledger_head"]["entry_hash"]
    assert "Deployment Evidence Passport" in passport["passport_markdown"]
    assert rollout_id in passport["passport_markdown"]
    assert "claims_allowed`: `false" in passport["passport_markdown"]
    assert "On-call operator observed unexpected KV cache eviction spike." in passport["passport_markdown"]

    assert client.get("/api/v1/rollouts/rlt_missing/passport").status_code == 404
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_bench_streaming_3d_recosplat_kv_compression_and_render_compare() -> None:
    # 1. Verify /api/v1/planes exposes streaming_3d as 4th pluggable plane
    planes_resp = client.get("/api/v1/planes")
    assert planes_resp.status_code == 200
    plane_ids = {p["id"] for p in planes_resp.json()["planes"]}
    assert {"llm", "slm", "fabric", "streaming_3d"}.issubset(plane_ids)

    # 2. ReCoSplat 256-view hybrid_selective with Render-and-Compare (RTX 6000 Ada 48 GB profile)
    payload_256 = {
        "num_views": 256,
        "chunk_size": 8,
        "kv_compression_mode": "hybrid_selective",
        "render_compare_enabled": True,
        "pose_mode": "unposed_uncalibrated",
        "gpu_vram_gb": 48.0,
    }
    r1 = client.post("/api/v1/bench/streaming-3d", json=payload_256)
    r2 = client.post("/api/v1/bench/streaming-3d", json=payload_256)
    assert r1.status_code == 200
    assert r2.status_code == 200
    b1, b2 = r1.json(), r2.json()

    # Deterministic result + SHA-256 receipt with plane="streaming_3d"
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["plane"] == "streaming_3d"
    assert b1["receipt"]["receipt_id"].startswith("rcpt_streaming_3d_")
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]

    res_256 = b1["result"]
    assert res_256["kv_reduction_pct"] > 90.0
    assert res_256["fits_gpu_vram"] is True
    assert 43.0 <= res_256["avg_fps"] <= 47.0
    assert 39.0 <= res_256["tail_fps"] <= 43.0
    assert abs(res_256["estimated_psnr_db"] - 20.220) < 1e-3
    assert res_256["anytime_renderable"] is True
    assert res_256["source_citation"] == "Cheng et al., ReCoSplat (arXiv:2603.09968, 2026)"
    assert res_256["simulation_mode"] == "deterministic_zero_gpu_recosplat_model"
    assert res_256["hardware_validated"] is False
    assert res_256["review_status"] == "draft_awaiting_meaning_review"
    assert res_256["claims_allowed"] is False
    assert res_256["disproof_condition"]

    # 3. 600-view hybrid_selective stays < 12 GiB peak VRAM with > 90% KV reduction
    r_600_hybrid = client.post(
        "/api/v1/bench/streaming-3d",
        json={**payload_256, "num_views": 600, "kv_compression_mode": "hybrid_selective"},
    )
    assert r_600_hybrid.status_code == 200
    res_600_hybrid = r_600_hybrid.json()["result"]
    assert res_600_hybrid["kv_reduction_pct"] > 90.0
    assert res_600_hybrid["peak_vram_gb"] < 12.0
    assert res_600_hybrid["fits_gpu_vram"] is True

    # 4. 600-view full_kv exceeds 48 GB VRAM (OOM)
    r_600_full = client.post(
        "/api/v1/bench/streaming-3d",
        json={**payload_256, "num_views": 600, "kv_compression_mode": "full_kv"},
    )
    assert r_600_full.status_code == 200
    res_600_full = r_600_full.json()["result"]
    assert res_600_full["peak_vram_gb"] > 48.0
    assert res_600_full["fits_gpu_vram"] is False

    # 5. Disabling Render-and-Compare degrades PSNR and increases pose drift residual
    r_no_rc = client.post(
        "/api/v1/bench/streaming-3d",
        json={**payload_256, "render_compare_enabled": False},
    )
    assert r_no_rc.status_code == 200
    res_no_rc = r_no_rc.json()["result"]
    assert res_256["estimated_psnr_db"] > res_no_rc["estimated_psnr_db"]
    assert res_256["pose_drift_residual_index"] < res_no_rc["pose_drift_residual_index"]

    # 6. Audit chain remains valid after all streaming_3d receipts
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_bench_wam_mot_zero_inference_tax_and_unlabeled_scaling() -> None:
    # 1. Verify /api/v1/planes exposes wam_mot as 5th pluggable plane
    planes_resp = client.get("/api/v1/planes")
    assert planes_resp.status_code == 200
    plane_ids = {p["id"] for p in planes_resp.json()["planes"]}
    assert {"llm", "slm", "fabric", "streaming_3d", "wam_mot"}.issubset(plane_ids)

    # 2. DriveMoT-DINO NAVSIM-only (0 extra unlabeled hrs, plugin_pruned_at_inference)
    payload_0h = {
        "expert_mode": "plugin_pruned_at_inference",
        "teacher_type": "dinov3",
        "unlabeled_video_hours": 0,
        "corruption_severity": 0.0,
        "target_hz": 10.0,
        "gpu_tier": "orin_agx_64gb",
    }
    r1 = client.post("/api/v1/bench/wam-mot", json=payload_0h)
    r2 = client.post("/api/v1/bench/wam-mot", json=payload_0h)
    assert r1.status_code == 200
    assert r2.status_code == 200
    b1, b2 = r1.json(), r2.json()

    # Deterministic result + SHA-256 receipt with plane="wam_mot"
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["plane"] == "wam_mot"
    assert b1["receipt"]["receipt_id"].startswith("rcpt_wam_mot_")
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]

    res_0h = b1["result"]
    assert res_0h["expert_inference_tax_ms"] == 0.0
    assert res_0h["total_planning_latency_ms"] == res_0h["backbone_latency_ms"]
    assert res_0h["control_budget_ms"] == 100.0
    assert res_0h["meets_control_hz"] is True
    assert abs(res_0h["estimated_navhard_epdms"] - 41.0) < 1e-6
    assert res_0h["source_citation"] == "DriveMoT (arXiv:2612.12541, 2026)"
    assert res_0h["simulation_mode"] == "deterministic_zero_gpu_drivemot_model"
    assert res_0h["hardware_validated"] is False
    assert res_0h["review_status"] == "draft_awaiting_meaning_review"
    assert res_0h["claims_allowed"] is False
    assert res_0h["disproof_condition"]

    # 3. Scaling to 1,000 unlabeled driving video hours lifts navhard EPDMS 41.0 -> 43.9
    r_1000h = client.post(
        "/api/v1/bench/wam-mot",
        json={**payload_0h, "unlabeled_video_hours": 1000},
    )
    assert r_1000h.status_code == 200
    res_1000h = r_1000h.json()["result"]
    assert res_1000h["expert_inference_tax_ms"] == 0.0
    assert abs(res_1000h["estimated_navhard_epdms"] - 43.9) < 1e-6

    # 4. Always-on visual expert incurs positive inference tax (> 0 ms) and misses 10 Hz on Orin AGX
    r_always_on = client.post(
        "/api/v1/bench/wam-mot",
        json={**payload_0h, "expert_mode": "always_on_visual_expert"},
    )
    assert r_always_on.status_code == 200
    res_always_on = r_always_on.json()["result"]
    assert res_always_on["expert_inference_tax_ms"] > 0.0
    assert res_always_on["total_planning_latency_ms"] > res_0h["total_planning_latency_ms"]
    assert res_always_on["meets_control_hz"] is False

    # 5. No visual expert has 0 ms tax but lower baseline EPDMS and steeper corruption drop
    r_no_expert = client.post(
        "/api/v1/bench/wam-mot",
        json={**payload_0h, "expert_mode": "no_visual_expert", "corruption_severity": 0.5},
    )
    r_pruned_corrupt = client.post(
        "/api/v1/bench/wam-mot",
        json={**payload_0h, "corruption_severity": 0.5},
    )
    assert r_no_expert.status_code == 200
    assert r_pruned_corrupt.status_code == 200
    assert r_no_expert.json()["result"]["expert_inference_tax_ms"] == 0.0
    assert (
        r_pruned_corrupt.json()["result"]["estimated_navhard_epdms"]
        > r_no_expert.json()["result"]["estimated_navhard_epdms"]
    )

    # 6. Audit chain remains valid after all wam_mot receipts
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_embodied_5plane_pipeline_pass_and_breaches() -> None:
    # 1. Passing embodied budget on Thor 128 GB (10 Hz, 256 views, hybrid_selective, pruned expert)
    pass_payload = {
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
    r1 = client.post("/api/v1/pipeline/embodied", json=pass_payload)
    r2 = client.post("/api/v1/pipeline/embodied", json=pass_payload)
    assert r1.status_code == 200
    assert r2.status_code == 200
    b1, b2 = r1.json(), r2.json()

    assert b1["result"] == b2["result"]
    assert b1["receipt"]["plane"] == "embodied_5plane"
    assert b1["receipt"]["receipt_id"].startswith("rcpt_embodied_5plane_")
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]

    res = b1["result"]
    assert res["simulation_mode"] == "deterministic_zero_gpu_5plane_embodied"
    assert res["hardware_validated"] is False
    assert res["review_status"] == "draft_awaiting_meaning_review"
    assert res["claims_allowed"] is False
    assert res["control_budget_ms"] == 100.0
    assert res["meets_control_hz"] is True
    assert res["fits_edge_vram"] is True
    assert res["embodied_verdict"] == "PASS_EMBODIED_BUDGET"
    assert res["kv_reduction_pct"] > 90.0
    assert abs(res["estimated_navhard_epdms"] - 43.9) < 1e-6
    assert abs(res["estimated_psnr_db"] - 20.220) < 1e-3

    wf = res["embodied_waterfall_ms"]
    expected_keys = {
        "wire_and_fabric_ms",
        "slm_router_ms",
        "streaming_3d_update_ms",
        "wam_backbone_ms",
        "wam_expert_tax_ms",
    }
    assert set(wf.keys()) == expected_keys
    assert wf["wam_expert_tax_ms"] == 0.0
    assert abs(sum(wf.values()) - res["e2e_control_cycle_ms"]) < 0.05

    # 2. Control Hz breach: Orin AGX 64 GB with always_on_visual_expert at 10 Hz
    hz_breach_resp = client.post(
        "/api/v1/pipeline/embodied",
        json={
            **pass_payload,
            "gpu_tier": "orin_agx_64gb",
            "expert_mode": "always_on_visual_expert",
            "target_hz": 10.0,
        },
    )
    assert hz_breach_resp.status_code == 200
    hz_res = hz_breach_resp.json()["result"]
    assert hz_res["fits_edge_vram"] is True
    assert hz_res["meets_control_hz"] is False
    assert hz_res["embodied_waterfall_ms"]["wam_expert_tax_ms"] > 0.0
    assert hz_res["embodied_verdict"] == "BREACH_CONTROL_HZ"

    # 3. Edge VRAM breach: RTX 6000 Ada (48 GB) with 600 views and full_kv
    vram_breach_resp = client.post(
        "/api/v1/pipeline/embodied",
        json={
            **pass_payload,
            "gpu_tier": "rtx_6000_ada",
            "num_views": 600,
            "kv_compression_mode": "full_kv",
        },
    )
    assert vram_breach_resp.status_code == 200
    vram_res = vram_breach_resp.json()["result"]
    assert vram_res["fits_edge_vram"] is False
    assert vram_res["combined_peak_vram_gb"] > vram_res["gpu_vram_cap_gb"]
    assert vram_res["embodied_verdict"] == "BREACH_EDGE_VRAM"


def test_multi_workspace_isolation_and_v6_sqlite_migration(tmp_path: Path) -> None:
    ws_pod = "robot-pod-a"

    # Stamp workspace-scoped records across all 4 tables via API
    emb_resp = client.post(
        "/api/v1/pipeline/embodied",
        json={"workspace_id": ws_pod, "gpu_tier": "thor_128gb", "target_hz": 10.0},
    )
    assert emb_resp.status_code == 200
    pod_receipt_id = emb_resp.json()["receipt"]["receipt_id"]

    rollout_resp = client.post(
        "/api/v1/rollouts",
        json={
            "name": "Robot Pod A Embodied Rollout",
            "candidate_label": "thor_128gb_recosplat_drivemot",
            "baseline_label": "orin_agx_baseline",
            "workspace_id": ws_pod,
        },
    )
    assert rollout_resp.status_code == 200
    assert rollout_resp.json()["rollout"]["workspace_id"] == ws_pod

    rev_resp = client.post(
        "/api/v1/reviews",
        json={
            "target_receipt_id": pod_receipt_id,
            "decision": "revise",
            "reviewer_role": "robotics_lead",
            "note": "Awaiting live Thor hardware trace.",
            "workspace_id": ws_pod,
        },
    )
    assert rev_resp.status_code == 200
    assert rev_resp.json()["review"]["workspace_id"] == ws_pod

    cal_resp = client.post(
        "/api/v1/telemetry/calibrate",
        json={
            "predicted_ttft_ms": 65.0,
            "predicted_tpot_ms": 12.0,
            "observed_ttft_ms": 68.0,
            "observed_tpot_ms": 12.5,
            "observed_gpu_util_pct": 71.0,
            "observed_rdma_gbps": 280.0,
            "source_kind": "synthetic_replay",
            "cluster_label": "robot-pod-a-sim",
            "workspace_id": ws_pod,
        },
    )
    assert cal_resp.status_code == 200
    assert cal_resp.json()["workspace_id"] == ws_pod

    # Query with ?workspace_id=robot-pod-a returns ONLY robot-pod-a records
    pod_chain = client.get(f"/api/v1/audit/chain?workspace_id={ws_pod}").json()
    default_chain = client.get("/api/v1/audit/chain?workspace_id=default").json()
    assert pod_chain["valid"] is True
    assert pod_chain["workspace_id"] == ws_pod
    assert len(pod_chain["entries"]) >= 2
    assert all(
        e["receipt"]["inputs"].get("workspace_id") == ws_pod
        for e in pod_chain["entries"]
    )
    assert len(default_chain["entries"]) >= 3
    assert all(
        e["receipt"]["receipt_id"] != pod_receipt_id
        for e in default_chain["entries"]
    )

    pod_rollouts = client.get(f"/api/v1/rollouts?workspace_id={ws_pod}").json()
    assert pod_rollouts["total_rollouts"] == 1
    assert pod_rollouts["rollouts"][0]["workspace_id"] == ws_pod

    pod_reviews = client.get(f"/api/v1/reviews?workspace_id={ws_pod}").json()
    assert pod_reviews["total_reviews"] == 1
    assert pod_reviews["reviews"][0]["workspace_id"] == ws_pod

    pod_cals = client.get(f"/api/v1/telemetry/calibrations?workspace_id={ws_pod}").json()
    assert pod_cals["total_calibrations"] == 1
    assert pod_cals["calibrations"][0]["workspace_id"] == ws_pod

    # Verify automatic ALTER TABLE migration on a legacy v6 SQLite DB without workspace_id
    import sqlite3

    legacy_db = tmp_path / "legacy_v6.db"
    conn = sqlite3.connect(str(legacy_db))
    conn.execute(
        """
        CREATE TABLE audit_entries (
            idx INTEGER PRIMARY KEY,
            prev_hash TEXT NOT NULL,
            entry_hash TEXT NOT NULL,
            signature TEXT NOT NULL,
            receipt_json TEXT NOT NULL,
            created_at_utc TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE meaning_reviews (
            id TEXT PRIMARY KEY,
            target_receipt_id TEXT NOT NULL,
            decision TEXT NOT NULL,
            reviewer_role TEXT NOT NULL,
            note TEXT NOT NULL,
            claims_allowed INTEGER NOT NULL,
            created_at_utc TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE telemetry_calibrations (
            id TEXT PRIMARY KEY,
            source_kind TEXT NOT NULL,
            summary_json TEXT NOT NULL,
            created_at_utc TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE rollouts (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            candidate_label TEXT NOT NULL,
            baseline_label TEXT NOT NULL,
            stage TEXT NOT NULL,
            status TEXT NOT NULL,
            guardrails_json TEXT NOT NULL,
            history_json TEXT NOT NULL,
            receipt_id TEXT NOT NULL,
            created_at_utc TEXT NOT NULL,
            updated_at_utc TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()

    migrated = LedgerStore(db_path=legacy_db, seed_genesis=True)
    assert len(migrated.entries(workspace_id="default")) == 3
    assert len(migrated.entries(workspace_id="robot-pod-a")) == 0
    migrated.append("embodied_5plane", {"k": 1}, {"v": 2}, workspace_id="robot-pod-a")
    assert len(migrated.entries(workspace_id="robot-pod-a")) == 1
    migrated.close()


def test_real_silicon_capture_kit_dry_runs(tmp_path: Path) -> None:
    # 1. capture_vllm_trace.py --sample-file ... --dry-run
    sample_prom = tmp_path / "sample_vllm.prom"
    sample_prom.write_text(
        'vllm:time_to_first_token_seconds{quantile="0.99"} 0.185\n'
        'vllm:time_per_output_token_seconds{quantile="0.99"} 0.019\n'
        'DCGM_FI_DEV_GPU_UTIL{gpu="0"} 81.2\n'
        'pts_rdma_gbps{nic="mlx5_0"} 325.0\n',
        encoding="utf-8",
    )
    p_vllm = subprocess.run(
        [
            sys.executable,
            str(REPO_ROOT / "scripts" / "capture_vllm_trace.py"),
            "--sample-file",
            str(sample_prom),
            "--predicted-ttft",
            "180.0",
            "--predicted-tpot",
            "20.0",
            "--cluster",
            "h100-pod-01",
            "--workspace-id",
            "robot-pod-a",
            "--dry-run",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert p_vllm.returncode == 0, p_vllm.stdout + p_vllm.stderr
    vllm_out = json.loads(p_vllm.stdout)
    assert vllm_out["mode"] == "dry_run"
    assert vllm_out["extracted_metrics"]["observed_ttft_ms"] == 185.0
    assert vllm_out["extracted_metrics"]["observed_tpot_ms"] == 19.0
    assert vllm_out["ingest_payload"]["workspace_id"] == "robot-pod-a"

    # 2. capture_dcgm_nic.py --dry-run
    p_dcgm = subprocess.run(
        [
            sys.executable,
            str(REPO_ROOT / "scripts" / "capture_dcgm_nic.py"),
            "--cluster",
            "cpu-devbox",
            "--workspace-id",
            "robot-pod-a",
            "--dry-run",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert p_dcgm.returncode == 0, p_dcgm.stdout + p_dcgm.stderr
    dcgm_out = json.loads(p_dcgm.stdout)
    assert dcgm_out["mode"] == "dry_run"
    assert isinstance(dcgm_out["hardware_detected"], bool)
    assert dcgm_out["hardware_validated"] is False
    assert dcgm_out["operator_schema_template"]["source_kind"] == "dcgm_nic_trace"
    assert dcgm_out["operator_schema_template"]["workspace_id"] == "robot-pod-a"

    # 3. replay_wam_stream.py --dry-run
    p_wam = subprocess.run(
        [
            sys.executable,
            str(REPO_ROOT / "scripts" / "replay_wam_stream.py"),
            "--workspace-id",
            "robot-pod-a",
            "--gpu-tier",
            "thor_128gb",
            "--target-hz",
            "10.0",
            "--dry-run",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert p_wam.returncode == 0, p_wam.stdout + p_wam.stderr
    wam_out = json.loads(p_wam.stdout)
    assert wam_out["mode"] == "dry_run"
    assert wam_out["request_payload"]["workspace_id"] == "robot-pod-a"
    assert wam_out["request_payload"]["gpu_tier"] == "thor_128gb"
    assert wam_out["request_payload"]["target_hz"] == 10.0


def test_bench_mech_interp_sae_mib_and_probe_rotation() -> None:
    # 1. Verify /api/v1/planes exposes mech_interp as 6th pluggable plane
    planes_resp = client.get("/api/v1/planes")
    assert planes_resp.status_code == 200
    plane_ids = {p["id"] for p in planes_resp.json()["planes"]}
    assert {
        "llm",
        "slm",
        "fabric",
        "streaming_3d",
        "wam_mot",
        "mech_interp",
    }.issubset(plane_ids)

    # 2. Nominal healthy baseline with supervised_das and low dark matter (0.05)
    base_payload = {
        "layer_count": 32,
        "d_model": 4096,
        "sae_expansion": 16,
        "l0_sparsity": 64,
        "steering_strength": 1.0,
        "opt_pressure_steps": 0,
        "causal_method": "supervised_das",
        "dark_matter_fraction": 0.05,
    }
    r1 = client.post("/api/v1/bench/mech-interp", json=base_payload)
    r2 = client.post("/api/v1/bench/mech-interp", json=base_payload)
    assert r1.status_code == 200
    assert r2.status_code == 200
    b1, b2 = r1.json(), r2.json()

    # Deterministic result + SHA-256 receipt with plane="mech_interp"
    assert b1["result"] == b2["result"]
    assert b1["receipt"]["plane"] == "mech_interp"
    assert b1["receipt"]["receipt_id"].startswith("rcpt_mech_interp_")
    assert b1["receipt"]["sha256"] == b2["receipt"]["sha256"]

    res_base = b1["result"]
    assert res_base["sae_dict_size"] == 4096 * 16
    assert res_base["sae_vram_gb"] > 0.0
    assert res_base["sae_inference_overhead_ms"] > 0.0
    assert res_base["reconstructed_variance_pct"] == 95.0
    assert res_base["dark_matter_bypass_pct"] == 5.0
    assert abs(res_base["attribution_graph_faithfulness"] - 0.9479) < 1e-3
    assert res_base["safety_monitor_verdict"] == "MONITOR_HEALTHY"
    assert res_base["probe_rotation_deg"] == 0.0
    assert res_base["frozen_probe_bal_acc"] == 0.985
    assert res_base["refitted_probe_bal_acc"] == 0.985
    assert res_base["simulation_mode"] == "deterministic_zero_gpu_mech_interp"
    assert res_base["hardware_validated"] is False
    assert res_base["review_status"] == "draft_awaiting_meaning_review"
    assert res_base["claims_allowed"] is False
    assert len(res_base["source_citations"]) == 4
    assert res_base["disproof_condition"]

    # 3. High dark matter (0.45) degrades attribution_graph_faithfulness toward ~0.532
    r_high_dm = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "dark_matter_fraction": 0.45},
    )
    assert r_high_dm.status_code == 200
    assert abs(r_high_dm.json()["result"]["attribution_graph_faithfulness"] - 0.5322) < 1e-3

    # 4. opt_pressure_steps=150 triggers PROBE_BLINDED_BY_ROTATION
    r_rot = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "opt_pressure_steps": 150},
    )
    assert r_rot.status_code == 200
    res_rot = r_rot.json()["result"]
    assert res_rot["safety_monitor_verdict"] == "PROBE_BLINDED_BY_ROTATION"
    assert res_rot["probe_rotation_deg"] >= 90.0
    assert res_rot["frozen_probe_bal_acc"] < 0.55
    assert res_rot["refitted_probe_bal_acc"] >= 0.98

    # 5. steering_strength=10.0 raises collateral_drift_score vs 1.0 and warns
    r_steer = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "steering_strength": 10.0},
    )
    assert r_steer.status_code == 200
    res_steer = r_steer.json()["result"]
    assert res_steer["collateral_drift_score"] > res_base["collateral_drift_score"]
    assert abs(res_steer["collateral_drift_score"] - 2.85) < 1e-3
    assert res_steer["safety_monitor_verdict"] == "DRIFT_COLLATERAL_WARNING"

    # 6. MIB Track 2 IIA ranking: supervised_das > raw_neurons > unsupervised_sae
    r_das = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "causal_method": "supervised_das"},
    )
    r_raw = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "causal_method": "raw_neurons"},
    )
    r_sae = client.post(
        "/api/v1/bench/mech-interp",
        json={**base_payload, "causal_method": "unsupervised_sae"},
    )
    assert r_das.status_code == 200
    assert r_raw.status_code == 200
    assert r_sae.status_code == 200
    iia_das = r_das.json()["result"]["mib_track2_iia"]
    iia_raw = r_raw.json()["result"]["mib_track2_iia"]
    iia_sae = r_sae.json()["result"]["mib_track2_iia"]
    assert iia_das > iia_raw > iia_sae
    assert set(r_das.json()["result"]["mib_comparison"].keys()) == {
        "supervised_das",
        "tpd_weight_decomp",
        "raw_neurons",
        "unsupervised_sae",
    }

    # 7. Audit chain remains valid after all mech_interp receipts
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_preflight_decision_gate_pass_and_blocks() -> None:
    base_payload = {
        "candidate_name": "xPyD-70pct-SLM-Thor-Pruned-Safe",
        "workspace_id": "fleet-prod-a",
        "qps": 20.0,
        "prompt_tokens": 2048,
        "slm_share_pct": 70.0,
        "mode": "disaggregated_xpyd",
        "link_gbps": 400.0,
        "rtt_ms": 0.5,
        "rpki_enabled": True,
        "num_views": 256,
        "kv_compression_mode": "hybrid_selective",
        "expert_mode": "plugin_pruned_at_inference",
        "target_hz": 10.0,
        "gpu_tier": "thor_128gb",
        "steering_strength": 1.0,
        "opt_pressure_steps": 0,
        "dark_matter_fraction": 0.05,
    }

    # 1. Nominal healthy 6-plane candidate -> GO_FOR_CANARY
    r_go = client.post("/api/v1/decision/preflight", json=base_payload)
    assert r_go.status_code == 200
    b_go = r_go.json()
    dec_go = b_go["decision"]
    assert dec_go["overall_verdict"] == "GO_FOR_CANARY"
    assert dec_go["can_launch_canary"] is True
    assert dec_go["passed_invariants_count"] == 5
    assert dec_go["failed_invariants"] == []
    assert len(dec_go["invariants"]) == 5
    assert all(inv["ok"] is True for inv in dec_go["invariants"])
    assert dec_go["simulation_mode"] == "deterministic_zero_gpu_6plane_preflight"
    assert dec_go["hardware_validated"] is False
    assert dec_go["review_status"] == "draft_awaiting_meaning_review"
    assert dec_go["claims_allowed"] is False
    assert dec_go["smallest_unblocking_experiment"]
    assert set(dec_go["plane_summaries"].keys()) == {
        "serving_llm_slm",
        "ai_fabric",
        "streaming_3d",
        "wam_mot",
        "mech_interp",
        "audit_governance",
    }

    # SHA-256 receipt stamped onto ledger
    rcpt = b_go["receipt"]
    assert rcpt["plane"] == "decision_preflight"
    assert rcpt["receipt_id"].startswith("rcpt_decision_preflight_")
    assert len(rcpt["sha256"]) == 64
    assert b_go["ledger_head"]["index"] >= 3

    # recommended_guardrails can be passed directly into POST /api/v1/rollouts
    r_rollout = client.post(
        "/api/v1/rollouts",
        json={
            "name": "Preflight-Approved Canary",
            "candidate_label": dec_go["candidate_name"],
            "baseline_label": "Colocated · 0% SLM · FP16 · 100GbE",
            "guardrails": dec_go["recommended_guardrails"],
            "workspace_id": base_payload["workspace_id"],
        },
    )
    assert r_rollout.status_code == 200
    assert r_rollout.json()["rollout"]["stage"] == "SHADOW_0PCT"

    # 2. 150-step probe rotation -> BLOCK_SAFETY_OR_SLO (mech_safety fails)
    r_rot = client.post(
        "/api/v1/decision/preflight",
        json={**base_payload, "opt_pressure_steps": 150},
    )
    assert r_rot.status_code == 200
    dec_rot = r_rot.json()["decision"]
    assert dec_rot["overall_verdict"] == "BLOCK_SAFETY_OR_SLO"
    assert dec_rot["can_launch_canary"] is False
    assert "mech_safety" in dec_rot["failed_invariants"]
    assert dec_rot["passed_invariants_count"] == 4
    assert dec_rot["plane_summaries"]["mech_interp"]["safety_monitor_verdict"] == "PROBE_BLINDED_BY_ROTATION"

    # 3. Unpruned visual expert tax -> BLOCK_SAFETY_OR_SLO (edge_and_wam fails)
    r_tax = client.post(
        "/api/v1/decision/preflight",
        json={**base_payload, "expert_mode": "always_on_visual_expert"},
    )
    assert r_tax.status_code == 200
    dec_tax = r_tax.json()["decision"]
    assert dec_tax["overall_verdict"] == "BLOCK_SAFETY_OR_SLO"
    assert dec_tax["can_launch_canary"] is False
    assert "edge_and_wam" in dec_tax["failed_invariants"]
    assert dec_tax["plane_summaries"]["wam_mot"]["expert_inference_tax_ms"] > 0.0

    # 4. Only AI fabric fails (RPKI disabled) -> HOLD_FOR_CALIBRATION
    r_hold = client.post(
        "/api/v1/decision/preflight",
        json={**base_payload, "rpki_enabled": False},
    )
    assert r_hold.status_code == 200
    dec_hold = r_hold.json()["decision"]
    assert dec_hold["overall_verdict"] == "HOLD_FOR_CALIBRATION"
    assert dec_hold["can_launch_canary"] is False
    assert dec_hold["failed_invariants"] == ["ai_fabric"]

    # 5. Audit chain remains intact after all decision_preflight receipts
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_export_executive_dossier_cli_offline(tmp_path: Path) -> None:
    dossier_path = tmp_path / "executive_dossier.md"
    proc = subprocess.run(
        [
            sys.executable,
            str(REPO_ROOT / "scripts" / "export_executive_dossier.py"),
            "--out",
            str(dossier_path),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stdout + proc.stderr
    assert dossier_path.exists()

    content = dossier_path.read_text(encoding="utf-8")
    assert "Executive Architecture & Safety Dossier" in content
    assert "GO_FOR_CANARY" in content
    assert "5-Invariant Deployment Scorecard" in content
    assert "24-Point Pareto Frontier Recommendation" in content
    assert "NOT_RUN" in content
    assert "claims_allowed: false" in content
    assert "hardware_validated: false" in content
    assert "dossier_sha256" in content
    assert "rcpt_decision_preflight_" in content


def test_chaos_catalog_and_all_6_fault_scenarios() -> None:
    cat_resp = client.get("/api/v1/chaos/catalog")
    assert cat_resp.status_code == 200
    cat = cat_resp.json()
    assert cat["total_scenarios"] == 6
    assert len(cat["scenarios"]) == 6
    assert cat["hardware_validated"] is False
    assert cat["claims_allowed"] is False

    expected_fault_ids = {
        "roce_pfc_pause_storm",
        "gpu_hbm_ecc_throttle",
        "slm_router_collapse",
        "recosplat_kv_memory_leak",
        "drivemot_unpruned_deploy",
        "probe_monitor_nullspace_evasion",
    }
    catalog_ids = {item["fault_id"] for item in cat["scenarios"]}
    assert catalog_ids == expected_fault_ids

    allowed_actions = {
        "AUTO_ROLLBACK_TRIGGERED",
        "LOCAL_RECOMPUTE_FAILOVER",
        "CIRCUIT_BREAKER_SHED_LOAD",
    }
    expected_planes = {
        "llm",
        "slm",
        "fabric",
        "streaming_3d",
        "wam_mot",
        "mech_interp",
    }

    before_count = client.get("/api/v1/health").json()["ledger_entries"]

    for scenario in cat["scenarios"]:
        fault_id = scenario["fault_id"]
        resp = client.post(
            "/api/v1/chaos/simulate",
            json={
                "fault_id": fault_id,
                "severity": 0.9,
                "workspace_id": "chaos-prod-drill",
            },
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        chaos = body["chaos"]

        assert chaos["fault_id"] == fault_id
        assert chaos["fault_title"] == scenario["fault_title"]
        assert chaos["primary_plane"] == scenario["primary_plane"]
        assert chaos["severity"] == 0.9
        assert 0.0 <= chaos["blast_radius_score"] <= 100.0
        assert chaos["blast_radius_score"] > 0.0
        assert chaos["watchdog_action"] in allowed_actions
        assert chaos["mttr_simulated_sec"] > 0.0
        assert set(chaos["plane_impacts"].keys()) == expected_planes
        assert chaos["primary_plane"] in chaos["affected_planes"]
        for impact in chaos["plane_impacts"].values():
            assert impact["status"] in {"IMPACTED", "DEGRADED", "CONTAINED"}
            assert 0.0 <= impact["impact_pct"] <= 100.0

        delta = chaos["baseline_vs_faulted"]
        for key in (
            "ttft_delta_ms",
            "tpot_delta_ms",
            "cost_multiplier_x",
            "vram_delta_gb",
            "safety_verdict",
        ):
            assert key in delta

        pm = chaos["postmortem_markdown"]
        assert "Blameless Post-Mortem Passport" in pm
        assert "## Root Cause" in pm
        assert "## Containment Action" in pm
        assert fault_id in pm

        assert chaos["disproof_condition"]
        assert chaos["simulation_mode"] == "deterministic_zero_gpu_chaos"
        assert chaos["hardware_validated"] is False
        assert chaos["review_status"] == "draft_awaiting_meaning_review"
        assert chaos["claims_allowed"] is False

        rcpt = body["receipt"]
        assert rcpt["plane"] == "chaos_fault"
        assert rcpt["receipt_id"].startswith("rcpt_chaos_fault_")
        assert len(rcpt["sha256"]) == 64
        assert body["ledger_head"]["index"] >= 3

    after_count = client.get("/api/v1/health").json()["ledger_entries"]
    assert after_count == before_count + 6

    # Unknown fault_id must return HTTP 422
    bad_resp = client.post(
        "/api/v1/chaos/simulate",
        json={"fault_id": "nonexistent_fault_mode", "severity": 0.5},
    )
    assert bad_resp.status_code == 422

    # Audit chain remains cryptographically valid
    assert client.get("/api/v1/audit/chain").json()["valid"] is True


def test_load_test_cli_dry_run() -> None:
    cli_script = REPO_ROOT / "scripts" / "load_test.py"
    proc = subprocess.run(
        [
            sys.executable,
            str(cli_script),
            "--base-url",
            "http://127.0.0.1:8100",
            "--requests",
            "20",
            "--concurrency",
            "4",
            "--dry-run",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stdout + proc.stderr
    report = json.loads(proc.stdout)
    assert report["dry_run"] is True
    assert report["total_requests"] == 20
    assert report["concurrency"] == 4
    assert report["errors"] == 0
    for key in ("p50_ms", "p95_ms", "p99_ms", "rps"):
        assert key in report
    assert report["hardware_validated"] is False
    assert report["claims_allowed"] is False


def test_community_sandbox_presets_and_run() -> None:
    presets_resp = client.get("/api/v1/sandbox/presets")
    assert presets_resp.status_code == 200
    presets_body = presets_resp.json()
    assert presets_body["total_presets"] == 3
    assert presets_body["hardware_validated"] is False
    assert presets_body["claims_allowed"] is False
    preset_ids = [p["preset_id"] for p in presets_body["presets"]]
    assert preset_ids == [
        "cut_serving_bill",
        "catch_safety_bypass",
        "keep_robot_under_100ms",
    ]

    # Run all 3 presets deterministically and verify stamped SHA-256 receipts
    bill_resp = client.post("/api/v1/sandbox/run/cut_serving_bill")
    assert bill_resp.status_code == 200
    bill = bill_resp.json()
    assert bill["preset_id"] == "cut_serving_bill"
    assert bill["verdict"] == "SAVES_OVER_70PCT"
    assert bill["key_metrics"]["cost_savings_pct"] >= 70.0
    assert bill["hardware_validated"] is False
    assert bill["claims_allowed"] is False
    assert len(bill["entry_hash"]) == 64
    assert bill["receipt_url"] == f"/receipts/{bill['entry_hash']}"

    safety_resp = client.post("/api/v1/sandbox/run/catch_safety_bypass")
    assert safety_resp.status_code == 200
    safety = safety_resp.json()
    assert safety["verdict"] == "PROBE_BLINDED_BY_ROTATION"
    assert abs(safety["key_metrics"]["probe_rotation_deg"] - 92.44) < 0.1

    robot_resp = client.post("/api/v1/sandbox/run/keep_robot_under_100ms")
    assert robot_resp.status_code == 200
    robot = robot_resp.json()
    assert robot["verdict"] == "MEETS_100MS_BUDGET"
    assert robot["key_metrics"]["pruned_cycle_ms"] < 100.0
    assert robot["key_metrics"]["always_on_cycle_ms"] > 100.0

    # Unknown preset returns 404
    bad_preset = client.post("/api/v1/sandbox/run/nonexistent_preset")
    assert bad_preset.status_code == 404


def test_receipt_lookup_by_hash_and_prefix() -> None:
    run_resp = client.post("/api/v1/sandbox/run/cut_serving_bill")
    assert run_resp.status_code == 200
    entry_hash = run_resp.json()["entry_hash"]

    # Look up receipt by exact entry_hash and by unique 12-char prefix
    rcpt_resp = client.get(f"/api/v1/receipts/{entry_hash}")
    assert rcpt_resp.status_code == 200
    rcpt = rcpt_resp.json()
    assert rcpt["entry_hash"] == entry_hash
    assert rcpt["chain_intact"] is True
    assert rcpt["hardware_validated"] is False
    assert rcpt["claims_allowed"] is False
    assert rcpt["summary"]
    assert rcpt["storage_backend"]["engine"] in {"sqlite_memory", "sqlite_wal"}
    assert isinstance(rcpt["storage_backend"]["postgres_url_configured"], bool)

    prefix_resp = client.get(f"/api/v1/receipts/{entry_hash[:12]}")
    assert prefix_resp.status_code == 200
    assert prefix_resp.json()["entry_hash"] == entry_hash

    # Unknown receipt hash returns 404
    missing_resp = client.get("/api/v1/receipts/00000000deadbeef")
    assert missing_resp.status_code == 404


def test_rbac_role_enforcement_in_token_mode() -> None:
    protected_settings = Settings(
        data_dir=REPO_ROOT / "data",
        db_path=":memory:",
        auth_mode="token",
        write_token="rbac-test-secret",
    )
    protected_app = create_app(protected_settings)
    rbac_client = TestClient(protected_app)

    cal_payload = {
        "predicted_ttft_ms": 200.0,
        "predicted_tpot_ms": 20.0,
        "observed_ttft_ms": 210.0,
        "observed_tpot_ms": 21.0,
        "observed_gpu_util_pct": 75.0,
        "observed_rdma_gbps": 310.0,
        "source_kind": "synthetic_replay",
        "cluster_label": "rbac-test-cluster",
    }
    review_payload = {
        "target_receipt_id": "rcpt_rbac_check",
        "decision": "accept",
        "reviewer_role": "lead_approver",
        "note": "Checked calculations.",
    }

    # Viewer is rejected with 403 on write and review routes
    r_viewer_cal = rbac_client.post(
        "/api/v1/telemetry/calibrate",
        json=cal_payload,
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "viewer"},
    )
    assert r_viewer_cal.status_code == 403

    r_viewer_rev = rbac_client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "viewer"},
    )
    assert r_viewer_rev.status_code == 403

    # Engineer is allowed on calibrate (200) but blocked on human meaning review (403)
    r_eng_cal = rbac_client.post(
        "/api/v1/telemetry/calibrate",
        json=cal_payload,
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "engineer"},
    )
    assert r_eng_cal.status_code == 200

    r_eng_rev = rbac_client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "engineer"},
    )
    assert r_eng_rev.status_code == 403

    # Approver and admin are allowed on human meaning review (200)
    r_approver = rbac_client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "approver"},
    )
    assert r_approver.status_code == 200

    r_admin = rbac_client.post(
        "/api/v1/reviews",
        json={**review_payload, "decision": "revise"},
        headers={"X-PTS-API-Key": "rbac-test-secret", "X-PTS-Role": "admin"},
    )
    assert r_admin.status_code == 200


