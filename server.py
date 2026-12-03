#!/usr/bin/env python3
"""Static site + tiny guestbook API.

  python3 server.py
  open http://127.0.0.1:5173
"""

from __future__ import annotations

import json
import os
import re
import socket
import uuid
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
GUESTBOOK = ROOT / "data" / "guestbook.json"
HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "5173"))
MAX_NOTES = 200
MAX_MESSAGE = 220
MAX_NAME = 40


def pick_port(start: int) -> int:
    for port in range(start, start + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind((HOST, port))
                return port
            except OSError:
                continue
    raise OSError(f"No free port near {start}")


def load_notes() -> list:
    if not GUESTBOOK.exists():
        return []
    try:
        data = json.loads(GUESTBOOK.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, json.JSONDecodeError):
        return []


def save_notes(notes: list) -> None:
    GUESTBOOK.parent.mkdir(parents=True, exist_ok=True)
    GUESTBOOK.write_text(json.dumps(notes, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def clean_text(value: str, limit: int) -> str:
    text = re.sub(r"\s+", " ", (value or "").strip())
    return text[:limit]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/guestbook":
            self._json(200, {"notes": load_notes()})
            return
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/api/guestbook":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(max(0, min(length, 8192)))
        try:
            payload = json.loads(raw.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            self._json(400, {"error": "Invalid JSON."})
            return

        name = clean_text(str(payload.get("name") or "visitor"), MAX_NAME) or "visitor"
        message = clean_text(str(payload.get("message") or ""), MAX_MESSAGE)
        if len(message) < 2:
            self._json(400, {"error": "Write a little note first."})
            return

        note = {
            "id": str(uuid.uuid4()),
            "name": name,
            "message": message,
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }
        notes = [note, *load_notes()][:MAX_NOTES]
        save_notes(notes)
        self._json(201, {"note": note})

    def log_message(self, fmt: str, *args) -> None:
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))


if __name__ == "__main__":
    if not GUESTBOOK.exists():
        save_notes([])
    port = pick_port(PORT)
    server = ThreadingHTTPServer((HOST, port), Handler)
    print(f"workbench + guestbook → http://{HOST}:{port}")
    print("POST /api/guestbook  ·  GET /api/guestbook")
    if port != PORT:
        print(f"(port {PORT} was busy — using {port})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nbye")
