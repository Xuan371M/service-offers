# SOP-03 — Expense Categorization & Receipt Chasing

**Sample · Fictional client (Fern & Ledger Bookkeeping, fictional sample).** All names, tools, dates and figures in this document are fictional sample data created to demonstrate the deliverable. Do not treat them as real client information.

| Field | Value |
| --- | --- |
| SOP ID | SOP-03 |
| Title | Expense Categorization & Receipt Chasing |
| Version | 1.0 |
| Status | Approved |
| Effective date | 2027-01-05 |
| Process owner | Bookkeeper |
| Approver | Priya N., Owner (fictional sample) |
| Last reviewed | 2026-12-31 |
| Next review | 2027-07-05 |
| Related SOPs | SOP-02, SOP-04, SOP-05 |

## 1. Purpose

Code every client expense to the right account and collect supporting receipts on a predictable schedule, so reports are accurate and the client is never asked for the same document twice.

## 2. Scope

- **Applies to:** all bank, credit card and cash expenses recorded for a client during the monthly close cycle.
- **Does not cover:** client payroll taxes, sales tax filings and personal expenses of the business owner (the Owner flags any personal-looking items to the client; they are not coded to business accounts without written confirmation).

## 3. Roles and responsibilities

| Role | Responsible for |
| --- | --- |
| Bookkeeper | Categorizing transactions, maintaining vendor rules, tracking missing receipts, sending receipt requests and reminders |
| Lead Bookkeeper | Reviewing coding on new or unusual vendors and approving reclassifications above the sample threshold of $250 |
| Client Success Coordinator | Escalating unanswered receipt requests at day 10 and confirming the client's preferred contact method |
| Client contact | Sending receipts and answering questions about what a purchase was for |

## 4. Prerequisites and inputs

- [ ] Bank and credit card transactions for the period are imported and matched (see SOP-02).
- [ ] The client's chart of accounts and coding notes are up to date in CloudBooks.
- [ ] Receipt tracker for the period is open with the client's reminder preferences.
- [ ] Client-specific receipt threshold is recorded (sample default: receipts required for every transaction of $75 or more).

## 5. Step-by-step procedure

| # | Step | Who | Where (tool / screen) | Checkpoint or output |
| --- | --- | --- | --- | --- |
| 1 | Open the period's uncategorized transactions list and sort by vendor and amount. | Bookkeeper | CloudBooks → Transactions → Filter: Uncategorized | Transaction count noted at the start of the batch |
| 2 | Apply the chart-of-accounts coding rules and any client-specific notes; create or update a vendor rule for recurring vendors. | Bookkeeper | CloudBooks → Transactions → Category field | Every transaction has a category or is marked Query |
| 3 | Flag transactions that are missing a receipt and add them to the receipt tracker with date, vendor and amount. | Bookkeeper | CloudBooks → Transactions → Receipt status; Receipt tracker | Receipt tracker lists every flagged transaction once |
| 4 | Send the client one consolidated receipt request from template R-01 listing the missing items; never send one email per transaction. | Bookkeeper | InboxDesk → Templates → R-01 | Request logged in the tracker with date sent |
| 5 | Send the first reminder on day 3 and the second reminder on day 7 using templates R-02 and R-03. | Bookkeeper | InboxDesk → Templates → R-02 / R-03 | Reminder dates recorded in the tracker |
| 6 | Escalate items still missing on day 10 to the Client Success Coordinator for a direct call or message. | Bookkeeper | LedgerDesk → Escalations | Escalation logged with owner and date |
| 7 | When a receipt arrives, attach it to the matching transaction, confirm the coding and mark the tracker item Received. | Bookkeeper | CloudBooks → Transaction → Attach receipt | Receipt attached; tracker status Received |
| 8 | For unreceipted transactions at or above the threshold, add a note explaining the follow-up and carry the item to the month-end open items list. | Bookkeeper | CloudBooks → Transaction note; Close checklist | Open item listed with amount and owner |
| 9 | Ask the Lead Bookkeeper to review new vendors and any reclassification above $250. | Lead Bookkeeper | LedgerDesk → Review queue | Review decision recorded |
| 10 | Close the period batch by confirming no uncategorized transactions remain and all tracker items are Received, Written off or Open with an owner. | Bookkeeper | CloudBooks → Transactions; Receipt tracker | Batch status Closed; summary counts recorded |

`[SCREENSHOT: CloudBooks — Transactions list filtered to "Missing receipt" with the Request receipt button and the receipt status column highlighted.]`

`[SCREENSHOT: InboxDesk — Shared label "Receipts pending" showing the R-01 template with the merged list of missing items.]`

`[SCREENSHOT: Receipt tracker — rows showing Requested, Reminder 1, Reminder 2 and Escalated statuses with dates.]`

## 6. Checkpoints and quality standards

- [ ] Zero uncategorized transactions remain when the batch is closed, unless an item is explicitly marked Query with a note.
- [ ] Every transaction at or above the client receipt threshold has a receipt attached or an open item with an owner.
- [ ] Consolidated receipt requests are used; no duplicate requests for the same transaction.
- [ ] Vendor rules are updated for recurring vendors so next month's coding is faster.
- [ ] Reclassifications above $250 have Lead Bookkeeper approval recorded.
- [ ] Receipt tracker status matches the transaction receipt status in CloudBooks.

## 7. Exceptions and escalation

| Situation | Action | Escalate to | Timeframe |
| --- | --- | --- | --- |
| Client does not respond to the day 10 escalation | Note the date and carry items to the month-end open items list; do not delay the close for receipts under the threshold | Lead Bookkeeper | At handoff |
| Transaction looks like a personal expense | Do not code to a business account; ask the client in writing and mark Query until answered | Lead Bookkeeper, then Owner | Same business day |
| Receipt is illegible or does not match the amount | Ask the client once for a clearer copy or an explanation, attach the note and record the response | Client Success Coordinator | Within 3 business days |
| Duplicate vendor rule or conflicting coding notes | Stop and ask the Lead Bookkeeper which rule wins; update both the rule and the coding notes | Lead Bookkeeper | Same business day |

## 8. Related documents and records

- Templates: R-01 receipt request, R-02 first reminder, R-03 second reminder.
- Related SOPs: SOP-02 Monthly Bank & Credit Card Reconciliation; SOP-04 Invoicing & Payment Follow-Up; SOP-05 Month-End Close & Client Handoff.
- Records: receipt tracker, attached receipts, vendor rules and coding notes saved in the client folder.

## 9. Revision history

| Version | Date | Author | Change summary | Approved by |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-31 | Fieldnote SOP Documentation (sample) | Initial version based on the process interview notes dated 2026-12-18 | Priya N., Owner (fictional sample) |
