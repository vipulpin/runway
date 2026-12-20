"""Read the <table>s out of an HTML page, each with the heading it sits under.

Schools publish co-op pay as plain HTML tables. This uses only the standard library's HTMLParser,
so there's no scraping framework to keep up to date.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from html.parser import HTMLParser

_HEADINGS = {"h1", "h2", "h3", "h4", "h5", "h6"}
_SPACE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    """Collapse all whitespace (including non-breaking spaces) to single spaces."""
    return _SPACE.sub(" ", text.replace("\xa0", " ")).strip()


@dataclass
class Table:
    heading: str  # text of the nearest <h1>-<h6> before the table
    caption: str | None = None  # the table's own <caption>, if any
    rows: list[list[str]] = field(default_factory=list)

    @property
    def title(self) -> str:
        """The caption if there is one, otherwise the heading."""
        return self.caption or self.heading


class _Parser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tables: list[Table] = []
        self._heading: list[str] | None = None
        self._last_heading = ""
        self._table: Table | None = None
        self._caption: list[str] | None = None
        self._row: list[str] | None = None
        self._cell: list[str] | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in _HEADINGS:
            self._heading = []
        elif tag == "table":
            self._table = Table(heading=self._last_heading)
            self.tables.append(self._table)
        elif tag == "caption" and self._table is not None:
            self._caption = []
        elif tag == "tr" and self._table is not None:
            self._row = []
            self._table.rows.append(self._row)
        elif tag in ("td", "th") and self._row is not None:
            self._cell = []
        elif tag == "br" and self._cell is not None:
            self._cell.append(" ")

    def handle_endtag(self, tag: str) -> None:
        if tag in _HEADINGS and self._heading is not None:
            self._last_heading = clean_text("".join(self._heading))
            self._heading = None
        elif tag == "caption" and self._caption is not None and self._table is not None:
            self._table.caption = clean_text("".join(self._caption)) or None
            self._caption = None
        elif tag in ("td", "th") and self._cell is not None and self._row is not None:
            self._row.append(clean_text("".join(self._cell)))
            self._cell = None
        elif tag == "tr":
            self._row = None
        elif tag == "table":
            self._table = None

    def handle_data(self, data: str) -> None:
        for buffer in (self._heading, self._caption, self._cell):
            if buffer is not None:
                buffer.append(data)


def extract_tables(html: str) -> list[Table]:
    parser = _Parser()
    parser.feed(html)
    parser.close()
    return [t for t in parser.tables if t.rows]


_DOLLARS = re.compile(r"\$\s*([\d,]+(?:\.\d{1,2})?)")


def dollars_to_cents(text: str) -> int | None:
    """'$1,113' -> 111300, '$21.40' -> 2140. None when the text has no dollar amount."""
    match = _DOLLARS.search(text)
    if not match:
        return None
    whole, _, frac = match.group(1).replace(",", "").partition(".")
    return int(whole) * 100 + int(frac.ljust(2, "0") or 0)
