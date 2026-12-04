"""Push the public homepage counters to the site-counters Cloudflare Worker.

The Worker (worker/) keeps the JSON in Workers KV and serves it at counters.hritish.com,
so the dashboard itself has no public endpoint. Pushes use a bearer token that only
this Worker accepts, stored in the state directory.
"""
import json
import os
import urllib.request
from pathlib import Path

from store import counters, database

ENDPOINT = os.environ.get("COUNTERS_ENDPOINT", "https://counters.hritish.com/counters.json")
FOLDER = Path(os.environ.get("ANALYTICS_STATE", "/var/lib/site-analytics")) / "publish"
TOKEN, LAST = FOLDER / "token", FOLDER / "last.json"


def public_counters(db):
    return {name: {"count": item["displayed"] if item["enabled"] else None,
                   "adjusted": item["enabled"] and item["displayed"] != item["actual"]}
            for name, item in counters(db).items()}


def publish(force=False):
    """Return True after pushing changed counters. Skips quietly when no token is installed."""
    if not TOKEN.is_file():
        return False
    with database() as db:
        body = json.dumps(public_counters(db), separators=(",", ":"), sort_keys=True)
    if not force and LAST.is_file() and LAST.read_text() == body:
        return False
    request = urllib.request.Request(ENDPOINT, data=body.encode(), method="PUT", headers={
        "Authorization": f"Bearer {TOKEN.read_text().strip()}", "Content-Type": "application/json",
        "User-Agent": "site-analytics"})
    with urllib.request.urlopen(request, timeout=20):
        pass
    LAST.write_text(body)
    return True


if __name__ == "__main__":
    print("published" if publish(force=True) else "skipped: no token")
