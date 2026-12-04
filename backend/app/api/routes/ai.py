import asyncio
from collections.abc import Awaitable, Callable
from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, File, Request, UploadFile
from starlette.concurrency import run_in_threadpool
from starlette.responses import StreamingResponse
from starlette.background import BackgroundTask

from app.core.errors import APIError
from app.schemas.ai import ChatRequest, Envelope, GenerationMeta, OCRData, TextData, TranslateRequest
from app.services.images import prepare_image
from app.services.streaming import ChatStream
from app.schemas.quiz import QuizData, QuizRequest

router = APIRouter(prefix="/api/ai", tags=["AI"])


@router.post("/generate-quiz", response_model=Envelope[QuizData])
async def generate_quiz(body: QuizRequest, request: Request):
    service = request.app.state.quiz
    prepared = service.prepare(body)
    data = None

    async def operation():
        nonlocal data
        generation, data = await service.generate(body, prepared)
        return generation

    result = await queued(request, operation)
    return response(request, result, data)


async def queued(request: Request, operation: Callable[[], Awaitable], *, vision=False):
    settings = request.app.state.settings
    timeout = settings.vision_timeout_seconds if vision else settings.text_timeout_seconds
    task = asyncio.create_task(request.app.state.queue.submit(operation, timeout))

    async def watch_disconnect():
        # Body parsing is complete before entering this helper. Read the ASGI
        # disconnect event directly: polling is_disconnected() uses an AnyIO
        # cancel scope which can swallow a simultaneous Task.cancel() and make
        # response cleanup hang under overload.
        while True:
            message = await request.receive()
            if message["type"] == "http.disconnect":
                return

    watcher = asyncio.create_task(watch_disconnect())
    try:
        done, _ = await asyncio.wait({task, watcher}, return_when=asyncio.FIRST_COMPLETED)
        if task in done:
            return await task
        raise APIError(499, "CLIENT_DISCONNECTED", "Client đã ngắt kết nối.")
    finally:
        for pending in (task, watcher):
            if not pending.done():
                pending.cancel()
        await asyncio.gather(task, watcher, return_exceptions=True)


def response(request, result, data):
    values = asdict(result.generation)
    values.pop("text")
    return Envelope(
        request_id=request.state.request_id, data=data,
        meta=GenerationMeta(**values, queue_wait_ms=result.queue_wait_ms,
                            processing_ms=result.processing_ms),
    )


@router.post("/chat", response_model=Envelope[TextData])
async def chat(body: ChatRequest, request: Request):
    service = request.app.state.tutor
    service.check_text(body.message + "".join(item.content for item in body.history))
    result = await queued(request, lambda: service.chat(body))
    return response(request, result, TextData(text=result.generation.text))


@router.post("/translate", response_model=Envelope[TextData])
async def translate(body: TranslateRequest, request: Request):
    service = request.app.state.tutor
    service.check_text(body.text)
    result = await queued(request, lambda: service.translate(body))
    return response(request, result, TextData(text=result.generation.text))


@router.post("/chat/stream", response_class=StreamingResponse,
             responses={200: {"content": {"text/event-stream": {"schema": {"type": "string"}}},
                              "description": "SSE status/delta/done/error; errors after headers use error events."}})
async def stream_chat(body: ChatRequest, request: Request):
    request.app.state.tutor.chat_messages(body)  # Validate before starting the stream.
    stream = ChatStream(request, body)
    return StreamingResponse(
        stream.iterate(), media_type="text/event-stream", background=BackgroundTask(stream.close),
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.post("/ocr", response_model=Envelope[OCRData])
async def ocr(request: Request, file: Annotated[UploadFile, File(description="One JPEG/PNG image")]):
    settings = request.app.state.settings
    form = await request.form()
    if set(form.keys()) != {"file"} or len(form.getlist("file")) != 1:
        raise APIError(422, "INVALID_UPLOAD_FIELDS", "Chỉ gửi một trường file, chứa một ảnh.")
    # Reject before image decoding when the inference circuit is blocked.
    if not request.app.state.queue.accepting:
        raise APIError(503, "QUEUE_UNAVAILABLE", "Hàng đợi AI chưa sẵn sàng.")
    try:
        raw = await file.read(settings.max_upload_bytes + 1)
        image = await run_in_threadpool(prepare_image, raw, file.content_type or "", settings)
    finally:
        await file.close()
    result = await queued(request, lambda: request.app.state.tutor.ocr(image), vision=True)
    return response(request, result, OCRData(text=result.generation.text, **image.metadata()))
