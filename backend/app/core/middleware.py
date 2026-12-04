import asyncio
import hmac
import logging
import time
from urllib.parse import urlsplit
from uuid import uuid4

from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse

from app.core.config import Settings
from app.core.errors import APIError

logger = logging.getLogger("hsk.requests")


class RequestBoundaryMiddleware:
    """Bound request bytes before JSON/multipart parsing; no prompt/body logging."""

    def __init__(self, app, settings: Settings):
        self.app = app
        self.settings = settings
        self.inflight_posts = 0

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        started = time.monotonic()
        request_id = uuid4().hex
        scope.setdefault("state", {})["request_id"] = request_id
        headers = Headers(scope=scope)
        origin = headers.get("origin")
        status = 500
        admitted = False

        async def send_with_id(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                response_headers = MutableHeaders(scope=message)
                response_headers["X-Request-ID"] = request_id
                response_headers["Cache-Control"] = "no-store"
                response_headers["X-Content-Type-Options"] = "nosniff"
                # JSON bytes are UTF-8. Windows PowerShell 5.1 needs an explicit
                # response charset to avoid decoding them as a legacy code page.
                content_type = response_headers.get("Content-Type", "")
                if (
                    content_type.split(";", 1)[0].strip().lower() == "application/json"
                    and "charset=" not in content_type.lower()
                ):
                    response_headers["Content-Type"] = content_type + "; charset=utf-8"
            await send(message)

        try:
            try:
                hostname = urlsplit("http://" + headers.get("host", "")).hostname
            except ValueError as exc:
                raise APIError(400, "INVALID_HOST", "Host không hợp lệ.") from exc
            if hostname not in {"localhost", "127.0.0.1", "::1"}:
                raise APIError(400, "INVALID_HOST", "Phase 1 chỉ phục vụ trên loopback.")
            # Swagger is served by this backend. Browsers send Origin on its
            # same-origin POSTs too; only cross-origin callers need the allowlist.
            # Use the verified Host and ASGI scheme, never untrusted forwarded headers.
            same_origin = origin == f"{scope['scheme']}://{headers.get('host', '')}"
            if origin is not None and not same_origin and origin not in self.settings.allowed_origins:
                raise APIError(403, "ORIGIN_NOT_ALLOWED", "Origin không được phép gọi backend.")
            path = scope.get("path", "")
            if path.startswith("/api/ai/") and scope["method"] != "OPTIONS" and self.settings.api_key:
                auth = headers.get("authorization", "")
                if not hmac.compare_digest(auth.encode(), f"Bearer {self.settings.api_key}".encode()):
                    raise APIError(401, "UNAUTHORIZED", "Thiếu hoặc sai API key.")

            if scope["method"] in {"POST", "PUT", "PATCH"}:
                if self.inflight_posts >= self.settings.max_inflight_requests:
                    raise APIError(429, "REQUEST_LIMIT", "Có quá nhiều request đang xử lý.", retryable=True)
                self.inflight_posts += 1
                admitted = True
                limit = self.settings.max_upload_bytes + 1024 * 1024
                length = headers.get("content-length")
                if length is not None:
                    try:
                        declared = int(length)
                    except ValueError as exc:
                        raise APIError(400, "INVALID_CONTENT_LENGTH", "Content-Length không hợp lệ.") from exc
                    if declared < 0:
                        raise APIError(400, "INVALID_CONTENT_LENGTH", "Content-Length không hợp lệ.")
                    if declared > limit:
                        raise APIError(413, "REQUEST_TOO_LARGE", "Request vượt giới hạn dung lượng.")
                body = bytearray()
                try:
                    async with asyncio.timeout(30):
                        while True:
                            message = await receive()
                            if message["type"] == "http.disconnect":
                                return
                            body.extend(message.get("body", b""))
                            if len(body) > limit:
                                raise APIError(413, "REQUEST_TOO_LARGE", "Request vượt giới hạn dung lượng.")
                            if not message.get("more_body", False):
                                break
                except TimeoutError as exc:
                    raise APIError(408, "UPLOAD_TIMEOUT", "Hết thời gian nhận request.") from exc
                delivered = False

                async def replay():
                    nonlocal delivered
                    if not delivered:
                        delivered = True
                        return {"type": "http.request", "body": bytes(body), "more_body": False}
                    return await receive()

                await self.app(scope, replay, send_with_id)
            else:
                await self.app(scope, receive, send_with_id)
        except APIError as exc:
            response = JSONResponse(exc.payload(request_id), status_code=exc.status)
            if exc.status == 429:
                response.headers["Retry-After"] = "5"
            if origin in self.settings.allowed_origins:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Expose-Headers"] = "X-Request-ID, Retry-After"
                response.headers["Vary"] = "Origin"
            await response(scope, receive, send_with_id)
        finally:
            if admitted:
                self.inflight_posts -= 1
            logger.info(
                "request_id=%s method=%s path=%s status=%s duration_ms=%s",
                request_id, scope["method"], scope.get("path", ""), status,
                round((time.monotonic() - started) * 1000),
            )
