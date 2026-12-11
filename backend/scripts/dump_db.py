"""Dump every row of the local database as readable text.

Usage: python scripts/dump_db.py
"""
import json

from db_path import connect

conn = connect()
cursor = conn.cursor()
collector = []

cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
for (table,) in cursor.fetchall():
    cursor.execute(f"SELECT * FROM {table}")
    rows = [dict(zip([d[0] for d in cursor.description], row)) for row in cursor.fetchall()]
    print(f"=== {table.upper()} ({len(rows)}) ===")
    for row in rows:
        print(json.dumps(row, default=str, ensure_ascii=False))
    collector.append({"table": table, "rows": rows})
    print()

conn.close()
