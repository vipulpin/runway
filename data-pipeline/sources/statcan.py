"""Statistics Canada tables, downloaded as the official full-table CSV.

- 37-10-0003-01: undergraduate tuition by field of study and province.
- 37-10-0046-01: additional compulsory fees (athletics, health plan, student union...) by province,
  so the tuition estimate is the full bill, not tuition alone.
- 46-10-0092-01: quarterly asking rents from listings by city (CMA) and unit type, including
  "Room", which is close to what a co-op student moving for a term pays.
"""

from __future__ import annotations

import io
import zipfile
from pathlib import Path
from typing import ClassVar

from download import get
from sources import Source
from sources.csvload import load_csv_columns


class StatCanTable(Source):
    pid: ClassVar[str]  # 8-digit table id, e.g. "37100003"
    table: ClassVar[str]
    columns: ClassVar[dict[str, str]]
    licence = "Statistics Canada Open Licence"

    def zip_url(self) -> str:
        return f"https://www150.statcan.gc.ca/n1/tbl/csv/{self.pid}-eng.zip"

    def fetch(self, raw_dir: Path) -> list[tuple[Path, str]]:
        url = self.zip_url()
        archive = zipfile.ZipFile(io.BytesIO(get(url).content))
        dest = raw_dir / self.name / f"{self.pid}.csv"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(archive.read(f"{self.pid}.csv"))
        return [(dest, url)]

    def load(self, con, raw_dir: Path) -> int:
        path = raw_dir / self.name / f"{self.pid}.csv"
        if not path.exists():
            return 0
        return load_csv_columns(con, path, self.table, self.columns)


class StatCanTuition(StatCanTable):
    name = "statcan_tuition"
    pid = "37100003"
    url = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3710000301"
    table = "staging.statcan_tuition"
    columns = {
        "ref_date": "REF_DATE",
        "geo": "GEO",
        "field_of_study": "Field of study",
        "value": "VALUE",
        "status": "STATUS",
    }


class StatCanFees(StatCanTable):
    name = "statcan_fees"
    pid = "37100046"
    url = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3710004601"
    table = "staging.statcan_fees"
    columns = {
        "ref_date": "REF_DATE",
        "geo": "GEO",
        "level_of_study": "Level of study",
        "value": "VALUE",
        "status": "STATUS",
    }


class StatCanRent(StatCanTable):
    name = "statcan_rent"
    pid = "46100092"
    url = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=4610009201"
    table = "staging.statcan_rent"
    columns = {
        "ref_date": "REF_DATE",
        "geo": "GEO",
        "dguid": "DGUID",
        "unit_type": "Rental unit type",
        "estimate": "Estimates",
        "value": "VALUE",
        "status": "STATUS",
    }
