"""Data sources: one module per source (jobbank.py, statcan.py, waterloo.py, ...).

Each module defines a Source subclass. A source downloads its files into raw/<name>/ (`fetch`) and
loads what it downloaded into its staging table (`load`). build_all.py records each download in
raw/manifest.json.

Before adding a source, check its terms of use (docs/08_DATA_SOURCES.md) and set `licence`.
Prefer official downloads over scraping.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path
from typing import TYPE_CHECKING, ClassVar

if TYPE_CHECKING:
    import duckdb


class Source(ABC):
    name: ClassVar[str]  # short id, also the raw/ subfolder, e.g. "jobbank"
    url: ClassVar[str]  # landing page for the dataset (https)
    licence: ClassVar[str]  # e.g. "Open Government Licence - Canada"
    # False when the terms don't clearly allow republishing the figures. Such sources still load
    # into the local warehouse (for the analysis notebook) but are never exported into the app.
    redistributable: ClassVar[bool] = True

    @abstractmethod
    def fetch(self, raw_dir: Path) -> list[tuple[Path, str]]:
        """Download into raw_dir / self.name. Return (local file, exact URL downloaded) pairs."""

    def load(self, con: duckdb.DuckDBPyConnection, raw_dir: Path) -> int:
        """Load downloaded files into staging. Returns rows loaded (0 if nothing downloaded yet)."""
        return 0


# Registered at the bottom so each module can import Source from here.
from sources import jobbank, laurier, statcan, waterloo  # noqa: E402

SOURCES: list[Source] = [
    jobbank.JobBankWages(),
    statcan.StatCanTuition(),
    statcan.StatCanFees(),
    statcan.StatCanRent(),
    waterloo.WaterlooCoopEarnings(),
    laurier.LaurierSalaryData(),
]


def get_sources(only: str | None = None) -> list[Source]:
    """All registered sources, or just the one named `only`. Raises KeyError for an unknown name."""
    if only is None:
        return list(SOURCES)
    matches = [s for s in SOURCES if s.name == only]
    if not matches:
        known = ", ".join(s.name for s in SOURCES) or "none yet"
        raise KeyError(f"unknown source {only!r} (known: {known})")
    return matches
