from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, field_validator


class TaskStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    canceled = "canceled"


class TaskPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


def _normalize_tags(value: Any) -> list[str]:
    if value is None:
        return []
    if not isinstance(value, list):
        raise ValueError("tags must be an array of strings")
    normalized: list[str] = []
    for item in value:
        if not isinstance(item, str):
            raise ValueError("tags must be an array of strings")
        tag = item.strip().lower()
        if not tag:
            raise ValueError("tag must be non-empty")
        if len(tag) > 50:
            raise ValueError("tag is too long (max 50 chars)")
        normalized.append(tag)
    return normalized


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority = TaskPriority.medium
    tags: list[str] = Field(default_factory=list)
    category: str | None = Field(default=None, max_length=100)
    due_date: datetime | None = None

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, v: Any) -> list[str]:
        return _normalize_tags(v)

    @field_validator("due_date")
    @classmethod
    def validate_due_date(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return None
        if v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    tags: list[str] | None = None
    category: str | None = Field(default=None, max_length=100)
    due_date: datetime | None = None

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, v: Any) -> list[str] | None:
        if v is None:
            return None
        return _normalize_tags(v)

    @field_validator("due_date")
    @classmethod
    def validate_due_date(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return None
        if v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v


class SubtaskRead(BaseModel):
    id: int
    title: str
    status: TaskStatus
    sort_order: int


class TaskRead(BaseModel):
    id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    category: str | None
    due_date: datetime | None
    created_at: datetime
    updated_at: datetime
    tags: list[str]
    subtasks: list[SubtaskRead] = Field(default_factory=list)


class TaskListItem(BaseModel):
    id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    category: str | None
    due_date: datetime | None
    created_at: datetime
    updated_at: datetime
    tags: list[str]


class TaskListResponse(BaseModel):
    items: list[TaskListItem]
    page: int
    page_size: int
    total: int
