from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.subtask import Subtask
from app.repositories.task_repository import TaskRepository


class SubtaskService:
    def __init__(self, repo: TaskRepository | None = None) -> None:
        self.repo = repo or TaskRepository()

    def add(self, db: Session, task_id: int, subtask: Subtask) -> Subtask:
        self.repo.create_subtask(db, task_id, subtask)
        return subtask

    def update(self, db: Session, task_id: int, subtask_id: int, values: dict) -> None:
        ok = self.repo.update_subtask(db, task_id, subtask_id, values)
        if not ok:
            raise HTTPException(status_code=404, detail="Subtask not found")

    def delete(self, db: Session, task_id: int, subtask_id: int) -> None:
        ok = self.repo.delete_subtask(db, task_id, subtask_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Subtask not found")

