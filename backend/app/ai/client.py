from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol


class LLMClient(Protocol):
    def complete(self, prompt: str) -> str: ...


@dataclass(frozen=True)
class NotConfiguredLLMClient:
    def complete(self, prompt: str) -> str:
        raise RuntimeError("LLM client is not configured (Phase 1 reserved interface only).")

