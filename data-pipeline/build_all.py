"""Rebuild all of Runway's data: download sources, load DuckDB, run SQL, check, export JSON.

    python data-pipeline/build_all.py              # full rebuild
    python data-pipeline/build_all.py --dry-run    # no downloads, in-memory database
    python data-pipeline/build_all.py --only jobbank

Exit code 0 = everything passed, 1 = a data check failed, 2 = bad arguments or setup.
"""

from __future__ import annotations

import argparse
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # allow `python data-pipeline/build_all.py` from the repo root

from manifest import ManifestEntry, load_manifest, save_manifest, sha256_file  # noqa: E402
from sources import get_sources  # noqa: E402
from warehouse import CHECKS_FILE, WarehouseError, connect, run_checks, run_transforms  # noqa: E402


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--dry-run", action="store_true", help="skip downloads; in-memory database")
    parser.add_argument("--only", metavar="SOURCE", help="fetch just this source")
    parser.add_argument("--db", type=Path, default=HERE / "warehouse.duckdb")
    parser.add_argument("--raw-dir", type=Path, default=HERE / "raw")
    parser.add_argument("--sql-dir", type=Path, default=HERE / "sql")
    return parser.parse_args(argv)


def fetch_sources(only: str | None, raw_dir: Path, today: date) -> int:
    """Download each source and record it in the manifest. Returns the number of files fetched."""
    manifest_path = raw_dir / "manifest.json"
    entries = {e.file: e for e in load_manifest(manifest_path)}
    count = 0
    for source in get_sources(only):
        for local, url in source.fetch(raw_dir):
            rel = local.relative_to(raw_dir).as_posix()
            entries[rel] = ManifestEntry(
                source=source.name,
                file=rel,
                url=url,
                retrieved_on=today.isoformat(),
                licence=source.licence,
                sha256=sha256_file(local),
            )
            count += 1
    save_manifest(manifest_path, list(entries.values()))
    return count


def main(argv: list[str] | None = None, today: date | None = None) -> int:
    args = parse_args(argv)
    today = today or date.today()

    try:
        get_sources(args.only)  # validate --only before doing any work
    except KeyError as err:
        print(f"error: {err.args[0]}", file=sys.stderr)
        return 2

    if args.dry_run:
        print("1/4 fetch    skipped (dry run)")
    else:
        print(f"1/4 fetch    {fetch_sources(args.only, args.raw_dir, today)} file(s)")

    con = connect(":memory:" if args.dry_run else args.db)
    try:
        try:
            ran = run_transforms(con, args.sql_dir)
            print(f"2/4 sql      {len(ran)} file(s): {', '.join(ran)}")
            results = run_checks(con, args.sql_dir / CHECKS_FILE)
        except WarehouseError as err:
            print(f"error: {err}", file=sys.stderr)
            return 2

        failed = [r for r in results if not r.passed]
        print(f"3/4 checks   {len(results) - len(failed)}/{len(results)} passed")
        for r in failed:
            print(f"    FAIL {r.name}: {r.bad_rows} bad row(s), e.g. {r.sample}", file=sys.stderr)
        if failed:
            return 1

        # JSON export to src/data/ arrives with the first marts in Phase 3.
        print("4/4 export   nothing to export yet")
        return 0
    finally:
        con.close()


if __name__ == "__main__":
    raise SystemExit(main())
