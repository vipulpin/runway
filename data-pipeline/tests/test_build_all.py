import json
import re
from datetime import date

import pytest

import build_all
import sources
from sources import Source


def test_dry_run_succeeds_and_writes_nothing(tmp_path, capsys):
    db = tmp_path / "warehouse.duckdb"
    assert build_all.main(["--dry-run", "--db", str(db)]) == 0
    assert not db.exists()
    out = capsys.readouterr().out
    assert "fetch    skipped" in out
    passed = re.search(r"checks   (\d+)/(\d+) passed", out)
    assert passed and passed.group(1) == passed.group(2)
    assert "export   skipped" in out


def test_failing_check_exits_1(tmp_path, capsys):
    (tmp_path / "01_x.sql").write_text("select 1;", encoding="utf-8")
    (tmp_path / "checks.sql").write_text("-- check: always_bad\nselect 1;", encoding="utf-8")
    assert build_all.main(["--dry-run", "--sql-dir", str(tmp_path)]) == 1
    assert "FAIL always_bad" in capsys.readouterr().err


def test_unknown_source_exits_2(capsys):
    assert build_all.main(["--dry-run", "--only", "nope"]) == 2
    assert "unknown source 'nope'" in capsys.readouterr().err


def test_broken_sql_exits_2(tmp_path, capsys):
    (tmp_path / "01_x.sql").write_text("this is not sql;", encoding="utf-8")
    (tmp_path / "checks.sql").write_text("-- check: c\nselect 1 where false;", encoding="utf-8")
    assert build_all.main(["--dry-run", "--sql-dir", str(tmp_path)]) == 2
    assert "01_x.sql failed" in capsys.readouterr().err


class FakeSource(Source):
    """Stands in for a real downloader so the fetch → manifest step can be tested offline."""

    name = "fake"
    url = "https://example.ca/data"
    licence = "Test licence"

    def fetch(self, raw_dir):
        folder = raw_dir / self.name
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / "table.csv"
        path.write_text("a,b\n1,2\n", encoding="utf-8")
        return [(path, "https://example.ca/data/table.csv")]


@pytest.fixture
def fake_source(monkeypatch):
    monkeypatch.setattr(sources, "SOURCES", [FakeSource()])


def test_full_run_fetches_and_records_manifest(tmp_path, fake_source):
    raw = tmp_path / "raw"
    raw.mkdir()
    (raw / "manifest.json").write_text("[]", encoding="utf-8")
    db = tmp_path / "warehouse.duckdb"

    code = build_all.main(["--raw-dir", str(raw), "--db", str(db)], today=date(2026, 12, 20))

    assert code == 0
    assert db.exists()
    [entry] = json.loads((raw / "manifest.json").read_text(encoding="utf-8"))
    assert entry["source"] == "fake"
    assert entry["file"] == "fake/table.csv"
    assert entry["retrieved_on"] == "2026-12-20"
    assert entry["licence"] == "Test licence"
    assert len(entry["sha256"]) == 64


def test_get_sources_only(fake_source):
    assert [s.name for s in sources.get_sources("fake")] == ["fake"]
    with pytest.raises(KeyError):
        sources.get_sources("other")
