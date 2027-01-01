# Handoff notes and limitations

**Sample project:** Invoice Export Cleaner (fictional client scenario)
**Delivered:** `invoice-export-cleaner.bas`, `invoice-cleaner-test-workbook.xlsx`, `requirements-and-io-spec.md`, `security-and-macro-enable.md`, `build_test_workbook.mjs`, `reference-check.mjs`, `README.md`
**Prepared:** 2026-12-31

## What was delivered

1. **Requirements and input/output spec** (`requirements-and-io-spec.md`) — 15 requirements, the `Raw Export` input columns, the `Clean Ledger` and `Summary` output layouts, cleaning rules, edge cases, acceptance criteria and compatibility notes.
2. **Commented VBA module** (`invoice-export-cleaner.bas`) — `Option Explicit`; entry points `CleanInvoiceExport` and `RunSelfTests`; helpers for trimming, title-casing, status mapping, date parsing, half-up money rounding, insertion sort, output writing, formatting and cell comparison. No Select/Activate in the data loop, no external references, network, Shell or file access.
3. **Test workbook** (`invoice-cleaner-test-workbook.xlsx`) — 8 sheets: `Read Me`, `Raw Export` (26 messy fictional rows), `Clean Ledger` (21-row sample output), `Expected Ledger` (untouched reference), `Summary` (3 months + Total + 9 KPIs), `Expected Summary` (untouched reference), `Before vs After` (10 worked cases), `Test Results` (6 planned self-test checks).
4. **Security and macro-enable instructions** (`security-and-macro-enable.md`) — what the macro does and does not do, how to unblock and enable macros for one workbook on Windows and macOS, how to import the module, and what to do when IT policy blocks VBA.
5. **Reproducible build and independent check** (`build_test_workbook.mjs`, `reference-check.mjs`) — the workbook can be rebuilt from the fictional rows and the documented rules, and the rules are independently re-implemented and compared against the workbook's output sheets.
6. **This handoff note** — how to run and reset the sample, limitations, and the verification record.

## How to run and reset the sample

1. Open `invoice-cleaner-test-workbook.xlsx` in desktop Microsoft Excel and enable macros for this file only.
2. Import `invoice-export-cleaner.bas` (VBA editor → File → Import File…).
3. Run `CleanInvoiceExport` (Alt+F8 / Option+F8) to rebuild `Clean Ledger` and `Summary` from `Raw Export`.
4. Run `RunSelfTests` to compare the rebuilt sheets with `Expected Ledger` and `Expected Summary` and write PASS/FAIL lines to `Test Results`. Expected result: **6 checks PASSED**.
5. **To reset:** close without saving and reopen the original workbook, or copy the values from `Expected Ledger` and `Expected Summary` back over `Clean Ledger` and `Summary`. `Raw Export` is never modified by the macro, so it always stays ready for another run.
6. Save a copy as `.xlsm` if you want to keep the imported module in the workbook.

## Verification record (run 2026-12-31)

| Check | Command | Result |
| --- | --- | --- |
| Rebuild sample workbook | `EXCELJS_PATH=… node build_test_workbook.mjs` | Wrote `invoice-cleaner-test-workbook.xlsx` (22,072 bytes); ledger rows 21; blank skipped 3; incomplete skipped 2; duplicates 1; summary totals: 20 invoices, $16,282.25 invoiced, $8,756.25 paid, $1,985.75 unpaid, $5,540.25 overdue, $7,526.00 outstanding |
| Independent reference check | `EXCELJS_PATH=… node reference-check.mjs` | **26/26 checks passed** — 21 clean rows and hand-checked totals reproduced from `Raw Export`; `Clean Ledger` and `Expected Ledger` match the reference; `Summary` and `Expected Summary` match the reference table and KPIs; 10 before/after cases; 6 planned self-test checks; no placeholder cells; VBA module has `Option Explicit`, both entry points, balanced Sub/Function/If/For/With/Select/Do blocks (8 Subs, 21 Functions, 38 block Ifs, 26 Fors, 8 Withs, 2 Selects, 2 Dos), 94 comment lines, no Select/Shell/network/file-access calls |
| Workbook print render | `soffice --headless --convert-to pdf invoice-cleaner-test-workbook.xlsx` | 10 pages; `Clean Ledger`, `Summary` and `Before vs After` visually inspected for layout, highlighting and clipped text |
| Macro execution in Excel | Not run in this build environment | No Microsoft Excel on the Linux build machine; see "Limitations" below |

## Limitations

- **Desktop Excel only.** The macro uses the standard Excel VBA object model and requires desktop Microsoft Excel for Windows or macOS. It does not run in Excel for the web, Google Sheets, Apple Numbers or LibreOffice Basic without changes. Excel for the web can display the workbook but cannot run the VBA.
- **VBA was not executed in this build environment.** The sample was assembled on Linux without Microsoft Excel, so the `.bas` module could not be run here. Its rules were verified through the reference implementation and hand-checked totals, and `RunSelfTests` inside the workbook performs the cell-by-cell verification in Excel. **Before delivering to a real client, run `RunSelfTests` in desktop Excel and attach the Test Results sheet or a screenshot to the handoff.**
- **Date formats.** Dates are accepted as real Excel dates, Excel serial numbers 20000–80000, `yyyy-mm-dd` text or `mm/dd/yyyy` text. Other formats (for example `dd/mm/yyyy` or month names) are skipped as incomplete and counted in `Incomplete rows skipped`; extend `TryParseInvoiceDate` if the client's exports use another format.
- **Duplicate rule.** Duplicate detection is by normalized Invoice ID only and keeps the first row in raw order. If a client needs duplicate detection on ID + date + amount, or needs the last row to win, that is a small change to the rule.
- **Amounts.** Non-numeric amounts become 0; amounts are rounded half-up to two decimals. Currencies are not converted or labeled — the workbook shows one currency per file.
- **No undo.** Excel's undo history does not cover macro changes. Keep a backup before running on real data. The macro never edits `Raw Export`.
- **No automatic events.** The module has no `Workbook_Open` or `Auto_Open` procedure; nothing runs until the user picks a macro from the list.
- **Scale.** The sample uses in-memory arrays and an insertion sort, which is fast for hundreds to a few thousand rows. For very large exports (tens of thousands of rows) the sort should be replaced with a faster sort; that is quoted as part of the scope if needed.
- **Not professional advice.** The macro cleans and summarizes data the client supplies. It does not audit accounting accuracy, tax treatment, invoicing law or compliance; the client remains responsible for checking the output against their source system.

## Support and changes

- The fixed-fee scope includes one macro, the test workbook and one or two revision rounds as stated in the proposal.
- Report a problem with: the workbook, the macro name you ran, the exact error message or wrong cell, and a copy of the input rows (with real customer data removed or replaced by sample data).
- Out-of-scope changes (extra macros, new source formats, Power Query, dashboards, multi-file processing) are quoted separately before work begins.
