"""Typed environment-backed configuration for Prompt-to-Silicon OS v2.0."""

from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

DEFAULT_DEV_SIGNING_SECRET = "pts-v2-deterministic-dev-hmac-secret-do-not-use-in-prod"
DEFAULT_CORS_ORIGINS: tuple[str, ...] = (
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8100",
    "http://127.0.0.1:8100",
)


def _resolve_default_data_dir() -> Path:
    env_override = os.environ.get("PTS_DATA_DIR")
    if env_override:
        return Path(env_override)
    # Local repo layout: <repo>/backend/app/core/config.py -> parents[3]/data
    repo_data = Path(__file__).resolve().parents[3] / "data"
    if repo_data.exists():
        return repo_data
    # Container layout: /app/app/core/config.py -> parents[2]/data
    container_data = Path(__file__).resolve().parents[2] / "data"
    if container_data.exists():
        return container_data
    return repo_data


def _resolve_default_db_path() -> str:
    env_db = os.environ.get("PTS_DB_PATH")
    if env_db:
        return env_db
    if "PYTEST_CURRENT_TEST" in os.environ or "pytest" in sys.modules:
        return ":memory:"
    tmp_dir = Path("/tmp")
    if tmp_dir.exists() and os.access(tmp_dir, os.W_OK):
        return str(tmp_dir / "pts_ledger.db")
    return ":memory:"


def _parse_cors_origins(raw: str | None) -> tuple[str, ...]:
    if not raw or not raw.strip():
        return DEFAULT_CORS_ORIGINS
    origins = tuple(item.strip() for item in raw.split(",") if item.strip())
    return origins or DEFAULT_CORS_ORIGINS


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings for the FastAPI backend."""

    data_dir: Path
    db_path: str
    auth_mode: Literal["open", "token"] = "open"
    write_token: str | None = None
    signing_secret: str = DEFAULT_DEV_SIGNING_SECRET
    signing_mode: Literal["dev_hmac_sha256", "operator_hmac_sha256"] = "dev_hmac_sha256"
    cors_origins: tuple[str, ...] = DEFAULT_CORS_ORIGINS
    version: str = "10.0.0"

    @property
    def storage_mode(self) -> Literal["sqlite_memory", "sqlite_wal"]:
        return "sqlite_memory" if self.db_path == ":memory:" else "sqlite_wal"

    @classmethod
    def from_env(cls) -> Settings:
        raw_auth_mode = os.environ.get("PTS_AUTH_MODE", "open").strip().lower()
        auth_mode: Literal["open", "token"] = "token" if raw_auth_mode == "token" else "open"

        write_token = os.environ.get("PTS_WRITE_TOKEN")
        if write_token is not None:
            write_token = write_token.strip() or None

        env_signing_secret = os.environ.get("PTS_SIGNING_SECRET", "").strip()
        if env_signing_secret:
            signing_secret = env_signing_secret
            signing_mode: Literal["dev_hmac_sha256", "operator_hmac_sha256"] = "operator_hmac_sha256"
        else:
            signing_secret = DEFAULT_DEV_SIGNING_SECRET
            signing_mode = "dev_hmac_sha256"

        return cls(
            data_dir=_resolve_default_data_dir(),
            db_path=_resolve_default_db_path(),
            auth_mode=auth_mode,
            write_token=write_token,
            signing_secret=signing_secret,
            signing_mode=signing_mode,
            cors_origins=_parse_cors_origins(os.environ.get("PTS_CORS_ORIGINS")),
        )
