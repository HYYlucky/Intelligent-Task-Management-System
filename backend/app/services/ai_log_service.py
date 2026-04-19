from __future__ import annotations

import time
from typing import Any

from sqlalchemy.orm import Session

from app.ai.provider import ProviderInfo
from app.models.ai_call_log import AICallLog
from app.repositories.ai_log_repository import AILogRepository


class AILogService:
    def __init__(self, repo: AILogRepository | None = None) -> None:
        self.repo = repo or AILogRepository()

    def log(
        self,
        db: Session,
        *,
        action_type: str,
        input_payload: dict[str, Any],
        provider: ProviderInfo,
        started_at: float,
        success: bool,
        output_payload: dict[str, Any] | None = None,
        error_message: str | None = None,
    ) -> None:
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        self.repo.create(
            db,
            AICallLog(
                action_type=action_type,
                input_payload=input_payload,
                output_payload=output_payload,
                provider=provider.provider,
                model_name=provider.model,
                latency_ms=latency_ms,
                success=success,
                error_message=error_message,
            ),
        )

