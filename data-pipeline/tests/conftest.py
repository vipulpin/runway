from pathlib import Path

import pytest

PIPELINE_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture
def real_sql_dir() -> Path:
    return PIPELINE_DIR / "sql"


@pytest.fixture
def valid_entry() -> dict:
    return {
        "source": "jobbank",
        "file": "jobbank/wages.csv",
        "url": "https://open.canada.ca/data/en/dataset/example",
        "retrieved_on": "2026-12-20",
        "licence": "Open Government Licence - Canada",
        "sha256": "a" * 64,
    }
