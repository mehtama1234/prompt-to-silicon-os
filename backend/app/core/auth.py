"""Gateway write authentication dependency for Prompt-to-Silicon OS."""

from __future__ import annotations

import hmac
from fastapi import HTTPException, Request, status


def _extract_bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip() or None
    return None


def require_write_auth(request: Request) -> None:
    """Enforce API-key or Bearer token authentication when PTS_AUTH_MODE=token."""
    pts_state = getattr(request.app.state, "pts", None)
    if pts_state is None:
        return

    settings = pts_state.settings
    if settings.auth_mode != "token" or not settings.write_token:
        return

    api_key = request.headers.get("X-PTS-API-Key")
    bearer = _extract_bearer_token(request.headers.get("Authorization"))
    provided = api_key if api_key is not None else bearer

    if not provided or not hmac.compare_digest(provided, settings.write_token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized: valid X-PTS-API-Key or Authorization Bearer token required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
