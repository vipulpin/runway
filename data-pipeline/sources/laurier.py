"""Wilfrid Laurier University: weekly co-op pay by program, industry and work term."""

from __future__ import annotations

import re

from htmltables import dollars_to_cents, extract_tables
from sources.schools import SchoolPage, SchoolPayRow

PAGE = "https://wlu.ca/information-for/community-members/employers/co-op/salary-data.html"
_PROGRAM = re.compile(r"^(.*?),\s*(20\d{2})\s+Calendar Year", re.I)
_TERM = re.compile(r"^Work Term\s+(\d+)", re.I)
_NO_DATA = "insufficient data"


class LaurierSalaryData(SchoolPage):
    name = "laurier"
    school_id = "laurier"
    url = PAGE
    page_url = PAGE
    licence = "© Wilfrid Laurier University. Reusing the figures needs permission"

    def parse(self, html: str) -> list[SchoolPayRow]:
        rows: list[SchoolPayRow] = []
        for table in extract_tables(html):
            program_match = _PROGRAM.match(table.heading)
            if not program_match:
                continue
            program, period = program_match.group(1).strip(), program_match.group(2)
            # Each program has one table per work term ("Work Term 4*"); no caption = all terms.
            term_match = _TERM.match(table.caption or "")
            work_term = int(term_match.group(1)) if term_match else None
            header = [h.lower() for h in table.rows[0]]
            if not header or header[0] != "industry":
                continue
            col = {name: i for i, name in enumerate(header)}
            for body in table.rows[1:]:
                cells = {name: body[i] if i < len(body) else "" for name, i in col.items()}
                if all(_NO_DATA in v.lower() for k, v in cells.items() if k != "industry"):
                    continue
                low_text = cells.get("lowest", "")
                level = "graduate" if program.lower().startswith("graduate") else "undergraduate"
                rows.append(
                    SchoolPayRow(
                        school_id=self.school_id,
                        level=level,
                        program=program,
                        program_detail=None,
                        work_term=work_term,
                        industry=cells["industry"].rstrip("*").strip(),
                        basis="weekly",
                        low_cents=dollars_to_cents(low_text),
                        average_cents=dollars_to_cents(cells.get("average", "")),
                        high_cents=dollars_to_cents(cells.get("highest", "")),
                        low_note="minimum wage" if "minimum wage" in low_text.lower() else None,
                        period=period,
                        source_url=self.page_url,
                    )
                )
        return rows
