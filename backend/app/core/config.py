from pathlib import Path
from urllib.parse import urlsplit

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="HSK_", env_file=BACKEND_ROOT / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    ollama_base_url: str = "http://127.0.0.1:11434"
    text_model: str = Field(default="qwen3:4b-instruct", min_length=1)
    vision_model: str = Field(default="qwen3-vl:2b-instruct", min_length=1)
    allowed_origins: list[str] = ["http://127.0.0.1:5500", "http://localhost:5500"]
    api_key: str = ""
    queue_capacity: int = Field(default=3, ge=1, le=20)
    queue_wait_seconds: float = Field(default=30, gt=0, le=300)
    text_timeout_seconds: float = Field(default=120, gt=0, le=600)
    vision_timeout_seconds: float = Field(default=180, gt=0, le=600)
    connect_timeout_seconds: float = Field(default=5, gt=0, le=30)
    health_timeout_seconds: float = Field(default=5, gt=0, le=30)
    health_cache_seconds: float = Field(default=15, ge=0, le=300)
    context_tokens: int = Field(default=4096, ge=2048, le=8192)
    max_output_tokens: int = Field(default=512, ge=32, le=1024)
    quiz_output_tokens: int = Field(default=1600, ge=800, le=2048)
    max_text_chars: int = Field(default=1600, ge=100, le=4000)
    max_upload_bytes: int = Field(default=5 * 1024 * 1024, ge=1024, le=10 * 1024 * 1024)
    max_image_pixels: int = Field(default=12_000_000, ge=100, le=20_000_000)
    image_max_side: int = Field(default=1280, ge=256, le=2048)
    keep_alive: str = "1m"
    max_provider_response_bytes: int = Field(default=1024 * 1024, ge=1024, le=4 * 1024 * 1024)
    max_inflight_requests: int = Field(default=8, ge=1, le=32)

    @field_validator("ollama_base_url")
    @classmethod
    def local_ollama(cls, value: str) -> str:
        url = urlsplit(value)
        if (
            url.scheme != "http"
            or url.hostname not in {"127.0.0.1", "localhost", "::1"}
            or url.username
            or url.password
            or url.query
            or url.fragment
            or url.path not in {"", "/"}
        ):
            raise ValueError("Phase 1 requires an HTTP Ollama URL on loopback, without a path.")
        # Accessing port also validates its range (e.g. rejects 111434).
        _ = url.port
        return value.rstrip("/")

    @field_validator("allowed_origins")
    @classmethod
    def exact_origins(cls, values: list[str]) -> list[str]:
        for value in values:
            url = urlsplit(value)
            if (
                url.scheme not in {"http", "https"}
                or not url.hostname
                or url.username
                or url.password
                or url.path
                or url.query
                or url.fragment
                or "*" in value
            ):
                raise ValueError("Each origin must be an exact scheme://host[:port], without a path.")
            _ = url.port
        return values

    @model_validator(mode="after")
    def context_budget(self):
        if self.quiz_output_tokens + 2000 > self.context_tokens:
            raise ValueError("Context too small for quiz output and prompt reserve.")
        # Conservative character budget: reserve space for prompt, output and tokenization.
        if self.max_text_chars + self.max_output_tokens + 800 > self.context_tokens:
            raise ValueError("Context too small for max_text_chars, output tokens and prompt reserve.")
        return self
