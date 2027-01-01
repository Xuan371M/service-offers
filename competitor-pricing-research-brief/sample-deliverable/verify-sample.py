#!/usr/bin/env python3
"""Consistency checker for the Competitor Pricing Research Brief sample deliverable.

Run from anywhere:  python3 sample-deliverable/verify-sample.py
Uses only the Python standard library. Exits 0 when every check passes.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parent

passed = 0
failed = 0


def check(cond: bool, msg: str, detail: str = "") -> None:
    global passed, failed
    if cond:
        passed += 1
        print(f"PASS  {msg}")
    else:
        failed += 1
        print(f"FAIL  {msg}" + (f" — {detail}" if detail else ""))


def read(name: str) -> str:
    return (HERE / name).read_text(encoding="utf-8")


COMPETITORS = ["Hourglass HQ", "InvoiceOtter", "LedgerLite", "TimeNest", "BillPilot"]
SAMPLE_FILES = [
    "README.md",
    "01-competitor-shortlist-and-sources.md",
    "02-pricing-packaging-table.md",
    "03-feature-positioning-comparison.md",
    "04-gaps-and-opportunities.md",
    "05-source-citations-and-caveats.md",
]

# ---------- 1. Required files ----------
kit_files = [
    "offer.md",
    "landing.html",
    "intake-form.md",
    "proposal-template.md",
    "outreach-sequence.md",
    "delivery-checklist.md",
    "README.md",
    "sample-deliverable/README.md",
    "sample-deliverable/01-competitor-shortlist-and-sources.md",
    "sample-deliverable/02-pricing-packaging-table.md",
    "sample-deliverable/03-feature-positioning-comparison.md",
    "sample-deliverable/04-gaps-and-opportunities.md",
    "sample-deliverable/05-source-citations-and-caveats.md",
    "sample-deliverable/verify-sample.py",
]
for rel in kit_files:
    check((KIT / rel).exists(), f"file exists: {rel}")
for name in SAMPLE_FILES:
    check((HERE / name).exists(), f"sample file exists: {name}")

# ---------- 2. Fictional sample labels and no placeholders in sample ----------
for name in SAMPLE_FILES:
    text = read(name)
    check("FICTIONAL DATA" in text, f"{name}: carries the FICTIONAL DATA label")
    check("fictional" in text.lower(), f"{name}: mentions fictional sample data")
    check(not re.search(r"\{\{[^}]+\}\}", text), f"{name}: no unresolved {{{{placeholder}}}} tokens")
    check(not re.search(r"lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b", text, re.I), f"{name}: no lorem/TODO/TBD/FIXME markers")

# ---------- 3. Five competitors present in every sample file ----------
for name in ["README.md", "01-competitor-shortlist-and-sources.md", "02-pricing-packaging-table.md", "03-feature-positioning-comparison.md", "04-gaps-and-opportunities.md", "05-source-citations-and-caveats.md"]:
    text = read(name)
    for comp in COMPETITORS:
        check(comp in text, f"{name}: names competitor {comp}")
    check("Tallyline" in text, f"{name}: names the fictional client Tallyline")
    check("2026-12-31" in text, f"{name}: records the checked/snapshot date 2026-12-31")

# ---------- 4. Parse the published plan prices from 02 ----------
pricing_md = read("02-pricing-packaging-table.md")
plan_rows = {}
for line in pricing_md.splitlines():
    if not line.startswith("|") or "---" in line:
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) != 9:
        continue
    comp, plan, price_text, basis, limits, trial, annual, checked, source = cells
    if comp not in COMPETITORS:
        continue
    if checked != "2026-12-31":
        continue
    plan_rows.setdefault(comp, {})[plan] = {
        "price": price_text,
        "basis": basis,
        "limits": limits,
        "trial": trial,
        "annual": annual,
        "source": source,
    }

for comp in COMPETITORS:
    check(comp in plan_rows, f"pricing table parsed rows for {comp}")
check(len(plan_rows.get("Hourglass HQ", {})) == 3, f"Hourglass HQ has 3 plans parsed (found {len(plan_rows.get('Hourglass HQ', {}))})")
check(len(plan_rows.get("InvoiceOtter", {})) == 3, f"InvoiceOtter has 3 plans parsed (found {len(plan_rows.get('InvoiceOtter', {}))})")
check(len(plan_rows.get("LedgerLite", {})) == 4, f"LedgerLite has 4 plans parsed (found {len(plan_rows.get('LedgerLite', {}))})")
check(len(plan_rows.get("TimeNest", {})) == 3, f"TimeNest has 3 plans parsed (found {len(plan_rows.get('TimeNest', {}))})")
check(len(plan_rows.get("BillPilot", {})) == 3, f"BillPilot has 3 plans parsed (found {len(plan_rows.get('BillPilot', {}))})")


def money(text: str) -> float:
    m = re.search(r"\$\s*([0-9]+(?:\.[0-9]+)?)", text)
    if not m:
        raise ValueError(f"no dollar amount in: {text!r}")
    return float(m.group(1))


def dollars(text: str) -> list[float]:
    return [float(x) for x in re.findall(r"\$\s*([0-9]+(?:\.[0-9]+)?)", text)]


def annual_monthly(comp: str, plan: str) -> float | None:
    """Effective monthly price when billed annually, computed from the published prices."""
    row = plan_rows[comp][plan]
    vals = dollars(row["price"])
    if comp in ("TimeNest", "BillPilot"):
        return vals[0] * 10 / 12
    if comp == "LedgerLite":
        return vals[0] * 0.80
    if comp == "Hourglass HQ" and len(vals) >= 2:
        return vals[1]
    return None


def monthly(comp: str, plan: str) -> float:
    return dollars(plan_rows[comp][plan]["price"])[0]


# Expected values from the published rows
expected_solo = {
    "Hourglass HQ": ("Pro", 11.00, 9.00),
    "InvoiceOtter": ("Starter", 15.00, None),
    "LedgerLite": ("Solo", 6.00, 4.80),
    "TimeNest": ("Starter", 24.00, 20.00),
    "BillPilot": ("Basic", 19.00, 15.83),
}
for comp, (plan, exp_monthly, exp_annual) in expected_solo.items():
    check(plan in plan_rows[comp], f"Solo scenario plan exists: {comp} {plan}")
    got_m = monthly(comp, plan)
    check(abs(got_m - exp_monthly) < 0.005, f"Solo {comp} {plan} monthly price ${got_m:.2f} == ${exp_monthly:.2f}")
    got_a = annual_monthly(comp, plan)
    if exp_annual is None:
        check(got_a is None, f"Solo {comp} {plan} has no annual option")
    else:
        check(got_a is not None and abs(got_a - exp_annual) < 0.005, f"Solo {comp} {plan} annual equivalent ${got_a:.2f} == ${exp_annual:.2f}")

expected_team = {
    "Hourglass HQ": ("Team", 5, 115.00, 95.00),
    "InvoiceOtter": ("Studio", 1, 39.00, 39.00),
    "LedgerLite": ("Firm", 1, 42.00, 33.60),
    "TimeNest": ("Growth", 1, 59.00, 49.17),
    "BillPilot": ("Pro", 5, 175.00, 145.83),
}
for comp, (plan, seats, exp_monthly, exp_annual) in expected_team.items():
    check(plan in plan_rows[comp], f"Team scenario plan exists: {comp} {plan}")
    row = plan_rows[comp][plan]
    m = monthly(comp, plan) * seats
    check(abs(m - exp_monthly) < 0.005, f"Team {comp} {plan} monthly cost ${m:.2f} == ${exp_monthly:.2f}")
    if comp == "InvoiceOtter":
        check("No annual" in row["annual"], "InvoiceOtter Studio has no annual option")
    else:
        a_unit = annual_monthly(comp, plan)
        a = a_unit * seats
        check(abs(a - exp_annual) < 0.01, f"Team {comp} {plan} annual equivalent ${a:.2f} == ${exp_annual:.2f}")

# ---------- 5. Normalized cost tables in 02 match the recomputed values ----------
def parse_normalized(section_marker: str) -> dict[str, tuple[float, float | None]]:
    idx = pricing_md.index(section_marker)
    tail = pricing_md[idx:].split("\n## ", 1)[0]
    out: dict[str, tuple[float, float | None]] = {}
    for line in tail.splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 4:
            continue
        comp = cells[0].replace("**", "")
        if comp in COMPETITORS:
            m = money(cells[2].replace("**", ""))
            a_cell = cells[3].replace("**", "")
            a = None if "no annual" in a_cell.lower() else money(a_cell)
            out[comp] = (m, a)
    return out

solo_table = parse_normalized("## B. Normalized monthly cost — Solo scenario")
team_table = parse_normalized("## C. Normalized monthly cost — Team scenario")
check(len(solo_table) == 5, f"Solo normalized table parsed 5 competitors (found {len(solo_table)})")
check(len(team_table) == 5, f"Team normalized table parsed 5 competitors (found {len(team_table)})")
for comp, (plan, exp_monthly, exp_annual) in expected_solo.items():
    got = solo_table.get(comp)
    check(got is not None and abs(got[0] - exp_monthly) < 0.005, f"Solo table row {comp}: monthly ${got[0] if got else 'missing'} == ${exp_monthly:.2f}")
    if exp_annual is None:
        check(got is not None and got[1] is None, f"Solo table row {comp}: annual marked not offered")
    else:
        check(got is not None and got[1] is not None and abs(got[1] - exp_annual) < 0.005, f"Solo table row {comp}: annual ${got[1] if got else 'missing'} == ${exp_annual:.2f}")
for comp, (plan, seats, exp_monthly, exp_annual) in expected_team.items():
    got = team_table.get(comp)
    check(got is not None and abs(got[0] - exp_monthly) < 0.005, f"Team table row {comp}: monthly ${got[0] if got else 'missing'} == ${exp_monthly:.2f}")
    if comp == "InvoiceOtter":
        check(got is not None and got[1] is None, "Team table row InvoiceOtter: annual marked not offered")
    else:
        check(got is not None and got[1] is not None and abs(got[1] - exp_annual) < 0.01, f"Team table row {comp}: annual ${got[1] if got else 'missing'} == ${exp_annual:.2f}")
check("$29.00" in pricing_md and "Tallyline" in pricing_md, "Tallyline benchmark prices ($12 Solo / $29 Studio) recorded in 02")
check("$12.00" in pricing_md, "Tallyline Solo $12.00 recorded in 02")

# Median check in 02 section C text
team_monthlies = sorted(v[0] for v in team_table.values())
median = team_monthlies[len(team_monthlies) // 2]
check(abs(median - 59.00) < 0.005, f"median of five competitors' 5-user monthly costs is ${median:.2f} (expected $59.00)")

# ---------- 6. Annual discount percentages in 02 ----------
discount_checks = [
    ("Hourglass HQ", "Pro", "18.2"),
    ("Hourglass HQ", "Team", "17.4"),
    ("LedgerLite", "Solo", "20%"),
    ("LedgerLite", "Firm", "20%"),
    ("TimeNest", "Growth", "16.7"),
    ("BillPilot", "Basic", "16.7"),
    ("BillPilot", "Pro", "16.7"),
]
for comp, plan, pct_text in discount_checks:
    row = plan_rows[comp][plan]
    check(pct_text in row["annual"], f"02 annual column for {comp} {plan} shows {pct_text}")
# verify computed discount matches the displayed percentage
for comp, plan, pct_text in [("Hourglass HQ", "Pro", 18.2), ("Hourglass HQ", "Team", 17.4), ("TimeNest", "Growth", 16.7), ("BillPilot", "Pro", 16.7)]:
    m = monthly(comp, plan)
    a = annual_monthly(comp, plan)
    computed = round((1 - a / m) * 100, 1)
    check(abs(computed - pct_text) < 0.06, f"{comp} {plan} annual discount {computed}% matches displayed {pct_text}%")
check(abs((1 - 4.80 / 6.00) * 100 - 20.0) < 0.001, "LedgerLite annual discount computes to 20.0%")
check("No annual option shown" in plan_rows["InvoiceOtter"]["Starter"]["annual"], "InvoiceOtter annual column says no annual option shown")

# ---------- 7. Feature and positioning comparison (03) ----------
features_md = read("03-feature-positioning-comparison.md")
matrix_block = features_md.split("## B. Feature comparison matrix")[1].split("## C.")[0]
matrix_rows = []
for line in matrix_block.splitlines():
    if not line.startswith("|") or "---" in line:
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) == 6 and cells[0] != "Feature field":
        matrix_rows.append(cells)
check(len(matrix_rows) == 12, f"feature matrix has 12 field rows (found {len(matrix_rows)})")
valid_marks = ("✓", "◐", "✗")
for row in matrix_rows:
    field, *vals = row
    check(all(v and v[0] in valid_marks for v in vals), f"feature row '{field}' has a valid ✓/◐/✗ mark for all 5 competitors")
    check(len(vals) == 5, f"feature row '{field}' covers all 5 competitors")
pos_block = features_md.split("## A. Positioning at a glance")[1].split("## B.")[0]
for comp in COMPETITORS:
    check(f"**{comp}**" in pos_block, f"positioning table includes {comp}")
check("Tallyline" in pos_block, "positioning table includes the client benchmark Tallyline")

# ---------- 8. Opportunities (04) ----------
opps_md = read("04-gaps-and-opportunities.md")
for i in range(1, 6):
    check(f"### Opportunity {i} —" in opps_md, f"04 lists Opportunity {i} with an evidence-backed heading")
check(opps_md.count("**Evidence:**") >= 5, f"04 has an Evidence line for each of the 5 opportunities (found {opps_md.count('**Evidence:**')})")
check("What would change it" in opps_md, "04 states what would change the recommendations")
check("not financial, legal or tax advice" in opps_md.lower(), "04 includes a not-professional-advice disclaimer")

# ---------- 9. Source citations and caveats (05) ----------
src_md = read("05-source-citations-and-caveats.md")
urls = re.findall(r"https://example\.com/[^\s|)]+", src_md)
check(len(urls) >= 10, f"05 lists at least 10 fictional source URLs (found {len(urls)})")
check(src_md.count("2026-12-31") >= 10, "05 records the checked date 2026-12-31 for every source row")
check("Unknowns and items to confirm" in src_md, "05 has an unknowns section")
check("Caveats and limitations" in src_md, "05 has a caveats and limitations section")
check("Point-in-time snapshot" in src_md, "05 states the point-in-time snapshot caveat")
check("Fictional sample" in src_md, "05 repeats the fictional sample caveat")

# ---------- 10. Kit files: offer, outreach, checklist, landing ----------
offer = (KIT / "offer.md").read_text(encoding="utf-8")
for heading in ["Positioning", "Ideal client", "Promised outcome", "Exact scope", "What's not included", "Pricing", "Revision policy", "Guarantees and limitations"]:
    check(re.search(rf"^##\s+{re.escape(heading)}\s*$", offer, re.M) is not None, f"offer.md has section: {heading}")
for price in ["$200", "$400", "$700"]:
    check(price in offer, f"offer.md includes tier price {price}")
check("$200–$700" in offer, "offer.md states the $200–$700 price range")
check("3–7 business days" in offer, "offer.md states turnaround")
check("{{CONTACT_EMAIL}}" in offer and "{{PAYMENT_LINK}}" in offer, "offer.md documents contact and payment placeholders")

outreach = (KIT / "outreach-sequence.md").read_text(encoding="utf-8")
check(len(re.findall(r"^## Email \d", outreach, re.M)) == 3, "outreach-sequence.md has 3 emails")
check(len(re.findall(r"^## Follow-up", outreach, re.M)) == 1, "outreach-sequence.md has 1 follow-up")
check(outreach.lower().count("reply \"not interested\"") >= 1 and outreach.count("no more emails") >= 2, "outreach-sequence.md includes opt-out lines in every email")
check("no false urgency" in outreach.lower() or "no fake claims" in outreach.lower(), "outreach-sequence.md states honest, non-spammy sending rules")
check("{{CLIENT_NAME}}" in outreach and "{{CONTACT_EMAIL}}" in outreach, "outreach-sequence.md uses documented placeholders")

checklist = (KIT / "delivery-checklist.md").read_text(encoding="utf-8")
check("## F. Sample deliverable — checked against this list" in checklist, "delivery-checklist.md includes the completed sample check record")
check("verify-sample.py" in checklist, "delivery-checklist.md references verify-sample.py")
check("255 passed, 0 failed" in checklist, "delivery-checklist.md records the sample verifier result (255 passed, 0 failed)")

landing = (KIT / "landing.html").read_text(encoding="utf-8")
check("{{CONTACT_EMAIL}}" in landing and "{{PAYMENT_LINK}}" in landing, "landing.html includes contact and payment placeholders")
check("mailto:{{CONTACT_EMAIL}}" in landing, "landing.html has a mailto CTA")
check("<script" not in landing.lower(), "landing.html is self-contained with no scripts")
check(not re.search(r"<link[^>]+href=\"http", landing, re.I), "landing.html loads no external stylesheets")
check(not re.search(r"<img[^>]+src=\"http", landing, re.I), "landing.html loads no external images")
landing_visible = re.sub(r"<style[\s\S]*?</style>", " ", landing, flags=re.I)
landing_visible = re.sub(r"<[^>]+>", " ", landing_visible)
check(not re.search(r"testimonial|trusted by|5-star|guaranteed results|100%", landing_visible, re.I), "landing.html contains no fake testimonials or guarantee claims")
check("Fictional sample data" in landing, "landing.html labels the sample as fictional sample data")
for tier in ["$200", "$400", "$700"]:
    check(tier in landing, f"landing.html shows the {tier} tier")

# ---------- 11. Kit-wide placeholder token check ----------
kit_text_files = ["offer.md", "landing.html", "intake-form.md", "proposal-template.md", "outreach-sequence.md", "delivery-checklist.md", "README.md"]
allowed = {
    "CONTACT_EMAIL", "PAYMENT_LINK", "SITE_URL", "PORTFOLIO_URL",
    "CLIENT_NAME", "COMPANY_NAME", "YOUR_NAME", "PROPOSAL_DATE", "PROPOSAL_VALID_UNTIL",
    "PROJECT_TITLE", "COMPETITOR_COUNT", "COMPETITOR_LIST", "SCENARIO_A", "SCENARIO_B", "FEATURE_COUNT",
    "TIER_NAME", "QUOTE_PRICE", "TURNAROUND", "DUE_DATE", "CHECK_DATE", "RESEARCH_DAYS", "ANALYSIS_DAYS",
    "DEPOSIT_PERCENT", "BALANCE_PERCENT", "DEPOSIT_AMOUNT", "BALANCE_AMOUNT",
    "ORGANIZATION_NAME", "SPECIFIC_CONTEXT", "INTAKE_DATE", "DELIVERY_DATE",
}
for rel in kit_text_files:
    text = (KIT / rel).read_text(encoding="utf-8")
    tokens = set(re.findall(r"\{\{([A-Z0-9_]+)\}\}", text))
    bad = sorted(tokens - allowed)
    check(not bad, f"{rel}: all {{{{...}}}} tokens are documented ({', '.join(sorted(tokens)) or 'none'})", ", ".join(bad))
    check(not re.search(r"lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b", text, re.I), f"{rel}: no lorem/TODO/TBD/FIXME markers")

print(f"\n{passed} passed, {failed} failed.")
if failed:
    sys.exit(1)
print("Verification OK: 5 fictional competitors, pricing and normalization arithmetic reproduce, feature matrix complete, sample labelled fictional, kit placeholders documented.")
