"""Data sources: one module per source (waterloo.py, jobbank.py, cmhc.py, ...), added in Phase 3.

Each module defines a Source subclass and adds an instance to SOURCES. A source downloads its files
into raw/<name>/ and returns them; build_all.py records each one in raw/manifest.json.

Before adding a source, check its terms of use (docs/08_DATA_SOURCES.md) and set `licence`.
Prefer official downloads over scraping.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path
from typing import ClassVar


class Source(ABC):
    name: ClassVar[str]  # short id, also the raw/ subfolder, e.g. "jobbank"
    url: ClassVar[str]  # landing page for the dataset (https)
    licence: ClassVar[str]  # e.g. "Open Government Licence - Canada"

    @abstractmethod
    def fetch(self, raw_dir: Path) -> list[tuple[Path, str]]:
        """Download into raw_dir / self.name. Return (local file, exact URL downloaded) pairs."""


SOURCES: list[Source] = []


def get_sources(only: str | None = None) -> list[Source]:
    """All registered sources, or just the one named `only`. Raises KeyError for an unknown name."""
    if only is None:
        return list(SOURCES)
    matches = [s for s in SOURCES if s.name == only]
    if not matches:
        known = ", ".join(s.name for s in SOURCES) or "none yet"
        raise KeyError(f"unknown source {only!r} (known: {known})")
    return matches
