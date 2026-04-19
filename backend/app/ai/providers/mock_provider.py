from __future__ import annotations

import math
import re
from datetime import datetime, timedelta, timezone
from typing import Any

from app.ai.provider import LLMProvider, ProviderInfo
from zoneinfo import ZoneInfo


def _now_local() -> datetime:
    return datetime.now(tz=ZoneInfo("Asia/Shanghai"))


def _extract_due_date(text: str) -> datetime | None:
    t = text.lower()
    base = _now_local()

    if "tomorrow" in t or "明天" in text:
        base = base + timedelta(days=1)
    elif "today" in t or "今天" in text:
        base = base
    else:
        return None

    # 3pm / 15:00 / 下午三点
    m = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b", t)
    hour = 9
    minute = 0
    if m:
        hour = int(m.group(1))
        minute = int(m.group(2) or "0")
        ap = m.group(3)
        if ap == "pm" and hour < 12:
            hour += 12
        if ap == "am" and hour == 12:
            hour = 0
    elif "下午三点" in text or "下午3点" in text:
        hour = 15

    local_dt = base.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return local_dt.astimezone(timezone.utc)


def _priority(text: str) -> str:
    t = text.lower()
    if "high" in t or "urgent" in t or "高" in text:
        return "high"
    if "low" in t or "不急" in text:
        return "low"
    return "medium"


def _category_and_tags(text: str) -> tuple[str | None, list[str]]:
    t = text.lower()
    tags: list[str] = []
    if "interview" in t or "面试" in text:
        tags.append("interview")
    if "grocery" in t or "groceries" in t or "shopping" in t or "买" in text:
        tags.append("shopping")
    if "work" in t or "project" in t or "工作" in text:
        tags.append("work")

    category = "work" if ("interview" in t or "work" in t or "面试" in text or "工作" in text) else "personal"
    if not tags:
        tags = [category]
    return category, tags[:5]


def _hash_embedding(text: str, dim: int = 64) -> list[float]:
    vec = [0.0] * dim
    for token in re.findall(r"[a-zA-Z0-9]+|[\u4e00-\u9fff]+", text.lower()):
        h = 0
        for ch in token:
            h = (h * 131 + ord(ch)) % (2**32)
        idx = h % dim
        vec[idx] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


class MockProvider(LLMProvider):
    @property
    def info(self) -> ProviderInfo:
        return ProviderInfo(provider="mock", model="mock-v1")

    def parse_task_from_text(self, text: str) -> dict[str, Any]:
        category, tags = _category_and_tags(text)
        due = _extract_due_date(text)
        return {
            "title": (text.strip()[:80] or "New task"),
            "description": "Parsed from natural language input (mock).",
            "due_date": due.isoformat().replace("+00:00", "Z") if due else None,
            "priority": _priority(text),
            "tags": tags,
            "category": category,
            "confidence": 0.75,
        }

    def suggest_task_metadata(self, payload: dict[str, Any]) -> dict[str, Any]:
        title = str(payload.get("title") or "")
        desc = str(payload.get("description") or "")
        text = f"{title} {desc}".strip()
        category, tags = _category_and_tags(text)
        pr = _priority(text)
        return {
            "tags": tags,
            "category": category,
            "priority": pr,
            "reason": "Heuristic suggestion based on keywords (mock).",
            "confidence": 0.6,
        }

    def breakdown_task(self, payload: dict[str, Any]) -> dict[str, Any]:
        title = str(payload.get("title") or "Task")
        if "interview" in title.lower() or "面试" in title:
            subtasks = ["Review projects", "Practice questions", "Update resume", "Mock interview"]
        else:
            subtasks = ["Clarify requirements", "Draft a plan", "Execute steps", "Review results"]
        return {
            "subtasks": [{"title": s, "status": "pending", "sort_order": i} for i, s in enumerate(subtasks[:7])],
            "reason": "Template breakdown (mock).",
            "confidence": 0.65,
        }

    def summarize_tasks(self, payload: dict[str, Any]) -> dict[str, Any]:
        items = payload.get("items") or []
        pending = [x for x in items if x.get("status") in ("pending", "in_progress")]
        completed = [x for x in items if x.get("status") == "completed"]
        return {
            "summary": f"Pending/In progress: {len(pending)}. Completed: {len(completed)}. (mock summary)"
        }

    def embed_text(self, text: str) -> list[float] | None:
        return _hash_embedding(text, dim=64)
