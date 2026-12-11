"""Print the tables and columns in the local database.

Usage: python scripts/check_db.py
"""
from db_path import connect

conn = connect()
cursor = conn.cursor()
cursor.execute('SELECT name FROM sqlite_master WHERE type="table"')
tables = [row[0] for row in cursor.fetchall()]
print("Tables:", tables)
for table in tables:
    cursor.execute(f"PRAGMA table_info({table})")
    print(f"\n{table}:")
    for column in cursor.fetchall():
        print("  ", column)
conn.close()
