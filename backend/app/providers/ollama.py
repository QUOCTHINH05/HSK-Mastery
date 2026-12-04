import asyncio
import json
import time

import httpx

from app.core.config import Settings
from app.core.errors import APIError
from app.providers.base import Generation, ProviderHealth


def canonical_model(name: str) -> str:
    return name if ":" in name.rsplit("/", 1)[-1] else f"{name}:latest"


class OllamaProvider:
    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None):
        self.settings = settings
        self.client = client or httpx.AsyncClient(
            base_url=settings.ollama_base_url,
            timeout=httpx.Timeout(None, connect=settings.connect_timeout_seconds),
            limits=httpx.Limits(max_connections=8, max_keepalive_connections=4),
            trust_env=False,
        )
        self._health: ProviderHealth | None = None
        self._health_at = 0.0
        self._health_lock = asyncio.Lock()

    async def _request(self, method: str, path: str, *, inference=False, **kwargs) -> dict:
        complete = False
        try:
            async with self.client.stream(method, path, **kwargs) as response:
                if response.status_code == 404:
                    raise APIError(503, "MODEL_NOT_FOUND", "Model chưa được cài trong Ollama.")
                if response.status_code == 503:
                    raise APIError(503, "OLLAMA_BUSY", "Ollama đang bận.", retryable=True)
                if not response.is_success:
                    raise APIError(502, "PROVIDER_ERROR", "Ollama từ chối yêu cầu.")
                chunks = bytearray()
                async for chunk in response.aiter_bytes():
                    chunks.extend(chunk)
                    if len(chunks) > self.settings.max_provider_response_bytes:
                        raise APIError(
                            502, "PROVIDER_RESPONSE_TOO_LARGE", "Phản hồi Ollama vượt giới hạn.",
                            uncertain_inference=inference,
                        )
                complete = True
                data = json.loads(chunks)
                if not isinstance(data, dict) or data.get("error"):
                    raise ValueError("Invalid provider object")
                return data
        except APIError:
            raise
        except (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout) as exc:
            raise APIError(
                503, "OLLAMA_UNAVAILABLE", "Không kết nối được Ollama.", retryable=True
            ) from exc
        except httpx.TimeoutException as exc:
            raise APIError(
                504, "PROVIDER_TIMEOUT", "Ollama phản hồi quá thời gian.",
                uncertain_inference=inference,
            ) from exc
        except httpx.HTTPError as exc:
            raise APIError(
                502, "PROVIDER_CONNECTION_LOST", "Kết nối Ollama bị gián đoạn.",
                uncertain_inference=inference and not complete,
            ) from exc
        except (ValueError, TypeError) as exc:
            raise APIError(502, "INVALID_PROVIDER_RESPONSE", "Phản hồi Ollama không hợp lệ.") from exc

    async def inspect(self) -> ProviderHealth:
        async with self._health_lock:
            if self._health and time.monotonic() - self._health_at < self.settings.health_cache_seconds:
                return self._health
            health = ProviderHealth(
                reachable=False, text_ready=False, vision_ready=False,
                text_model=self.settings.text_model, vision_model=self.settings.vision_model,
            )
            try:
                async with asyncio.timeout(self.settings.health_timeout_seconds):
                    tags = await self._request("GET", "/api/tags")
                    models = tags.get("models")
                    if not isinstance(models, list):
                        raise APIError(502, "INVALID_PROVIDER_RESPONSE", "Danh sách model không hợp lệ.")
                    health.reachable = True
                    installed = {
                        canonical_model(item["name"])
                        for item in models if isinstance(item, dict) and isinstance(item.get("name"), str)
                    }
                    for name in dict.fromkeys([self.settings.text_model, self.settings.vision_model]):
                        if canonical_model(name) not in installed:
                            continue
                        info = await self._request("POST", "/api/show", json={"model": name})
                        capabilities = info.get("capabilities", [])
                        if not isinstance(capabilities, list) or any(
                            not isinstance(item, str) for item in capabilities
                        ):
                            raise APIError(502, "INVALID_PROVIDER_RESPONSE", "Capabilities không hợp lệ.")
                        health.capabilities[name] = capabilities
                        if name == self.settings.text_model:
                            health.text_ready = "completion" in capabilities
                        if name == self.settings.vision_model:
                            health.vision_ready = "vision" in capabilities and "completion" in capabilities
                    loaded = await self._request("GET", "/api/ps")
                    if not isinstance(loaded.get("models"), list):
                        raise APIError(502, "INVALID_PROVIDER_RESPONSE", "Danh sách model nạp không hợp lệ.")
                    health.loaded_models = [
                        item["name"] for item in loaded.get("models", [])
                        if isinstance(item, dict) and isinstance(item.get("name"), str)
                    ]
                    if not health.text_ready or not health.vision_ready:
                        health.error_code = "MODEL_NOT_READY"
            except (APIError, TimeoutError) as exc:
                health.error_code = exc.code if isinstance(exc, APIError) else "HEALTH_TIMEOUT"
                health.text_ready = health.vision_ready = False
            self._health = health
            self._health_at = time.monotonic()
            return health

    async def _chat_payload(self, messages: list[dict], *, vision=False, temperature=0.4):
        health = await self.inspect()
        ready = health.vision_ready if vision else health.text_ready
        if not ready:
            raise APIError(
                503, health.error_code or "MODEL_NOT_READY",
                "Model chưa sẵn sàng; xem /api/ai/health và hướng dẫn cài Ollama.", retryable=True,
            )
        model = self.settings.vision_model if vision else self.settings.text_model
        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            "keep_alive": self.settings.keep_alive,
            "options": {
                "num_ctx": self.settings.context_tokens,
                "num_predict": self.settings.max_output_tokens,
                "temperature": temperature,
            },
        }
        if "thinking" in health.capabilities.get(model, []):
            payload["think"] = False
        return model, payload

    async def generate(self, messages: list[dict], *, vision=False, temperature=0.4,
                       json_schema=None, max_output_tokens=None) -> Generation:
        model, payload = await self._chat_payload(messages, vision=vision, temperature=temperature)
        if json_schema is not None:
            payload["format"] = json_schema
        if max_output_tokens is not None:
            payload["options"]["num_predict"] = max_output_tokens
        data = await self._request("POST", "/api/chat", json=payload, inference=True)
        message = data.get("message")
        if data.get("done") is not True or not isinstance(message, dict):
            raise APIError(
                502, "INVALID_PROVIDER_RESPONSE", "Ollama chưa trả kết quả hoàn chỉnh.",
                uncertain_inference=data.get("done") is not True,
            )
        text = message.get("content")
        if not isinstance(text, str) or (not vision and not text.strip()):
            raise APIError(502, "EMPTY_PROVIDER_RESPONSE", "Ollama không trả nội dung hợp lệ.")
        return self._generation(data, model, text.strip())

    @staticmethod
    def _generation(data: dict, model: str, text: str) -> Generation:
        # Never forward message.thinking or provider errors/prompts to the browser.
        def count(key):
            value = data.get(key)
            return value if type(value) is int and value >= 0 else None

        def milliseconds(key):
            value = count(key)
            return round(value / 1_000_000) if value is not None else None

        output = count("eval_count")
        duration = count("eval_duration")
        return Generation(
            text=text, model=model, input_tokens=count("prompt_eval_count"),
            output_tokens=output, load_ms=milliseconds("load_duration"),
            generation_ms=milliseconds("eval_duration"),
            tokens_per_second=round(output * 1_000_000_000 / duration, 2)
            if output is not None and duration else None,
            truncated=data.get("done_reason") == "length",
        )

    async def stream_chat(self, messages: list[dict], *, temperature=0.4):
        model, payload = await self._chat_payload(messages, temperature=temperature)
        payload["stream"] = True
        text = ""
        final = None
        total = 0
        buffer = b""
        try:
            async with self.client.stream("POST", "/api/chat", json=payload) as response:
                if response.status_code == 404:
                    raise APIError(503, "MODEL_NOT_FOUND", "Model chưa được cài trong Ollama.")
                if response.status_code == 503:
                    raise APIError(503, "OLLAMA_BUSY", "Ollama đang bận.", retryable=True)
                if not response.is_success:
                    raise APIError(502, "PROVIDER_ERROR", "Ollama từ chối yêu cầu.")
                async for chunk in response.aiter_bytes():
                    total += len(chunk)
                    if total > self.settings.max_provider_response_bytes:
                        raise APIError(502, "PROVIDER_RESPONSE_TOO_LARGE", "Luồng Ollama vượt giới hạn.", uncertain_inference=True)
                    buffer += chunk
                    lines = buffer.split(b"\n")
                    buffer = lines.pop()
                    # A final JSON object is also valid without a trailing newline.
                    if buffer:
                        try:
                            candidate = json.loads(buffer)
                        except (ValueError, UnicodeDecodeError):
                            pass
                        else:
                            if isinstance(candidate, dict) and candidate.get("done") is True:
                                lines.append(buffer)
                                buffer = b""
                    for line in lines:
                        if not line.strip():
                            continue
                        data = json.loads(line)
                        if not isinstance(data, dict) or data.get("error"):
                            raise ValueError("Invalid streaming object")
                        message = data.get("message", {})
                        if not isinstance(message, dict):
                            raise ValueError("Invalid streaming message")
                        delta = message.get("content", "")
                        if not isinstance(delta, str):
                            raise ValueError("Invalid streaming content")
                        if delta:
                            text += delta
                            yield delta
                        if data.get("done") is True:
                            final = data
                            break
                    if final is not None:
                        break
            if final is None:
                raise APIError(502, "INCOMPLETE_STREAM", "Luồng Ollama kết thúc trước khi hoàn tất.", uncertain_inference=True)
            if not text.strip():
                raise APIError(502, "EMPTY_PROVIDER_RESPONSE", "Ollama không trả nội dung.")
            yield self._generation(final, model, text.strip())
        except APIError:
            raise
        except (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout) as exc:
            raise APIError(503, "OLLAMA_UNAVAILABLE", "Không kết nối được Ollama.", retryable=True) from exc
        except httpx.TimeoutException as exc:
            raise APIError(504, "PROVIDER_TIMEOUT", "Ollama phản hồi quá thời gian.", uncertain_inference=True) from exc
        except httpx.HTTPError as exc:
            raise APIError(502, "PROVIDER_CONNECTION_LOST", "Luồng Ollama bị gián đoạn.", uncertain_inference=True) from exc
        except (ValueError, TypeError, UnicodeDecodeError) as exc:
            raise APIError(502, "INVALID_PROVIDER_RESPONSE", "Luồng Ollama không hợp lệ.", uncertain_inference=final is None) from exc

    async def close(self):
        await self.client.aclose()
