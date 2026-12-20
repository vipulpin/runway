"""The download manifest: raw/manifest.json.

Every file the pipeline downloads gets one entry recording where it came from, when, under what
licence, and its SHA-256 hash (so we can tell if a re-download changed). This is how the project
keeps track of data terms (docs/08_DATA_SOURCES.md).
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path, PurePosixPath

REQUIRED_FIELDS = ("source", "file", "url", "retrieved_on", "licence", "sha256")
_SHA256 = re.compile(r"^[0-9a-f]{64}$")


class ManifestError(ValueError):
    """The manifest is malformed. The message says which entry and what to fix."""


@dataclass(frozen=True)
class ManifestEntry:
    source: str  # source module name, e.g. "jobbank"
    file: str  # path inside raw/, POSIX style, e.g. "jobbank/wages_2025.csv"
    url: str  # exact URL downloaded (https only)
    retrieved_on: str  # YYYY-MM-DD
    licence: str  # e.g. "Open Government Licence - Canada"
    sha256: str  # lowercase hex digest of the file


def validate_entry(raw: object, index: int = 0) -> ManifestEntry:
    """Check one manifest entry and return it as a ManifestEntry, or raise ManifestError."""
    where = f"manifest entry {index}"
    if not isinstance(raw, dict):
        raise ManifestError(f"{where}: must be a JSON object, got {type(raw).__name__}")

    missing = [f for f in REQUIRED_FIELDS if not str(raw.get(f, "")).strip()]
    if missing:
        raise ManifestError(f"{where}: missing or empty field(s): {', '.join(missing)}")
    extra = sorted(set(raw) - set(REQUIRED_FIELDS))
    if extra:
        raise ManifestError(f"{where}: unknown field(s): {', '.join(extra)}")

    if not raw["url"].startswith("https://"):
        raise ManifestError(f"{where}: url must start with https:// (got {raw['url']!r})")

    try:
        date.fromisoformat(raw["retrieved_on"])
    except ValueError as err:
        raise ManifestError(f"{where}: retrieved_on must be YYYY-MM-DD") from err

    if not _SHA256.match(raw["sha256"]):
        raise ManifestError(f"{where}: sha256 must be 64 lowercase hex characters")

    file = PurePosixPath(raw["file"])
    if file.is_absolute() or ".." in file.parts or "\\" in raw["file"]:
        raise ManifestError(f"{where}: file must be a relative POSIX path inside raw/")

    return ManifestEntry(**{f: raw[f] for f in REQUIRED_FIELDS})


def load_manifest(path: Path) -> list[ManifestEntry]:
    """Read and validate the whole manifest."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as err:
        raise ManifestError(f"{path}: not valid JSON ({err})") from err
    if not isinstance(data, list):
        raise ManifestError(f"{path}: must be a JSON list of entries")

    entries = [validate_entry(item, i) for i, item in enumerate(data)]
    seen: set[str] = set()
    for entry in entries:
        if entry.file in seen:
            raise ManifestError(f"{path}: file listed twice: {entry.file}")
        seen.add(entry.file)
    return entries


def save_manifest(path: Path, entries: list[ManifestEntry]) -> None:
    """Write entries sorted by file, so diffs stay small and readable."""
    rows = [asdict(e) for e in sorted(entries, key=lambda e: e.file)]
    path.write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8", newline="\n")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 16), b""):
            digest.update(chunk)
    return digest.hexdigest()
