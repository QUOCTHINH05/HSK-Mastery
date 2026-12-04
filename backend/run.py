"""Local launcher: deliberately no --workers or public bind option."""

import logging

import uvicorn

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    uvicorn.run(
        "app.main:app", host="127.0.0.1", port=8000, workers=1,
        access_log=False, limit_concurrency=32, timeout_graceful_shutdown=10,
    )
