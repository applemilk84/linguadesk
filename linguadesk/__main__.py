"""Loopback only. One scan at a time in a short-lived interpreter."""

import argparse
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from .service import MAX_BYTES

ROOT = Path(__file__).parent
ASSETS = {
    "index.html": "text/html",
    "app.js": "text/javascript",
    "labels.js": "text/javascript",
    "style.css": "text/css",
    "logo.svg": "image/svg+xml",
    "files.svg": "image/svg+xml",
    "demo.json": "application/json",
}
SCAN = threading.BoundedSemaphore(1)
TIMEOUT = 15


class Server(ThreadingHTTPServer):
    slots = threading.BoundedSemaphore(12)

    def process_request(self, request, client_address):
        if not self.slots.acquire(False):
            self.shutdown_request(request)
            return
        request.settimeout(5)
        super().process_request(request, client_address)

    def process_request_thread(self, *args):
        try:
            super().process_request_thread(*args)
        finally:
            self.slots.release()

    def handle_error(self, *args):
        pass  # Never echo untrusted content to the console.


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_error(self, code, *args, **kwargs):
        self.reply(code)

    def reply(self, status, body=b"{}", mime="application/json"):
        self.close_connection = True
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        )
        self.end_headers()
        self.wfile.write(body)

    def allowed(self, post=False):
        host = f"127.0.0.1:{self.server.server_port}"
        origins = self.headers.get_all("Origin", [])
        return (
            self.headers.get_all("Host") == [host]
            and (not origins and not post or origins == ["http://" + host])
            and self.headers.get("Sec-Fetch-Site") in (None, "none", "same-origin")
        )

    def do_GET(self):
        if not self.allowed():
            return self.reply(403)
        name = self.path[1:] or "index.html"
        if name not in ASSETS or self.path != "/" and not self.path.startswith("/"):
            return self.reply(404)
        self.reply(200, (ROOT / "static" / name).read_bytes(), ASSETS[name])

    def do_POST(self):
        if (
            not self.allowed(True)
            or self.path != "/scan"
            or self.headers.get("X-LinguaDesk") != "1"
            or self.headers.get_content_type() != "application/json"
            or "Transfer-Encoding" in self.headers
        ):
            return self.reply(403)
        lengths = self.headers.get_all("Content-Length", [])
        if (
            len(lengths) != 1
            or not lengths[0].isascii()
            or not lengths[0].isdigit()
            or len(lengths[0]) > 9
        ):
            return self.reply(400)
        n = int(lengths[0])
        if n > MAX_BYTES:
            return self.reply(413, b'{"error":"limit"}')
        if not SCAN.acquire(False):
            return self.reply(429, b'{"error":"busy"}')
        try:
            raw = self.rfile.read(n)
            if len(raw) != n:
                return self.reply(400)
            result = subprocess.run(
                [sys.executable, "-B", "-m", "linguadesk.worker"],
                cwd=ROOT.parent,
                input=raw,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                timeout=TIMEOUT,
                check=True,
            )
            self.reply(200, result.stdout)
        except subprocess.TimeoutExpired:
            self.reply(408, b'{"error":"timeout"}')
        except (OSError, subprocess.CalledProcessError):
            self.reply(500, b'{"error":"invalid"}')
        finally:
            SCAN.release()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=18763)
    port = parser.parse_args().port
    try:
        with Server(("127.0.0.1", port), Handler) as server:
            print(
                f"LinguaDesk  http://127.0.0.1:{server.server_port}/  (Ctrl+C to stop)",
                flush=True,
            )
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, OverflowError):
        parser.error("Cannot bind loopback. Try --port 18764.")


if __name__ == "__main__":
    main()
