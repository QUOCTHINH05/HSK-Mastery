"""Bounded SSE delivery; inference itself always runs inside the existing queue."""

import asyncio
import json
import logging
from dataclasses import asdict

from app.core.errors import APIError
from app.providers.base import Generation

logger = logging.getLogger(__name__)


class ChatStream:
    def __init__(self, request, body):
        self.request = request
        self.body = body
        self.events = asyncio.Queue(maxsize=64)
        self.closed = False
        self.producer = None

    def emit(self, event, data):
        if self.closed:
            return
        # Slow consumers can skip intermediate visual deltas. The terminal done
        # event always carries the authoritative full text, so no content is lost.
        if self.events.full():
            if event == "delta":
                return
            self.events.get_nowait()
        self.events.put_nowait((event, data))

    async def produce(self):
        state = self.request.app.state
        request_id = self.request.state.request_id

        async def operation():
            self.emit("status", {"request_id": request_id, "state": "running"})
            final = None
            async for item in state.tutor.stream_chat(self.body):
                if isinstance(item, str):
                    self.emit("delta", {"request_id": request_id, "text": item})
                elif isinstance(item, Generation):
                    final = item
            if final is None:
                raise APIError(502, "INCOMPLETE_STREAM", "Thiếu kết quả cuối của AI.", uncertain_inference=True)
            return final

        try:
            result = await state.queue.submit(operation, state.settings.text_timeout_seconds)
            metadata = asdict(result.generation)
            text = metadata.pop("text")
            self.emit("done", {
                "request_id": request_id, "data": {"text": text},
                "meta": {**metadata, "queue_wait_ms": result.queue_wait_ms, "processing_ms": result.processing_ms},
            })
        except APIError as exc:
            self.emit("error", {**exc.payload(request_id), "status": exc.status})
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.error("stream_failure request_id=%s type=%s", request_id, type(exc).__name__)
            self.emit("error", APIError(500, "INTERNAL_ERROR", "Không hoàn tất được hội thoại.").payload(request_id))

    async def close(self):
        self.closed = True
        if self.producer and not self.producer.done():
            # Cancels the waiter only. An active worker drains Ollama to completion
            # (or trips its timeout circuit) before another GPU task may start.
            self.producer.cancel()
            await asyncio.gather(self.producer, return_exceptions=True)

    async def iterate(self):
        self.producer = asyncio.create_task(self.produce())
        request_id = self.request.state.request_id
        try:
            yield self.encode("status", {"request_id": request_id, "state": "queued"})
            while True:
                try:
                    event, data = await asyncio.wait_for(self.events.get(), timeout=10)
                except TimeoutError:
                    yield ": keep-alive\n\n"
                    continue
                yield self.encode(event, data)
                if event in {"done", "error"}:
                    return
        finally:
            await self.close()

    @staticmethod
    def encode(event, data):
        return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"
