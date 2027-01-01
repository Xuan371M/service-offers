# Studio Hub — Database Schema

**Sample deliverable for the Notion Database Setup & Template Build service.** The workspace shown here is built for a fictional four-person brand and web studio, **Fern & Field Studio**. All client names, contacts, amounts and dates are fictional sample data.

The workspace uses four connected databases on one top-level page called **Studio Hub**:

| Database | Purpose | Rows in sample | Import file |
| --- | --- | --- | --- |
| **Clients** | Every company you work with, from first lead to archived client | 6 | `import-bundle/clients.csv` |
| **Projects** | Engagements delivered for a client, with budget and invoicing rollups | 7 | `import-bundle/projects.csv` |
| **Tasks** | Next actions tied to a project, with status, priority and owner | 12 | `import-bundle/tasks.csv` |
| **Invoices** | Deposits, balances and retainers, tied to a client and project | 7 | `import-bundle/invoices.csv` |

## Relations overview

```text
Clients 1 ──── * Projects 1 ──── * Tasks
   │                 │
   │                 │
   └──── * Invoices *┘
```

- A **Client** has many **Projects** and many **Invoices**.
- A **Project** belongs to one **Client**, has many **Tasks** and many **Invoices**.
- An **Invoice** belongs to one **Client** and one **Project**.
- An **Task** belongs to one **Project**.

Property names below are exact: the CSV headers match them character for character, including capitalization and spaces.

## 1. Clients

| Property | Type | Options / configuration |
| --- | --- | --- |
| `Client` | Title | Company or client name |
| `Status` | Select | `Lead`, `Discovery`, `Proposal`, `Active`, `Paused`, `Archived` (keep this option order) |
| `Tier` | Select | `Starter`, `Growth`, `Partner` |
| `Primary contact` | Text | Main person you talk to |
| `Email` | Email | Primary contact email |
| `Source` | Select | `Referral`, `Website`, `Social`, `Event`, `Other` |
| `Started` | Date | Date the relationship started |
| `Website` | URL | Client website |
| `Notes` | Text | Short context and next step |
| `Projects` | Relation | Auto-created by the Projects → Client relation (show on Clients: on) |

**Suggested select colors:** `Active` green, `Proposal` yellow, `Lead` gray, `Discovery` blue, `Paused` orange, `Archived` light gray; `Partner` purple, `Growth` blue, `Starter` gray.

## 2. Projects

| Property | Type | Options / configuration |
| --- | --- | --- |
| `Project` | Title | Project name in the form "Client — Project" |
| `Client` | Relation | Relation to **Clients**; limit 1 client per project; enable "Show on Clients" |
| `Status` | Select | `Planning`, `In progress`, `In review`, `Delivered`, `On hold` (keep this option order) |
| `Type` | Select | `Brand identity`, `Website`, `Retainer`, `Other` |
| `Start date` | Date | Kickoff date |
| `Due date` | Date | Delivery date |
| `Budget` | Number | Number format: US dollar, 0 decimal places |
| `Invoiced` | Rollup | Relation: `Invoices` (the reverse relation from Invoices → Project); Property: `Amount`; Calculate: **Sum** |
| `Uninvoiced` | Formula | `prop("Budget") - prop("Invoiced")`; number format: US dollar, 0 decimal places |
| `Tasks` | Rollup | Relation: `Tasks`; Property: `Task`; Calculate: **Count all** |
| `Days to due` | Formula | `if(empty(prop("Due date")), "", dateBetween(prop("Due date"), now(), "days"))`; number format: Number, 0 decimals |
| `Notes` | Text | Scope summary and delivery notes |
| `Invoices` | Relation | Auto-created by the Invoices → Project relation (show on Projects: on) |

**Formula notes**

- `Uninvoiced` subtracts the `Invoiced` rollup from `Budget`. If a project has no invoices yet, the Sum rollup returns 0 and the formula shows the full budget. If your Notion version shows a blank rollup instead, use `prop("Budget") - toNumber(prop("Invoiced"))`.
- `Days to due` returns the number of days from today to the due date (negative when the due date has passed, blank when no due date is set). Recheck the formula in Notion's formula editor after pasting; Notion uses straight double quotes as shown.

**Suggested select colors:** `Delivered` green, `In progress` blue, `In review` yellow, `Planning` gray, `On hold` orange.

## 3. Tasks

| Property | Type | Options / configuration |
| --- | --- | --- |
| `Task` | Title | Short verb-first action |
| `Project` | Relation | Relation to **Projects**; limit 1 project per task; enable "Show on Projects" |
| `Status` | Select | `Not started`, `Next`, `In progress`, `Blocked`, `Done` (keep this option order) |
| `Priority` | Select | `High`, `Medium`, `Low` (keep this option order) |
| `Due date` | Date | Date the task should be finished |
| `Owner` | Text (convert to Person after import) | Team member responsible. Notion cannot fill a Person property from CSV, so the bundle uses names; convert to Person after inviting the team, or keep it as Text if teammates are not all in the workspace |
| `Notes` | Text | Context, links or blockers |

**Suggested select colors:** `Done` green, `In progress` blue, `Next` yellow, `Blocked` red, `Not started` gray; `High` red, `Medium` yellow, `Low` gray.

## 4. Invoices

| Property | Type | Options / configuration |
| --- | --- | --- |
| `Invoice` | Title | Invoice number and short label, for example `FF-2026-001 · Cedar House Launch Sprint` |
| `Client` | Relation | Relation to **Clients**; limit 1 client per invoice |
| `Project` | Relation | Relation to **Projects**; limit 1 project per invoice; enable "Show on Projects" |
| `Status` | Select | `Draft`, `Sent`, `Paid`, `Overdue` (keep this option order) |
| `Issued date` | Date | Date the invoice was issued (blank for drafts) |
| `Due date` | Date | Payment due date |
| `Amount` | Number | Number format: US dollar, 0 decimal places |
| `Paid on` | Date | Date payment was received |
| `Notes` | Text | Payment terms or follow-up note |

**Suggested select colors:** `Paid` green, `Sent` blue, `Draft` gray, `Overdue` red.

`Status` is updated by hand in this build: set an invoice to `Overdue` when it passes `Due date` without payment (the Unpaid Invoices view sorts by due date so overdue rows sit at the top). Automating the status change is an integration outside this package.

## Naming conventions used in the sample data

- Project names follow **Client — Project** (for example `Alder & Ash — Brand Identity`), so they read clearly in relation pickers and rollups.
- Invoice titles follow **Number · Project label** (for example `FF-2026-003 · Alder & Ash Brand Identity balance`).
- Dates use `YYYY-MM-DD` in CSV; Notion displays them according to workspace settings.
- Currency amounts are plain numbers in USD with no symbols in CSV.

## Data safety note

The Invoices database is an organizational tracker for invoices and payment status. It is **not** an accounting or tax record and does not provide financial, tax or legal advice. Do not store payment card numbers, bank credentials or passwords in Notion; keep statutory records in your accounting system and confirm tax questions with a qualified professional.
