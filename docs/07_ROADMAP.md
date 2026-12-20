# 07 — Roadmap (one phase at a time)

Each phase ends with tests passing, axe clean, a short demo note in the PR, and a tag.

| Phase | Goal | Done when |
| --- | --- | --- |
| 0. Setup | Next.js + TS strict, Tailwind, shadcn/ui, Motion, Zustand, Zod, Vitest, Playwright + axe, ESLint jsx-a11y, GitHub Actions, design tokens, page shells, skip link, theme toggle; Python pipeline skeleton with pytest | CI green; every empty page passes axe |
| 1. Engine core | Cents helpers, flexible-length terms, monthly cash flow, facts, scenarios | All engine functions tested, incl. 8/12-month terms |
| 2. Tax and rules | Federal + all provinces/territories except Quebec; withheld vs owed; tuition carry-forward; refunds; rules files with sources | Vipul has checked the hand-worked test values |
| 3. Data pipeline + SQL | Python downloads/cleans school pay, Job Bank, CMHC, StatCan rent and tuition; DuckDB staging/clean/mart SQL; data checks; JSON export | `python data-pipeline/build_all.py` rebuilds everything; checks pass |
| 4. First-run + dashboard | Landing, 5-input first run, dashboard, chart (+ table view), timeline, term drawer with all detail fields, improve-accuracy cards | A tester gets from landing to first chart in under 60 seconds |
| 5. Profile | Profile page, co-op history, province by year, defaults, import/export/reset | Profile survives reload and export/import round trip |
| 6. AI | `/api/summary` + number checker, `/api/ask` with all tools, optional paste-an-offer | Checker tests pass; app works fully with AI off |
| 7. More features | Offer comparer, student-aid warnings, savings split, scenarios compare | Each tested and axe clean |
| 8. Motion and polish | All motion from the design doc, empty/loading/error states, command palette, reduced-motion pass | Manual screen reader + reduced-motion pass logged |
| 9. Analysis notebook | Co-op pay across schools vs Job Bank vs rent by city; charts and written findings | Notebook runs top to bottom from the DuckDB file |
| 10. Launch | Privacy page, README with GIF + "how the AI is kept honest", Vercel deploy (connected since Phase 0, so every push to `main` already goes live), Lighthouse ≥ 95 accessibility and performance, 5-person usability test | Public link in README; usability log written |
| 11. Later | Optional sign-in sync (Supabase), Quebec tax, more provinces' aid rules, more school pay data | — |
