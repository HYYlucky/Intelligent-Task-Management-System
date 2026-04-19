from __future__ import annotations

from pydantic import BaseModel


class LLMProviderConfig(BaseModel):
    base_url: str | None = None
    api_key: str | None = None
    model: str | None = None

