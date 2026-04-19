from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.task import TaskPriority, TaskStatus, _normalize_tags


class ParseTaskRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class ParseTaskResponse(BaseModel):
    title: str
    description: str | None = None
    due_date: datetime | None = None
    priority: TaskPriority | None = None
    tags: list[str] = Field(default_factory=list)
    category: str | None = None
    confidence: float | None = None

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, v: Any) -> list[str]:
        return _normalize_tags(v)

    @field_validator("priority", mode="before")
    @classmethod
    def normalize_priority(cls, v: Any) -> Any:
        if isinstance(v, str):
            return v.strip().lower()
        return v

    @field_validator("due_date", mode="before")
    @classmethod
    def normalize_due_date(cls, v: Any) -> Any:
        # Accept ISO 8601 datetime strings, allow date-only outputs like "2026-04-19".
        # If the model returns natural language (e.g. "tomorrow at 3pm"), drop it to null
        # to avoid failing validation; prompt should enforce ISO output.
        if isinstance(v, str):
            s = v.strip()
            if not s:
                return None
            if len(s) == 10 and s[4] == "-" and s[7] == "-":
                return f"{s}T00:00:00Z"
            # Looks like an ISO datetime (leave parsing to pydantic)
            if len(s) >= 19 and s[4] == "-" and s[7] == "-" and ("T" in s):
                return s
            return None
        return v

    @field_validator("due_date")
    @classmethod
    def validate_due_date(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return None
        if v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v


class SuggestMetadataRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    tags: list[str] = Field(default_factory=list)
    category: str | None = None
    priority: TaskPriority | None = None


class SuggestMetadataResponse(BaseModel):
    tags: list[str] = Field(default_factory=list)
    category: str | None = None
    priority: TaskPriority | None = None
    reason: str | None = None
    confidence: float | None = None

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, v: Any) -> list[str]:
        return _normalize_tags(v)

    @field_validator("priority", mode="before")
    @classmethod
    def normalize_priority(cls, v: Any) -> Any:
        if isinstance(v, str):
            return v.strip().lower()
        return v


class BreakdownRequest(BaseModel):
    task_id: int | None = None
    title: str | None = Field(default=None, max_length=255)
    description: str | None = None


class BreakdownSubtask(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    status: TaskStatus = TaskStatus.pending
    sort_order: int = 0


class BreakdownResponse(BaseModel):
    subtasks: list[BreakdownSubtask]
    reason: str | None = None
    confidence: float | None = None


class SummarizeRequest(BaseModel):
    scope: Literal["today", "week"] = "today"
    status: TaskStatus | None = None


class SummarizeResponse(BaseModel):
    summary: str


class SemanticSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    top_k: int = Field(default=5, ge=1, le=50)


class SemanticSearchResponse(BaseModel):
    mode: Literal["semantic", "keyword_fallback"]
    items: list[dict[str, Any]]
    note: str | None = None
