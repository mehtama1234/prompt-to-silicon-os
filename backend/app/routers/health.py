"""Health, readiness, liveness, and registered planes endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from app.engines.registry import PLANE_REGISTRY, list_planes
from app.state import REVIEW_STATUS, AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["health"])


@router.get("/health")
def health(state: AppState = Depends(get_app_state)) -> dict[str, Any]:
    total_subtopics = sum(len(t.get("subtopics", [])) for t in state.sota_topics)
    return {
        "status": "ok",
        "version": state.settings.version,
        "sota_topics": len(state.sota_topics),
        "sota_subtopics": total_subtopics,
        "verified_labs": len(state.verified_labs),
        "ledger_entries": len(state.ledger),
        "storage_mode": state.ledger.storage_mode,
        "auth_mode": state.settings.auth_mode,
        "signing_mode": state.settings.signing_mode,
        "registered_planes": list(PLANE_REGISTRY.keys()),
        "hardware_validated": False,
        "claims_allowed": False,
        "review_status": REVIEW_STATUS,
    }


@router.get("/health/live")
def health_live(state: AppState = Depends(get_app_state)) -> dict[str, Any]:
    return {
        "status": "alive",
        "version": state.settings.version,
    }


@router.get("/health/ready")
def health_ready(state: AppState = Depends(get_app_state)) -> dict[str, Any]:
    ledger_count = len(state.ledger)
    catalog_loaded = len(state.sota_topics) > 0 and len(state.verified_labs) > 0
    return {
        "status": "ready" if catalog_loaded else "degraded",
        "version": state.settings.version,
        "storage_mode": state.ledger.storage_mode,
        "ledger_entries": ledger_count,
        "catalog_loaded": catalog_loaded,
        "registered_planes": list(PLANE_REGISTRY.keys()),
    }


@router.get("/planes")
def get_planes() -> dict[str, Any]:
    planes = list_planes()
    return {
        "total_planes": len(planes),
        "planes": planes,
        "hardware_validated": False,
        "claims_allowed": False,
    }
