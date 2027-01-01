# SOP-02 — Monthly Bank & Credit Card Reconciliation

**Sample · Fictional client (Fern & Ledger Bookkeeping, fictional sample).** All names, tools, dates and figures in this document are fictional sample data created to demonstrate the deliverable. Do not treat them as real client information.

| Field | Value |
| --- | --- |
| SOP ID | SOP-02 |
| Title | Monthly Bank & Credit Card Reconciliation |
| Version | 1.0 |
| Status | Approved |
| Effective date | 2027-01-05 |
| Process owner | Lead Bookkeeper |
| Approver | Priya N., Owner (fictional sample) |
| Last reviewed | 2026-12-31 |
| Next review | 2027-07-05 |
| Related SOPs | SOP-03, SOP-05 |

## 1. Purpose

Reconcile every client bank and credit card account to the monthly statement so the ledger is complete and accurate before expense review and month-end close.

## 2. Scope

- **Applies to:** all monthly bookkeeping clients with connected bank or credit card accounts, including accounts with no activity in the month.
- **Does not cover:** loan and mortgage amortization schedules (tracked in a separate worksheet), payroll reconciliation (handled by the client's payroll provider), and cleanup of prior-period errors older than the current fiscal year (quoted separately).

## 3. Roles and responsibilities

| Role | Responsible for |
| --- | --- |
| Lead Bookkeeper | Running the reconciliation, clearing matches, investigating differences and signing off the reconciliation report |
| Bookkeeper | Importing statements, matching transactions, chasing missing statements and recording notes |
| Client contact | Providing statements when a feed is missing and answering questions about unidentified transactions |
| Owner | Reviewing flagged transactions above the $500 sample threshold and unusual adjustments |

## 4. Prerequisites and inputs

- [ ] Bank and credit card statements for the month are saved in the client's Statements folder.
- [ ] Bank feeds are connected and synced through the end of the month in CloudBooks.
- [ ] Prior-month reconciliation report is available for opening balance comparison.
- [ ] Client-specific review threshold is recorded in the client profile (sample default: $500).

## 5. Step-by-step procedure

| # | Step | Who | Where (tool / screen) | Checkpoint or output |
| --- | --- | --- | --- | --- |
| 1 | Confirm each account has a statement for the month in the Statements folder; log any missing statement in the reconciliation tracker. | Bookkeeper | Document store → Statements; Reconciliation tracker | Statement checklist shows every account as Received or Missing |
| 2 | Import or sync transactions for the full month and confirm the first and last transaction dates cover the statement period. | Bookkeeper | CloudBooks → Banking → Accounts | Feed date range matches the statement period |
| 3 | Match transactions to invoices, bills and receipts; clear matched items. | Bookkeeper | CloudBooks → Banking → Reconcile | Match status updated; unmatched items listed |
| 4 | Investigate unmatched items older than 30 days and write a note beside each one describing what is missing. | Bookkeeper | CloudBooks → Banking → Reconcile; reconciliation notes | Every unmatched item has a note and an owner |
| 5 | Enter the statement ending balance and reconcile each account; the difference must show 0.00. | Lead Bookkeeper | CloudBooks → Banking → Reconcile | Difference field shows 0.00 for every account |
| 6 | Flag duplicate transactions and any single transaction above the review threshold to the Owner with a one-line question. | Lead Bookkeeper | LedgerDesk → Review queue | Flags answered or escalated before sign-off |
| 7 | Save the reconciliation report for each account to the client's Working papers folder using the naming rule `YYYY-MM-account-reconciliation.pdf`. | Bookkeeper | CloudBooks → Reports → Reconciliation | One report per account saved with the correct month and account name |
| 8 | Post a handoff note in LedgerDesk with completion status, number of unmatched items and any open questions. | Lead Bookkeeper | LedgerDesk → Client timeline → Handoff note | Note posted; open items carried to SOP-05 close checklist |

`[SCREENSHOT: CloudBooks — Banking > Reconcile screen with the statement ending balance, cleared balance and a difference of 0.00 highlighted.]`

`[SCREENSHOT: Reconciliation tracker — row showing Account, Statement received date, Difference and Status columns, with one Missing row highlighted in amber.]`

`[SCREENSHOT: LedgerDesk — Review queue showing a flagged duplicate transaction above the $500 threshold with the Approve and Ask client buttons visible.]`

## 6. Checkpoints and quality standards

- [ ] Every account in the client profile has a statement marked Received or a documented reason it is not available.
- [ ] Feed date range covers the full statement period.
- [ ] Every account reconciles with a 0.00 difference, or the difference is documented and escalated to the Owner.
- [ ] Unmatched items older than 30 days each have a written note and an owner.
- [ ] Transactions above the client review threshold are flagged and answered before sign-off.
- [ ] Reconciliation reports are saved with the standard file name and the month.

## 7. Exceptions and escalation

| Situation | Action | Escalate to | Timeframe |
| --- | --- | --- | --- |
| Statement has not arrived by the 5th business day of the month | Send statement request email S-01 and note the date; continue with accounts that are ready | Client Success Coordinator | Day 5 request; day 10 escalation to Owner |
| Bank feed is disconnected or missing transactions | Reconnect the feed; if it still fails, import the statement file and note the manual import in the tracker | Lead Bookkeeper | Same business day |
| Reconciliation difference cannot be resolved within 30 minutes | Stop, document the steps tried and the difference amount, and escalate | Owner | Same business day |
| Client cannot identify a transaction after two questions | Mark the item "Query – client" in the tracker and carry it to the month-end open items list | Lead Bookkeeper | At handoff |

## 8. Related documents and records

- Templates: S-01 statement request email.
- Related SOPs: SOP-03 Expense Categorization & Receipt Chasing; SOP-05 Month-End Close & Client Handoff.
- Records: monthly reconciliation reports, reconciliation tracker and handoff notes saved in the client folder for 7 years (sample retention policy; confirm the client's own retention requirements).

## 9. Revision history

| Version | Date | Author | Change summary | Approved by |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-31 | Fieldnote SOP Documentation (sample) | Initial version based on the process interview notes dated 2026-12-18 | Priya N., Owner (fictional sample) |
