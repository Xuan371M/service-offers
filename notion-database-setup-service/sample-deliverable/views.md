# Studio Hub — Views and Filters Specification

**Sample deliverable for the Notion Database Setup & Template Build service.** Ten views across the four databases (the Studio package includes up to 10 views). Each entry names the database, layout, exact filter logic, grouping, sort order and visible properties.

Notion filter wording can vary slightly by plan and version; the logic below is what to reproduce. When a filter references a Select option, use the exact option name from `schema.md`.

## Clients views

### 1. All Clients — Table

- **Database:** Clients
- **Layout:** Table
- **Filter:** none
- **Sort:** `Status` ascending using option order (Lead → Discovery → Proposal → Active → Paused → Archived), then `Client` A → Z
- **Visible properties:** `Client`, `Status`, `Tier`, `Primary contact`, `Email`, `Started`
- **Use:** the full directory, including leads and archived clients.

### 2. Pipeline — Board

- **Database:** Clients
- **Layout:** Board
- **Group by:** `Status` (columns in option order)
- **Filter:** `Status` is not `Archived`
- **Sort within columns:** `Client` A → Z
- **Card properties:** `Tier`, `Primary contact`, `Started`
- **Use:** see where every open client sits in the pipeline and drag cards as status changes.

## Projects views

### 3. Active Projects — Board

- **Database:** Projects
- **Layout:** Board
- **Group by:** `Status` (columns in option order)
- **Filter:** `Status` is not `Delivered` AND `Status` is not `On hold`
- **Sort within columns:** `Due date` ascending (empty last)
- **Card properties:** `Client`, `Due date`, `Budget`, `Tasks`
- **Use:** the working board for everything currently moving. Delivered and on-hold projects drop out automatically.

### 4. Project Table — Table

- **Database:** Projects
- **Layout:** Table
- **Filter:** none
- **Sort:** `Due date` ascending (empty last), then `Project` A → Z
- **Visible properties:** `Project`, `Client`, `Status`, `Type`, `Start date`, `Due date`, `Budget`, `Invoiced`, `Uninvoiced`, `Tasks`
- **Use:** the numbers view for budgets, invoiced totals and how much of each project still has to be invoiced.

### 5. Delivery Timeline — Timeline

- **Database:** Projects
- **Layout:** Timeline
- **Date property:** `Start date` → end date `Due date`
- **Filter:** `Status` is not `Delivered` AND `Status` is not `On hold`
- **Group by:** `Client`
- **Visible properties on bars:** `Project`, `Status`
- **Zoom:** Month
- **Use:** spot overlapping delivery dates before committing to a new start date.

## Tasks views

### 6. Task Board — Board

- **Database:** Tasks
- **Layout:** Board
- **Group by:** `Status` (columns in option order: Not started → Next → In progress → Blocked → Done)
- **Filter:** `Project` is not empty
- **Sort within columns:** `Priority` using option order (High → Medium → Low), then `Due date` ascending
- **Card properties:** `Project`, `Priority`, `Due date`, `Owner`
- **Use:** daily task triage. Drag a card between columns as work moves.

### 7. Open Tasks — Table

- **Database:** Tasks
- **Layout:** Table
- **Filter:** `Status` is not `Done`
- **Sort:** `Due date` ascending (empty last), then `Priority` using option order (High → Medium → Low)
- **Visible properties:** `Task`, `Project`, `Status`, `Priority`, `Due date`, `Owner`
- **Use:** a flat list of everything still open, earliest deadline first.

## Invoices views

### 8. Unpaid Invoices — Table

- **Database:** Invoices
- **Layout:** Table
- **Filter:** `Status` is `Sent` OR `Status` is `Overdue`
- **Sort:** `Due date` ascending (oldest first)
- **Visible properties:** `Invoice`, `Client`, `Project`, `Status`, `Issued date`, `Due date`, `Amount`
- **Use:** the follow-up list for money owed. Overdue invoices sit at the top because their due dates are oldest.

### 9. Invoice Board — Board

- **Database:** Invoices
- **Layout:** Board
- **Group by:** `Status` (columns in option order: Draft → Sent → Paid → Overdue)
- **Filter:** none
- **Sort within columns:** `Due date` ascending (empty last)
- **Card properties:** `Client`, `Amount`, `Due date`
- **Use:** see the invoice lifecycle at a glance and move a card to `Paid` when payment lands (then fill in `Paid on`).

### 10. Paid This Year — Table

- **Database:** Invoices
- **Layout:** Table
- **Filter:** `Status` is `Paid` AND `Paid on` is within `This year` (relative date filter)
- **Sort:** `Paid on` descending (newest first)
- **Visible properties:** `Invoice`, `Client`, `Amount`, `Paid on`
- **Use:** a simple record of payments received this calendar year for reconciliation with your accounting system.

## View count and optional add-ons

The specification above is exactly 10 views, matching the Studio package. Two optional views are deliberately left out of scope and can be added as a quoted add-on:

- **Clients — Active Roster (Table):** filter `Status` is `Active`, sorted A → Z, showing `Client`, `Tier`, `Primary contact`, `Email`, `Projects`.
- **Tasks — Due This Week (List):** filter `Status` is not `Done` AND `Due date` is on or before `One week from now`, showing `Task`, `Project`, `Due date`, `Owner`.

## Dashboard layout (linked views on the Studio Hub page)

Add the following linked views to the top-level Studio Hub page (step 8 of `setup-guide.md`):

1. **Active Projects** (linked board from Projects, same filter as view 3)
2. **Open Tasks** (linked table from Tasks, same filter as view 7, limited to 10 rows)
3. **Unpaid Invoices** (linked table from Invoices, same filter as view 8)

Keep the dashboard to three linked views so it stays scannable. The linked views are the same views listed above — linking them onto the Studio Hub page does not count as new views.
