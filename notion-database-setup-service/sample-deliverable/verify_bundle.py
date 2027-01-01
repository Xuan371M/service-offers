#!/usr/bin/env python3
"""Validate the Studio Hub sample import bundle against its documented schema.

Checks:
  - the four CSV files exist with the exact headers from schema.md
  - every Select value is a documented option
  - every relation value matches a row in the referenced database
  - dates parse as YYYY-MM-DD (or are blank where allowed)
  - numeric fields parse as whole numbers
  - emails use the reserved .example domain (fictional sample data)
  - invoice totals match the values documented in walkthrough.md
  - the four page templates exist and contain prompts

Usage: python3 verify_bundle.py
"""
import csv
import os
import re
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
BUNDLE = os.path.join(HERE, "import-bundle")
TEMPLATES = os.path.join(HERE, "page-templates")

SCHEMA = {
    "clients.csv": {
        "headers": ["Client", "Status", "Tier", "Primary contact", "Email", "Source", "Started", "Website", "Notes"],
        "selects": {
            "Status": ["Lead", "Discovery", "Proposal", "Active", "Paused", "Archived"],
            "Tier": ["Starter", "Growth", "Partner"],
            "Source": ["Referral", "Website", "Social", "Event", "Other"],
        },
        "dates": ["Started"],
        "numbers": [],
        "required": ["Client", "Status", "Tier", "Primary contact", "Email"],
        "min_rows": 5,
    },
    "projects.csv": {
        "headers": ["Project", "Client", "Status", "Type", "Start date", "Due date", "Budget", "Notes"],
        "selects": {
            "Status": ["Planning", "In progress", "In review", "Delivered", "On hold"],
            "Type": ["Brand identity", "Website", "Retainer", "Other"],
        },
        "dates": ["Start date", "Due date"],
        "numbers": ["Budget"],
        "relations": {"Client": ("clients.csv", "Client")},
        "required": ["Project", "Client", "Status", "Type"],
        "min_rows": 6,
    },
    "tasks.csv": {
        "headers": ["Task", "Project", "Status", "Priority", "Due date", "Owner", "Notes"],
        "selects": {
            "Status": ["Not started", "Next", "In progress", "Blocked", "Done"],
            "Priority": ["High", "Medium", "Low"],
        },
        "dates": ["Due date"],
        "numbers": [],
        "relations": {"Project": ("projects.csv", "Project")},
        "required": ["Task", "Project", "Status", "Priority"],
        "min_rows": 10,
    },
    "invoices.csv": {
        "headers": ["Invoice", "Client", "Project", "Status", "Issued date", "Due date", "Amount", "Paid on", "Notes"],
        "selects": {"Status": ["Draft", "Sent", "Paid", "Overdue"]},
        "dates": ["Issued date", "Due date", "Paid on"],
        "numbers": ["Amount"],
        "relations": {"Client": ("clients.csv", "Client"), "Project": ("projects.csv", "Project")},
        "required": ["Invoice", "Client", "Project", "Status", "Due date", "Amount"],
        "min_rows": 6,
    },
}

EXPECTED_TEMPLATES = [
    "template-client-kickoff-brief.md",
    "template-project-brief.md",
    "template-weekly-client-update.md",
    "template-meeting-notes.md",
]
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def fail(errors, message):
    errors.append(message)
    print(f"FAIL  {message}")


def load_csv(name, errors):
    path = os.path.join(BUNDLE, name)
    if not os.path.isfile(path):
        fail(errors, f"missing {name}")
        return [], []
    with open(path, newline="", encoding="utf-8") as handle:
        reader = csv.reader(handle)
        rows = list(reader)
    if not rows:
        fail(errors, f"{name}: empty file")
        return [], []
    return rows[0], [dict(zip(rows[0], row)) for row in rows[1:] if any(cell.strip() for cell in row)]


def main():
    errors = []
    tables = {}
    print("== CSV headers and rows ==")
    for name, spec in SCHEMA.items():
        header, rows = load_csv(name, errors)
        tables[name] = rows
        if header != spec["headers"]:
            fail(errors, f"{name}: header {header} != expected {spec['headers']}")
        if len(rows) < spec["min_rows"]:
            fail(errors, f"{name}: only {len(rows)} rows (expected at least {spec['min_rows']})")
        print(f"{'PASS' if header == spec['headers'] else 'FAIL'}  {name}: {len(rows)} rows, headers match schema: {header == spec['headers']}")

    print("\n== Values, selects, relations, dates, numbers ==")
    keys = {
        "clients.csv": {row.get("Client") for row in tables.get("clients.csv", [])},
        "projects.csv": {row.get("Project") for row in tables.get("projects.csv", [])},
    }
    for name, spec in SCHEMA.items():
        rows = tables.get(name, [])
        problems = 0
        for index, row in enumerate(rows, start=2):
            for col in spec["required"]:
                if not row.get(col, "").strip():
                    fail(errors, f"{name} row {index}: empty required column {col}")
                    problems += 1
            for col, options in spec["selects"].items():
                value = row.get(col, "")
                if value not in options:
                    fail(errors, f"{name} row {index}: {col}={value!r} not in {options}")
                    problems += 1
            for col in spec["dates"]:
                value = row.get(col, "")
                if value:
                    if not DATE_RE.match(value):
                        fail(errors, f"{name} row {index}: {col}={value!r} is not YYYY-MM-DD")
                        problems += 1
                    else:
                        try:
                            date.fromisoformat(value)
                        except ValueError:
                            fail(errors, f"{name} row {index}: {col}={value!r} is not a real date")
                            problems += 1
            for col in spec["numbers"]:
                value = row.get(col, "")
                if value and not value.isdigit():
                    fail(errors, f"{name} row {index}: {col}={value!r} is not a whole number")
                    problems += 1
            for col, (target_file, target_col) in spec.get("relations", {}).items():
                value = row.get(col, "")
                if value not in keys[target_file]:
                    fail(errors, f"{name} row {index}: {col}={value!r} has no match in {target_file}.{target_col}")
                    problems += 1
            if name == "clients.csv":
                email = row.get("Email", "")
                if not email.endswith(".example"):
                    fail(errors, f"{name} row {index}: email {email!r} is not on the reserved .example domain")
                    problems += 1
        print(f"{'PASS' if problems == 0 else 'FAIL'}  {name}: {len(rows)} rows checked (selects, relations, dates, numbers, fictional emails)")

    print("\n== Invoice and project totals ==")
    invoices = tables.get("invoices.csv", [])
    projects = tables.get("projects.csv", [])
    totals = {}
    for status in ["Paid", "Sent", "Overdue", "Draft"]:
        totals[status] = sum(int(row["Amount"]) for row in invoices if row["Status"] == status)
    expected_totals = {"Paid": 9400, "Sent": 5200, "Overdue": 1400, "Draft": 1800}
    for status, expected in expected_totals.items():
        ok = totals[status] == expected
        print(f"{'PASS' if ok else 'FAIL'}  {status}: ${totals[status]} (expected ${expected})")
        if not ok:
            fail(errors, f"invoice total {status} is {totals[status]}, expected {expected}")
    unpaid = totals["Sent"] + totals["Overdue"]
    ok = unpaid == 6600
    print(f"{'PASS' if ok else 'FAIL'}  Unpaid (Sent + Overdue): ${unpaid} (expected $6600)")
    if not ok:
        fail(errors, f"unpaid total is {unpaid}, expected 6600")
    invoiced_by_project = {}
    for row in invoices:
        invoiced_by_project[row["Project"]] = invoiced_by_project.get(row["Project"], 0) + int(row["Amount"])
    expected_invoiced = {
        "Alder & Ash — Brand Identity": (6800, 0),
        "Alder & Ash — Shopify Launch": (0, 9200),
        "Bluebird Dental — Q1 Landing Pages": (3600, 0),
        "Bluebird Dental — Retainer January": (1800, 0),
        "Cedar House Yoga — Launch Sprint": (4200, 0),
        "Dune Light Candles — Spring Campaign": (1400, 1400),
        "Elm Street Books — Membership Site": (0, 7400),
    }
    for project in projects:
        name = project["Project"]
        invoiced = invoiced_by_project.get(name, 0)
        uninvoiced = int(project["Budget"]) - invoiced
        expected = expected_invoiced.get(name)
        ok = expected == (invoiced, uninvoiced)
        print(f"{'PASS' if ok else 'FAIL'}  {name}: invoiced ${invoiced}, uninvoiced ${uninvoiced}")
        if not ok:
            fail(errors, f"{name}: invoiced/uninvoiced {(invoiced, uninvoiced)} != expected {expected}")

    print("\n== Page templates ==")
    for name in EXPECTED_TEMPLATES:
        path = os.path.join(TEMPLATES, name)
        if not os.path.isfile(path):
            fail(errors, f"missing template {name}")
            continue
        text = open(path, encoding="utf-8").read()
        has_prompt = "*Prompt:" in text
        has_example = "Sample" in text or "example" in text.lower()
        ok = has_prompt and has_example and len(text) > 800
        print(f"{'PASS' if ok else 'FAIL'}  {name}: {len(text)} chars, prompts={has_prompt}, worked example={has_example}")
        if not ok:
            fail(errors, f"{name}: missing prompts or worked example")

    print("\n== Documentation and placeholder scan ==")
    for doc in ["README.md", "schema.md", "views.md", "setup-guide.md", "walkthrough.md"]:
        path = os.path.join(HERE, doc)
        if not os.path.isfile(path):
            fail(errors, f"missing {doc}")
            continue
        text = open(path, encoding="utf-8").read()
        bad = re.search(r"l[o]rem\s+ipsum|\bT[O]DO\b|\bT[B]D\b|\bF[I]XME\b|\{\{", text, re.I)
        ok = not bad and len(text) > 1000
        print(f"{'PASS' if ok else 'FAIL'}  {doc}: {len(text)} chars, no unfinished markers or tokens={not bad}")
        if not ok:
            fail(errors, f"{doc}: unfinished marker/token found or document too short")

    print("\n=== Studio Hub sample bundle verification ===")
    if errors:
        print(f"\nFAIL ({len(errors)} issues)")
        for item in errors:
            print(" - " + item)
        sys.exit(1)
    print(
        "PASS: 4 CSVs with schema headers, valid selects/relations/dates/numbers, "
        "invoice totals match walkthrough (Paid $9400, Sent $5200, Overdue $1400, Draft $1800, Unpaid $6600), "
        "4 templates with prompts, docs clean."
    )


if __name__ == "__main__":
    main()
