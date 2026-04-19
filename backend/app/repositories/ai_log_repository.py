from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.ai_call_log import AICallLog


class AILogRepository:
    def create(self, db: Session, log: AICallLog) -> AICallLog:
        db.add(log)
        db.flush()
        return log

