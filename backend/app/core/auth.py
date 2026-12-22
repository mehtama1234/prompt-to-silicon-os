"""Gateway write authentication and lightweight RBAC dependencies for Prompt-to-Silicon OS."""

from __future__ import annotations

import hmac
from typing import Callable

from fastapi import HTTPException, Request, status

VALID_ROLES = frozenset({"viewer", "engineer", "approver", "admin"})


def _extract_bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip() or None
    return None


def get_request_role(request: Request) -> str:
    """Resolve the caller role from X-PTS-Role (viewer, engineer, approver, admin).

    Defaults to 'engineer' when PTS_AUTH_MODE != 'token' so local and CI flows stay compatible.
    In token mode without an explicit X-PTS-Role header, a verified write token defaults to 'admin'
    unless restricted by the header.
    """
    raw = request.headers.get("X-PTS-Role")
    if raw is not None and raw.strip():
        return raw.strip().lower()

    pts_state = getattr(request.app.state, "pts", None)
    if pts_state is not None and pts_state.settings.auth_mode == "token":
        return "admin"
    return "engineer"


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


def require_role(*allowed_roles: str) -> Callable[[Request], str]:
    """FastAPI dependency enforcing X-PTS-Role permissions when PTS_AUTH_MODE=token."""
    allowed = {r.strip().lower() for r in allowed_roles}

    def _dependency(request: Request) -> str:
        role = get_request_role(request)
        pts_state = getattr(request.app.state, "pts", None)
        if pts_state is None or pts_state.settings.auth_mode != "token":
            return role

        if role not in VALID_ROLES or role not in allowed:
            allowed_list = ", ".join(sorted(allowed))
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Forbidden: role '{role}' is not permitted on this endpoint. Required: {allowed_list}.",
            )
        return role

    return _dependency
