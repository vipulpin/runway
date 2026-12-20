"""Shared helper: load chosen columns of a downloaded CSV into a staging table, as text."""

from __future__ import annotations

from pathlib import Path

import duckdb


def load_csv_columns(
    con: duckdb.DuckDBPyConnection, path: Path, table: str, columns: dict[str, str]
) -> int:
    """Insert `columns` ({staging column: CSV header}) from `path` into `table`. All as VARCHAR;
    typing happens in the clean layer, in SQL, where it's easy to check."""
    select = ", ".join(f'"{src}" as {dest}' for dest, src in columns.items())
    before = con.execute(f"select count(*) from {table}").fetchone()[0]
    con.execute(
        f"insert into {table} ({', '.join(columns)}) "
        f"select {select} from read_csv(?, header = true, all_varchar = true)",
        [str(path)],
    )
    return con.execute(f"select count(*) from {table}").fetchone()[0] - before
