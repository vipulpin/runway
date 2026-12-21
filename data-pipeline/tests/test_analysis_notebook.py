"""The analysis notebook: committed without outputs, and runs top to bottom from the warehouse."""

import asyncio
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
NOTEBOOK = ROOT / "analysis" / "coop_pay.ipynb"
WAREHOUSE = ROOT / "data-pipeline" / "warehouse.duckdb"


def test_notebook_is_committed_without_outputs():
    # School pay tables may not be redistributed (docs/08), and outputs would embed them.
    nb = json.loads(NOTEBOOK.read_text(encoding="utf-8"))
    for cell in nb["cells"]:
        if cell["cell_type"] == "code":
            assert cell.get("outputs") == [], "clear the notebook's outputs before committing"
            assert cell.get("execution_count") is None


@pytest.mark.skipif(not WAREHOUSE.exists(), reason="run build_all.py first to build the warehouse")
def test_notebook_runs_top_to_bottom():
    nbformat = pytest.importorskip("nbformat")
    nbclient = pytest.importorskip("nbclient")
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    nb = nbformat.read(NOTEBOOK, as_version=4)
    client = nbclient.NotebookClient(nb, timeout=180, resources={"metadata": {"path": str(ROOT)}})
    client.execute()  # raises CellExecutionError if any cell fails; nothing is written to disk
