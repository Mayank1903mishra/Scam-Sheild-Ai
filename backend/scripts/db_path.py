"""Resolve the sqlite file the app is configured to use (independent of cwd)."""
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import settings


def connect() -> sqlite3.Connection:
    url = settings.database_url
    if not url.startswith("sqlite"):
        raise SystemExit(f"This helper only inspects sqlite databases, got: {url}")
    raw = url.split("sqlite:///", 1)[-1]
    path = Path(raw)
    if not path.is_absolute():
        path = Path(__file__).resolve().parents[1] / path
    if not path.exists():
        raise SystemExit(f"No database at {path} yet - run a scan or start the API first.")
    return sqlite3.connect(path)
