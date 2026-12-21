"""Rebuild all of Runway's data: download sources, load DuckDB, run SQL, check, export JSON.

    python data-pipeline/build_all.py              # full rebuild (downloads everything)
    python data-pipeline/build_all.py --offline    # rebuild from files already in raw/
    python data-pipeline/build_all.py --dry-run    # no downloads, in-memory database, no export
    python data-pipeline/build_all.py --only jobbank

Exit code 0 = everything passed, 1 = a data check failed, 2 = bad arguments, setup or download.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # allow `python data-pipeline/build_all.py` from the repo root

import duckdb  # noqa: E402

import sources  # noqa: E402
from download import DownloadError  # noqa: E402
from manifest import ManifestEntry, load_manifest, save_manifest, sha256_file  # noqa: E402
from warehouse import CHECKS_FILE, WarehouseError, connect, run_checks, run_transforms  # noqa: E402

# Each exported file: (mart table, the sources it's built from).
EXPORTS: dict[str, tuple[str, tuple[str, ...]]] = {
    "school_pay": ("marts.school_pay", ("waterloo", "laurier")),
    "jobbank_wages": ("marts.jobbank_wages", ("jobbank",)),
    "rent_by_city": ("marts.rent_by_city", ("statcan_rent",)),
    "tuition_by_province_field": ("marts.tuition_by_province_field", ("statcan_tuition",)),
    "fees_by_province": ("marts.fees_by_province", ("statcan_fees",)),
}


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="skip downloads; in-memory database")
    mode.add_argument("--offline", action="store_true", help="skip downloads; use files in raw/")
    parser.add_argument("--only", metavar="SOURCE", help="download just this source")
    parser.add_argument("--db", type=Path, default=HERE / "warehouse.duckdb")
    parser.add_argument("--raw-dir", type=Path, default=HERE / "raw")
    parser.add_argument("--sql-dir", type=Path, default=HERE / "sql")
    parser.add_argument("--seeds-dir", type=Path, default=HERE / "seeds")
    parser.add_argument("--export-dir", type=Path, default=HERE.parent / "src" / "data")
    parser.add_argument(
        "--include-restricted",
        action="store_true",
        help="also export data whose terms don't allow republishing (local use only; never commit)",
    )
    return parser.parse_args(argv)


def fetch_sources(only: str | None, raw_dir: Path, today: date) -> int:
    """Download each source and record it in the manifest. Returns the number of files fetched."""
    manifest_path = raw_dir / "manifest.json"
    entries = {e.file: e for e in load_manifest(manifest_path)}
    count = 0
    for source in sources.get_sources(only):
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


def load_seeds(con, seeds_dir: Path) -> list[str]:
    """Hand-maintained lookup tables (seeds/<name>.csv -> staging.<name>), all text."""
    loaded = []
    con.execute("create schema if not exists staging")
    for path in sorted(seeds_dir.glob("*.csv")):
        con.execute(
            f"create or replace table staging.{path.stem} as "
            "select * from read_csv(?, header = true, all_varchar = true)",
            [str(path)],
        )
        loaded.append(path.stem)
    return loaded


def load_sources(con, raw_dir: Path) -> dict[str, int]:
    loaded = {}
    for source in sources.get_sources():
        try:
            loaded[source.name] = source.load(con, raw_dir)
        except (ValueError, duckdb.Error) as err:
            raise WarehouseError(f"loading {source.name} failed: {err}") from err
    return loaded


def _camel(name: str) -> str:
    head, *rest = name.split("_")
    return head + "".join(part.title() for part in rest)


def export_marts(
    con, export_dir: Path, raw_dir: Path, today: date, include_restricted: bool = False
) -> list[str]:
    """Write each non-empty mart to <export_dir>/<name>.json with where its data came from.
    An empty mart (its source wasn't downloaded) leaves the existing file alone. Marts built from
    a source that isn't cleared for republishing are skipped unless include_restricted."""
    manifest_path = raw_dir / "manifest.json"
    manifest = load_manifest(manifest_path) if manifest_path.exists() else []
    by_name = {s.name: s for s in sources.get_sources()}
    export_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for file_name, (table, source_names) in EXPORTS.items():
        restricted = [n for n in source_names if n in by_name and not by_name[n].redistributable]
        if restricted and not include_restricted:
            continue
        result = con.execute(f"select * from {table}")
        columns = [_camel(d[0]) for d in result.description]
        rows = [dict(zip(columns, row, strict=True)) for row in result.fetchall()]
        if not rows:
            continue
        credits = []
        for name in source_names:
            retrieved = [e.retrieved_on for e in manifest if e.source == name]
            if name in by_name:
                credits.append(
                    {
                        "name": name,
                        "url": by_name[name].url,
                        "licence": by_name[name].licence,
                        "retrievedOn": max(retrieved) if retrieved else None,
                    }
                )
        body = ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in rows)
        text = (
            "{\n"
            f'  "generatedOn": {json.dumps(today.isoformat())},\n'
            f'  "sources": {json.dumps(credits, ensure_ascii=False)},\n'
            f'  "rows": [\n{body}\n  ]\n'
            "}\n"
        )
        (export_dir / f"{file_name}.json").write_text(text, encoding="utf-8", newline="\n")
        written.append(f"{file_name}.json ({len(rows)})")
    return written


def main(argv: list[str] | None = None, today: date | None = None) -> int:
    args = parse_args(argv)
    today = today or date.today()

    try:
        sources.get_sources(args.only)  # validate --only before doing any work
    except KeyError as err:
        print(f"error: {err.args[0]}", file=sys.stderr)
        return 2

    if args.dry_run or args.offline:
        print(f"1/4 fetch    skipped ({'dry run' if args.dry_run else 'offline'})")
    else:
        try:
            print(f"1/4 fetch    {fetch_sources(args.only, args.raw_dir, today)} file(s)")
        except DownloadError as err:
            print(f"error: {err}", file=sys.stderr)
            return 2

    con = connect(":memory:" if args.dry_run else args.db)
    try:
        loaded: dict[str, int] = {}

        def after(name: str) -> None:
            if name.startswith("01_"):
                load_seeds(con, args.seeds_dir)
                if not args.dry_run:
                    loaded.update(load_sources(con, args.raw_dir))

        try:
            ran = run_transforms(con, args.sql_dir, after=after)
            print(f"2/4 sql      {len(ran)} file(s): {', '.join(ran)}")
            if loaded:
                print("             loaded " + ", ".join(f"{k} {v}" for k, v in loaded.items()))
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

        if args.dry_run:
            print("4/4 export   skipped (dry run)")
        else:
            written = export_marts(
                con, args.export_dir, args.raw_dir, today, args.include_restricted
            )
            print(f"4/4 export   {', '.join(written) or 'nothing (no data downloaded yet)'}")
        return 0
    finally:
        con.close()


if __name__ == "__main__":
    raise SystemExit(main())
