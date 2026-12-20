import pytest

from htmltables import clean_text, dollars_to_cents, extract_tables


def test_tables_keep_nearest_heading_and_caption():
    html = """
      <h2>First&nbsp;section</h2><p>intro</p>
      <table><caption><b>Term 1</b></caption><tr><th>A</th><td>1<br>2</td></tr></table>
      <h3>Second</h3><table><tr><td>x</td></tr></table>
    """
    first, second = extract_tables(html)
    assert first.heading == "First section"
    assert first.caption == "Term 1"
    assert first.title == "Term 1"
    assert first.rows == [["A", "1 2"]]
    assert second.heading == "Second" and second.caption is None and second.title == "Second"


def test_empty_tables_are_dropped():
    assert extract_tables("<table></table><table><tr><td>x</td></tr></table>")[0].rows == [["x"]]


def test_clean_text_collapses_whitespace():
    assert clean_text("  a\n\t\xa0 b ") == "a b"


@pytest.mark.parametrize(
    ("text", "cents"),
    [
        ("$1,113", 111_300),
        ("$21.40 (average)", 2_140),
        ("$ 17.5", 1_750),
        ("Low: $0.05", 5),
        ("minimum wage", None),
        ("N/A", None),
        ("", None),
    ],
)
def test_dollars_to_cents(text, cents):
    assert dollars_to_cents(text) == cents
