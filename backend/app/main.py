"""FastAPI backend and deterministic verification engine for Prompt-to-Silicon OS."""

from __future__ import annotations

import copy
import json
import os
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.engines.audit import AuditLedger, verify_chain
from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)

PLANE_CONFIG: dict[str, dict[str, str]] = {
    "llm": {
        "label": "LLM Inference",
        "sota_file": "llm-inference.json",
        "labs_file": "llm-inference-labs.json",
    },
    "slm": {
        "label": "SLM Serving",
        "sota_file": "slm-serving.json",
        "labs_file": "slm-serving-labs.json",
    },
    "fabric": {
        "label": "AI Networking & Fabrics",
        "sota_file": "networking-fabrics.json",
        "labs_file": "networking-fabrics-labs.json",
    },
}

REVIEW_STATUS = "draft_awaiting_meaning_review"


def resolve_data_dir() -> Path:
    env_override = os.environ.get("PTS_DATA_DIR")
    if env_override:
        return Path(env_override)
    return Path(__file__).resolve().parents[2] / "data"


def load_catalog(data_dir: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load and normalize SOTA taxonomy topics and zero-GPU lab verification records."""
    topics: list[dict[str, Any]] = []
    slug_to_limit: dict[str, str] = {}

    for plane_key, cfg in PLANE_CONFIG.items():
        sota_path = data_dir / "sota" / cfg["sota_file"]
        raw = json.loads(sota_path.read_text(encoding="utf-8"))
        for topic in raw.get("topics", []):
            enriched = {
                **topic,
                "plane": plane_key,
                "plane_label": cfg["label"],
            }
            topics.append(enriched)
            limit_val = topic.get("fundamental_limit")
            if limit_val:
                for key_field in ("id", "theme_slug"):
                    if topic.get(key_field):
                        slug_to_limit[str(topic[key_field])] = str(limit_val)

    labs: list[dict[str, Any]] = []
    for plane_key, cfg in PLANE_CONFIG.items():
        labs_path = data_dir / "labs" / cfg["labs_file"]
        raw = json.loads(labs_path.read_text(encoding="utf-8"))
        for lab in raw.get("labs", []):
            slug = lab.get("slug") or ""
            topic_name = lab.get("topic") or lab.get("title") or slug or lab.get("lab_id", "")
            limit_val = lab.get("fundamental_limit") or slug_to_limit.get(slug, "waiting_or_movement")
            metrics = lab.get("metrics") or {}
            takeaway = lab.get("takeaway")
            if not takeaway:
                sample_metrics = ", ".join(f"{k}={v}" for k, v in list(metrics.items())[:3])
                takeaway = f"{topic_name} ({sample_metrics})" if sample_metrics else str(topic_name)

            labs.append(
                {
                    "plane": plane_key,
                    "plane_label": cfg["label"],
                    "lab_id": lab.get("lab_id", ""),
                    "topic": topic_name,
                    "fundamental_limit": limit_val,
                    "metrics": metrics,
                    "takeaway": takeaway,
                }
            )

    return topics, labs


class LLMBenchRequest(BaseModel):
    qps: float = Field(12.0, gt=0.0, le=10000.0)
    prompt_tokens: int = Field(2048, ge=16, le=262144)
    kv_hit_rate: float = Field(0.5, ge=0.0, le=1.0)
    mode: Literal["colocated", "disaggregated_xpyd"] = "disaggregated_xpyd"
    batch_size: int = Field(32, ge=1, le=2048)
    tp_size: int = Field(4, ge=1, le=64)


class SLMBenchRequest(BaseModel):
    slm_share_pct: float = Field(70.0, ge=0.0, le=100.0)
    qps: float = Field(25.0, gt=0.0, le=100000.0)
    quant_bits: Literal[4, 8, 16] = 4
    eagle_alpha: float = Field(0.75, ge=0.0, lt=1.0)
    device_tier: Literal["phone_8gb", "laptop_16gb", "gpu_24gb", "h100_80gb"] = "gpu_24gb"


class FabricBenchRequest(BaseModel):
    link_gbps: float = Field(400.0, gt=0.0, le=3200.0)
    buffer_bdp: float = Field(2.0, ge=0.1, le=50.0)
    rtt_ms: float = Field(0.5, gt=0.0, le=500.0)
    kv_gb: float = Field(4.0, gt=0.0, le=512.0)
    cheater_beta: float = Field(0.85, ge=0.1, le=0.99)
    rpki_enabled: bool = True


class AuditVerifyRequest(BaseModel):
    entries: list[dict[str, Any]] | None = None
    tamper_index: int | None = Field(default=None, ge=0)


app = FastAPI(
    title="Prompt-to-Silicon OS Verification Engine",
    version="0.1.0",
    description="Deterministic zero-GPU serving simulators, SOTA taxonomy API, and SHA-256 hash-chained audit ledger.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8100",
        "http://127.0.0.1:8100",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = resolve_data_dir()
SOTA_TOPICS, VERIFIED_LABS = load_catalog(DATA_DIR)
LEDGER = AuditLedger(seed_genesis=True)


def _subtopic_matches(subtopic: dict[str, Any], needle: str) -> bool:
    haystack_parts = [
        str(subtopic.get("name", "")),
        str(subtopic.get("research_problem", "")),
        str(subtopic.get("open_gap", "")),
        " ".join(str(x) for x in subtopic.get("solution_approaches", [])),
    ]
    return needle in " ".join(haystack_parts).lower()


@app.get("/api/v1/health")
def health() -> dict[str, Any]:
    total_subtopics = sum(len(t.get("subtopics", [])) for t in SOTA_TOPICS)
    return {
        "status": "ok",
        "sota_topics": len(SOTA_TOPICS),
        "sota_subtopics": total_subtopics,
        "verified_labs": len(VERIFIED_LABS),
        "ledger_entries": len(LEDGER),
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": REVIEW_STATUS,
    }


@app.get("/api/v1/sota")
def get_sota(
    plane: Literal["all", "llm", "slm", "fabric"] = Query("all"),
    limit: str | None = Query(None),
    q: str | None = Query(None),
) -> dict[str, Any]:
    needle = q.strip().lower() if q else ""
    limit_filter = limit.strip().lower() if limit and limit.strip().lower() != "all" else None

    filtered_items: list[dict[str, Any]] = []
    for topic in SOTA_TOPICS:
        if plane != "all" and topic["plane"] != plane:
            continue
        if limit_filter and str(topic.get("fundamental_limit", "")).lower() != limit_filter:
            continue

        if needle:
            topic_header_matches = (
                needle in str(topic.get("topic", "")).lower()
                or needle in str(topic.get("core_why_question", "")).lower()
            )
            subtopics = topic.get("subtopics", [])
            if topic_header_matches:
                matched_subs = subtopics
            else:
                matched_subs = [s for s in subtopics if _subtopic_matches(s, needle)]
            if not matched_subs:
                continue
            filtered_items.append({**topic, "subtopics": matched_subs})
        else:
            filtered_items.append(topic)

    planes_summary: dict[str, dict[str, Any]] = {}
    for p_key, cfg in PLANE_CONFIG.items():
        p_topics = [t for t in filtered_items if t["plane"] == p_key]
        planes_summary[p_key] = {
            "plane_label": cfg["label"],
            "topics": len(p_topics),
            "subtopics": sum(len(t.get("subtopics", [])) for t in p_topics),
        }

    return {
        "total_topics": len(filtered_items),
        "total_subtopics": sum(len(t.get("subtopics", [])) for t in filtered_items),
        "planes": planes_summary,
        "items": filtered_items,
        "review_status": REVIEW_STATUS,
        "claims_allowed": False,
    }


@app.get("/api/v1/labs")
def get_labs(
    plane: Literal["all", "llm", "slm", "fabric"] = Query("all"),
) -> dict[str, Any]:
    filtered = [lab for lab in VERIFIED_LABS if plane == "all" or lab["plane"] == plane]
    return {
        "total_labs": len(filtered),
        "labs": filtered,
        "hardware_validated": False,
        "claims_allowed": False,
    }


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


@app.post("/api/v1/bench/llm")
def bench_llm(payload: LLMBenchRequest) -> dict[str, Any]:
    inputs = payload.model_dump()
    result = simulate_llm_inference(**inputs)
    entry = LEDGER.append("llm", inputs, result)
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@app.post("/api/v1/bench/slm")
def bench_slm(payload: SLMBenchRequest) -> dict[str, Any]:
    inputs = payload.model_dump()
    result = simulate_slm_serving(**inputs)
    entry = LEDGER.append("slm", inputs, result)
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@app.post("/api/v1/bench/fabric")
def bench_fabric(payload: FabricBenchRequest) -> dict[str, Any]:
    inputs = payload.model_dump()
    result = simulate_ai_fabric(**inputs)
    entry = LEDGER.append("fabric", inputs, result)
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@app.get("/api/v1/audit/chain")
def get_audit_chain() -> dict[str, Any]:
    entries = LEDGER.entries()
    verification = verify_chain(entries)
    return {
        "valid": verification["valid"],
        "checked_count": verification["checked_count"],
        "entries": entries,
        "head_hash": LEDGER.head_hash,
        "hardware_validated": False,
        "claims_allowed": False,
    }


@app.post("/api/v1/audit/verify")
def post_audit_verify(payload: AuditVerifyRequest | None = None) -> dict[str, Any]:
    if payload and payload.entries is not None:
        return verify_chain(payload.entries)

    entries = LEDGER.entries()
    if payload and payload.tamper_index is not None:
        idx = payload.tamper_index
        if idx >= len(entries):
            raise HTTPException(
                status_code=400,
                detail=f"tamper_index {idx} out of range for ledger of length {len(entries)}.",
            )
        tampered = copy.deepcopy(entries)
        # Perform a deterministic 1-byte mutation on a copy without mutating live ledger state
        orig_plane = str(tampered[idx]["receipt"].get("plane", "x"))
        flipped = ("X" if orig_plane[0] != "X" else "Y") + orig_plane[1:]
        tampered[idx]["receipt"]["plane"] = flipped
        return verify_chain(tampered)

    return verify_chain(entries)
