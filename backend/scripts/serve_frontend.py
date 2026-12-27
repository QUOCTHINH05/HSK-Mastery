"""Serve ONLY frontend assets on loopback; never expose backend/.env via http.server."""

import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
ALLOWED_FILES = {"index.html", "app.html"}
ALLOWED_DIRECTORIES = {"js", "css", "data", "assets"}


class FrontendHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        # Media players request byte ranges to seek, including on mobile Safari.
        path = Path(self.translate_path(self.path))
        if path.suffix.lower() != ".mp3":
            return super().send_head()
        size = path.stat().st_size
        self.range_length = None
        match = re.fullmatch(r"bytes=(\d{0,18})-(\d{0,18})", self.headers.get("Range", ""))
        if not match or not any(match.groups()):
            return super().send_head()
        left, right = match.groups()
        start = int(left) if left else max(0, size - int(right))
        end = min(size - 1, int(right)) if left and right else size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return None
        source = path.open("rb")
        source.seek(start)
        self.range_length = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(self.range_length))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        return source

    def copyfile(self, source, outputfile):
        remaining = getattr(self, "range_length", None)
        if remaining is None:
            return super().copyfile(source, outputfile)
        while remaining > 0:
            chunk = source.read(min(remaining, 64 * 1024))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)

    def end_headers(self):
        if urlsplit(self.path).path.lower().endswith(".mp3"):
            self.send_header("Accept-Ranges", "bytes")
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
