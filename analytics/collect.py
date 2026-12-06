"""Archive Cloudflare aggregate counts and individual sampled requests."""
import argparse
import fcntl
import json
import os
import time
from datetime import datetime
from urllib.request import Request, urlopen

import geo
from notify import notify
from publish import publish
from store import DB_PATH, database, initialize, iso, record_coverage

API = "https://api.cloudflare.com/client/v4"
GROUPS = "httpRequestsAdaptiveGroups"
REQUESTS = "httpRequestsAdaptive"
HOUR = 3600
DAY = 24 * HOUR
METRIC_FILTERS = {
    "homepage": {
        "clientRequestHTTPHost": "hritish.com",
        "edgeResponseStatus_geq": 200, "edgeResponseStatus_lt": 300,
    },
    "lastfm": {
        "clientRequestHTTPHost": "lastfm.hritish.com",
        "edgeResponseStatus_in": [301, 302, 303, 307, 308],
    },
}
REQUEST_FIELDS = """
    rayName datetime clientRequestHTTPHost clientRequestHTTPMethodName clientRequestPath
    edgeResponseStatus clientIP clientCountryName clientRequestReferer clientRefererHost
    userAgent clientRequestQuery clientAsn clientASNDescription clientDeviceType cacheStatus
    coloCode clientRequestHTTPProtocol clientRequestScheme edgeResponseContentTypeName
    edgeResponseBytes originResponseStatus securityAction securitySource edgeTimeToFirstByteMs
    clientSSLProtocol requestSource
""".split()


class Cloudflare:
    def __init__(self):
        self.token = os.environ["CLOUDFLARE_API_TOKEN"]
        self.zone = os.environ.get("CLOUDFLARE_ZONE_ID")
        if not self.zone:
            zones = self.request("/zones?name=hritish.com")["result"]
            if len(zones) != 1:
                raise ValueError("Could not resolve hritish.com. Set CLOUDFLARE_ZONE_ID.")
            self.zone = zones[0]["id"]

    def request(self, path, body=None):
        request = Request(API + path, data=json.dumps(body).encode() if body else None,
                          headers={"Authorization": f"Bearer {self.token}",
                                   "Content-Type": "application/json"})
        with urlopen(request, timeout=45) as response:
            data = json.load(response)
        if data.get("errors") or data.get("success") is False:
            raise ValueError(f"Cloudflare: {data['errors']}")
        return data

    def query(self, fields, variables=None, declarations=""):
        query = f"""query($zone: string{declarations}) {{
            viewer {{ zones(filter: {{zoneTag: $zone}}) {{ {fields} }} }}
        }}"""
        zones = self.request("/graphql", {"query": query, "variables": {
            "zone": self.zone, **(variables or {}),
        }})["data"]["viewer"]["zones"]
        if not zones:
            raise ValueError("Cloudflare returned no matching zone.")
        return zones[0]

    def settings(self):
        fields = "enabled availableFields maxDuration maxNumberOfFields maxPageSize notOlderThan"
        return self.query(f"settings {{ {GROUPS} {{ {fields} }} {REQUESTS} {{ {fields} }} }}")["settings"]


def time_filter(start, end):
    return {"datetime_geq": iso(start), "datetime_lt": iso(end), "requestSource": "eyeball"}


def aggregate(api, start, end, settings):
    limit = min(settings["maxPageSize"], 24)
    if limit < 1:
        raise ValueError("Cloudflare returned an invalid aggregate page limit.")
    # Use a smaller window when the plan allows fewer than 24 hourly buckets.
    if (end - start + HOUR - 1) // HOUR > limit:
        middle = (start // HOUR + limit) * HOUR
        aggregate(api, start, middle, settings)
        aggregate(api, middle, end, settings)
        return

    fields, variables = [], {}
    for metric, filters in METRIC_FILTERS.items():
        variables[metric] = {
            **time_filter(start, end), **filters,
            "clientRequestHTTPMethodName": "GET", "clientRequestPath": "/",
        }
        fields.append(f"""{metric}: {GROUPS}(limit: {limit}, filter: ${metric}) {{
            count dimensions {{ datetimeHour }}
        }}""")
    definitions = "".join(f", ${metric}: ZoneHttpRequestsAdaptiveGroupsFilter_InputObject!"
                          for metric in METRIC_FILTERS)
    result = api.query(" ".join(fields), variables, definitions)
    with database() as db:
        for metric, rows in result.items():
            counts = {int(datetime.fromisoformat(row["dimensions"]["datetimeHour"]).timestamp()):
                      row["count"] for row in rows}
            db.executemany("INSERT OR REPLACE INTO hourly VALUES (?, ?, ?)", [
                (metric, hour, counts.get(hour, 0))
                for hour in range(start // HOUR * HOUR, end, HOUR)
            ])
        record_coverage(db, GROUPS, start, end)


def request_selection(settings):
    available = set(settings["availableFields"])
    fields = [field for field in REQUEST_FIELDS if field in available]
    # These date buckets are derivable from the request timestamp.
    redundant = {"date", "datetimeFifteenMinutes", "datetimeFiveMinutes", "datetimeHour", "datetimeMinute"}
    fields.extend(sorted(available.difference(fields, redundant)))
    if not {"rayName", "datetime", "clientRequestHTTPHost"}.issubset(fields):
        raise ValueError("Cloudflare did not grant the required request identification fields.")
    selection, nested = [], {}
    remaining = settings["maxNumberOfFields"]
    for field in fields:
        parent, separator, child = field.partition("_")
        cost = 2 if separator and parent not in nested else 1
        if cost > remaining:
            continue
        remaining -= cost
        if separator:
            nested.setdefault(parent, []).append(child)
        else:
            selection.append(field)
    selection.extend(f"{parent} {{ {' '.join(children)} }}" for parent, children in nested.items())
    return " ".join(selection)


def raw_requests(api, start, end, settings):
    limit = min(5000, settings["maxPageSize"])
    rows = api.query(
        f"""{REQUESTS}(limit: {limit}, filter: $filter) {{ {request_selection(settings)} }}""",
        {"filter": time_filter(start, end)}, ", $filter: ZoneHttpRequestsAdaptiveFilter_InputObject!",
    )[REQUESTS]
    if len(rows) == limit:
        if end - start <= 1:
            raise ValueError(f"Cloudflare request page saturated at {iso(start)}.")
        middle = (start + end) // 2
        raw_requests(api, start, middle, settings)
        raw_requests(api, middle, end, settings)
        return

    with database() as db:
        db.executemany("INSERT OR REPLACE INTO requests (ray, timestamp, host, method, path, status, ip, country, referrer, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
            (row["rayName"], int(datetime.fromisoformat(row["datetime"]).timestamp()),
             row["clientRequestHTTPHost"], row.get("clientRequestHTTPMethodName"),
             row.get("clientRequestPath"), row.get("edgeResponseStatus"),
             row.get("clientIP"), row.get("clientCountryName"),
             row.get("clientRequestReferer") or row.get("clientRefererHost"), json.dumps(row))
            for row in rows
        ])
        record_coverage(db, REQUESTS, start, end)


def archive(api, stream, settings, importer, now, refresh=False):
    if not settings["enabled"]:
        raise ValueError(f"Cloudflare does not enable {stream} for this zone.")
    # Stay a few minutes inside Cloudflare's moving retention boundary.
    earliest = now - settings["notOlderThan"] + 60
    end = (now - 600) // HOUR * HOUR if stream == GROUPS else (now - 600) // 60 * 60
    step = min(DAY, settings["maxDuration"])
    if stream == GROUPS:
        step = step // HOUR * HOUR
    if step <= 0:
        raise ValueError(f"Unexpected maximum window for {stream}.")
    with database() as db:
        intervals = db.execute(
            "SELECT start, end FROM coverage WHERE stream = ? ORDER BY start", (stream,)
        ).fetchall()
    if refresh:
        intervals = []
    cursor = earliest
    for interval in [*intervals, {"start": end, "end": end}]:
        segment_end = min(interval["start"], end)
        while cursor < segment_end:
            stop = min(segment_end, (cursor // HOUR * HOUR if stream == GROUPS else cursor) + step)
            importer(api, cursor, stop, settings)
            print(f"{stream} archived {iso(cursor)} through {iso(stop)}", flush=True)
            cursor = stop
        cursor = max(cursor, interval["end"])
        if cursor >= end:
            break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--settings", action="store_true", help="Print dataset capabilities and exit")
    parser.add_argument("--refresh-requests", action="store_true",
                        help="Re-query the retained request details and update matching Ray IDs")
    args = parser.parse_args()
    api = Cloudflare()
    settings = api.settings()
    if args.settings:
        print(json.dumps(settings, indent=2))
        return
    initialize()
    with open(DB_PATH + ".lock", "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        failed = False
        for stream, importer in ((GROUPS, aggregate), (REQUESTS, raw_requests)):
            try:
                archive(api, stream, settings[stream], importer, int(time.time()),
                        refresh=args.refresh_requests and stream == REQUESTS)
            except (OSError, ValueError) as error:
                print(f"{stream}: {error}", flush=True)
                failed = True
        for name, task in (("geolocation", geo.update), ("counters", publish), ("discord alerts", notify)):
            try:
                if task():
                    print(f"updated {name}", flush=True)
            except (OSError, ValueError) as error:
                print(f"{name}: {error}", flush=True)
        if failed:
            raise SystemExit(1)


if __name__ == "__main__":
    main()
