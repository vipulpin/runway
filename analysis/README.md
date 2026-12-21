# Analysis

`coop_pay.ipynb` compares co-op pay published by schools with Job Bank wages and Statistics Canada
asking rents. Findings are written at the end of the notebook.

```bash
python data-pipeline/build_all.py          # builds data-pipeline/warehouse.duckdb
pip install -r analysis/requirements.txt
jupyter lab analysis/
```

The notebook reads only the local DuckDB file. It is committed **with outputs cleared**, because the
schools' pay tables may not be redistributed without their permission (see `docs/08_DATA_SOURCES.md`).
A test (`data-pipeline/tests/test_analysis_notebook.py`) checks that, and runs the notebook top to
bottom when the warehouse exists. Please clear outputs before committing changes.
