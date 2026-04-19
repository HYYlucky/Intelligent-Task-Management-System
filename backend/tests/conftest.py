from __future__ import annotations

import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.engine import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
import app.models  # noqa: F401


def _make_engine() -> Engine | None:
    url = os.getenv("DATABASE_URL")
    if not url:
        return None
    # Keep it simple: integration tests require Postgres (JSONB/ARRAY types).
    return create_engine(url, pool_pre_ping=True)


def _truncate_all(db: Session) -> None:
    db.execute(
        text(
            """
            TRUNCATE
              task_tags,
              subtasks,
              task_embeddings,
              ai_call_logs,
              tasks,
              tags
            RESTART IDENTITY CASCADE;
            """
        )
    )


@pytest.fixture(scope="session")
def engine() -> Engine:
    os.environ.setdefault("APP_ENV", "test")
    os.environ.setdefault("LLM_PROVIDER", "mock")

    eng = _make_engine()
    if eng is None:
        pytest.skip("DATABASE_URL is not set; integration tests require Postgres.")

    try:
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as e:  # pragma: no cover
        pytest.skip(f"Cannot connect to DATABASE_URL: {e}")

    # Clean, then create schema via ORM metadata (MVP).
    Base.metadata.drop_all(eng)
    Base.metadata.create_all(eng)
    return eng


@pytest.fixture()
def db(engine: Engine) -> Generator[Session, None, None]:
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = SessionLocal()
    try:
        yield session
    finally:
        try:
            session.rollback()
            _truncate_all(session)
            session.commit()
        except Exception:
            session.rollback()
        session.close()


@pytest.fixture()
def client(db: Session) -> Generator[TestClient, None, None]:
    # Import app after env is set (APP_ENV=test prevents .env override).
    from app.main import app
    from app.db.session import get_db

    def _override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

