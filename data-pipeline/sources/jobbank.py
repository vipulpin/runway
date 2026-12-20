"""Job Bank wages by occupation (NOC) and region, from open.canada.ca.

The national fallback when a student's school doesn't publish co-op pay. Job Bank's "low" wage
is roughly the 10th percentile, which can reflect entry-level pay, so the app uses it as the
conservative co-op estimate and the median as the optimistic one.
"""

from __future__ import annotations

import re
from pathlib import Path

from download import get, save
from sources import Source
from sources.csvload import load_csv_columns

DATASET_ID = "adad580f-76b0-4502-bd05-20c125de9116"
PACKAGE_API = f"https://open.canada.ca/data/api/action/package_show?id={DATASET_ID}"
_YEARLY = re.compile(r"^(\d{4}) Wages\b")

COLUMNS = {
    "noc": "NOC_CNP",
    "noc_title": "NOC_Title_eng",
    "prov": "prov",
    "er_code": "ER_Code_Code_RE",
    "er_name": "ER_Name",
    "low_wage": "Low_Wage_Salaire_Minium",
    "median_wage": "Median_Wage_Salaire_Median",
    "high_wage": "High_Wage_Salaire_Maximal",
    "annual_flag": "Annual_Wage_Flag_Salaire_annuel",
    "reference_period": "Reference_Period",
    "revision_date": "Revision_Date_Date_revision",
}


def latest_resource(package: dict) -> tuple[int, str]:
    """From the dataset's CKAN metadata, the newest yearly wages CSV as (year, url)."""
    found = []
    for resource in package["result"]["resources"]:
        match = _YEARLY.match(resource.get("name", "").strip())
        if match and resource.get("format", "").upper() == "CSV":
            found.append((int(match.group(1)), resource["url"]))
    if not found:
        raise ValueError("no yearly wages CSV found in the Job Bank dataset")
    return max(found)


class JobBankWages(Source):
    name = "jobbank"
    url = f"https://open.canada.ca/data/en/dataset/{DATASET_ID}"
    licence = "Open Government Licence - Canada"

    def fetch(self, raw_dir: Path) -> list[tuple[Path, str]]:
        year, csv_url = latest_resource(get(PACKAGE_API).json())
        folder = raw_dir / self.name
        for old in folder.glob("wages_*.csv"):
            old.unlink()
        return [save(csv_url, folder / f"wages_{year}.csv")]

    def load(self, con, raw_dir: Path) -> int:
        files = sorted((raw_dir / self.name).glob("wages_*.csv"))
        if not files:
            return 0
        return load_csv_columns(con, files[-1], "staging.jobbank_wages", COLUMNS)
