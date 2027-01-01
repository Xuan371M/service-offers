# Studio Hub — Sample Deliverable

This is a real, complete sample of what a **Studio package ($450)** Notion Database Setup & Template Build looks like when delivered. It is the sales proof for the service and a portfolio piece that can be shared publicly.

## Fictional client scenario

**Fern & Field Studio** is a fictional four-person brand and web studio. It tracks clients, projects, tasks and invoices across a spreadsheet and a shared notes app, and wants one connected Notion workspace with a simple weekly rhythm.

**All data in this folder is fictional sample data.** Client names, people, email addresses (all on the reserved `.example` domain), amounts and dates were invented for this sample. Any resemblance to a real business is coincidental. The sample is labelled as fictional wherever it appears.

## What is included

| File | What it is |
| --- | --- |
| `schema.md` | Complete database schema: 4 databases, property names and types, select options, relations, 2 rollups and 2 formulas |
| `views.md` | Specification for 10 views with exact filters, grouping, sorting and visible properties, plus the dashboard layout |
| `page-templates/` | 4 ready-to-paste Markdown page templates with prompts and a filled fictional example each: Client Kickoff Brief, Project Brief, Weekly Client Update, Meeting Notes |
| `import-bundle/` | 4 CSV files with headers matching the schema and the fictional sample rows: `clients.csv` (6), `projects.csv` (7), `tasks.csv` (12), `invoices.csv` (7) |
| `setup-guide.md` | 10-step setup guide: workspace page, CSV import, property conversion, relation mapping, rollups and formulas, views, templates, dashboard, final checks, sharing |
| `walkthrough.md` | What the finished workspace should show, expected values for every view and a 10-minute acceptance test |
| `verify_bundle.py` | Validation script that checks CSV headers, select values, relation references, dates, numbers and totals |

## Scope match

This sample matches the **Studio** tier in `offer.md`: 4 databases, up to 10 views (exactly 10 specified), 4 page templates, relations, rollups and formulas, CSV import bundle, setup guide and written walkthrough. It does not include the Custom Hub extras (extra custom database, dashboard custom layout, handover call).

## How to use this sample

- **As a portfolio piece:** share the folder or a zip with prospective clients after removing nothing — it contains no real client data. Lead with `schema.md`, `views.md` and `walkthrough.md`; they show the thinking and the finish.
- **As an internal template:** copy the structure for each new client build: keep the schema/views/setup-guide pattern and swap the fictional client for the new client's fields and sample data.
- **As a test:** run `python3 verify_bundle.py` from this folder to confirm the bundle is internally consistent before sharing it.
- **To see it in Notion:** follow `setup-guide.md` in a fresh Notion workspace. The guide takes 30–45 minutes and needs no coding or integrations.

## Files at a glance

```text
sample-deliverable/
├── README.md                  This file
├── schema.md                  Database schema with types, selects, relations, rollups, formulas
├── views.md                   10 views with filters, groups, sorts and dashboard layout
├── setup-guide.md             10-step Notion setup guide
├── walkthrough.md             Expected values per view and acceptance test
├── verify_bundle.py           Bundle consistency validator
├── import-bundle/
│   ├── clients.csv
│   ├── projects.csv
│   ├── tasks.csv
│   └── invoices.csv
└── page-templates/
    ├── template-client-kickoff-brief.md
    ├── template-project-brief.md
    ├── template-weekly-client-update.md
    └── template-meeting-notes.md
```

## Note on advice

The Invoices database is an organizational tracker, not an accounting or tax record. Nothing in this sample is accounting, tax, legal or financial advice.
