import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.api.routes import ai, health
from app.core.config import Settings
from app.core.errors import APIError
from app.core.middleware import RequestBoundaryMiddleware
from app.providers.base import AIProvider
from app.providers.ollama import OllamaProvider
from app.services.queue import InferenceQueue
from app.services.tutor import TutorService
from app.services.quiz import QuizService

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None, provider: AIProvider | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        active_provider = provider or OllamaProvider(settings)
        queue = InferenceQueue(settings.queue_capacity, settings.queue_wait_seconds)
        app.state.settings = settings
        app.state.provider = active_provider
        app.state.queue = queue
        app.state.tutor = TutorService(active_provider, settings)
        app.state.quiz = QuizService(active_provider, settings)
        await queue.start()
        try:
            yield
        finally:
            await queue.close()
            await active_provider.close()

    app = FastAPI(
        title="HSK Mastery Backend", version="0.4.0", lifespan=lifespan,
        description=(
            "Local Tutor, Scan/Translate and structured AI Quiz with one shared inference worker. "
            "Run one Uvicorn process. "
            "If HSK_API_KEY is set, send Authorization: Bearer <key>."
        ),
    )

    @app.exception_handler(APIError)
    async def api_error(request: Request, exc: APIError):
        return JSONResponse(
            exc.payload(request.state.request_id), status_code=exc.status,
            headers={"Retry-After": "5"} if exc.status == 429 else None,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        # Pydantic's input/ctx may contain prompts or bytes. Expose only field paths and types.
        fields = [{"field": ".".join(map(str, item["loc"])), "type": item["type"]}
                  for item in exc.errors()]
        error = APIError(422, "VALIDATION_ERROR", "Dữ liệu gửi lên không hợp lệ.", details=fields)
        return JSONResponse(error.payload(request.state.request_id), status_code=422)

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        error = APIError(exc.status_code, "HTTP_ERROR", "Endpoint hoặc request không hợp lệ.")
        return JSONResponse(error.payload(request.state.request_id), status_code=exc.status_code)

    @app.exception_handler(Exception)
    async def internal_error(request: Request, exc: Exception):
        logger.error("request_id=%s failure_type=%s", request.state.request_id, type(exc).__name__)
        return JSONResponse(
            APIError(500, "INTERNAL_ERROR", "Backend gặp lỗi xử lý.").payload(request.state.request_id),
            status_code=500, headers={"X-Request-ID": request.state.request_id},
        )

    app.include_router(health.router)
    app.include_router(ai.router)
    app.add_middleware(
        CORSMiddleware, allow_origins=settings.allowed_origins,
        allow_credentials=False, allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
        expose_headers=["X-Request-ID", "Retry-After"],
    )
    app.add_middleware(RequestBoundaryMiddleware, settings=settings)

    def openapi():
        if app.openapi_schema is None:
            schema = get_openapi(
                title=app.title, version=app.version, description=app.description, routes=app.routes
            )
            schema.setdefault("components", {}).setdefault("securitySchemes", {})["LocalAPIKey"] = {
                "type": "http", "scheme": "bearer",
                "description": "Optional in local Phase 1. Required only if HSK_API_KEY is configured.",
            }
            for path, operations in schema["paths"].items():
                if path.startswith("/api/ai/"):
                    for operation in operations.values():
                        operation["security"] = [{"LocalAPIKey": []}] if settings.api_key else [{}, {"LocalAPIKey": []}]
            app.openapi_schema = schema
        return app.openapi_schema

    app.openapi = openapi
    return app


app = create_app()
