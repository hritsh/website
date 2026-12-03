import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

METRICS = {"homepage": "Homepage hits", "lastfm": "Last.fm redirects"}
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
