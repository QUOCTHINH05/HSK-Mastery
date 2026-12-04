"""Serve ONLY frontend assets on loopback; never expose backend/.env via http.server."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
ALLOWED_FILES = {"index.html", "app.html"}
ALLOWED_DIRECTORIES = {"js", "css", "data", "voices"}


class FrontendHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Local development must not mix cached modules from different phases.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.allowed():
            super().do_GET()
        else:
            self.send_error(404)

    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()
        else:
            self.send_error(404)

    def allowed(self):
        path = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
        target = (ROOT / path).resolve()
        try:
            parts = target.relative_to(ROOT).parts
        except ValueError:
            return False
        return (
            target.is_file() and not any(part.startswith(".") for part in parts)
            and (path in ALLOWED_FILES or parts[0] in ALLOWED_DIRECTORIES)
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5500)
    args = parser.parse_args()
    handler = partial(FrontendHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Frontend: http://127.0.0.1:{args.port}/app.html (Ctrl+C to stop)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
