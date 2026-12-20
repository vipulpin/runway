"""Job Bank and StatCan sources, with tiny CSVs shaped like the real downloads."""

import json
from datetime import date
from pathlib import Path

import pytest

import build_all
from download import DownloadError, get
from sources.jobbank import JobBankWages, latest_resource
from sources.statcan import StatCanRent, StatCanTuition
from warehouse import connect, run_checks, run_transforms

FIXTURES = Path(__file__).parent / "fixtures"

JOBBANK_HEADER = (
    "NOC_CNP,NOC_Title_eng,NOC_Title_fra,prov,ER_Code_Code_RE,ER_Name,Nom_RE,"
    "Low_Wage_Salaire_Minium,Median_Wage_Salaire_Median,High_Wage_Salaire_Maximal,"
    "Average_Wage_Salaire_Moyen,Quartile1_Wage_Salaire_Quartile1,Quartile3_Wage_Salaire_Quartile3,"
    "Source2026_NHQ,Data_Source_E,Data_Source_F,Reference_Period,Revision_Date_Date_revision,"
    "Annual_Wage_Flag_Salaire_annuel,Wage_Comment_E,Wage_Comment_F,EmployeesWithNonWageBen_Pct"
)


def jobbank_row(noc, prov, er, low, median, high, annual="0"):
    return (
        f"NOC_{noc},Title {noc},Titre,{prov},{er},Region,Région,{low},{median},{high},"
        f",,,src,LFS,EPA,2024-2025,2026-11-18,{annual},,,"
    )


JOBBANK_CSV = "\n".join(
    [
        "\ufeff" + JOBBANK_HEADER,
        jobbank_row("21232", "NAT", "ER00", "30.87", "50", "79.33"),
        jobbank_row("21232", "ON", "ER35", "31.25", "51.28", "83.17"),
        jobbank_row("21232", "ON", "ER3530", "", "", ""),  # economic region: dropped
        jobbank_row("11100", "NAT", "ER00", "25.48", "41.67", "64"),
        jobbank_row("00010", "NAT", "ER00", "32867", "84000", "184000", annual="1"),
    ]
)

TUITION_CSV = (FIXTURES / "statcan_tuition_sample.csv").read_text("utf-8")

RENT_CSV = (FIXTURES / "statcan_rent_sample.csv").read_text("utf-8")


@pytest.fixture
def raw(tmp_path):
    raw = tmp_path / "raw"
    for folder, name, text in [
        ("jobbank", "wages_2026.csv", JOBBANK_CSV),
        ("statcan_tuition", "37100003.csv", TUITION_CSV),
        ("statcan_rent", "46100092.csv", RENT_CSV),
    ]:
        (raw / folder).mkdir(parents=True)
        (raw / folder / name).write_text(text, encoding="utf-8")
    (raw / "manifest.json").write_text("[]\n", encoding="utf-8")
    return raw


@pytest.fixture
def warehouse(raw, real_sql_dir):
    con = connect()

    def after(name):
        if name.startswith("01_"):
            build_all.load_seeds(con, build_all.HERE / "seeds")
            for source in (JobBankWages(), StatCanTuition(), StatCanRent()):
                source.load(con, raw)

    run_transforms(con, real_sql_dir, after=after)
    return con


def test_latest_resource_picks_newest_yearly_csv():
    package = {
        "result": {
            "resources": [
                {"name": "2025 Wages", "format": "CSV", "url": "https://x/2025.csv"},
                {"name": "2026 Wages", "format": "CSV", "url": "https://x/2026.csv"},
                {"name": "Data dictionary", "format": "CSV", "url": "https://x/dict.csv"},
                {"name": "2027 Wages", "format": "XLSX", "url": "https://x/2027.xlsx"},
            ]
        }
    }
    assert latest_resource(package) == (2026, "https://x/2026.csv")


def test_latest_resource_fails_clearly_when_nothing_matches():
    with pytest.raises(ValueError, match="no yearly wages CSV"):
        latest_resource({"result": {"resources": []}})


def test_jobbank_keeps_national_and_provincial_hourly_wages(warehouse):
    rows = warehouse.execute(
        "select noc, province, low_cents, median_cents, high_cents from clean.jobbank_wages "
        "where basis = 'hourly' order by noc, province"
    ).fetchall()
    assert rows == [
        ("11100", "CA", 2_548, 4_167, 6_400),
        ("21232", "CA", 3_087, 5_000, 7_933),
        ("21232", "ON", 3_125, 5_128, 8_317),
    ]
    marts = warehouse.execute(
        "select distinct role_category from marts.jobbank_wages order by 1"
    ).fetchall()
    assert marts == [("accounting",), ("software",)]


def test_tuition_mart_has_the_latest_year_per_province_and_field(warehouse):
    assert warehouse.execute(
        "select province, field_of_study, academic_year, annual_cents "
        "from marts.tuition_by_province_field order by province"
    ).fetchall() == [
        ("CA", "Engineering", "2026/2027", 900_000),
        ("ON", "Engineering", "2026/2027", 1_356_000),
    ]  # the ".." (suppressed) dentistry value is dropped


def test_rent_mart_derives_province_from_the_cma_code(warehouse):
    assert warehouse.execute(
        "select city, province, quarter, monthly_cents, quality_flag "
        "from marts.rent_by_city order by city"
    ).fetchall() == [
        ("Kitchener - Cambridge - Waterloo", "ON", "2026-07", 79_000, None),
        ("Ottawa - Gatineau (Quebec part)", "QC", "2026-07", 70_000, None),
        ("Vancouver", "BC", "2026-07", 102_000, "E"),
    ]  # national total, paid rent, older quarter and "F" (too unreliable) rows are dropped


def test_checks_pass_on_partial_data(warehouse, real_sql_dir):
    # Only two role categories have wages here, so the "every role category" check fails...
    failed = {r.name for r in run_checks(warehouse, real_sql_dir / "checks.sql") if not r.passed}
    assert failed == {"every_role_category_has_a_national_wage"}


def test_offline_build_exports_json_with_credits(raw, tmp_path, monkeypatch):
    monkeypatch.setattr(
        build_all, "EXPORTS", {"rent_by_city": ("marts.rent_by_city", ("statcan_rent",))}
    )
    export = tmp_path / "export"
    code = build_all.main(
        [
            "--offline",
            "--raw-dir",
            str(raw),
            "--db",
            str(tmp_path / "w.duckdb"),
            "--export-dir",
            str(export),
        ],
        today=date(2026, 12, 20),
    )
    # The tiny Job Bank sample lacks most role categories, so a check fails and nothing exports.
    assert code == 1
    assert not export.exists()


def test_export_writes_rows_and_credits(warehouse, raw, tmp_path):
    written = build_all.export_marts(warehouse, tmp_path, raw, date(2026, 12, 20))
    assert "rent_by_city.json (3)" in written
    assert "school_pay.json (0)" not in " ".join(written)  # empty marts are left alone
    data = json.loads((tmp_path / "rent_by_city.json").read_text("utf-8"))
    assert data["generatedOn"] == "2026-12-20"
    assert data["sources"][0]["licence"] == "Statistics Canada Open Licence"
    kitchener = next(r for r in data["rows"] if r["province"] == "ON")
    assert kitchener == {
        "city": "Kitchener - Cambridge - Waterloo",
        "province": "ON",
        "unitType": "Room",
        "quarter": "2026-07",
        "monthlyCents": 79_000,
        "qualityFlag": None,
    }


def test_downloads_refuse_plain_http():
    with pytest.raises(DownloadError, match="non-https"):
        get("http://example.ca/data.csv")


def test_a_broken_download_exits_2_with_a_message(raw, tmp_path, capsys):
    (raw / "laurier").mkdir()
    (raw / "laurier" / "page.html").write_text("<p>new layout</p>", encoding="utf-8")
    code = build_all.main(
        [
            "--offline",
            "--raw-dir",
            str(raw),
            "--db",
            str(tmp_path / "w.duckdb"),
            "--export-dir",
            str(tmp_path / "export"),
        ]
    )
    assert code == 2
    assert "loading laurier failed" in capsys.readouterr().err


def test_restricted_sources_are_not_exported(warehouse, raw, tmp_path):
    warehouse.execute(
        "insert into marts.school_pay (school_id, basis, period, source_url) "
        "values ('waterloo', 'hourly', '2025', 'https://uwaterloo.ca')"
    )
    assert not any(
        "school_pay" in w
        for w in build_all.export_marts(warehouse, tmp_path, raw, date(2026, 12, 20))
    )
    assert any(
        "school_pay" in w
        for w in build_all.export_marts(
            warehouse, tmp_path, raw, date(2026, 12, 20), include_restricted=True
        )
    )
