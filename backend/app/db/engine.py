from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine

from app.core.config import get_settings


def get_engine() -> Engine:
    settings = get_settings()
    connect_args: dict = {}
    if settings.database_url.startswith("postgresql"):
        connect_args["connect_timeout"] = 5
    return create_engine(settings.database_url, pool_pre_ping=True, connect_args=connect_args)
