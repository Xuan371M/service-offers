# Studio Hub — Step-by-Step Setup Guide

**Sample deliverable for the Notion Database Setup & Template Build service.** Follow these steps in order to turn the files in this folder into a working Studio Hub workspace in your own Notion account. The whole setup takes about 30–45 minutes.

Notion's menus and labels can change between plans and versions (this guide was written in December 2026). If a label differs slightly, look for the same action in the property menu, view bar or database menu. Nothing in this guide requires a paid Notion integration or any external tool.

## What you need before starting

- A Notion workspace where you can create pages and databases.
- This sample folder with `import-bundle/` (4 CSV files) and `page-templates/` (4 Markdown files).
- 30–45 minutes. No coding required.

## Step 1 — Create the Studio Hub page

1. In Notion, open the workspace or teamspace where the hub should live.
2. Create a new page and title it **Studio Hub**.
3. Add a short intro line at the top: "Clients, projects, tasks and invoices for Fern & Field Studio."
4. Leave space under the intro for the dashboard linked views you will add in step 8.

## Step 2 — Import the four CSV files

Import each CSV as its own database. Notion's CSV import creates a database with a header row and text properties; you will convert the property types in steps 3–5.

1. Open the **Studio Hub** page.
2. Type `/import` or open the page menu (**…** in the top-right) → **Import** → **CSV**.
3. Select `import-bundle/clients.csv`. Notion creates a database named after the file; rename it to **Clients**.
4. Repeat for `projects.csv` → rename to **Projects**, `tasks.csv` → **Tasks**, `invoices.csv` → **Invoices**.
5. Put the four databases in the order Clients, Projects, Tasks, Invoices. You can drag them by their block handle (the six dots at the left of each database).

Alternative: drag each CSV file from your file manager directly onto the Studio Hub page and choose **Create a database**.

After import, each database has the right columns and sample rows, but every column is a text property. Keep the imported text columns until you have mapped the relations in step 4, then delete the temporary text columns.

## Step 3 — Convert property types

Open each database and click the property header → **Edit property** → **Type** to change the type. Notion keeps existing values and creates Select options from the values it finds; add any missing options from `schema.md` and put them in the documented order.

### Clients

| Property | Convert to | Notes |
| --- | --- | --- |
| `Client` | Title | Already the title property after import |
| `Status` | Select | Options: Lead, Discovery, Proposal, Active, Paused, Archived |
| `Tier` | Select | Options: Starter, Growth, Partner |
| `Primary contact` | Text | Keep as text |
| `Email` | Email | Values like `maya@alderandash.example` stay valid |
| `Source` | Select | Options: Referral, Website, Social, Event, Other |
| `Started` | Date | Dates import as YYYY-MM-DD |
| `Website` | URL | Keep as URL |
| `Notes` | Text | Keep as text |

### Projects

| Property | Convert to | Notes |
| --- | --- | --- |
| `Project` | Title | Already the title property |
| `Status` | Select | Options: Planning, In progress, In review, Delivered, On hold |
| `Type` | Select | Options: Brand identity, Website, Retainer, Other |
| `Start date` | Date | |
| `Due date` | Date | |
| `Budget` | Number | Number format: US dollar, 0 decimal places |
| `Notes` | Text | Keep as text |

### Tasks

| Property | Convert to | Notes |
| --- | --- | --- |
| `Task` | Title | Already the title property |
| `Status` | Select | Options: Not started, Next, In progress, Blocked, Done |
| `Priority` | Select | Options: High, Medium, Low |
| `Due date` | Date | |
| `Owner` | Text → Person (optional) | Invite teammates first, then convert `Owner` to Person and assign each row; otherwise leave as text |
| `Notes` | Text | Keep as text |

### Invoices

| Property | Convert to | Notes |
| --- | --- | --- |
| `Invoice` | Title | Already the title property |
| `Status` | Select | Options: Draft, Sent, Paid, Overdue |
| `Issued date` | Date | Leave blank for drafts |
| `Due date` | Date | |
| `Amount` | Number | Number format: US dollar, 0 decimal places |
| `Paid on` | Date | |
| `Notes` | Text | Keep as text |

## Step 4 — Create relations and map the sample rows

Notion cannot turn a CSV text column into a relation automatically. The reliable approach is to keep the imported text column, create a relation property, pick the matching row for each record, then delete the temporary text column. With 6–12 rows per database this takes a few minutes.

### Projects → Clients

1. In **Projects**, click the `Client` property header → **Edit property** → rename it to `Client (import)` so you keep the reference values.
2. Click **+** at the right edge of the table to add a property. Name it `Client`, type **Relation**, choose **Clients**, and turn on **Show on Clients**. Leave "Limit to 1 page" on for projects.
3. For each project row, click the empty `Client` cell and select the matching client from the Clients database (the value in `Client (import)` tells you which one).
4. Check that all 7 projects show a client, then delete the temporary `Client (import)` property.

### Tasks → Projects

1. In **Tasks**, rename `Project` to `Project (import)`.
2. Add a relation property `Project` → **Projects**, turn on **Show on Projects**, limit to 1 page.
3. Map all 12 tasks to their project using `Project (import)` as the guide.
4. Delete `Project (import)`.

### Invoices → Clients and Projects

1. In **Invoices**, rename the imported `Client` and `Project` columns to `Client (import)` and `Project (import)`.
2. Add a relation `Client` → **Clients** (limit 1 page) and a relation `Project` → **Projects** (limit 1 page, turn on **Show on Projects**).
3. Map all 7 invoices using the temporary columns, then delete both temporary columns.

When you are done, Clients should show linked Projects and Invoices on each client page, and Projects should show linked Tasks and Invoices.

## Step 5 — Add rollups and formulas on Projects

1. Open the **Projects** database. Click **+** to add a property named `Invoiced`, type **Rollup**.
   - Relation: `Invoices`
   - Property: `Amount`
   - Calculate: **Sum**
   - Number format: US dollar, 0 decimal places
2. Add a property named `Uninvoiced`, type **Formula**, and paste:
   ```text
   prop("Budget") - prop("Invoiced")
   ```
   Set the number format to US dollar, 0 decimal places. (If your workspace shows a blank rollup instead of 0 for projects with no invoices, use `prop("Budget") - toNumber(prop("Invoiced"))`.)
3. Add a property named `Tasks`, type **Rollup**.
   - Relation: `Tasks`
   - Property: `Task`
   - Calculate: **Count all**
4. Add a property named `Days to due`, type **Formula**, and paste:
   ```text
   if(empty(prop("Due date")), "", dateBetween(prop("Due date"), now(), "days"))
   ```
   Set the number format to Number, 0 decimals.

After adding these, the Project Table view should show `Alder & Ash — Brand Identity` with Invoiced $6,800, Uninvoiced $0 and Tasks 2. See `walkthrough.md` for the full expected values.

## Step 6 — Create the 10 views

Use the full filter, group and sort specification in `views.md`. For each view:

1. Open the database and click **+ Add a view** (or the view tabs at the top).
2. Choose the layout (Table, Board, Timeline or List) and name the view exactly as in `views.md`.
3. Click **Filter** and add the conditions listed for that view.
4. Click **Sort** and add the sorts in the listed order.
5. For board views, use **Group** to choose the select property, then open **… → Layout / Card properties** to show the listed card properties.
6. For table views, use **Properties** (the eye icon) to show only the listed columns and reorder them to match.
7. For the Timeline view, choose `Start date` as the start and `Due date` as the end, group by `Client`, and set the zoom to Month.

Views to create:

| # | Database | View | Layout |
| --- | --- | --- | --- |
| 1 | Clients | All Clients | Table |
| 2 | Clients | Pipeline | Board |
| 3 | Projects | Active Projects | Board |
| 4 | Projects | Project Table | Table |
| 5 | Projects | Delivery Timeline | Timeline |
| 6 | Tasks | Task Board | Board |
| 7 | Tasks | Open Tasks | Table |
| 8 | Invoices | Unpaid Invoices | Table |
| 9 | Invoices | Invoice Board | Board |
| 10 | Invoices | Paid This Year | Table |

`Paid This Year` uses the relative date filter **Paid on → is within → This year**. If your Notion version labels it differently, use the relative option that means "the current calendar year".

## Step 7 — Install the page templates

The four Markdown files in `page-templates/` become Notion database templates so every new client or project page starts with the right prompts.

### Client Kickoff Brief (Clients database)

1. Open the **Clients** database and click the small arrow next to **New** → **+ New template**.
2. Name the template `Client Kickoff Brief`.
3. Open `page-templates/template-client-kickoff-brief.md`, copy its content and paste it into the template body.
4. Remove the "How to use" note if you prefer a cleaner template (keep it for the team if useful).
5. Turn on **Set as default** for the database if you want every new client page to start from this brief. Close the template editor.

### Project Brief and Weekly Client Update (Projects database)

1. In **Projects**, click the arrow next to **New** → **+ New template**.
2. Create `Project Brief` from `page-templates/template-project-brief.md`.
3. Create `Weekly Client Update` from `page-templates/template-weekly-client-update.md`.
4. Set `Project Brief` as the default template for the Projects database.

### Meeting Notes (Projects database or Studio Hub page)

1. Create a third template in **Projects** named `Meeting Notes` from `page-templates/template-meeting-notes.md`.
2. Alternatively, paste it onto a standalone page under Studio Hub called `Meeting Notes` and duplicate that page for each call.

## Step 8 — Build the Studio Hub dashboard

Return to the **Studio Hub** page and add three linked views above the four databases:

1. Type `/linked view of database` (or `/linked`) and choose **Projects** → select the **Active Projects** view. Resize the board so two or three columns are visible.
2. Add a linked view of **Tasks** → **Open Tasks** view. Open its **… → Layout → Show** and limit rows to 10 if you want a compact list.
3. Add a linked view of **Invoices** → **Unpaid Invoices** view.
4. Add a short "How we work" section with links to the Clients, Projects, Tasks and Invoices databases further down the page.

The linked views stay in sync with the source databases, so updating a task on the dashboard updates the Tasks database too.

## Step 9 — Run the final checks

Use `walkthrough.md` to confirm the workspace matches the sample:

1. **Row counts:** Clients 6, Projects 7, Tasks 12, Invoices 7.
2. **Relations:** every Project has a Client; every Task has a Project; every Invoice has a Client and a Project.
3. **Rollups and formulas:** the Project Table shows Invoiced $6,800 and Uninvoiced $0 for Alder & Ash — Brand Identity, and Invoiced $1,400 / Uninvoiced $1,400 for Dune Light Candles — Spring Campaign.
4. **Views:** Active Projects shows 5 cards; Unpaid Invoices shows 3 rows totaling $6,600; Open Tasks shows 10 rows.
5. **Templates:** Client Kickoff Brief appears in Clients; Project Brief and Weekly Client Update appear in Projects.

If a check fails, the most common causes are an unmapped relation cell, a property converted to the wrong type, or a filter pointing at an option name with different capitalization.

## Step 10 — Share with your team

1. Invite team members to the Studio Hub page (Share → Invite) and set permissions to **Can edit** for the people who update records.
2. Convert `Owner` in Tasks to a Person property if you have not already, and assign the sample rows to team members.
3. Add a short note on the Studio Hub page: do not store payment card numbers, bank credentials or passwords in Notion; keep statutory accounting records in your accounting system.
4. Archive or delete the fictional sample rows when you are ready to enter real data, or start fresh from the empty CSV headers.

## Troubleshooting

- **Import creates a page instead of a database:** use the page menu → Import → CSV, or drag the CSV onto an empty line in the page (not onto an existing database).
- **Select options appear in a different order:** open the Select property settings and drag options into the order listed in `schema.md`; Notion sorts Select columns by this option order.
- **Rollup shows blank instead of 0:** check the relation on the invoice side, or use the `toNumber` variant of the `Uninvoiced` formula shown in step 5.
- **Timeline view is empty:** confirm `Start date` and `Due date` were converted to Date properties and the Timeline's date range uses both.
- **Template does not appear on New:** templates belong to the database where they were created; recreate it inside the correct database if needed.
