from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.task import TaskStatus


class SubtaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    status: TaskStatus = TaskStatus.pending
    sort_order: int = 0


class SubtaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    status: TaskStatus | None = None
    sort_order: int | None = None


class SubtaskRead(BaseModel):
    id: int
    task_id: int
    title: str
    status: TaskStatus
    sort_order: int

