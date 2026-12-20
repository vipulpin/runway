# 03 — AI features

Provider: **Google Gemini API, free tier**, official `@google/genai` SDK, server routes only. Model name in
`GEMINI_MODEL` (check Google AI Studio for the current free model). Free-tier data may be used by Google to
improve its products, so send only what's needed and say so on the privacy page and next to the Ask box.

## Golden rule
The AI reads and writes words. The engine does all math. Any AI sentence containing a number not in the
facts it was given is rejected and replaced by a template sentence.

## F10 — "Ask your plan" (function calling)
1. Question → `POST /api/ask` with the question and current plan.
2. Gemini gets tool declarations and the instruction: "Always call a tool to get numbers. Never calculate.
   Answer in 1–2 sentences using only tool results."
3. Validate the function arguments with **Zod** (term exists, amounts in sane ranges, valid province).
4. Run the engine; send the result back as the function response; Gemini writes the answer.
5. Number checker → template fallback if needed.
6. UI shows the answer, "what I changed" chips (e.g., Spring 2027 · $1,200 rent · Toronto · 8 months),
   and "Save as scenario".

Tools:
- `run_rent_scenario(term, monthlyRent, city)`
- `run_offer_scenario(term, payType, payAmount, hoursPerWeek, city, province, termLengthMonths, signingBonus?)`
- `run_spend_scenario(term, oneTimeCost, label)`
- `run_term_length_scenario(term, termLengthMonths)` — e.g., "what if I extend to 8 months?"
- `explain_term(term)` — returns that term's facts for "why is my balance low in March?"
Off-topic questions get a short redirect with an example question.

## F11 — Plain-English summary
- After plan changes (debounced ~800 ms), build `facts` from the engine: lowest balance + month, months below
  $0, ending balance, refund estimate + month, biggest cost.
- Prompt: explain in 1–2 friendly sentences using ONLY these numbers. Cache by a hash of the facts.

## Bonus (optional, Phase 6): paste an offer
User pastes offer email text → Gemini extracts role, company, city, pay, pay type, hours, start/end dates,
bonus into a Zod-validated object → the user reviews and confirms every field before it is saved.

## Number checker
Extract every number (handles $, commas, decimals, negatives, "1.2k", percentages). Each must match a value
in the facts after normalising formatting. Years and month names in facts are allowed. Heavily unit-tested.

## Failure handling
Rate limit / network error → template summary + "AI is busy, try again in a minute". The app is fully usable
with `AI_ENABLED=false`. Per-session server-side rate limit to protect the free quota.

## UI
Answers in an `aria-live="polite"` region; "Written by AI from your plan's numbers" label with a tooltip
explaining the checker; skeleton loading line.
