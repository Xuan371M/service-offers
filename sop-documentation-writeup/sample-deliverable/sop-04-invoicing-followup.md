# SOP-04 — Invoicing & Payment Follow-Up

**Sample · Fictional client (Fern & Ledger Bookkeeping, fictional sample).** All names, tools, dates and figures in this document are fictional sample data created to demonstrate the deliverable. Do not treat them as real client information.

| Field | Value |
| --- | --- |
| SOP ID | SOP-04 |
| Title | Invoicing & Payment Follow-Up |
| Version | 1.0 |
| Status | Approved |
| Effective date | 2027-01-05 |
| Process owner | Client Success Coordinator |
| Approver | Priya N., Owner (fictional sample) |
| Last reviewed | 2026-12-31 |
| Next review | 2027-07-05 |
| Related SOPs | SOP-02, SOP-05 |

## 1. Purpose

Issue client invoices on a fixed monthly schedule and follow up on unpaid invoices with calm, consistent reminders, so cash collection does not depend on anyone remembering to check a spreadsheet.

## 2. Scope

- **Applies to:** recurring monthly bookkeeping fees and approved fixed-fee projects invoiced by Fern & Ledger Bookkeeping (fictional sample).
- **Does not cover:** hourly overage billing (requires a written estimate from the Owner first), collection agency activity or legal action (Owner decision only), and the client's own customer invoicing.

## 3. Roles and responsibilities

| Role | Responsible for |
| --- | --- |
| Client Success Coordinator | Drafting invoices, logging invoice dates, sending invoices and reminders, tracking payments and updating the invoice tracker |
| Lead Bookkeeper | Confirming the month's billable scope and any approved extras before invoices are sent |
| Owner | Reviewing invoices before sending, approving write-offs or payment plans, and handling day-15 escalations |
| Client contact | Receiving invoices and remitting payment by the due date or flagging a dispute promptly |

## 4. Prerequisites and inputs

- [ ] Signed engagement letter with the monthly fee, invoice date and payment terms (sample default: net 14).
- [ ] Approved extras or scope changes for the month recorded in the client profile.
- [ ] Client billing contact and invoice delivery email confirmed.
- [ ] The client's payment link or bank transfer details confirmed in the engagement letter; never store card numbers in the practice tools.

## 5. Step-by-step procedure

| # | Step | Who | Where (tool / screen) | Checkpoint or output |
| --- | --- | --- | --- | --- |
| 1 | On the 1st business day of the month, run the unbilled scope report and list the recurring fee plus any approved extras. | Client Success Coordinator | LedgerDesk → Billing → Unbilled scope | Draft list matches the engagement tier and approved extras |
| 2 | Confirm with the Lead Bookkeeper that the month's work is complete enough to bill and that extras are approved in writing. | Lead Bookkeeper | LedgerDesk → Client timeline | Confirmation note added to the invoice record |
| 3 | Create the invoice in CloudBooks using the client's standard invoice template, fee description and due date. | Client Success Coordinator | CloudBooks → Invoices → New invoice | Invoice amount and due date match the engagement terms |
| 4 | Send the draft to the Owner for review using the invoice review note. | Client Success Coordinator | LedgerDesk → Review queue | Owner approval recorded before sending |
| 5 | Send the approved invoice by email from template I-01 with the payment instructions from the engagement letter. | Client Success Coordinator | InboxDesk → Templates → I-01; CloudBooks → Send invoice | Invoice sent; date sent logged in the invoice tracker |
| 6 | Record the invoice date, due date, amount and status Open in the invoice tracker. | Client Success Coordinator | Invoice tracker | Tracker row matches the sent invoice |
| 7 | On day 3 after the due date, send reminder I-02; on day 10, send reminder I-03. | Client Success Coordinator | InboxDesk → Templates → I-02 / I-03 | Reminder dates recorded in the tracker |
| 8 | On day 15 after the due date, call the client's billing contact, log the outcome and escalate to the Owner. | Client Success Coordinator | Phone; LedgerDesk → Escalations | Call logged with date, contact and next step |
| 9 | When payment arrives, mark the invoice Paid, record the payment date and match it to the bank transaction. | Client Success Coordinator | CloudBooks → Invoices; Banking | Invoice status Paid; bank match confirmed |
| 10 | At month-end, reconcile the invoice tracker to the accounting ledger and report aged receivables to the Owner. | Client Success Coordinator | Invoice tracker; CloudBooks → Reports → Aged receivables | Aged receivables report matches tracker; any difference explained |

`[SCREENSHOT: CloudBooks — Invoice draft screen with Client, Service period, Amount and Due date fields highlighted and the standard invoice template selected.]`

`[SCREENSHOT: Invoice tracker — row showing status "Overdue", days past due, next reminder date and last contact note.]`

`[SCREENSHOT: InboxDesk — Template I-02 first reminder email with the payment link placeholder and the opt-out-friendly closing line visible.]`

## 6. Checkpoints and quality standards

- [ ] Invoice amount, service period and due date match the engagement letter and approved extras.
- [ ] Owner or delegated reviewer approval is recorded before any invoice is sent.
- [ ] Every sent invoice has a matching row in the invoice tracker with invoice date, due date and status.
- [ ] Reminders are sent only on the scheduled days and never more than once per schedule step.
- [ ] Payments are matched to the bank feed before an invoice is marked Paid.
- [ ] Month-end aged receivables report reconciles to the invoice tracker, with differences explained.

## 7. Exceptions and escalation

| Situation | Action | Escalate to | Timeframe |
| --- | --- | --- | --- |
| Client disputes an invoice or part of an invoice | Pause reminders, log the dispute details and ask the Lead Bookkeeper to confirm the billable scope | Lead Bookkeeper, then Owner | Same business day |
| Client requests a payment plan or extension | Do not agree terms; record the request and route it to the Owner | Owner | Same business day |
| Payment is received but does not match an invoice | Hold the payment in the unapplied list and ask the client which invoice it covers | Client Success Coordinator | Within 2 business days |
| Invoice was sent with the wrong amount | Send a corrected invoice marked "Replaces invoice #", void the original in CloudBooks and note the change in the tracker | Owner | Same business day |

## 8. Related documents and records

- Templates: I-01 invoice email, I-02 first reminder, I-03 second reminder.
- Related SOPs: SOP-02 Monthly Bank & Credit Card Reconciliation; SOP-05 Month-End Close & Client Handoff.
- Records: sent invoices, invoice tracker, reminder log and aged receivables reports saved in the client folder for 7 years (sample retention policy).

## 9. Revision history

| Version | Date | Author | Change summary | Approved by |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-31 | Fieldnote SOP Documentation (sample) | Initial version based on the process interview notes dated 2026-12-18 | Priya N., Owner (fictional sample) |
