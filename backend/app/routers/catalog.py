"""SOTA taxonomy and zero-GPU verified labs catalog endpoints."""

from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, Depends, Query

from app.engines.registry import PLANE_REGISTRY
from app.state import REVIEW_STATUS, AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["catalog"])


def _subtopic_matches(subtopic: dict[str, Any], needle: str) -> bool:
    haystack_parts = [
        str(subtopic.get("name", "")),
        str(subtopic.get("research_problem", "")),
        str(subtopic.get("open_gap", "")),
        " ".join(str(x) for x in subtopic.get("solution_approaches", [])),
    ]
    return needle in " ".join(haystack_parts).lower()


@router.get("/sota")
def get_sota(
    plane: Literal["all", "llm", "slm", "fabric", "streaming_3d", "wam_mot", "mech_interp"] = Query("all"),
    limit: str | None = Query(None),
    q: str | None = Query(None),
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    needle = q.strip().lower() if q else ""
    limit_filter = limit.strip().lower() if limit and limit.strip().lower() != "all" else None

    filtered_items: list[dict[str, Any]] = []
    for topic in state.sota_topics:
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
    for p_key, spec in PLANE_REGISTRY.items():
        p_topics = [t for t in filtered_items if t["plane"] == p_key]
        planes_summary[p_key] = {
            "plane_label": spec.name,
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


@router.get("/labs")
def get_labs(
    plane: Literal["all", "llm", "slm", "fabric", "streaming_3d", "wam_mot", "mech_interp"] = Query("all"),
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    filtered = [lab for lab in state.verified_labs if plane == "all" or lab["plane"] == plane]
    return {
        "total_labs": len(filtered),
        "labs": filtered,
        "hardware_validated": False,
        "claims_allowed": False,
    }
