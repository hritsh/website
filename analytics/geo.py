"""Locate IP addresses with the free DB-IP City Lite database (CC BY 4.0, https://db-ip.com)."""
import gzip
import os
import shutil
import urllib.request
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

STATE = Path(os.environ.get("ANALYTICS_STATE", "/var/lib/site-analytics"))
DATABASE = STATE / "dbip-city-lite.mmdb"
_reader = None


def update():
    """Download this month's database when the local copy is missing or from an earlier month."""
    now = datetime.now(timezone.utc)
    if DATABASE.is_file() and datetime.fromtimestamp(DATABASE.stat().st_mtime, timezone.utc).strftime("%Y-%m") == now.strftime("%Y-%m"):
        return False
    url = f"https://download.db-ip.com/free/dbip-city-lite-{now:%Y-%m}.mmdb.gz"
    partial = DATABASE.with_suffix(".part")
    request = urllib.request.Request(url, headers={"User-Agent": "site-analytics"})
    with urllib.request.urlopen(request, timeout=120) as response, gzip.open(response) as source, open(partial, "wb") as target:
        shutil.copyfileobj(source, target)
    os.replace(partial, DATABASE)
    return True


@lru_cache(maxsize=8192)
def locate(ip):
    global _reader
    if not ip:
        return None
    try:
        if _reader is None:
            import maxminddb
            _reader = maxminddb.open_database(str(DATABASE))
        record = _reader.get(ip)
    except (ImportError, OSError, ValueError):
        return None
    if not record or "location" not in record:
        return None
    name = lambda item: (item or {}).get("names", {}).get("en", "")
    return {
        "city": name(record.get("city")),
        "region": name((record.get("subdivisions") or [{}])[0]),
        "lat": round(record["location"]["latitude"], 3),
        "lon": round(record["location"]["longitude"], 3),
    }
