"""FastAPI v2.0 application factory and entrypoint for Prompt-to-Silicon OS."""

from __future__ import annotations

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from app.core.config import Settings
from app.core.observability import MetricsCollector, ObservabilityMiddleware
from app.routers import bench, catalog, chaos, decision, governance, health, optimizer, rollout
from app.state import AppState, get_app_state
from app.storage.catalog import load_catalog
from app.storage.ledger_store import LedgerStore


def create_app(settings: Settings | None = None) -> FastAPI:
    """Construct and wire a Prompt-to-Silicon OS v10.0 FastAPI application."""
    cfg = settings or Settings.from_env()
    sota_topics, verified_labs = load_catalog(cfg.data_dir)
    ledger = LedgerStore(
        db_path=cfg.db_path,
        signing_secret=cfg.signing_secret,
        signing_mode=cfg.signing_mode,
        seed_genesis=True,
    )
    metrics = MetricsCollector()

    application = FastAPI(
        title="Prompt-to-Silicon OS Verification Engine",
        version=cfg.version,
        description=(
            "Modular deterministic zero-GPU serving simulators, coupled end-to-end "
            "pipeline solver, counterfactual architecture optimizer, Pareto frontier "
            "sweep, real-format telemetry calibration, staged fleet rollout & canary "
            "SLO/drift watchdog, unified 6-plane pre-flight deployment decision gate, "
            "6-plane fault-injection & blast-radius chaos engine, exportable deployment "
            "evidence passports, SOTA taxonomy API, and durable SQLite WAL SHA-256 "
            "hash-chained audit ledger."
        ),
    )
    application.state.pts = AppState(
        settings=cfg,
        sota_topics=sota_topics,
        verified_labs=verified_labs,
        ledger=ledger,
        metrics=metrics,
    )

    application.add_middleware(ObservabilityMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(cfg.cors_origins),
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(catalog.router)
    application.include_router(bench.router)
    application.include_router(governance.router)
    application.include_router(optimizer.router)
    application.include_router(rollout.router)
    application.include_router(decision.router)
    application.include_router(chaos.router)

    @application.get("/metrics", include_in_schema=False)
    def prometheus_metrics(state: AppState = Depends(get_app_state)) -> PlainTextResponse:
        body = state.metrics.render_prometheus(ledger_entries=len(state.ledger))
        return PlainTextResponse(content=body, media_type="text/plain; version=0.0.4; charset=utf-8")

    return application


app = create_app()
