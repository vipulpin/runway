"""University of Waterloo: average, low and high hourly co-op pay by faculty and work term."""

from __future__ import annotations

import re

from htmltables import dollars_to_cents, extract_tables
from sources.schools import SchoolPage, SchoolPayRow

PAGE = "https://uwaterloo.ca/co-operative-education/about-co-op/co-op-earnings"
_AVERAGE = re.compile(r"(\$\s*[\d,.]+)\s*\(average\)", re.I)
_LOW = re.compile(r"Low:\s*(\$\s*[\d,.]+)", re.I)
_HIGH = re.compile(r"High:\s*(\$\s*[\d,.]+)", re.I)
_YEAR = re.compile(r"\b(20\d{2})\b")
_TERM = re.compile(r"term\s*(\d+)", re.I)


def _amount(pattern: re.Pattern[str], cell: str) -> int | None:
    match = pattern.search(cell)
    return dollars_to_cents(match.group(1)) if match else None


def split_program(name: str) -> tuple[str, str | None]:
    """'Faculty of Arts (All Arts programs ...)' -> ('Faculty of Arts', 'All Arts programs ...')."""
    program, sep, rest = name.partition("(")
    detail = rest.rsplit(")", 1)[0].strip() if sep else None
    return program.strip(" -"), detail or None


class WaterlooCoopEarnings(SchoolPage):
    name = "waterloo"
    school_id = "waterloo"
    url = PAGE
    page_url = PAGE
    licence = (
        "© University of Waterloo. Linking allowed for non-commercial use; "
        "reusing the figures needs permission (https://uwaterloo.ca/copyright)"
    )

    def parse(self, html: str) -> list[SchoolPayRow]:
        rows: list[SchoolPayRow] = []
        for table in extract_tables(html):
            header = table.rows[0]
            if not header or not header[0].lower().startswith("faculty"):
                continue
            level = (
                "graduate"
                if "graduate" in table.heading.lower().replace("undergraduate", "")
                else "undergraduate"
            )
            year = _YEAR.search(table.heading)
            terms = [_TERM.search(h) for h in header[1:]]
            for body in table.rows[1:]:
                program, detail = split_program(body[0])
                for i, cell in enumerate(body[1:]):
                    average = _amount(_AVERAGE, cell)
                    if average is None:
                        continue  # "N/A"
                    term = terms[i] if i < len(terms) else None
                    rows.append(
                        SchoolPayRow(
                            school_id=self.school_id,
                            level=level,
                            program=program,
                            program_detail=detail,
                            work_term=int(term.group(1)) if term else None,
                            industry=None,
                            basis="hourly",
                            low_cents=_amount(_LOW, cell),
                            average_cents=average,
                            high_cents=_amount(_HIGH, cell),
                            low_note=None,
                            period=year.group(1) if year else "",
                            source_url=self.page_url,
                        )
                    )
        return rows
