"""One in-process FIFO worker. Run exactly ONE Uvicorn process.

Client cancellation abandons the result, not the active inference. An ambiguous
upstream timeout/lost connection trips a circuit instead of starting another GPU
task whose predecessor may still be running.
"""

import asyncio
import logging
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from app.core.errors import APIError
from app.providers.base import Generation

logger = logging.getLogger(__name__)


@dataclass
class QueueResult:
    generation: Generation
    queue_wait_ms: int
    processing_ms: int


@dataclass
class Job:
    operation: Callable[[], Awaitable[Generation]]
    timeout: float
    enqueued: float
    started: asyncio.Future
    result: asyncio.Future
    abandoned: bool = False


class InferenceQueue:
    def __init__(self, capacity: int, wait_seconds: float):
        self._queue: asyncio.Queue[Job] = asyncio.Queue(maxsize=capacity)
        self.wait_seconds = wait_seconds
        self._worker: asyncio.Task | None = None
        self._closed = False
        self._blocked = False
        self._active: Job | None = None
        self.completed = 0
        self.failed = 0

    async def start(self):
        self._worker = asyncio.create_task(self._run(), name="hsk-inference-worker")

    @property
    def accepting(self) -> bool:
        return (
            not self._closed and not self._blocked
            and self._worker is not None and not self._worker.done()
        )

    def status(self) -> dict:
        return {
            "accepting": self.accepting,
            "active": int(self._active is not None),
            "queued": self._queue.qsize(),
            "queue_capacity": self._queue.maxsize,
            "concurrency": 1,
            "recovery_required": self._blocked,
            "completed": self.completed,
            "failed": self.failed,
            "storage": "memory",
        }

    def _unavailable(self) -> APIError:
        if self._blocked:
            return APIError(
                503, "AI_RECOVERY_REQUIRED",
                "Không xác nhận được inference đã dừng. Dừng/khởi động lại Ollama rồi backend.",
            )
        return APIError(503, "QUEUE_UNAVAILABLE", "Hàng đợi chưa sẵn sàng.", retryable=True)

    async def submit(self, operation, timeout: float) -> QueueResult:
        if not self.accepting:
            raise self._unavailable()
        loop = asyncio.get_running_loop()
        job = Job(operation, timeout, time.monotonic(), loop.create_future(), loop.create_future())
        try:
            self._queue.put_nowait(job)
        except asyncio.QueueFull as exc:
            raise APIError(429, "QUEUE_FULL", "Hàng đợi AI đã đầy. Thử lại sau.", retryable=True) from exc
        try:
            try:
                await asyncio.wait_for(asyncio.shield(job.started), timeout=self.wait_seconds)
            except TimeoutError as exc:
                raise APIError(
                    504, "QUEUE_WAIT_TIMEOUT", "Hết thời gian chờ hàng đợi.", retryable=True
                ) from exc
            return await asyncio.shield(job.result)
        finally:
            # Do not cancel the worker when a browser disconnects.
            job.abandoned = True
            if not job.result.done():
                job.result.cancel()
            elif not job.result.cancelled():
                # Retrieve exceptions even if cancellation won the race.
                job.result.exception()

    def _finish_error(self, job: Job, error: APIError):
        if not job.started.done():
            job.started.set_result(None)
        if not job.result.done():
            # Do not share the worker traceback with waiters: caller traceback
            # cleanup could otherwise close this suspended worker coroutine.
            job.result.set_exception(APIError(
                error.status, error.code, error.message, retryable=error.retryable,
                details=error.details, uncertain_inference=error.uncertain_inference,
            ))

    def _drain(self, error: APIError):
        while not self._queue.empty():
            job = self._queue.get_nowait()
            self._finish_error(job, error)
            self._queue.task_done()

    async def _run(self):
        while True:
            job = await self._queue.get()
            try:
                if job.abandoned or time.monotonic() - job.enqueued >= self.wait_seconds:
                    self._finish_error(
                        job, APIError(504, "QUEUE_WAIT_TIMEOUT", "Hết thời gian chờ hàng đợi.", retryable=True)
                    )
                    continue
                if not self.accepting:
                    self._finish_error(job, self._unavailable())
                    continue
                self._active = job
                started = time.monotonic()
                job.started.set_result(None)
                try:
                    async with asyncio.timeout(job.timeout):
                        generation = await job.operation()
                    if not job.result.done():
                        job.result.set_result(QueueResult(
                            generation, round((started - job.enqueued) * 1000),
                            round((time.monotonic() - started) * 1000),
                        ))
                    self.completed += 1
                except TimeoutError:
                    self.failed += 1
                    self._blocked = True
                    self._finish_error(job, APIError(
                        504, "INFERENCE_TIMEOUT", "Inference quá thời gian; cần khôi phục AI service."
                    ))
                except APIError as exc:
                    self.failed += 1
                    self._blocked = self._blocked or exc.uncertain_inference
                    self._finish_error(job, exc)
                except Exception as exc:
                    self.failed += 1
                    self._blocked = True
                    logger.error("inference_failure type=%s", type(exc).__name__)
                    self._finish_error(job, APIError(500, "INTERNAL_ERROR", "Lỗi xử lý AI."))
                if self._blocked:
                    self._drain(self._unavailable())
            finally:
                self._active = None
                self._queue.task_done()

    async def close(self):
        self._closed = True
        error = APIError(503, "SERVER_SHUTTING_DOWN", "Backend đang dừng.", retryable=True)
        self._drain(error)
        if self._active:
            self._finish_error(self._active, error)
        if self._worker:
            self._worker.cancel()
            try:
                await self._worker
            except asyncio.CancelledError:
                pass
