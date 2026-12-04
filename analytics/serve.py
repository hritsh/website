"""Serve the analytics dashboard behind Caddy's authentication."""
import json
import socket
import subprocess
import threading
from concurrent.futures import ThreadPoolExecutor, TimeoutError as Timeout
import mimetypes
import os
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import geo
from publish import publish
from store import METRICS, counters, database, initialize, iso

ASSETS = Path(__file__).resolve().parent / "dist"
LASTFM = "lastfm.hritish.com"
PAGE_SIZE = 50
CACHE_SECONDS = 90
_cache = {}


FILTERS = {
    "host": "host", "method": "method", "path": "path", "status": "status", "ip": "ip",
    "country": "country", "ref_host": "ref_host", "browser": "browser", "os": "os",
    "device": "device", "asn_name": "asn_name", "colo": "colo", "cache": "cache", "bot": "bot",
    "content_type": "content_type", "protocol": "protocol", "security": "security",
    "status_class": "(status / 100) || 'xx'",
}
# A request is scanner traffic when it probes a known pattern, is refused or missing, or comes
# from an IP that probed a known pattern at any point.
PROBE = "(pattern OR status IN (403, 404, 405) OR ip IN (SELECT ip FROM requests WHERE pattern))"
TRAFFIC = {
    "humans": f"coalesce(bot, '') = '' AND NOT {PROBE}",
    "bots": f"coalesce(bot, '') != ''",
    "probes": PROBE,
}
BREAKDOWNS = ("path", "host", "ref_host", "country", "asn_name", "colo", "browser", "os", "device",
              "status", "cache", "content_type", "protocol", "bot", "method", "ip")
OWN_HOSTS = ("hritish.com", "www.hritish.com", "lastfm.hritish.com", "clanker-fm.hritish.com")


def timestamp(value):
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("Dates must include a time zone.")
    return int(parsed.timestamp())


def where(params, include_time=True):
    conditions, values = [], []
    if include_time and "start" in params:
        conditions.append("timestamp >= ?")
        values.append(timestamp(params["start"][0]))
    if include_time and "end" in params:
        conditions.append("timestamp < ?")
        values.append(timestamp(params["end"][0]))
    for key, items in params.items():
        negate = key.startswith("-")
        column = FILTERS.get(key.lstrip("-"))
        items = [item for item in items if item != ""]
        if not column or not items:
            continue
        if key.lstrip("-") == "status":
            items = [int(item) for item in items]
        marks = ", ".join("?" * len(items))
        conditions.append(f"coalesce({column}, '') {'NOT ' if negate else ''}IN ({marks})")
        values.extend(items)
    search = params.get("search", [""])[0].strip()
    if search:
        conditions.append("(" + " OR ".join(f"instr(lower(coalesce({column}, '')), lower(?)) > 0"
                                            for column in ("path", "ip", "ua", "asn_name", "ref_host", "query")) + ")")
        values.extend([search] * 6)
    traffic = params.get("traffic", [""])[0]
    if traffic in TRAFFIC:
        conditions.append(TRAFFIC[traffic])
    return (" WHERE " + " AND ".join(conditions)) if conditions else "", values


def order(params, columns, default):
    """Build a whitelisted ORDER BY clause from the sort and dir parameters."""
    column = columns.get(params.get("sort", [""])[0], columns[default])
    direction = "ASC" if params.get("dir", ["desc"])[0] == "asc" else "DESC"
    return f" ORDER BY {column} {direction}"


def window(db, params):
    end = timestamp(params["end"][0]) if "end" in params else int(time.time())
    if "start" in params:
        start = timestamp(params["start"][0])
    else:
        start = db.execute("SELECT MIN(timestamp) FROM requests").fetchone()[0] or end - 86400
    if end <= start:
        raise ValueError("Choose an end time after the start time.")
    return start, end


def totals(db, clause, values, source="requests"):
    row = db.execute(f"""
        SELECT COUNT(*) AS requests, COUNT(DISTINCT ip) AS visitors, COUNT(DISTINCT country) AS countries,
               SUM(status >= 400) AS errors, SUM(status >= 500) AS server_errors,
               SUM(cache IN ('hit', 'stale', 'revalidated', 'updating')) AS cache_hits,
               SUM(coalesce(bot, '') != '') AS bots, SUM({PROBE}) AS probes,
               SUM(device = 'mobile') AS mobile, COUNT(DISTINCT path) AS paths
        FROM {source}{clause}""", values).fetchone()
    return {key: row[key] or 0 for key in row.keys()}


def bucket_size(span):
    if span <= 2 * 86400:
        return 3600
    if span <= 8 * 86400:
        return 6 * 3600
    return 86400


def insights(db, params):
    start, end = window(db, params)
    offset = max(-14 * 3600, min(14 * 3600, int(params.get("tz", ["0"])[0]) * 60))
    span = end - start
    bucket = bucket_size(span)
    window_params = {**params, "start": [iso(start)], "end": [iso(end)]}
    clause, values = where(window_params)
    previous_clause, previous_values = where({**params, "start": [iso(start - span)], "end": [iso(start)]})
    previous = totals(db, previous_clause, previous_values)
    # Copy the matching rows without their JSON payloads so the breakdowns scan a small table.
    db.execute("PRAGMA temp_store = MEMORY")
    db.execute("DROP TABLE IF EXISTS temp.r")
    db.execute(f"CREATE TEMP TABLE r AS SELECT timestamp, {', '.join(sorted(set(FILTERS.values()) - {FILTERS['status_class']}))}, "
               f"pattern FROM requests{clause}", values)
    clause, values = "", []
    current = totals(db, clause, values, "r")

    series = {}
    for row in db.execute(f"""
        SELECT (timestamp + ?) / ? * ? - ? AS bucket, status / 100 AS class, COUNT(*) AS hits,
               COUNT(DISTINCT ip) AS visitors
        FROM r{clause} GROUP BY bucket, class""", [offset, bucket, bucket, offset, *values]):
        point = series.setdefault(row["bucket"], {"2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0, "visitors": 0})
        point[f"{row['class']}xx"] = point.get(f"{row['class']}xx", 0) + row["hits"]
    for row in db.execute(f"""
        SELECT (timestamp + ?) / ? * ? - ? AS bucket, COUNT(DISTINCT ip) AS visitors
        FROM r{clause} GROUP BY bucket""", [offset, bucket, bucket, offset, *values]):
        series[row["bucket"]]["visitors"] = row["visitors"]
    first = (start + offset) // bucket * bucket - offset
    timeline = [{"time": iso(moment), **series.get(moment, {"2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0, "visitors": 0})}
                for moment in range(first, end, bucket)]

    breakdowns = {}
    for key in BREAKDOWNS:
        column = FILTERS[key]
        breakdowns[key] = [dict(row) for row in db.execute(f"""
            SELECT coalesce({column}, '') AS value, COUNT(*) AS count, COUNT(DISTINCT ip) AS visitors,
                   SUM(status >= 400) AS errors
            FROM r{clause} GROUP BY value ORDER BY count DESC LIMIT 25""", values)]

    heatmap = [[0] * 24 for _ in range(7)]
    for row in db.execute(f"""
        SELECT CAST(strftime('%w', timestamp + ?, 'unixepoch') AS INTEGER) AS day,
               CAST(strftime('%H', timestamp + ?, 'unixepoch') AS INTEGER) AS hour, COUNT(*) AS hits
        FROM r{clause} GROUP BY day, hour""", [offset, offset, *values]):
        heatmap[row["day"]][row["hour"]] = row["hits"]

    counter_rows = db.execute("""
        SELECT metric, (hour + ?) / ? * ? - ? AS bucket, SUM(hits) AS hits FROM hourly
        WHERE hour >= ? AND hour < ? GROUP BY metric, bucket""",
        (offset, bucket, bucket, offset, start // 3600 * 3600, end)).fetchall()
    counter_series = {}
    for row in counter_rows:
        counter_series.setdefault(row["bucket"], {"homepage": 0, "lastfm": 0})[row["metric"]] = row["hits"]
    counter_timeline = [{"time": iso(moment), **counter_series.get(moment, {"homepage": 0, "lastfm": 0})}
                        for moment in range(first, end, bucket)]
    probes = [dict(row) for row in db.execute(f"""
        SELECT path AS value, COUNT(*) AS count, COUNT(DISTINCT ip) AS visitors FROM r{clause}
        {"AND" if clause else "WHERE"} (pattern OR status IN (403, 404, 405)) GROUP BY path ORDER BY count DESC LIMIT 10""", values)]

    return {
        "start": iso(start), "end": iso(end), "bucketSeconds": bucket,
        "totals": current, "previous": previous, "series": timeline, "counterSeries": counter_timeline,
        "breakdowns": breakdowns, "heatmap": heatmap, "probes": probes,
        "insights": narrate(current, previous, breakdowns, heatmap, probes, counter_timeline, db, clause, values),
        "counters": counters(db),
        "coverage": [{"stream": row["stream"], "start": iso(row["start"]), "end": iso(row["end"])}
                     for row in db.execute("SELECT * FROM coverage ORDER BY stream, start")],
    }


def percent(part, whole):
    return round(100 * part / whole, 1) if whole else 0


def narrate(current, previous, breakdowns, heatmap, probes, counter_timeline, db, clause, values):
    notes, total = [], current["requests"]
    if not total:
        return [{"tone": "info", "title": "No requests match these filters", "detail": "Widen the time range or remove a filter."}]
    if previous["requests"]:
        change = percent(total - previous["requests"], previous["requests"])
        notes.append({"tone": "up" if change >= 0 else "down",
                      "title": f"Traffic {'up' if change >= 0 else 'down'} {abs(change):g}% vs the previous period",
                      "detail": f"{total:,} sampled requests from {current['visitors']:,} IPs, against "
                                f"{previous['requests']:,} from {previous['visitors']:,} IPs."})
    days = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"]
    day, hour = max(((d, h) for d in range(7) for h in range(24)), key=lambda cell: heatmap[cell[0]][cell[1]])
    by_hour = [sum(heatmap[d][h] for d in range(7)) for h in range(24)]
    quiet = min(range(24), key=by_hour.__getitem__)
    notes.append({"tone": "info", "title": f"Busiest on {days[day]} around {hour:02d}:00",
                  "detail": f"Traffic is quietest around {quiet:02d}:00 local time."})
    if probes or current["probes"]:
        share = percent(current["probes"], total)
        top = probes[0]["value"] if probes else "unknown"
        notes.append({"tone": "warn", "title": f"{share:g}% of requests are vulnerability scans",
                      "detail": f"{current['probes']:,} probes for paths like {top}. Use the Humans view to hide them.",
                      "filter": {"key": "traffic", "value": "probes"}})
    ips = breakdowns["ip"]
    if ips and percent(ips[0]["count"], total) >= 5:
        row = db.execute(f"""SELECT asn_name, country, COUNT(DISTINCT path) AS paths FROM r{clause}
            {"AND" if clause else "WHERE"} ip = ? GROUP BY asn_name, country ORDER BY COUNT(*) DESC LIMIT 1""",
            [*values, ips[0]["value"]]).fetchone()
        owner = f" ({row['asn_name']}, {row['country']})" if row and row["asn_name"] else ""
        notes.append({"tone": "warn", "title": f"One IP made {percent(ips[0]['count'], total):g}% of requests",
                      "detail": f"{ips[0]['value']}{owner} hit {row['paths'] if row else 0} distinct paths.",
                      "filter": {"key": "ip", "value": ips[0]["value"]}})
    countries = breakdowns["country"]
    if countries:
        notes.append({"tone": "info", "title": f"{percent(countries[0]['count'], total):g}% of traffic comes from "
                                               f"{countries[0]['value'] or 'an unknown country'}",
                      "detail": f"Visitors came from {current['countries']} countries in this period.",
                      "filter": {"key": "country", "value": countries[0]["value"]}})
    referrers = [row for row in breakdowns["ref_host"] if row["value"] and row["value"] not in OWN_HOSTS]
    if referrers:
        notes.append({"tone": "up", "title": f"Top external referrer: {referrers[0]['value']}",
                      "detail": f"{referrers[0]['count']:,} requests from {referrers[0]['visitors']:,} IPs.",
                      "filter": {"key": "ref_host", "value": referrers[0]["value"]}})
    if current["bots"]:
        category = next((row["value"] for row in breakdowns["bot"] if row["value"]), "verified bots")
        notes.append({"tone": "info", "title": f"{percent(current['bots'], total):g}% are verified bots",
                      "detail": f"Mostly {category}.", "filter": {"key": "traffic", "value": "bots"}})
    notes.append({"tone": "info", "title": f"{percent(current['mobile'], total):g}% of requests come from phones",
                  "detail": f"Cloudflare's cache served {percent(current['cache_hits'], total):g}% of responses."})
    errors = [row for row in breakdowns["path"] if row["errors"] == 0 and row["value"]]
    if errors:
        notes.append({"tone": "up", "title": f"Most requested healthy page: {errors[0]['value']}",
                      "detail": f"{errors[0]['count']:,} requests from {errors[0]['visitors']:,} IPs with no errors.",
                      "filter": {"key": "path", "value": errors[0]["value"]}})
    redirects = sum(point["lastfm"] for point in counter_timeline)
    homepage = sum(point["homepage"] for point in counter_timeline)
    notes.append({"tone": "info", "title": f"{homepage:,} homepage loads and {redirects:,} Last.fm redirects",
                  "detail": "Counted from Cloudflare's unsampled hourly totals."})
    return notes


REQUEST_SORTS = {"time": "timestamp", "status": "status", "path": "path", "host": "host", "ip": "ip",
                 "country": "country", "network": "asn_name", "client": "browser"}
VISITOR_SORTS = {"requests": "requests", "paths": "paths", "errors": "errors", "first": "first", "last": "last",
                 "ip": "ip", "country": "country", "network": "asn_name", "verdict": "verdict"}


def requests(db, params):
    clause, values = where(params)
    page = max(1, int(params.get("page", ["1"])[0]))
    total = db.execute("SELECT COUNT(*) FROM requests" + clause, values).fetchone()[0]
    rows = db.execute(
        "SELECT payload FROM requests" + clause + order(params, REQUEST_SORTS, "time") + ", ray DESC LIMIT ? OFFSET ?",
        [*values, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    )
    return {"rows": [json.loads(row["payload"]) for row in rows], "total": total, "pageSize": PAGE_SIZE}


def visitors(db, params):
    clause, values = where(params)
    page = max(1, int(params.get("page", ["1"])[0]))
    total = db.execute(f"SELECT COUNT(DISTINCT ip) FROM requests{clause}", values).fetchone()[0]
    rows = db.execute(f"""
        SELECT ip, COUNT(*) AS requests, MIN(timestamp) AS first, MAX(timestamp) AS last,
               COUNT(DISTINCT path) AS paths, SUM(status >= 400) AS errors, SUM({PROBE}) AS probes,
               MAX(country) AS country, MAX(asn_name) AS asn_name, MAX(device) AS device,
               MAX(browser) AS browser, MAX(os) AS os, MAX(coalesce(bot, '')) AS bot,
               group_concat(DISTINCT host) AS hosts,
               CASE WHEN MAX(coalesce(bot, '')) != '' THEN 0 WHEN SUM({PROBE}) > 0 THEN 1 ELSE 2 END AS verdict
        FROM requests{clause} GROUP BY ip{order(params, VISITOR_SORTS, "requests")}, ip LIMIT ? OFFSET ?""",
        [*values, PAGE_SIZE, (page - 1) * PAGE_SIZE]).fetchall()
    return {"rows": [{**dict(row), "first": iso(row["first"]), "last": iso(row["last"]), **(geo.locate(row["ip"]) or {})}
                     for row in rows], "total": total, "pageSize": PAGE_SIZE}


# Networks whose requests come from servers, such as link-preview fetchers, not people browsing.
DATACENTERS = ("meta platforms", "facebook", "amazon", "google llc", "google cloud", "microsoft", "digitalocean",
               "ovh", "hetzner", "oracle", "linode", "akamai", "cloudflare", "alibaba", "tencent", "vultr", "choopa",
               "m247", "datacamp", "leaseweb", "contabo", "scaleway", "apple inc")
SCRIPTS = ("curl", "wget", "python", "go-http", "okhttp", "java", "node-fetch", "axios", "httpclient", "libwww", "scrapy")


def classify(bot, probes, asn_name="", browser=""):
    """Return (verdict, label). Label names the kind of bot when the verdict is bot."""
    network, client = (asn_name or "").lower(), (browser or "").lower()
    if bot:
        return "bot", bot
    if probes:
        return "scanner", "Scanner"
    if any(name in client for name in SCRIPTS):
        return "bot", "Script"
    if "meta platforms" in network or "facebook" in network:
        return "bot", "Link preview"
    if any(name in network for name in DATACENTERS):
        return "bot", "Datacenter"
    return "human", ""


def lastfm(db, params):
    """Everyone who opened the Last.fm redirect, one row per IP, with its location."""
    start, end = window(db, params)
    clause, values = where({"start": [iso(start)], "end": [iso(end)], "host": [LASTFM]})
    rows = [dict(row) for row in db.execute(f"""
        SELECT ip, COUNT(*) AS visits, MIN(timestamp) AS first, MAX(timestamp) AS last,
               MAX(country) AS country, MAX(asn_name) AS asn_name, MAX(asn) AS asn, MAX(device) AS device,
               MAX(browser) AS browser, MAX(os) AS os, MAX(coalesce(bot, '')) AS bot, SUM({PROBE}) AS probes,
               group_concat(DISTINCT nullif(ref_host, '')) AS referrers, group_concat(DISTINCT path) AS paths
        FROM requests{clause} GROUP BY ip""", values)]
    elsewhere = {}
    if rows:
        marks = ", ".join("?" * len(rows))
        elsewhere = {row["ip"]: row["hits"] for row in db.execute(
            f"SELECT ip, COUNT(*) AS hits FROM requests WHERE host != ? AND ip IN ({marks}) GROUP BY ip",
            [LASTFM, *(row["ip"] for row in rows)])}
    for row in rows:
        row["verdict"], row["bot"] = classify(row["bot"], row["probes"], row["asn_name"], row["browser"])
        row.update(first=iso(row["first"]), last=iso(row["last"]),
                   elsewhere=elsewhere.get(row["ip"], 0), **(geo.locate(row["ip"]) or {}))
    offset = max(-14 * 3600, min(14 * 3600, int(params.get("tz", ["0"])[0]) * 60))
    bucket = 3600 if end - start <= 2 * 86400 else 86400
    hits = {row["bucket"]: row["hits"] for row in db.execute("""
        SELECT (hour + ?) / ? * ? - ? AS bucket, SUM(hits) AS hits FROM hourly
        WHERE metric = 'lastfm' AND hour >= ? AND hour < ? GROUP BY bucket""",
        (offset, bucket, bucket, offset, start // 3600 * 3600, end))}
    first = (start + offset) // bucket * bucket - offset
    series = [{"time": iso(moment), "redirects": hits.get(moment, 0)} for moment in range(first, end, bucket)]
    return {"start": iso(start), "end": iso(end), "bucketSeconds": bucket, "visitors": rows,
            "redirects": sum(hits.values()), "series": series}


_resolver = ThreadPoolExecutor(max_workers=4)


def reverse_dns(ip):
    try:
        return _resolver.submit(lambda: socket.gethostbyaddr(ip)[0]).result(timeout=2)
    except (OSError, Timeout):
        return ""


def ip_details(db, params):
    ip = params.get("ip", [""])[0]
    if not ip:
        raise ValueError("Choose an IP address.")
    summary = db.execute(f"""
        SELECT COUNT(*) AS requests, MIN(timestamp) AS first, MAX(timestamp) AS last, COUNT(DISTINCT path) AS paths,
               SUM(status >= 400) AS errors, SUM(pattern OR status IN (403, 404, 405)) AS probes, MAX(country) AS country, MAX(asn) AS asn,
               MAX(asn_name) AS asn_name, MAX(coalesce(bot, '')) AS bot, MAX(browser) AS browser,
               SUM(host = ?) AS lastfm, SUM(host IN ('hritish.com', 'www.hritish.com')) AS homepage
        FROM requests WHERE ip = ?""", (LASTFM, ip)).fetchone()
    if not summary["requests"]:
        raise ValueError("No requests from that IP.")
    group = lambda column: [dict(row) for row in db.execute(
        f"SELECT coalesce({column}, '') AS value, COUNT(*) AS count FROM requests WHERE ip = ? "
        "GROUP BY value ORDER BY count DESC LIMIT 12", (ip,))]
    history = [{**dict(row), "time": iso(row["timestamp"])} for row in db.execute("""
        SELECT timestamp, host, method, path, query, status, ref_host, browser, os, device, colo, bot, pattern, ua
        FROM requests WHERE ip = ? ORDER BY timestamp DESC LIMIT 300""", (ip,))]
    for row in history:
        del row["timestamp"]
    kind, label = classify(summary["bot"], summary["probes"], summary["asn_name"], summary["browser"])
    return {"ip": ip, **dict(summary), "first": iso(summary["first"]), "last": iso(summary["last"]),
            "verdict": kind, "bot": label, "hostname": reverse_dns(ip),
            "location": geo.locate(ip), "hosts": group("host"), "userAgents": group("ua"),
            "referrers": group("ref_host"), "history": history}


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


def publish_quietly():
    try:
        publish()
    except (OSError, ValueError, subprocess.SubprocessError):
        pass


class Handler(BaseHTTPRequestHandler):
    def send(self, code, payload, mime="application/json"):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def json(self, body, code=200):
        self.send(code, json.dumps(body).encode())

    def do_GET(self):
        url = urlsplit(self.path)
        params = parse_qs(url.query, keep_blank_values=True)
        try:
            if url.path in ("/api/insights", "/api/requests", "/api/visitors", "/api/lastfm", "/api/ip"):
                with database() as db:
                    if url.path == "/api/insights":
                        # The refresh button sends fresh=1 to skip the cache. It is not part of the cache key.
                        key = "&".join(part for part in url.query.split("&") if not part.startswith("fresh="))
                        cached = _cache.get(key)
                        if "fresh" in params or not cached or cached[0] < time.monotonic() - CACHE_SECONDS:
                            if len(_cache) > 64:
                                _cache.clear()
                            cached = _cache[key] = (time.monotonic(), insights(db, params))
                        return self.json(cached[1])
                    if url.path == "/api/lastfm":
                        return self.json(lastfm(db, params))
                    if url.path == "/api/ip":
                        return self.json(ip_details(db, params))
                    if url.path == "/api/visitors":
                        return self.json(visitors(db, params))
                    return self.json(requests(db, params))
            if url.path == "/" or url.path in ("/lastfm", "/requests", "/visitors", "/counters"):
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
            _cache.clear()
            threading.Thread(target=publish_quietly, daemon=True).start()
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
