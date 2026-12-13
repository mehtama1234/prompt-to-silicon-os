"""Application state container and FastAPI dependency accessor."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from fastapi import Request

from app.core.config import Settings
from app.core.observability import MetricsCollector
from app.storage.ledger_store import LedgerStore

REVIEW_STATUS = "draft_awaiting_meaning_review"


@dataclass
class AppState:
    settings: Settings
    sota_topics: list[dict[str, Any]]
    verified_labs: list[dict[str, Any]]
    ledger: LedgerStore
    metrics: MetricsCollector


def get_app_state(request: Request) -> AppState:
    return request.app.state.pts
