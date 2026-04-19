from __future__ import annotations

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.models.task_embedding import TaskEmbedding


class TaskEmbeddingRepository:
    def upsert(self, db: Session, task_id: int, embedding: list[float]) -> None:
        existing = db.execute(select(TaskEmbedding).where(TaskEmbedding.task_id == task_id)).scalar_one_or_none()
        if existing is None:
            db.add(TaskEmbedding(task_id=task_id, embedding=embedding))
            return
        db.execute(update(TaskEmbedding).where(TaskEmbedding.task_id == task_id).values(embedding=embedding))

    def delete(self, db: Session, task_id: int) -> None:
        db.execute(delete(TaskEmbedding).where(TaskEmbedding.task_id == task_id))

    def list_all(self, db: Session, limit: int = 500) -> list[TaskEmbedding]:
        stmt = select(TaskEmbedding).limit(limit)
        return list(db.execute(stmt).scalars().all())

    def get(self, db: Session, task_id: int) -> TaskEmbedding | None:
        return db.execute(select(TaskEmbedding).where(TaskEmbedding.task_id == task_id)).scalar_one_or_none()

