from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.errors import register_exception_handlers


def _load_env() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    # For local dev, prefer repo-root `.env` over inherited environment.
    # This avoids confusion when env vars were set previously in the shell/system.
    app_env = (os.getenv("APP_ENV") or "dev").lower()
    override = app_env != "test"
    load_dotenv(repo_root / ".env", override=override)


_load_env()
settings = get_settings()

app = FastAPI(title="Intelligent Task Management System", version="0.1.0")

cors_kwargs: dict = {
    "allow_origins": settings.cors_origins,
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
if settings.app_env.lower() == "dev":
    cors_kwargs["allow_origin_regex"] = r"^http://(localhost|127\.0\.0\.1):\d+$"

app.add_middleware(CORSMiddleware, **cors_kwargs)

register_exception_handlers(app)
app.include_router(api_router, prefix=settings.api_prefix)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
