"""Push the public homepage counters to a static JSON file in a GitHub repository.

The site reads counters.json from raw.githubusercontent.com, so the dashboard has no public endpoint.
The deploy key in the state directory can write only to that one repository.
"""
import json
import os
import subprocess
import tempfile
from pathlib import Path

from store import counters, database

REPOSITORY = os.environ.get("COUNTERS_REPOSITORY", "git@github.com:hritsh/site-counters.git")
FOLDER = Path(os.environ.get("ANALYTICS_STATE", "/var/lib/site-analytics")) / "publish"
KEY, KNOWN_HOSTS, LAST = FOLDER / "deploy_key", FOLDER / "known_hosts", FOLDER / "last.json"


def public_counters(db):
    return {name: {"count": item["displayed"] if item["enabled"] else None,
                   "adjusted": item["enabled"] and item["displayed"] != item["actual"]}
            for name, item in counters(db).items()}


def publish(force=False):
    """Return True after pushing changed counters. Skips quietly when no deploy key is installed."""
    if not KEY.is_file():
        return False
    with database() as db:
        body = json.dumps(public_counters(db), indent=2, sort_keys=True) + "\n"
    if not force and LAST.is_file() and LAST.read_text() == body:
        return False
    identity = {"GIT_AUTHOR_NAME": "site-analytics", "GIT_AUTHOR_EMAIL": "site-analytics@localhost",
                "GIT_COMMITTER_NAME": "site-analytics", "GIT_COMMITTER_EMAIL": "site-analytics@localhost"}
    env = {"PATH": "/usr/bin:/bin", "HOME": str(FOLDER), **identity,
           "GIT_SSH_COMMAND": f"ssh -i {KEY} -o IdentitiesOnly=yes -o BatchMode=yes "
                              f"-o UserKnownHostsFile={KNOWN_HOSTS} -o StrictHostKeyChecking=yes"}
    with tempfile.TemporaryDirectory(dir=FOLDER) as folder:
        (Path(folder) / "counters.json").write_text(body)
        # Each push replaces the branch with one commit, so the repository never accumulates history.
        for command in (["init", "-q", "-b", "main"], ["add", "counters.json"],
                        ["commit", "-q", "-m", "Update counters"], ["push", "-q", "-f", REPOSITORY, "main"]):
            subprocess.run(["git", *command], cwd=folder, env=env, check=True, timeout=60,
                           stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    LAST.write_text(body)
    return True


if __name__ == "__main__":
    print("published" if publish(force=True) else "skipped: no deploy key")
