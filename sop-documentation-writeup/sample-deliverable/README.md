# Sample Deliverable — 5 SOPs for a Fictional Bookkeeping Studio

**Sample · Fictional client (Fern & Ledger Bookkeeping, fictional sample).** This folder is a real, worked sample of the SOP Documentation & Process Write-Up service. The client, team names, tools, dates, thresholds and figures are fictional sample data created to demonstrate the deliverable. No real client, testimonial, case study or result is represented.

## What the sample demonstrates

| File | What it shows |
| --- | --- |
| `process-interview-guide.md` | The reusable interview and notes structure: interview flow, question bank, notes capture template and how to turn notes into SOPs |
| `process-interview-notes.md` | The completed fictional interview notes (55-minute interview plus two screen-recording transcripts) with traceability from each process to its finished SOP |
| `sop-template.md` | The reusable SOP template with header block, roles and responsibilities, step table with checkpoints, screenshot-as-text placeholder convention, exceptions and escalation, and revision history |
| `sop-01-client-onboarding.md` | Completed SOP: New Client Onboarding — 11 steps, 3 screenshot-as-text placeholders, 7 checkpoints, 4 exception rows |
| `sop-02-bank-reconciliation.md` | Completed SOP: Monthly Bank & Credit Card Reconciliation — 8 steps, 3 screenshot-as-text placeholders, 6 checkpoints, 4 exception rows |
| `sop-03-expense-categorization.md` | Completed SOP: Expense Categorization & Receipt Chasing — 10 steps, 3 screenshot-as-text placeholders, 6 checkpoints, 4 exception rows |
| `sop-04-invoicing-followup.md` | Completed SOP: Invoicing & Payment Follow-Up — 10 steps, 3 screenshot-as-text placeholders, 6 checkpoints, 4 exception rows |
| `sop-05-month-end-close.md` | Completed SOP: Month-End Close & Client Handoff — 10 steps, 3 screenshot-as-text placeholders, 7 checkpoints, 4 exception rows |
| `review-checklist.md` | The completed 15-point review checklist for all five SOPs, review notes and open questions, plus a blank reusable checklist |
| `version-table.md` | The document-control table (SOP ID, file, version, status, owner, approver, review dates) and change log, plus a blank table for client projects |
| `handoff-maintenance-guide.md` | How to hand over the SOPs, where files live, how to update and version them, review cadence, triggers, training tips and responsibilities |
| `verify_sample.mjs` | Automated verifier for this sample (file presence, SOP structure, steps, screenshot placeholders, checkpoints, exceptions, version table, fictional labels, forbidden markers) |

## Screenshot-as-text placeholder convention

Each SOP includes screen moments where a real screenshot or short screen recording would help a new hire. In this sample the tools are fictional, so the placeholder stays as text in a consistent format:

```
[SCREENSHOT: <screen name> — <what the image should show and which fields or buttons to highlight>]
```

When the service is delivered to a real client, the client's team captures the real screen and replaces the placeholder line with the image and a one-line caption that matches the step number. The placeholder format is documented in `sop-template.md` and `process-interview-guide.md`.

## How the sample was built from the interview notes

1. The interview notes captured the five processes, their order, owners, tools, checkpoints, exceptions and screens worth capturing.
2. Each process became one SOP in the standard template: header block first, then purpose, scope, roles, prerequisites, numbered steps with owners and checkpoints, checkpoints list, exceptions table, related documents and revision history.
3. Screens named in the notes became `[SCREENSHOT: ...]` placeholders in the step where they occur.
4. Thresholds and rules that the client stated (sample review threshold $500, receipt threshold $75, reclassification limit $250, net 14 payment terms, 5-business-day statement target) were written into the SOPs exactly as confirmed in the interview; nothing was invented.
5. The review checklist was completed against all five drafts, the version table was populated, and the handoff and maintenance guide was written.
6. `verify_sample.mjs` was run to check the sample before handover.

## Verify the sample

From this folder (`sample-deliverable/`):

```bash
node verify_sample.mjs
```

The verifier checks that all files exist, each of the five SOPs has the required header fields and nine sections, at least 8 sequential steps with checkpoints, at least one well-formed `[SCREENSHOT: ...]` placeholder, 4+ checkpoints and 3+ exception rows, the revision history and version table agree, the fictional sample label is present, no forbidden placeholder markers or unresolved template tokens remain, and the review checklist includes the completed checks and the blank reusable checklist. It exits non-zero on any failure.

## Reusing this sample as a portfolio piece

- Keep the **Sample · Fictional client** label on every file when showing it publicly.
- Use `sop-01-client-onboarding.md` and `sop-02-bank-reconciliation.md` as the quickest examples of the format in proposals.
- When a real client project is delivered, ask for written permission before replacing this fictional sample in the portfolio.
- To prepare a proposal for a prospect, duplicate the sample folder, replace the fictional client details, tools and thresholds with the prospect's intake answers, and run `node verify_sample.mjs` again after updating its expectations.
