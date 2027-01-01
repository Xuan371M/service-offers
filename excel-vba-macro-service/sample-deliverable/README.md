# Sample deliverable — Invoice Export Cleaner (fictional client scenario)

This folder is the worked proof for the **Excel VBA Macro Fix or Build (One Macro)** service offer. It is a complete, self-contained sample of what a client receives: a requirements and input/output spec, a commented VBA module, a test workbook with before/after cases, security and macro-enable instructions, and handoff notes.

> **All names, invoices, dates and amounts are fictional sample data.** The "client" is an invented small design studio and the invoice export is synthetic. Nothing here is a real client, real business data or a real testimonial.

## The fictional scenario

The invented client exports invoices from a booking system to Excel each month. Its old macro, `CleanInvoiceExport`, broke on blank rows, left client names and statuses inconsistent, missed duplicate export rows, treated some dates as text, and ran slowly on large exports. The rebuilt macro in `invoice-export-cleaner.bas` implements the same one-macro scope promised in `../offer.md`:

- **Input:** the `Raw Export` sheet — 26 fictional invoice rows with blank rows, inconsistent spacing and casing in client names and statuses, two dates stored as text (`mm/dd/yyyy`), one duplicated invoice and two incomplete rows.
- **Output:** a sorted `Clean Ledger` (21 rows: 20 unique invoices plus 1 flagged duplicate) and a monthly `Summary` (3 months plus a Total row) with a Run summary block of KPIs.
- **Self-test:** `RunSelfTests` runs the macro, compares `Clean Ledger` with `Expected Ledger` and `Summary` with `Expected Summary`, proves `Raw Export` was not changed, and writes one PASS/FAIL line per check to `Test Results`.

## File map

| File | What it is |
| --- | --- |
| `requirements-and-io-spec.md` | Macro requirements (R1–R10), input spec for `Raw Export`, output spec for `Clean Ledger` and `Summary`, cleaning rules, acceptance criteria and limitations |
| `invoice-export-cleaner.bas` | Complete, commented Excel VBA module (`Option Explicit`): `CleanInvoiceExport`, `RunSelfTests` and helpers; no Select/Activate in the data loop, no external references, network or file access |
| `invoice-cleaner-test-workbook.xlsx` | 8-sheet test workbook: `Read Me`, `Raw Export`, `Clean Ledger`, `Expected Ledger`, `Summary`, `Expected Summary`, `Before vs After`, `Test Results` |
| `build_test_workbook.mjs` | Deterministic Node + exceljs script that rebuilds the test workbook from the fictional raw rows and the documented rules |
| `reference-check.mjs` | Independent verifier: re-implements the rules, reads `Raw Export` from the workbook, compares against `Clean Ledger`, `Expected Ledger`, `Summary` and `Expected Summary`, checks the before/after table and statically lints the VBA module |
| `security-and-macro-enable.md` | Security notes and step-by-step macro-enable instructions for Excel for Windows and macOS |
| `handoff-notes.md` | What is delivered, how to run and reset the sample, known limitations and the honest verification note |

## Sample result (hand-checked and reference-verified)

| Month | Invoices | Total Invoiced | Total Paid | Total Unpaid | Total Overdue | Outstanding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-10 | 3 | $2,510.50 | $2,090.50 | $420.00 | $0.00 | $420.00 |
| 2026-11 | 7 | $6,046.00 | $2,775.75 | $190.25 | $3,080.00 | $3,270.25 |
| 2026-12 | 10 | $7,725.75 | $3,890.00 | $1,375.50 | $2,460.25 | $3,835.75 |
| **Total** | **20** | **$16,282.25** | **$8,756.25** | **$1,985.75** | **$5,540.25** | **$7,526.00** |

Run summary KPIs: raw rows read 26 · blank rows skipped 3 · incomplete rows skipped 2 · clean rows written 21 · duplicates flagged 1 · months covered 3 · total invoiced $16,282.25 · total paid $8,756.25 · total outstanding $7,526.00.

The `Clean Ledger` has 21 rows: 20 unique invoices plus the second `INV-1007` row flagged `Duplicate` (kept for review, excluded from the Summary).

## Build and verify

```bash
# from sample-deliverable/
npm install exceljs        # or set EXCELJS_PATH=/path/to/node_modules
node build_test_workbook.mjs
node reference-check.mjs
```

**Verification results (run 2026-12-31):**

- `node build_test_workbook.mjs` → wrote `invoice-cleaner-test-workbook.xlsx`; ledger rows 21, blank skipped 3, incomplete skipped 2, duplicates 1; summary totals as in the table above.
- `node reference-check.mjs` → **26/26 checks passed**, including: reference rules produce 21 clean rows; reference summary totals match the hand-checked values; `Expected Ledger` and `Clean Ledger` match the reference; `Expected Summary` and `Summary` match the reference table and KPIs; 10 before/after cases; 6 planned self-test checks; no placeholder cells; VBA module has `Option Explicit`, exposes both entry points, has balanced Sub/Function/If/For/With/Select/Do blocks, 94 comment lines, and contains no Select, Shell, network or file-access calls.
- `soffice --headless --convert-to pdf` on the workbook → 10 printed pages; `Clean Ledger`, `Summary` and `Before vs After` visually inspected for layout and clipped text.

## Honest verification note

The VBA module is written for **desktop Microsoft Excel** (Windows or macOS) and uses standard Excel object-model calls only. This sample was assembled in a Linux environment without Microsoft Excel, so the VBA macro itself was **not executed here**. Instead:

1. The documented rules are implemented in `build_test_workbook.mjs` and independently in `reference-check.mjs`; both agree with the hand-computed totals in the table above.
2. `RunSelfTests` inside the workbook runs the real macro in Excel and compares its output cell-by-cell with the `Expected Ledger` and `Expected Summary` sheets, then writes PASS/FAIL to `Test Results`.
3. The VBA module is statically checked for structure and safety (balanced blocks, no Select/Shell/network/file access, explicit declarations).

Before delivering a real client macro, the sender runs `RunSelfTests` (or the client's own acceptance cases) in desktop Excel and records the result in the handoff notes.
