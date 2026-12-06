import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

METRICS = {"homepage": "Homepage hits", "lastfm": "Last.fm redirects"}
# Denormalized request details used by the dashboard's breakdowns.
FACTS = {
    "browser": "$.userAgentBrowser", "os": "$.userAgentOS", "device": "$.clientDeviceType",
    "asn": "$.clientAsn", "asn_name": "$.clientASNDescription", "colo": "$.coloCode",
    "cache": "$.cacheStatus", "ttfb": "$.edgeTimeToFirstByteMs", "bytes": "$.edgeResponseBytes",
    "ref_host": "$.clientRefererHost", "bot": "$.verifiedBotCategory",
    "protocol": "$.clientRequestHTTPProtocol", "content_type": "$.edgeResponseContentTypeName",
    "security": "$.securityAction", "ua": "$.userAgent", "query": "$.clientRequestQuery",
}
# Paths and hosts that only vulnerability scanners request.
PATTERN = ("(" + " OR ".join(f"instr(lower(path), '{needle}') > 0" for needle in (
    ".php", "wp-", "/.env", "/.git", "cgi-bin", ".asp", "xmlrpc", ".sql", "/vendor/", "/.aws",
    "/.ds_store", ".bak", "/actuator", "/boaform", "/owa/", "/.well-known/security", "/druid",
    "/admin", "/config", "/setup", "/shell", "/eval", "/.vscode", "/server-status", "credentials",
    "docker", "/.npmrc", "/.pypirc", "settings.py", "web.config", "phpinfo", "/.svn", "/.htaccess",
)) + " OR host GLOB '*:*' OR host GLOB '*.')")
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


DB_PATH = os.environ.get("ANALYTICS_DB", "/var/lib/site-analytics/analytics.sqlite3")


def iso(timestamp):
    return datetime.fromtimestamp(timestamp, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


@contextmanager
def database():
    db = sqlite3.connect(DB_PATH, timeout=15)
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


def initialize():
    with database() as db:
        db.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS hourly (
                metric TEXT NOT NULL, hour INTEGER NOT NULL, hits INTEGER NOT NULL,
                PRIMARY KEY (metric, hour)
            );
            CREATE TABLE IF NOT EXISTS requests (
                ray TEXT PRIMARY KEY, timestamp INTEGER NOT NULL, host TEXT NOT NULL,
                method TEXT, path TEXT, status INTEGER, ip TEXT, country TEXT,
                referrer TEXT, payload TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS requests_time ON requests(timestamp DESC, ray DESC);
            CREATE INDEX IF NOT EXISTS requests_ip ON requests(ip, timestamp DESC);
            CREATE TABLE IF NOT EXISTS coverage (
                stream TEXT NOT NULL, start INTEGER NOT NULL, end INTEGER NOT NULL,
                PRIMARY KEY (stream, start)
            );
            CREATE TABLE IF NOT EXISTS display (
                metric TEXT PRIMARY KEY, minimum INTEGER NOT NULL,
                maximum INTEGER, offset INTEGER NOT NULL, enabled INTEGER NOT NULL
            );
        """)
        columns = {row["name"] for row in db.execute("PRAGMA table_info(requests)")}
        for column in FACTS:
            if column not in columns:
                db.execute(f"ALTER TABLE requests ADD COLUMN {column}")
        assignments = ", ".join(f"{column} = json_extract(payload, '{path}')" for column, path in FACTS.items())
        if "pattern" not in columns:
            db.execute("ALTER TABLE requests ADD COLUMN pattern INTEGER")
        pattern = PATTERN.replace("path", "NEW.path").replace("host GLOB", "NEW.host GLOB")
        db.executescript(f"""
            DROP TRIGGER IF EXISTS requests_facts;
            CREATE TRIGGER requests_facts AFTER INSERT ON requests BEGIN
                UPDATE requests SET {assignments.replace("payload", "NEW.payload")} WHERE ray = NEW.ray;
                UPDATE requests SET pattern = {pattern} WHERE ray = NEW.ray;
            END;
            CREATE INDEX IF NOT EXISTS requests_pattern ON requests(pattern, ip);
            CREATE INDEX IF NOT EXISTS requests_host ON requests(host, timestamp);
        """)
        db.execute(f"UPDATE requests SET pattern = {PATTERN} WHERE pattern IS NULL")
        db.execute(f"UPDATE requests SET {assignments} WHERE browser IS NULL AND json_extract(payload, '$.userAgentBrowser') IS NOT NULL")


def counters(db):
    result = {}
    for metric in METRICS:
        actual = db.execute("SELECT SUM(hits) FROM hourly WHERE metric = ?", (metric,)).fetchone()[0]
        row = db.execute("SELECT minimum, maximum, offset, enabled FROM display WHERE metric = ?", (metric,)).fetchone()
        config = dict(row) if row else {"minimum": 0, "maximum": None, "offset": 0, "enabled": False}
        config["enabled"] = bool(config["enabled"])
        displayed = None
        if actual is not None:
            displayed = max(config["minimum"], actual + config["offset"])
            if config["maximum"] is not None:
                displayed = min(config["maximum"], displayed)
        result[metric] = {"actual": actual, "displayed": displayed, **config}
    return result


def record_coverage(db, stream, start, end):
    overlaps = db.execute(
        "SELECT start, end FROM coverage WHERE stream = ? AND start <= ? AND end >= ?",
        (stream, end, start),
    ).fetchall()
    if overlaps:
        db.executemany("DELETE FROM coverage WHERE stream = ? AND start = ?",
                       [(stream, row["start"]) for row in overlaps])
        start = min(start, min(row["start"] for row in overlaps))
        end = max(end, max(row["end"] for row in overlaps))
    db.execute("INSERT INTO coverage VALUES (?, ?, ?)", (stream, start, end))
