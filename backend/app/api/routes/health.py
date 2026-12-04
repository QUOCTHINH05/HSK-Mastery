from dataclasses import asdict

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

router = APIRouter(tags=["Health"])


@router.get("/api/health")
async def health(request: Request):
    return {"request_id": request.state.request_id, "data": {"status": "ok", "version": "0.4.0"}}


@router.get("/api/ai/health")
async def ai_health(request: Request):
    provider = await request.app.state.provider.inspect()
    queue = request.app.state.queue
    ready = provider.text_ready and provider.vision_ready and queue.accepting
    data = {"status": "ready" if ready else "degraded", **asdict(provider),
            "queue_accepting": queue.accepting, "recovery_required": queue.status()["recovery_required"]}
    data["limits"] = {"max_text_chars": request.app.state.settings.max_text_chars,
                      "max_history_messages": 8,
                      "max_upload_bytes": request.app.state.settings.max_upload_bytes,
                      "max_image_pixels": request.app.state.settings.max_image_pixels,
                      "image_max_side": request.app.state.settings.image_max_side,
                      "max_quiz_questions": 3}
    return JSONResponse(
        status_code=200 if ready else 503,
        content={"request_id": request.state.request_id, "data": data},
    )


@router.get("/api/ai/status")
async def ai_status(request: Request):
    return {"request_id": request.state.request_id, "data": request.app.state.queue.status()}
