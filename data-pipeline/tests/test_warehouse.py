import pytest

from warehouse import (
    WarehouseError,
    connect,
    parse_checks,
    run_checks,
    run_transforms,
    transform_files,
)


def write(dir_, name, text=""):
    path = dir_ / name
    path.write_text(text, encoding="utf-8")
    return path


def test_transforms_run_in_number_order_not_name_order(tmp_path):
    for name in ["10_last.sql", "02_middle.sql", "01_first.sql", "checks.sql"]:
        write(tmp_path, name, "select 1;")
    names = [p.name for p in transform_files(tmp_path)]
    assert names == ["01_first.sql", "02_middle.sql", "10_last.sql"]  # checks.sql excluded


@pytest.mark.parametrize(
    "bad_name", ["staging.sql", "1_staging.sql", "01-staging.sql", "01_Up.sql"]
)
def test_badly_named_transform_is_rejected(tmp_path, bad_name):
    write(tmp_path, bad_name, "select 1;")
    with pytest.raises(WarehouseError, match="NN_name.sql"):
        transform_files(tmp_path)


def test_duplicate_numbers_are_rejected(tmp_path):
    write(tmp_path, "01_a.sql", "select 1;")
    write(tmp_path, "01_b.sql", "select 1;")
    with pytest.raises(WarehouseError, match="share number 01"):
        transform_files(tmp_path)


def test_later_transforms_see_earlier_results(tmp_path):
    write(tmp_path, "01_make.sql", "create table t as select 7 as x;")
    write(tmp_path, "02_use.sql", "create table u as select x * 2 as y from t;")
    con = connect()
    assert run_transforms(con, tmp_path) == ["01_make.sql", "02_use.sql"]
    assert con.execute("select y from u").fetchone() == (14,)


def test_failing_transform_names_the_file(tmp_path):
    write(tmp_path, "01_broken.sql", "select * from table_that_does_not_exist;")
    with pytest.raises(WarehouseError, match="01_broken.sql failed"):
        run_transforms(connect(), tmp_path)


def test_parse_checks_splits_named_checks():
    text = """
    -- a leading comment is fine
    -- check: first_one
    select 1 where false;

    -- check: second_one
    select 2 where false;
    """
    checks = parse_checks(text)
    assert [c.name for c in checks] == ["first_one", "second_one"]
    assert checks[0].sql == "select 1 where false"


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("select 1;", "no checks"),
        ("-- check: a\nselect 1;\n-- check: a\nselect 2;", "duplicate"),
        ("-- check: empty\n\n-- check: b\nselect 1;", "has no SQL"),
    ],
)
def test_malformed_checks_file(text, message):
    with pytest.raises(WarehouseError, match=message):
        parse_checks(text)


def test_check_returning_rows_fails_and_reports_samples(tmp_path):
    checks = write(
        tmp_path,
        "checks.sql",
        "-- check: no_negative_rent\n"
        "select * from (values (-5), (900), (-1)) t(rent) where rent < 0;",
    )
    [result] = run_checks(connect(), checks)
    assert not result.passed
    assert result.bad_rows == 2
    assert result.sample == [(-5,), (-1,)]


def test_check_with_sql_error_is_reported(tmp_path):
    checks = write(tmp_path, "checks.sql", "-- check: bad\nselect * from missing_table;")
    with pytest.raises(WarehouseError, match="'bad' could not run"):
        run_checks(connect(), checks)


def test_real_sql_builds_and_all_checks_pass(real_sql_dir):
    con = connect()
    run_transforms(con, real_sql_dir)
    results = run_checks(con, real_sql_dir / "checks.sql")
    assert results, "checks.sql should contain at least one check"
    assert all(r.passed for r in results), [r for r in results if not r.passed]
