"""Post new Last.fm visitors to a Discord webhook after each collector run.

The webhook URL lives in the state directory (discord-webhook, mode 0600). Verified
crawlers, scanners and scripts are skipped. Run `python3 notify.py --test` to send
the most recent visitor again.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import geo
from store import classify, database

LASTFM = "lastfm.hritish.com"
DASHBOARD = os.environ.get("ANALYTICS_URL", "http://127.0.0.1:8387").rstrip("/") + "/lastfm"
STATE = Path(os.environ.get("ANALYTICS_STATE", "/var/lib/site-analytics"))
WEBHOOK, MARK = STATE / "discord-webhook", STATE / "notify-mark"
COLORS = {"human": 0x22C55E, "Link preview": 0x3B82F6}


def flag(country):
    if not country or len(country) != 2 or not country.isalpha():
        return "🌐"
    return "".join(chr(0x1F1E6 + ord(letter) - 65) for letter in country.upper())


def visitors(db, after):
    """One row per IP with Last.fm requests archived after the given timestamp."""
    return [dict(row) for row in db.execute("""
        SELECT r.ip, COUNT(*) AS visits, MIN(r.timestamp) AS first, MAX(r.timestamp) AS last,
               MAX(r.country) AS country, MAX(r.asn) AS asn, MAX(r.asn_name) AS asn_name,
               MAX(r.device) AS device, MAX(r.browser) AS browser, MAX(r.os) AS os,
               MAX(coalesce(r.bot, '')) AS bot, group_concat(DISTINCT nullif(r.ref_host, '')) AS referrers,
               (SELECT COUNT(*) FROM requests p WHERE p.ip = r.ip
                  AND (p.pattern OR p.status IN (403, 404, 405))) AS probes,
               (SELECT COUNT(*) FROM requests p WHERE p.ip = r.ip AND p.host != ?) AS elsewhere
        FROM requests r WHERE r.host = ? AND r.timestamp > ?
        GROUP BY r.ip ORDER BY first""", (LASTFM, LASTFM, after))]


def embed(row):
    verdict, label = classify(row["bot"], row["probes"], row["asn_name"], row["browser"])
    spot = geo.locate(row["ip"]) or {}
    place = ", ".join(part for part in (spot.get("city"), spot.get("region"), row["country"]) if part) or "Unknown location"
    network = row["asn_name"] or "Unknown network"
    if row["asn"]:
        network += f" (AS{row['asn']})"
    fields = [
        {"name": "IP", "value": f"`{row['ip']}`", "inline": True},
        {"name": "When", "value": f"<t:{row['first']}:t> · <t:{row['first']}:R>", "inline": True},
        {"name": "Visits", "value": str(row["visits"]), "inline": True},
        {"name": "Network", "value": network[:1024], "inline": False},
        {"name": "Device", "value": " · ".join(filter(None, (row["device"], row["browser"], row["os"]))) or "Unknown", "inline": True},
        {"name": "From", "value": (row["referrers"] or "Direct")[:1024], "inline": True},
    ]
    if row["elsewhere"]:
        fields.append({"name": "Also requested", "value": f"{row['elsewhere']} other pages on your sites", "inline": True})
    if "lat" in spot:
        fields.append({"name": "Map", "value": f"[{spot['lat']}, {spot['lon']}](https://www.google.com/maps?q={spot['lat']},{spot['lon']})", "inline": True})
    return verdict, label, {
        "title": f"{flag(row['country'])} {place}"[:256],
        "url": DASHBOARD,
        "color": COLORS.get("human" if verdict == "human" else label, 0x71717A),
        "fields": fields,
        "footer": {"text": "Likely human" if verdict == "human" else label},
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(row["first"])),
    }


def post(url, payload):
    body = json.dumps(payload).encode()
    for _ in range(3):
        request = urllib.request.Request(url, data=body, method="POST", headers={
            "Content-Type": "application/json", "User-Agent": "site-analytics"})
        try:
            with urllib.request.urlopen(request, timeout=20):
                return
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(min(10, float(json.loads(error.read() or b"{}").get("retry_after", 2))))
    raise OSError("Discord kept rate limiting the webhook.")


def notify(test=False):
    """Return the number of visitors posted. Skips quietly when no webhook is installed."""
    if not WEBHOOK.is_file():
        return 0
    url = WEBHOOK.read_text().strip()
    if not url.startswith("https://discord.com/api/webhooks/"):
        raise ValueError("The Discord webhook file does not hold a Discord webhook URL.")
    with database() as db:
        newest = db.execute("SELECT coalesce(MAX(timestamp), 0) FROM requests WHERE host = ?", (LASTFM,)).fetchone()[0]
        if test:
            rows = visitors(db, newest - 1)
        elif not MARK.is_file():
            # First run: start from now instead of announcing the whole archive.
            MARK.write_text(str(newest))
            return 0
        else:
            rows = visitors(db, int(MARK.read_text().strip() or 0))
    embeds = []
    for row in rows:
        verdict, label, item = embed(row)
        if test or verdict == "human" or label in ("Link preview", "Datacenter"):
            embeds.append(item)
    for start in range(0, len(embeds), 10):
        chunk = embeds[start:start + 10]
        count = len(chunk)
        post(url, {"username": "Last.fm visits", "allowed_mentions": {"parse": []},
                   "content": ("Test: " if test else "") + (f"{count} new visitors opened" if count > 1 else "Someone opened")
                              + " lastfm.hritish.com", "embeds": chunk})
    if not test and rows:
        MARK.write_text(str(max(row["last"] for row in rows)))
    return len(embeds)


if __name__ == "__main__":
    print(f"posted {notify(test='--test' in sys.argv)} visitors")
