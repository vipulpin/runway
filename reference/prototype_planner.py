"""
Co-op Money Planner: starter code for two AI features
  1. "Ask your plan"  -> Gemini turns a question into inputs (function calling),
                         Python runs the numbers, Gemini explains the result.
  2. Plain-English summary -> Python computes the facts, Gemini only words them,
                         and Python checks every number Gemini wrote.

The AI never does math. All money calculations live in plain Python.

Setup:
  pip install google-genai
  Get a free key at Google AI Studio, then set GEMINI_API_KEY
  (in Streamlit later: put it in .streamlit/secrets.toml, never in code or GitHub).
"""

import json
import os
import re
from copy import deepcopy

# Check Google AI Studio for the current free model name before running.
MODEL = "gemini-flash-latest"

# ---------------------------------------------------------------------------
# 1. The planner (pure Python, no AI)
# ---------------------------------------------------------------------------

# SAMPLE sequence: edit to match your real co-op sequence on Quest/WaterlooWorks.
BASE_PLAN = {
    "starting_balance": 3000,
    "terms": [
        {"name": "Winter 2027", "type": "study", "tuition": 4500, "monthly_rent": 900, "monthly_living": 500, "city": "Waterloo"},
        {"name": "Spring 2027", "type": "work", "weekly_pay": 1146, "monthly_rent": 900, "monthly_living": 500, "city": "Waterloo"},
        {"name": "Fall 2027", "type": "study", "tuition": 4500, "monthly_rent": 900, "monthly_living": 500, "city": "Waterloo"},
        {"name": "Winter 2028", "type": "work", "weekly_pay": 1200, "monthly_rent": 900, "monthly_living": 500, "city": "Waterloo"},
        {"name": "Spring 2028", "type": "study", "tuition": 4500, "monthly_rent": 900, "monthly_living": 500, "city": "Waterloo"},
    ],
}

TERM_START_MONTH = {"Winter": "Jan", "Spring": "May", "Fall": "Sep"}
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

# PLACEHOLDER: replace with a real CRA withholding + tax calculation later.
ROUGH_WITHHOLDING_RATE = 0.15


def month_labels(term_name):
    season, year = term_name.split()
    start = MONTHS.index(TERM_START_MONTH[season])
    return [f"{MONTHS[start + i]} {year}" for i in range(4)]


def run_plan(plan):
    """Walk the plan month by month and return the balance after each month."""
    balance = plan["starting_balance"]
    timeline = []
    for term in plan["terms"]:
        monthly_costs = term["monthly_rent"] + term["monthly_living"]
        for i, label in enumerate(month_labels(term["name"])):
            if term["type"] == "study" and i == 0:
                balance -= term["tuition"]
            if term["type"] == "work":
                gross_month = term["weekly_pay"] * 16 / 4
                balance += gross_month * (1 - ROUGH_WITHHOLDING_RATE)
            balance -= monthly_costs
            timeline.append({"month": label, "balance": round(balance)})
    return timeline


def plan_facts(timeline):
    """The only numbers the AI is allowed to use."""
    lowest = min(timeline, key=lambda row: row["balance"])
    return {
        "lowest_balance": lowest["balance"],
        "lowest_balance_month": lowest["month"],
        "ending_balance": timeline[-1]["balance"],
        "ending_month": timeline[-1]["month"],
        "months_below_zero": sum(1 for row in timeline if row["balance"] < 0),
    }


def run_scenario(term, monthly_rent, city):
    """What-if: change one term's rent and city, compare against the base plan."""
    term_names = [t["name"] for t in BASE_PLAN["terms"]]
    if term not in term_names:
        return {"error": f"Unknown term '{term}'. Choose one of: {', '.join(term_names)}"}
    if not 0 < monthly_rent < 10000:
        return {"error": "Monthly rent must be between $0 and $10,000."}
    scenario = deepcopy(BASE_PLAN)
    for t in scenario["terms"]:
        if t["name"] == term:
            t["monthly_rent"] = monthly_rent
            t["city"] = city
    base_facts = plan_facts(run_plan(BASE_PLAN))
    new_facts = plan_facts(run_plan(scenario))
    return {
        "term": term,
        "city": city,
        "monthly_rent": monthly_rent,
        "lowest_balance": new_facts["lowest_balance"],
        "lowest_balance_month": new_facts["lowest_balance_month"],
        "ending_balance": new_facts["ending_balance"],
        "change_in_ending_balance": new_facts["ending_balance"] - base_facts["ending_balance"],
        "affordable": new_facts["lowest_balance"] >= 0,
    }


# ---------------------------------------------------------------------------
# 2. Number checker: every number the AI writes must come from the facts
# ---------------------------------------------------------------------------

def numbers_in(text):
    return {abs(float(n.replace(",", ""))) for n in re.findall(r"\d[\d,]*\.?\d*", text)}


def summary_is_safe(summary, facts):
    allowed = numbers_in(json.dumps(facts))
    return numbers_in(summary) <= allowed


def money(n):
    return f"-${abs(n):,}" if n < 0 else f"${n:,}"


def fallback_summary(facts):
    return (f"Your lowest balance is {money(facts['lowest_balance'])} in {facts['lowest_balance_month']}. "
            f"You end at {money(facts['ending_balance'])} in {facts['ending_month']}.")


# ---------------------------------------------------------------------------
# 3. The AI parts (Gemini)
# ---------------------------------------------------------------------------

def get_client():
    from google import genai
    return genai.Client(api_key=os.environ["GEMINI_API_KEY"])


def ai_summary(client, facts):
    """Feature 2: Gemini words the facts; Python checks the numbers."""
    prompt = ("You explain a co-op student's money plan in 1-2 friendly sentences. "
              "Use ONLY the numbers in these facts. Do not calculate or invent any number. "
              f"Facts: {json.dumps(facts)}")
    try:
        text = client.models.generate_content(model=MODEL, contents=prompt).text.strip()
    except Exception:
        return fallback_summary(facts)
    return text if summary_is_safe(text, facts) else fallback_summary(facts)


def ask_your_plan(client, question):
    """Feature 1: function calling. Gemini fills the inputs, Python runs the plan."""
    from google.genai import types

    scenario_tool = types.FunctionDeclaration(
        name="run_scenario",
        description="Re-run the student's co-op money plan with a different rent and city for one term.",
        parameters={
            "type": "object",
            "properties": {
                "term": {"type": "string", "enum": [t["name"] for t in BASE_PLAN["terms"]]},
                "monthly_rent": {"type": "number", "description": "Monthly rent in CAD"},
                "city": {"type": "string"},
            },
            "required": ["term", "monthly_rent", "city"],
        },
    )
    config = types.GenerateContentConfig(
        tools=[types.Tool(function_declarations=[scenario_tool])],
        system_instruction=("You help co-op students test money decisions. Always call run_scenario "
                            "to get numbers. Never calculate yourself. Answer in 1-2 sentences "
                            "using only numbers returned by the tool."),
    )
    contents = [types.Content(role="user", parts=[types.Part(text=question)])]

    first = client.models.generate_content(model=MODEL, contents=contents, config=config)
    if not first.function_calls:
        return "Try asking about a specific term, rent and city, like: Can I afford $1,200 rent in Toronto for Spring 2027?"

    call = first.function_calls[0]
    result = run_scenario(**call.args)

    contents.append(first.candidates[0].content)
    contents.append(types.Content(role="user", parts=[types.Part.from_function_response(name=call.name, response={"result": result})]))
    final = client.models.generate_content(model=MODEL, contents=contents, config=config)
    answer = final.text.strip()
    return answer if summary_is_safe(answer, result) else fallback_summary_for(result)


def fallback_summary_for(result):
    if "error" in result:
        return result["error"]
    verdict = "works" if result["affordable"] else "puts you below $0"
    return (f"${result['monthly_rent']:,} rent in {result['city']} for {result['term']} {verdict}. "
            f"Your lowest balance would be {money(result['lowest_balance'])} in {result['lowest_balance_month']}.")


# ---------------------------------------------------------------------------
# Try it
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    facts = plan_facts(run_plan(BASE_PLAN))
    print("Facts:", facts)
    print("Plain summary:", fallback_summary(facts))
    print("Scenario (no AI):", run_scenario("Spring 2027", 1200, "Toronto"))

    if os.environ.get("GEMINI_API_KEY"):
        client = get_client()
        print("\nAI summary:", ai_summary(client, facts))
        print("AI answer:", ask_your_plan(client, "Can I afford a $1,200 sublet in Toronto for my spring term?"))
    else:
        print("\nSet GEMINI_API_KEY to try the AI features.")
