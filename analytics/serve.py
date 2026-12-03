"""Serve the analytics dashboard behind Caddy's authentication."""
import json
import mimetypes
import os
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from store import METRICS, counters, database, initialize, iso

ASSETS = Path(__file__).resolve().parent / "dist"
PUBLIC_ORIGIN = "https://hritish.com"
PAGE_SIZE = 50


def timestamp(value):
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("Dates must include a time zone.")
    return int(parsed.timestamp())


def dashboard(db, params):
    end = timestamp(params["end"]) if "end" in params else int(time.time())
    start = timestamp(params["start"]) if "start" in params else db.execute(
        "SELECT MIN(hour) FROM hourly"
    ).fetchone()[0] or end - 86400
    if end <= start:
        raise ValueError("Choose an end time after the start time.")
    bucket = 86400 if end - start > 3 * 86400 else 3600
    points = db.execute("""
        SELECT metric, hour / ? * ? AS bucket, SUM(hits) AS hits FROM hourly
        WHERE hour >= ? AND hour < ? GROUP BY metric, bucket ORDER BY bucket
        """, (bucket, bucket, start // 3600 * 3600, end)).fetchall()
    coverage = db.execute("SELECT * FROM coverage ORDER BY stream, start").fetchall()
    return {
        "counters": counters(db),
        "bucketHours": bucket // 3600,
        "series": [{"metric": row["metric"], "time": iso(row["bucket"]), "hits": row["hits"]}
                   for row in points],
        "coverage": [{"stream": row["stream"], "start": iso(row["start"]), "end": iso(row["end"])}
                     for row in coverage],
    }


def requests(db, params):
    conditions, values = [], []
    if "start" in params:
        conditions.append("timestamp >= ?")
        values.append(timestamp(params["start"]))
    if "end" in params:
        conditions.append("timestamp < ?")
        values.append(timestamp(params["end"]))
    for field in ("host", "method", "ip", "country", "status"):
        value = params.get(field, "")
        if value:
            conditions.append(f"{field} = ?")
            values.append(int(value) if field == "status" else value)
    for field in ("path", "referrer"):
        value = params.get(field, "")
        if value:
            conditions.append(f"instr({field}, ?) > 0")
            values.append(value)
    where = " WHERE " + " AND ".join(conditions) if conditions else ""
    page = max(1, int(params.get("page", "1")))
    total = db.execute("SELECT COUNT(*) FROM requests" + where, values).fetchone()[0]
    rows = db.execute(
        "SELECT payload FROM requests" + where + " ORDER BY timestamp DESC, ray DESC LIMIT ? OFFSET ?",
        [*values, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    )
    return {"rows": [json.loads(row["payload"]) for row in rows], "total": total, "pageSize": PAGE_SIZE}


def save_display(db, body):
    metric = body.get("metric")
    if metric not in METRICS:
        raise ValueError("Choose a counter.")
    low, high, offset = (body.get(name) for name in ("minimum", "maximum", "offset"))
    if type(low) is not int or type(offset) is not int or (high is not None and type(high) is not int):
        raise ValueError("Use whole numbers for the bounds and offset.")
    if not 0 <= low <= 10**12 or (high is not None and not low <= high <= 10**12):
        raise ValueError("The maximum must be at least the minimum. Bounds must be between 0 and one trillion.")
    if abs(offset) > 10**12:
        raise ValueError("Offset must be within one trillion of zero.")
    enabled = body.get("enabled")
    if type(enabled) is not bool:
        raise ValueError("Choose whether the counter is visible.")
    db.execute("INSERT OR REPLACE INTO display VALUES (?, ?, ?, ?, ?)",
               (metric, low, high, offset, enabled))
    return counters(db)[metric]


class Handler(BaseHTTPRequestHandler):
    def send(self, code, payload, mime="application/json", cors=False):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "public, max-age=60" if cors and code == 200 else "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
        if cors:
            self.send_header("Access-Control-Allow-Origin", PUBLIC_ORIGIN)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def json(self, body, code=200, cors=False):
        self.send(code, json.dumps(body).encode(), cors=cors)

    def do_GET(self):
        url = urlsplit(self.path)
        params = {key: values[0] for key, values in parse_qs(url.query).items()}
        try:
            if url.path in ("/api/public/counters", "/api/dashboard", "/api/requests"):
                with database() as db:
                    if url.path == "/api/public/counters":
                        return self.json({name: {
                            "count": item["displayed"] if item["enabled"] else None,
                            "adjusted": item["enabled"] and item["displayed"] != item["actual"],
                        } for name, item in counters(db).items()}, cors=True)
                    if url.path == "/api/dashboard":
                        return self.json(dashboard(db, params))
                    return self.json(requests(db, params))
            if url.path == "/":
                asset = ASSETS / "index.html"
            elif url.path.startswith("/assets/") and url.path.count("/") == 2:
                asset = ASSETS / "assets" / url.path.split("/")[-1]
            else:
                return self.json({"error": "Page not found."}, 404)
            if asset.is_file():
                return self.send(200, asset.read_bytes(), mimetypes.guess_type(asset)[0] or "application/octet-stream")
            return self.json({"error": "Page not found."}, 404)
        except (ValueError, OverflowError) as error:
            return self.json({"error": str(error)}, 400)

    def do_POST(self):
        if self.path != "/api/display":
            return self.json({"error": "Page not found."}, 404)
        expected_origin = f"{self.headers.get('X-Forwarded-Proto', 'http')}://{self.headers.get('Host')}"
        if self.headers.get("Origin") != expected_origin:
            return self.json({"error": "Save settings from the dashboard."}, 403)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if self.headers.get_content_type() != "application/json" or not 0 < length <= 4096:
                raise ValueError("Expected a small JSON settings object.")
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError("Expected a settings object.")
            with database() as db:
                updated = save_display(db, body)
            return self.json(updated)
        except (ValueError, OverflowError) as error:
            return self.json({"error": str(error)}, 400)

    def log_message(self, format, *args):
        # Request searches can contain IP addresses. Keep those out of service logs.
        return


if __name__ == "__main__":
    initialize()
    with ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("ANALYTICS_PORT", "8387"))), Handler) as server:
        server.serve_forever()
