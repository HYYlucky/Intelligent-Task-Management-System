from __future__ import annotations

import json
import re
import time
from datetime import datetime, timezone
from typing import Any

import httpx
from zoneinfo import ZoneInfo

from app.ai.provider import LLMProvider, ProviderInfo


def _extract_json(text: str) -> dict[str, Any]:
    text = text.strip()
    try:
        return json.loads(text)
    except Exception:
        pass

    m = re.search(r"\{.*\}", text, re.DOTALL)
    if not m:
        raise ValueError("Model did not return JSON")
    return json.loads(m.group(0))


class OpenAICompatibleProvider(LLMProvider):
    def __init__(self, *, base_url: str, api_key: str, model: str, embedding_model: str | None) -> None:
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._model = model
        self._embedding_model = embedding_model

    @property
    def info(self) -> ProviderInfo:
        return ProviderInfo(provider="openai_compatible", model=self._model)

    def _post(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        url = f"{self._base_url}{path}"
        with httpx.Client(timeout=30) as client:
            r = client.post(
                url,
                headers={"Authorization": f"Bearer {self._api_key}"},
                json=payload,
            )
            r.raise_for_status()
            return r.json()

    def _json_chat(self, *, system: str, user: str, schema_hint: str) -> dict[str, Any]:
        prompt = f"{user}\n\nReturn ONLY valid JSON. Schema: {schema_hint}"
        payload = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.2,
        }
        data = self._post("/chat/completions", payload)
        content = data["choices"][0]["message"]["content"]
        try:
            return _extract_json(content)
        except Exception:
            # one retry asking for strict JSON
            payload["messages"].append(
                {
                    "role": "user",
                    "content": "Your previous output was invalid. Return ONLY strict JSON matching the schema.",
                }
            )
            data = self._post("/chat/completions", payload)
            content = data["choices"][0]["message"]["content"]
            return _extract_json(content)

    def parse_task_from_text(self, text: str) -> dict[str, Any]:
        now_local = datetime.now(tz=ZoneInfo("Asia/Shanghai"))
        now_utc = datetime.now(timezone.utc)
        now_local_iso = now_local.isoformat()
        now_utc_iso = now_utc.isoformat().replace("+00:00", "Z")
        local_offset = now_local.strftime("%z")
        local_offset = f"{local_offset[:3]}:{local_offset[3:]}" if len(local_offset) == 5 else local_offset
        return self._json_chat(
            system=(
                "You parse natural language into a structured task for a task management system.\n"
                "Rules:\n"
                "- Output ONLY JSON matching the schema.\n"
                "- due_date MUST be ISO 8601 datetime (RFC3339) like '2026-04-19T15:00:00Z' or null.\n"
                "- NEVER output natural language for due_date.\n"
                f"- Interpret all dates/times in Beijing time (Asia/Shanghai, UTC offset {local_offset}).\n"
                "- Convert due_date to UTC and output with 'Z'.\n"
                "- IMPORTANT: When converting from Beijing time (+08:00) to UTC, subtract 8 hours.\n"
                "- Example: 'tomorrow at 3pm' Beijing time => due_date ends with 'T07:00:00Z' (NOT 'T15:00:00Z').\n"
                "- If the input contains relative times (today/tomorrow/next week), convert using the provided current local time.\n"
                "- If you are not confident about due_date, return null.\n"
            ),
            user=f"Current time (local): {now_local_iso}\nCurrent time (UTC): {now_utc_iso}\nText: {text}",
            schema_hint="{title:string, description:string|null, due_date:string|null, priority:'low'|'medium'|'high'|null, tags:string[], category:string|null, confidence:number|null}",
        )

    def suggest_task_metadata(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._json_chat(
            system="You suggest metadata (tags/category/priority) for a task with a short reason.",
            user=f"Task: {json.dumps(payload, ensure_ascii=False)}",
            schema_hint="{tags:string[], category:string|null, priority:'low'|'medium'|'high'|null, reason:string|null, confidence:number|null}",
        )

    def breakdown_task(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._json_chat(
            system="You break down a task into 3-7 actionable subtasks.",
            user=f"Task: {json.dumps(payload, ensure_ascii=False)}",
            schema_hint="{subtasks:[{title:string, status:'pending'|'in_progress'|'completed'|'canceled', sort_order:number}], reason:string|null, confidence:number|null}",
        )

    def summarize_tasks(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._json_chat(
            system="You summarize a list of tasks for a status update.",
            user=f"Input: {json.dumps(payload, ensure_ascii=False)}",
            schema_hint="{summary:string}",
        )

    def embed_text(self, text: str) -> list[float] | None:
        if not self._embedding_model:
            return None
        data = self._post(
            "/embeddings",
            {"model": self._embedding_model, "input": text},
        )
        return data["data"][0]["embedding"]
