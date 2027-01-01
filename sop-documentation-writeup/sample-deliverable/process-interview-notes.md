# Process Interview Notes — Sample

**Sample · Fictional client (Fern & Ledger Bookkeeping, fictional sample).** These interview notes are fictional sample data created to demonstrate the deliverable. Names, tools, dates, thresholds and figures are invented for the sample.

| Field | Value |
| --- | --- |
| Client | Fern & Ledger Bookkeeping (fictional sample) |
| Interview date | 2026-12-18 |
| Interviewer | Fieldnote SOP Documentation (sample) |
| Participants | Priya N., Owner (fictional sample); Mateo R., Bookkeeper (fictional sample); Hana K., Client Success Coordinator (fictional sample) |
| Source material | 55-minute video interview plus one 12-minute screen recording of the CloudBooks reconciliation screen and one 8-minute recording of the LedgerDesk onboarding checklist |
| Output | SOP-01 to SOP-05, version 1.0, drafted 2026-12-22 to 2026-12-30, reviewed 2026-12-31 |

## Part 1 — Context

- **Business:** a three-person bookkeeping practice serving small businesses on monthly retainers; fictional location Alder Creek, OR.
- **Team and roles:** Priya N. (Owner), Mateo R. (Bookkeeper), Hana K. (Client Success Coordinator). Each role backs up the others for holiday cover.
- **Tools:** LedgerDesk (practice management, checklists, client timeline), CloudBooks (ledger, banking, invoices, reports), InboxDesk (shared email templates), shared calendar, document store with per-client folders.
- **Where records live:** client folder in the document store, with the working papers and reports kept for seven years under the practice's sample retention policy.
- **Pain points named by the team:** onboarding steps lived in Hana's head; receipt reminders were sent ad hoc; invoice reminders depended on someone noticing an overdue row; month-end packs sometimes went out before reconciliations were signed off.

## Part 2 — Process map agreed in the interview

| SOP | Process | Trigger | Frequency | Owner |
| --- | --- | --- | --- | --- |
| SOP-01 | New Client Onboarding | Signed engagement letter | Per new client | Client Success Coordinator |
| SOP-02 | Monthly Bank & Credit Card Reconciliation | Statements received | Monthly | Lead Bookkeeper |
| SOP-03 | Expense Categorization & Receipt Chasing | After transactions import | Monthly | Bookkeeper |
| SOP-04 | Invoicing & Payment Follow-Up | 1st business day of the month | Monthly | Client Success Coordinator |
| SOP-05 | Month-End Close & Client Handoff | Prerequisite tasks complete | Monthly | Lead Bookkeeper |

## Part 3 — Walkthrough notes by process

### SOP-01 — New Client Onboarding

- **Trigger:** engagement letter signed in LedgerDesk. Hana checks the status reads Signed before creating anything.
- **Steps observed:** confirm engagement tier and fiscal year end → create workspace named `Client name – FY end` → create five folders (Engagement, Access, Statements, Working papers, Reports) → send welcome email W-01 with portal invite → request CloudBooks accountant access and bank/credit card statements → book 30-minute kickoff within 5 business days → Mateo reviews chart of accounts, opening balances and feeds → record five client preference fields → schedule first close → send summary W-02 → Owner sign-off.
- **Checkpoints mentioned:** "We don't create the workspace until the engagement letter is signed." "Trial balance has to tie to the prior-year statements before the first close."
- **Screens worth capturing:** Add client form (legal name, fiscal year end, engagement tier, duplicate-check banner); onboarding checklist tab; CloudBooks Banking screen with feed sync date.
- **Exceptions:** prior-year statements do not tie (stop and escalate to Lead Bookkeeper then Owner same day); no access after 5 business days (reminder W-03, escalate day 10); out-of-scope request during onboarding (route to Owner for quote); client switching bookkeepers (add handover call).

### SOP-02 — Monthly Bank & Credit Card Reconciliation

- **Trigger:** statements arrive; practice target is by the 5th business day of the month.
- **Steps observed:** confirm statements for every account → import/sync full month → match to invoices, bills and receipts → investigate unmatched items older than 30 days → enter statement ending balance and reconcile to 0.00 difference → flag duplicates and transactions above the $500 sample review threshold → save reconciliation report as `YYYY-MM-account-reconciliation.pdf` → post handoff note in LedgerDesk.
- **Checkpoints mentioned:** "The difference has to be 0.00 before it leaves Mateo's desk." "Anything over $500 or a duplicate goes to Priya."
- **Screens worth capturing:** Reconcile screen with difference 0.00; reconciliation tracker with a missing statement highlighted; review queue with a flagged duplicate.
- **Exceptions:** statement missing by day 5 (request email S-01, escalate day 10); feed disconnected (reconnect or manual import); difference unresolved in 30 minutes (stop, document, escalate to Owner same day); client cannot identify a transaction after two questions (mark Query – client, carry to open items).

### SOP-03 — Expense Categorization & Receipt Chasing

- **Trigger:** transactions imported and matched.
- **Steps observed:** open uncategorized list → apply coding rules and vendor rules → flag missing receipts → send one consolidated request R-01 → reminders on day 3 (R-02) and day 7 (R-03) → escalate on day 10 to Hana → attach receipts and confirm coding → note unreceipted items at or above the $75 sample threshold → Lead Bookkeeper reviews new vendors and reclassifications above $250 → close batch.
- **Checkpoints mentioned:** "One email listing everything missing, never one email per transaction." "Nothing uncategorized gets closed out."
- **Screens worth capturing:** Transactions list filtered to Missing receipt; InboxDesk shared label with R-01; receipt tracker with reminder dates.
- **Exceptions:** no response after day 10 (carry to open items); personal-looking expense (do not code, ask in writing, escalate); illegible receipt (ask once within 3 business days); conflicting vendor rules (Lead Bookkeeper decides).

### SOP-04 — Invoicing & Payment Follow-Up

- **Trigger:** 1st business day of the month.
- **Steps observed:** run unbilled scope report → Lead Bookkeeper confirms scope and extras → create invoice in CloudBooks → Owner review → send invoice with template I-01 → log in invoice tracker → reminders day 3 (I-02) and day 10 (I-03) after due date → day 15 call and escalate to Owner → record payment and match to bank → month-end reconcile tracker to ledger and report aged receivables.
- **Terms confirmed:** net 14 sample payment terms; payment instructions come from the engagement letter; no card numbers stored in practice tools.
- **Checkpoints mentioned:** "No invoice goes out without Priya's review." "An invoice is only Paid when it matches the bank feed."
- **Screens worth capturing:** Invoice draft screen with fields highlighted; invoice tracker overdue row; I-02 reminder template.
- **Exceptions:** disputed invoice (pause reminders, Lead Bookkeeper confirms scope); payment plan request (route to Owner, do not agree terms); unmatched payment (hold in unapplied list, ask client within 2 business days); wrong amount (corrected invoice marked Replaces, void original, note in tracker).

### SOP-05 — Month-End Close & Client Handoff

- **Trigger:** prerequisite tasks from SOP-02, SOP-03 and SOP-04 complete.
- **Steps observed:** open close checklist and confirm prerequisites → run P&L, balance sheet and cash flow and compare to prior month → assign owners and due dates to open items → assemble five-section report pack → send M-01 with 15-minute call offer → record client questions and decisions → post approved adjustments and re-run reports → lock period after Lead Bookkeeper sign-off → archive `YYYY-MM` folder → update close tracker and handoff note.
- **Checkpoints mentioned:** "No report pack before every prerequisite is ticked or documented." "Locking the period is the last step, not the first."
- **Screens worth capturing:** Close checklist with period-locked banner; CloudBooks Reports dashboard; monthly archive folder contents.
- **Exceptions:** prerequisite incomplete (do not send pack, log blocker, reset date if needed); tax advice request (route to tax preparer or qualified professional); adjustment after lock (Owner approval only; post in next open period if approved); no client review after 10 business days (one M-02 follow-up, then archive as sent).

## Part 4 — Review and handover decisions

- **Reviewer for all five SOPs:** Priya N., Owner (fictional sample), with Mateo R. checking the technical steps.
- **Approval:** Priya signs off version 1.0 in LedgerDesk; Hana files the approved SOPs in the practice's Standard Operating Procedures folder.
- **Review cadence:** every 6 months (next review 2027-07-05), or sooner when a tool, role, threshold or policy changes.
- **Screenshot capture:** the team will capture the real screens in the placeholders and replace each `[SCREENSHOT: ...]` line before publishing internally; the placeholders remain in this sample because it uses fictional tools.
- **Open questions logged for the client:** confirm whether the $500 review threshold and $75 receipt threshold differ by client tier (answered: same for all monthly clients in the sample); confirm retention period with the client's own policy (answered: practice default 7 years unless the engagement says otherwise).

## Part 5 — Traceability to finished SOPs

| Interview section | SOP file | Status |
| --- | --- | --- |
| Part 3 — SOP-01 | `sop-01-client-onboarding.md` | Drafted from notes; reviewed 2026-12-31 |
| Part 3 — SOP-02 | `sop-02-bank-reconciliation.md` | Drafted from notes; reviewed 2026-12-31 |
| Part 3 — SOP-03 | `sop-03-expense-categorization.md` | Drafted from notes; reviewed 2026-12-31 |
| Part 3 — SOP-04 | `sop-04-invoicing-followup.md` | Drafted from notes; reviewed 2026-12-31 |
| Part 3 — SOP-05 | `sop-05-month-end-close.md` | Drafted from notes; reviewed 2026-12-31 |
