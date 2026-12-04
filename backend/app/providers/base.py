from dataclasses import dataclass, field
from collections.abc import AsyncIterator
from typing import Protocol


@dataclass
class Generation:
    text: str
    model: str
    input_tokens: int | None = None
    output_tokens: int | None = None
    load_ms: int | None = None
    generation_ms: int | None = None
    tokens_per_second: float | None = None
    truncated: bool = False


@dataclass
class ProviderHealth:
    reachable: bool
    text_ready: bool
    vision_ready: bool
    text_model: str
    vision_model: str
    loaded_models: list[str] = field(default_factory=list)
    capabilities: dict[str, list[str]] = field(default_factory=dict)
    error_code: str | None = None


class AIProvider(Protocol):
    async def inspect(self) -> ProviderHealth: ...

    async def generate(
        self, messages: list[dict], *, vision: bool = False, temperature: float = 0.4,
        json_schema: dict | None = None, max_output_tokens: int | None = None,
    ) -> Generation: ...

    def stream_chat(self, messages: list[dict], *, temperature: float = 0.4) -> AsyncIterator[str | Generation]: ...

    async def close(self) -> None: ...
