from typing import Annotated, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]


class InputModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Message(InputModel):
    role: Literal["user", "assistant"]
    content: ShortText


class ChatRequest(InputModel):
    message: ShortText
    hsk_level: int = Field(default=1, ge=1, le=5)
    history: list[Message] = Field(default_factory=list, max_length=8)
    mode: Literal["tutor", "conversation", "hint"] = "tutor"

    @model_validator(mode="after")
    def alternating_history(self):
        for index, message in enumerate(self.history):
            expected = "user" if index % 2 == 0 else "assistant"
            if message.role != expected:
                raise ValueError("History must alternate user/assistant and contain complete turns.")
        if len(self.history) % 2:
            raise ValueError("History must end with an assistant response.")
        return self


class TranslateRequest(InputModel):
    text: ShortText
    source_language: Literal["zh"] = "zh"
    target_language: Literal["vi"] = "vi"


class TextData(BaseModel):
    text: str


class OCRData(BaseModel):
    text: str
    needs_review: bool = True
    original_width: int
    original_height: int
    processed_width: int
    processed_height: int
    resized: bool


class GenerationMeta(BaseModel):
    model: str
    queue_wait_ms: int
    processing_ms: int
    input_tokens: int | None = None
    output_tokens: int | None = None
    load_ms: int | None = None
    generation_ms: int | None = None
    tokens_per_second: float | None = None
    truncated: bool = False


T = TypeVar("T")


class Envelope(BaseModel, Generic[T]):
    request_id: str
    data: T
    meta: GenerationMeta | None = None
