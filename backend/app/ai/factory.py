from __future__ import annotations

from fastapi import HTTPException

from app.ai.provider import LLMProvider
from app.ai.providers.mock_provider import MockProvider
from app.ai.providers.openai_compatible import OpenAICompatibleProvider
from app.core.config import get_settings


def get_provider() -> LLMProvider:
    settings = get_settings()
    name = (settings.llm_provider or "mock").lower()
    if name == "mock":
        return MockProvider()
    if name in ("openai", "openai_compatible"):
        if not settings.llm_base_url or not settings.llm_api_key or not settings.llm_model:
            raise HTTPException(status_code=503, detail="AI temporarily unavailable (missing LLM config).")
        return OpenAICompatibleProvider(
            base_url=settings.llm_base_url,
            api_key=settings.llm_api_key,
            model=settings.llm_model,
            embedding_model=settings.embedding_model,
        )
    raise HTTPException(status_code=400, detail=f"Unknown LLM_PROVIDER: {settings.llm_provider}")

