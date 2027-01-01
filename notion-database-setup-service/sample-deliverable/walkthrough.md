# Studio Hub — Sample Walkthrough

**Sample deliverable for the Notion Database Setup & Template Build service.** This walkthrough describes what the finished Studio Hub workspace should show after importing the bundle and following `setup-guide.md`. All names, emails, dates and amounts are fictional sample data for **Fern & Field Studio** (a fictional four-person brand and web studio).

Use this file as the acceptance test for your setup: if your workspace shows the values below, the import and configuration succeeded.

## 1. What the finished workspace contains

- One top-level page, **Studio Hub**, with a short intro, a dashboard of three linked views and four inline databases.
- Four databases: **Clients** (6 rows), **Projects** (7 rows), **Tasks** (12 rows), **Invoices** (7 rows).
- Two rollups on Projects (`Invoiced`, `Tasks`) and two formulas (`Uninvoiced`, `Days to due`).
- Ten views: All Clients, Pipeline, Active Projects, Project Table, Delivery Timeline, Task Board, Open Tasks, Unpaid Invoices, Invoice Board, Paid This Year.
- Four page templates: Client Kickoff Brief, Project Brief, Weekly Client Update, Meeting Notes.

## 2. Sample data at a glance

### Clients (6 rows)

| Client | Status | Tier | Primary contact |
| --- | --- | --- | --- |
| Alder & Ash Coffee | Active | Growth | Maya Renton |
| Bluebird Dental | Active | Partner | Dr. Owen Patel |
| Cedar House Yoga | Active | Starter | Lena Brooks |
| Dune Light Candles | Paused | Growth | Tomas Ibarra |
| Elm Street Books | Proposal | Growth | Priya Nair |
| Foxglove Florals | Lead | Starter | Nora Vale |

Status totals: Active 3, Paused 1, Proposal 1, Lead 1, Archived 0. Tier totals: Growth 3, Starter 2, Partner 1.

### Projects (7 rows)

| Project | Client | Status | Due date | Budget | Invoiced (rollup) | Uninvoiced (formula) | Tasks (rollup) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Alder & Ash — Brand Identity | Alder & Ash Coffee | In progress | 2027-02-05 | $6,800 | $6,800 | $0 | 2 |
| Alder & Ash — Shopify Launch | Alder & Ash Coffee | Planning | 2027-03-19 | $9,200 | $0 | $9,200 | 2 |
| Bluebird Dental — Q1 Landing Pages | Bluebird Dental | In review | 2027-02-26 | $3,600 | $3,600 | $0 | 2 |
| Bluebird Dental — Retainer January | Bluebird Dental | In progress | 2027-01-31 | $1,800 | $1,800 | $0 | 2 |
| Cedar House Yoga — Launch Sprint | Cedar House Yoga | Delivered | 2026-12-11 | $4,200 | $4,200 | $0 | 1 |
| Dune Light Candles — Spring Campaign | Dune Light Candles | On hold | 2027-02-19 | $2,800 | $1,400 | $1,400 | 1 |
| Elm Street Books — Membership Site | Elm Street Books | Planning | 2027-04-16 | $7,400 | $0 | $7,400 | 2 |

Status totals: In progress 2, Planning 2, In review 1, Delivered 1, On hold 1.

### Tasks (12 rows)

| Status | Count | Tasks |
| --- | --- | --- |
| Not started | 4 | Draft Shopify theme sitemap; Request photography quote; Confirm hosting and domain access; Refresh retainer hours report |
| Next | 3 | Finalize packaging label specs; Plan January content calendar; Write discovery questions for Elm Street |
| In progress | 2 | Present two logo directions; Review landing page copy with Dr. Patel |
| Blocked | 1 | Collect brand assets from client |
| Done | 2 | Build booking form test page; Archive Cedar House project files |

Priority totals: High 4, Medium 5, Low 3. Open tasks (everything except Done): 10.

### Invoices (7 rows)

| Invoice | Status | Due date | Amount | Paid on |
| --- | --- | --- | --- | --- |
| FF-2026-001 · Cedar House Launch Sprint | Paid | 2026-12-18 | $4,200 | 2026-12-17 |
| FF-2026-002 · Alder & Ash Brand Identity deposit | Paid | 2026-12-22 | $3,400 | 2026-12-16 |
| FF-2026-003 · Alder & Ash Brand Identity balance | Sent | 2027-01-05 | $3,400 | — |
| FF-2026-004 · Bluebird Q1 Landing Pages deposit | Paid | 2026-12-29 | $1,800 | 2026-12-22 |
| FF-2026-005 · Bluebird Q1 Landing Pages balance | Draft | 2027-01-08 | $1,800 | — |
| FF-2026-006 · Bluebird Retainer January | Sent | 2027-01-11 | $1,800 | — |
| FF-2026-007 · Dune Light Spring Campaign deposit | Overdue | 2026-12-15 | $1,400 | — |

Totals by status: Paid $9,400; Sent $5,200; Overdue $1,400; Draft $1,800. Unpaid (Sent + Overdue) = **$6,600**. All invoices total $17,800.

## 3. Expected values for each view

| # | View | Database | Expected rows with the sample data |
| --- | --- | --- | --- |
| 1 | All Clients | Clients | 6 rows, ordered by Status option order: Alder & Ash Coffee (Active), Bluebird Dental (Active), Cedar House Yoga (Active), Dune Light Candles (Paused), Elm Street Books (Proposal), Foxglove Florals (Lead) |
| 2 | Pipeline | Clients | 6 cards across five columns: Lead 1, Discovery 0, Proposal 1, Active 3, Paused 1, Archived 0 |
| 3 | Active Projects | Projects | 5 cards across four columns: Planning 2 (Alder & Ash — Shopify Launch, Elm Street Books — Membership Site), In progress 2 (Alder & Ash — Brand Identity, Bluebird Dental — Retainer January), In review 1 (Bluebird Dental — Q1 Landing Pages), On hold 0. Delivered (Cedar House Yoga — Launch Sprint) and On hold (Dune Light Candles — Spring Campaign) are filtered out |
| 4 | Project Table | Projects | 7 rows sorted by Due date: Cedar House (2026-12-11), Bluebird Retainer (2027-01-31), Alder Brand Identity (2027-02-05), Dune Light (2027-02-19), Bluebird Q1 (2027-02-26), Alder Shopify (2027-03-19), Elm Street (2027-04-16) |
| 5 | Delivery Timeline | Projects | 5 bars (same projects as Active Projects), grouped by Client, spanning Start date to Due date |
| 6 | Task Board | Tasks | 12 cards: Not started 4, Next 3, In progress 2, Blocked 1, Done 2 |
| 7 | Open Tasks | Tasks | 10 rows sorted by Due date ascending: Present two logo directions (2027-01-08), Review landing page copy with Dr. Patel (2027-01-07), Plan January content calendar (2027-01-06), Write discovery questions for Elm Street (2027-01-05), Finalize packaging label specs (2027-01-15), Collect brand assets from client (2027-01-20), Draft Shopify theme sitemap (2027-01-22), Request photography quote (2027-01-12), Confirm hosting and domain access (2027-02-03), Refresh retainer hours report (2027-01-29). Exact order follows Due date ascending; tasks sharing a date fall back to Priority |
| 8 | Unpaid Invoices | Invoices | 3 rows sorted by Due date: FF-2026-007 Overdue 2026-12-15 $1,400; FF-2026-003 Sent 2027-01-05 $3,400; FF-2026-006 Sent 2027-01-11 $1,800. Total $6,600 |
| 9 | Invoice Board | Invoices | 7 cards: Draft 1, Sent 2, Paid 3, Overdue 1 |
| 10 | Paid This Year | Invoices | 3 rows (with "this year" = 2026): FF-2026-004 paid 2026-12-22 $1,800; FF-2026-001 paid 2026-12-17 $4,200; FF-2026-002 paid 2026-12-16 $3,400. Total $9,400 |

> The sample data uses fixed dates in late 2026 and early 2027. Relative views such as Paid This Year (and the Days to due formula) depend on today's date in your workspace; update the dates if you are testing in a different year, or compare against the fixed values above.

## 4. How to test your setup in 10 minutes

1. Open **Project Table** and check the Invoiced, Uninvoiced and Tasks columns against the table in section 2. If Uninvoiced shows blanks or errors, check the `Uninvoiced` formula and the `Invoiced` rollup relation.
2. Open **Unpaid Invoices** and confirm three rows totaling $6,600, with the Dune Light deposit at the top.
3. Open **Active Projects** and confirm five cards — Cedar House Yoga and Dune Light Candles should not appear.
4. Open **Open Tasks** and confirm ten rows; the two Done tasks should not appear.
5. Open **Pipeline** and confirm six client cards, none archived.
6. Open **Client Kickoff Brief** in the Clients database and confirm the template loads with prompts; repeat for **Project Brief** and **Weekly Client Update** in Projects.
7. Click a client page (for example Alder & Ash Coffee) and confirm its Projects and Invoices relations list the right rows: two projects and two invoices.
8. Click the Alder & Ash — Brand Identity project and confirm two tasks and two invoices are linked.
9. Change one invoice's Status from Sent to Paid, add a Paid on date, and confirm the Paid This Year view and the project's Invoiced rollup update automatically.
10. Drag a task card from Next to Done on the Task Board and confirm it disappears from Open Tasks.

## 5. Customizing the sample for your business

- Replace the fictional clients, projects, tasks and invoices with your own records — either by editing the sample rows or by importing your own CSVs with the same headers.
- Rename select options in `schema.md` and in Notion together; keep the option order so views and board columns stay predictable.
- Add or remove team members in the `Owner` property once it is converted to Person.
- Adjust the `Days to due` formula if you prefer "days overdue" to show as positive numbers for late projects.
- The workspace is an organizational tool only. It does not provide accounting, tax, legal or financial advice; keep statutory records in your accounting system and confirm tax questions with a qualified professional.
