"""DuckDB warehouse: runs the SQL transforms in order, then the data checks.

Transforms are files named NN_name.sql (01_staging.sql, 02_clean.sql, ...), run in number
order. Each layer is a DuckDB schema: staging (raw data as loaded), clean (typed and tidied),
marts (what the app needs).

checks.sql holds data-quality checks. Each check starts with a line `-- check: <name>` followed
by one SELECT that returns the *bad* rows. Zero rows = the check passed (the same convention as
dbt tests).
"""

from __future__ import annotations

import re
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import duckdb

_TRANSFORM = re.compile(r"^(\d{2})_[a-z0-9_]+\.sql$")
_CHECK_HEADER = re.compile(r"^[ \t]*--\s*check:\s*([a-z0-9_]+)\s*$", re.MULTILINE)
CHECKS_FILE = "checks.sql"


class WarehouseError(RuntimeError):
    """A transform or check file is malformed, or a transform failed."""


@dataclass(frozen=True)
class Check:
    name: str
    sql: str


@dataclass(frozen=True)
class CheckResult:
    name: str
    bad_rows: int
    sample: list[tuple]

    @property
    def passed(self) -> bool:
        return self.bad_rows == 0


def connect(database: str | Path = ":memory:") -> duckdb.DuckDBPyConnection:
    return duckdb.connect(str(database))


def transform_files(sql_dir: Path) -> list[Path]:
    """Numbered transform files in run order. Rejects badly named or duplicate-numbered files."""
    files: dict[int, Path] = {}
    for path in sorted(sql_dir.glob("*.sql")):
        if path.name == CHECKS_FILE:
            continue
        match = _TRANSFORM.match(path.name)
        if not match:
            raise WarehouseError(f"{path.name}: transform files must be named NN_name.sql")
        number = int(match.group(1))
        if number in files:
            raise WarehouseError(f"{path.name} and {files[number].name} share number {number:02d}")
        files[number] = path
    return [files[n] for n in sorted(files)]


def run_transforms(
    con: duckdb.DuckDBPyConnection,
    sql_dir: Path,
    after: Callable[[str], None] | None = None,
) -> list[str]:
    """Run every transform in order. Returns the file names that ran.

    `after(name)` runs after each file; build_all.py uses it to load data into the staging tables
    once 01_staging.sql has created them.
    """
    ran = []
    for path in transform_files(sql_dir):
        try:
            con.execute(path.read_text(encoding="utf-8"))
        except duckdb.Error as err:
            raise WarehouseError(f"{path.name} failed: {err}") from err
        ran.append(path.name)
        if after is not None:
            after(path.name)
    return ran


def parse_checks(text: str) -> list[Check]:
    """Split checks.sql into named checks."""
    headers = list(_CHECK_HEADER.finditer(text))
    if not headers:
        raise WarehouseError(f"{CHECKS_FILE} has no checks (each starts with `-- check: name`)")
    checks, names = [], set()
    for i, header in enumerate(headers):
        name = header.group(1)
        if name in names:
            raise WarehouseError(f"{CHECKS_FILE}: duplicate check name {name!r}")
        names.add(name)
        end = headers[i + 1].start() if i + 1 < len(headers) else len(text)
        sql = text[header.end() : end].strip().rstrip(";").strip()
        if not sql:
            raise WarehouseError(f"{CHECKS_FILE}: check {name!r} has no SQL")
        checks.append(Check(name, sql))
    return checks


def run_checks(con: duckdb.DuckDBPyConnection, checks_path: Path) -> list[CheckResult]:
    results = []
    for check in parse_checks(checks_path.read_text(encoding="utf-8")):
        try:
            rows = con.execute(check.sql).fetchall()
        except duckdb.Error as err:
            raise WarehouseError(f"check {check.name!r} could not run: {err}") from err
        results.append(CheckResult(check.name, len(rows), rows[:5]))
    return results
