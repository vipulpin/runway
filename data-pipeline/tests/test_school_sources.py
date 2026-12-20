from pathlib import Path

import pytest

from sources.laurier import LaurierSalaryData
from sources.waterloo import WaterlooCoopEarnings, split_program
from warehouse import connect, run_transforms

FIXTURES = Path(__file__).parent / "fixtures"


def test_waterloo_parses_each_faculty_and_work_term():
    rows = WaterlooCoopEarnings().parse((FIXTURES / "waterloo_sample.html").read_text("utf-8"))
    arts = [r for r in rows if r.program == "Faculty of Arts"]
    assert [(r.work_term, r.low_cents, r.average_cents, r.high_cents) for r in arts] == [
        (1, 1_700, 2_140, 3_250),
        (2, 1_720, 2_283, 4_000),
    ]  # "N/A" for term 3 is skipped
    assert arts[0].program_detail == "All Arts programs including Accounting & Financial Management"
    assert arts[0].level == "undergraduate" and arts[0].basis == "hourly"
    assert arts[0].period == "2025"
    pharmacy = [r for r in rows if r.program == "Faculty of Science - Pharmacy"]
    assert len(pharmacy) == 1


def test_waterloo_graduate_table():
    rows = WaterlooCoopEarnings().parse((FIXTURES / "waterloo_sample.html").read_text("utf-8"))
    (grad,) = [r for r in rows if r.level == "graduate"]
    assert grad.program == "Mathematics" and grad.program_detail == "Master of Mathematics"
    assert grad.work_term is None and grad.average_cents == 3_350


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Faculty of Health", ("Faculty of Health", None)),
        ("Faculty of Math (All Math programs)", ("Faculty of Math", "All Math programs")),
    ],
)
def test_split_program(name, expected):
    assert split_program(name) == expected


def test_laurier_parses_programs_terms_and_notes():
    rows = LaurierSalaryData().parse((FIXTURES / "laurier_sample.html").read_text("utf-8"))
    summary = [
        (r.program, r.work_term, r.industry, r.low_cents, r.average_cents, r.high_cents)
        for r in rows
    ]
    assert summary == [
        (
            "Undergraduate Business and Economics Programs",
            1,
            "Capital Markets",
            69_000,
            115_400,
            192_300,
        ),
        (
            "Undergraduate Business and Economics Programs",
            4,
            "Financial Institutions",
            78_800,
            114_600,
            168_000,
        ),
        ("Undergraduate Arts and Science", 1, "Government", None, None, 88_900),
        ("Graduate Co-op Programs", None, "Industry/Commerce", 77_600, 92_600, 112_500),
    ]  # "insufficient data" rows and unrelated tables are skipped
    assert rows[2].low_note == "minimum wage"
    assert rows[3].level == "graduate"
    assert all(r.basis == "weekly" and r.period == "2025" for r in rows)


def test_school_rows_load_into_staging(tmp_path, real_sql_dir):
    raw = tmp_path / "raw"
    (raw / "waterloo").mkdir(parents=True)
    (raw / "waterloo" / "page.html").write_text(
        (FIXTURES / "waterloo_sample.html").read_text("utf-8"), encoding="utf-8"
    )
    con = connect()
    loaded = {}
    run_transforms(
        con,
        real_sql_dir,
        after=lambda name: (
            name.startswith("01_") and loaded.update(waterloo=WaterlooCoopEarnings().load(con, raw))
        ),
    )
    assert loaded["waterloo"] == 4
    assert con.execute("select count(*) from marts.school_pay").fetchone()[0] == 4


def test_a_page_with_no_pay_rows_fails_loudly(tmp_path, real_sql_dir):
    raw = tmp_path / "raw"
    (raw / "laurier").mkdir(parents=True)
    (raw / "laurier" / "page.html").write_text("<h3>Redesigned page</h3>", encoding="utf-8")
    con = connect()
    with pytest.raises(ValueError, match="layout may have changed"):
        run_transforms(
            con,
            real_sql_dir,
            after=lambda n: n.startswith("01_") and LaurierSalaryData().load(con, raw),
        )
