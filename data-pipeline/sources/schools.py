"""Shared code for co-op pay pages published by schools (one module per school)."""

from __future__ import annotations

from dataclasses import astuple, dataclass, fields
from pathlib import Path
from typing import ClassVar

from download import save
from sources import Source


@dataclass(frozen=True)
class SchoolPayRow:
    school_id: str
    level: str  # "undergraduate" | "graduate"
    program: str
    program_detail: str | None  # e.g. which programs a faculty row includes
    work_term: int | None  # None = all work terms together
    industry: str | None
    basis: str  # "hourly" | "weekly"
    low_cents: int | None
    average_cents: int | None
    high_cents: int | None
    low_note: str | None  # e.g. "minimum wage" when the school gives no number
    period: str  # e.g. "2025"
    source_url: str


STAGING_COLUMNS = tuple(f.name for f in fields(SchoolPayRow))


class SchoolPage(Source):
    page_url: ClassVar[str]
    school_id: ClassVar[str]
    # School sites allow linking, but reusing their figures needs the school's permission
    # (docs/08_DATA_SOURCES.md). Set True in a school's module once permission is given.
    redistributable = False

    @property
    def page_path(self) -> str:
        return "page.html"

    def fetch(self, raw_dir: Path) -> list[tuple[Path, str]]:
        return [save(self.page_url, raw_dir / self.name / self.page_path)]

    def parse(self, html: str) -> list[SchoolPayRow]:
        raise NotImplementedError

    def load(self, con, raw_dir: Path) -> int:
        path = raw_dir / self.name / self.page_path
        if not path.exists():
            return 0
        rows = self.parse(path.read_text(encoding="utf-8"))
        if not rows:
            raise ValueError(f"{self.name}: no pay rows found; the page layout may have changed")
        placeholders = ", ".join("?" for _ in STAGING_COLUMNS)
        con.executemany(
            f"insert into staging.school_pay ({', '.join(STAGING_COLUMNS)}) "
            f"values ({placeholders})",
            [astuple(r) for r in rows],
        )
        return len(rows)
