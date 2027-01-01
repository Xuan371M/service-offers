# Macro requirements and input/output specification

**Sample project:** Invoice Export Cleaner (fictional client scenario)
**Macro module:** `invoice-export-cleaner.bas` (VBA module name `InvoiceExportCleaner`)
**Entry points:** `CleanInvoiceExport` (rebuild outputs) and `RunSelfTests` (run and verify)
**Workbook:** `invoice-cleaner-test-workbook.xlsx` (all data fictional)

## 1. Background and goal

The fictional client exports invoice rows from its booking system to an Excel sheet each month. The old `CleanInvoiceExport` macro produced inconsistent client names and statuses, missed duplicate export rows, mishandled dates stored as text, broke when a blank row appeared mid-export, and slowed down on large exports.

**Goal:** one macro, run with a single click, that turns the messy `Raw Export` sheet into a clean, sorted `Clean Ledger` and a monthly `Summary` with run KPIs — without modifying the raw data.

## 2. Requirements

| ID | Requirement | Acceptance |
| --- | --- | --- |
| R1 | Read every data row of `Raw Export` from row 5 to the last used row across columns A–F | All 26 sample rows are read; a blank row in the middle does not stop the loop |
| R2 | Skip rows where every cell is blank | 3 blank rows skipped and counted in `Blank rows skipped` |
| R3 | Skip rows missing a usable Invoice ID, Invoice Date or Client | 2 incomplete rows skipped and counted in `Incomplete rows skipped` |
| R4 | Normalize Invoice ID: trim and upper-case | `" inv-1001 "` and `"INV-1001"` are treated as the same ID |
| R5 | Normalize Client: trim, collapse repeated internal spaces, title-case each word | `"  Alder & Co. "` → `"Alder & Co."`; `"cedar   lane cafe"` → `"Cedar Lane Cafe"` |
| R6 | Normalize Status: trim, lower-case, map to `Paid`, `Unpaid`, `Overdue`; unknown values → `Review` | `"PAID "`, `"paid"`, `"  paid"` all become `Paid` |
| R7 | Parse dates: accept real Excel dates, Excel serial dates (20000–80000), `yyyy-mm-dd` text and `mm/dd/yyyy` text; write real dates | `"11/18/2026"` → 2026-11-18 as a real Excel date; invalid dates skip the row as incomplete |
| R8 | Round Amount to 2 decimals (half-up); keep negative amounts as credits; blank/non-numeric → 0 | `-120` stays `-120.00` and reduces monthly totals |
| R9 | Flag duplicate Invoice IDs: first row in raw order keeps `Flag = OK`; later rows get `Flag = Duplicate` | `INV-1007` rows 12 and 13: row 12 OK, row 13 Duplicate |
| R10 | Sort `Clean Ledger` by Invoice Date ascending, then Invoice ID ascending, then source row | 21 clean rows in date order |
| R11 | Build `Summary` by month (`yyyy-mm`) from non-duplicate ledger rows, with Total row and run KPIs | 3 monthly rows + Total; totals match section 5 |
| R12 | Never modify `Raw Export` | `RunSelfTests` snapshots `Raw Export` before and after and reports 0 changed cells |
| R13 | Run fast on large exports: read the raw range into a Variant array once, process in memory, write the output in one range assignment; no `Select` or `Activate` in the data loop | Code review: `rawData = wsRaw.Range(...).Value`, `outArr` written in one call |
| R14 | No external references, add-ins, network calls, Shell calls or file access | Code review: plain Excel VBA only |
| R15 | Provide a self-test that compares actual output with the Expected sheets and writes PASS/FAIL to `Test Results` | `RunSelfTests` writes 6 checks |

## 3. Input specification — `Raw Export`

- **Location:** worksheet `Raw Export` in `invoice-cleaner-test-workbook.xlsx`.
- **Header row:** row 4. **Data:** rows 5 to the last used row across columns A–F (26 sample rows, rows 5–30).
- **Columns:**

| Col | Header | Type in the sample | Notes |
| --- | --- | --- | --- |
| A | Invoice ID | Text | May have leading/trailing spaces; may be blank on an incomplete row |
| B | Invoice Date | Real Excel date, or text | Two sample rows use `mm/dd/yyyy` text; one incomplete row has a blank date |
| C | Client | Text | May have leading/trailing or repeated spaces and mixed case |
| D | Status | Text | Values appear as `paid`, `PAID `, `Unpaid`, `unpaid `, `Overdue`, `overdue ` |
| E | Amount | Number | Positive invoices; negative rows are credits/refunds; blank on blank rows |
| F | Notes | Text | Free text; not used by the macro |

- **Do not edit** `Raw Export`. The macro reads it and never writes to it.

## 4. Output specification — `Clean Ledger`

- **Location:** worksheet `Clean Ledger` (created by the macro if missing; cleared and rebuilt on each run).
- **Layout:** title row 1, note row 2, header row 4, data from row 5.
- **Columns:**

| Col | Header | Rule |
| --- | --- | --- |
| A | Invoice ID | Trimmed and upper-cased |
| B | Invoice Date | Real Excel date (`yyyy-mm-dd` format) |
| C | Client | Trimmed, spaces collapsed, title-cased |
| D | Status | `Paid`, `Unpaid`, `Overdue` or `Review` |
| E | Amount | Number rounded half-up to 2 decimals; negatives kept |
| F | Flag | `OK` for the first occurrence of an Invoice ID, `Duplicate` for later occurrences (highlighted amber) |
| G | Source Row | Original row number in `Raw Export` |

- **Sort order:** Invoice Date ascending, then Invoice ID ascending, then Source Row ascending.
- **Sample result:** 21 rows (rows 5–25): 20 unique invoices + 1 `Duplicate` row.

## 5. Output specification — `Summary`

- **Location:** worksheet `Summary` (created by the macro if missing; cleared and rebuilt on each run).
- **Monthly table:** header row 4 with columns `Month`, `Invoices`, `Total Invoiced`, `Total Paid`, `Total Unpaid`, `Total Overdue`, `Outstanding`; one row per month in ascending order; a `Total` row after the last month.
- **Rules:** duplicate-flagged ledger rows are excluded. `Outstanding = Total Unpaid + Total Overdue`. Negative credit amounts are included in `Total Invoiced` and in the totals for their status.
- **Run summary block** (below the table, separated by a blank row): a `Run summary` header and nine label/value rows in columns A and B:

| KPI | Sample value |
| --- | ---: |
| Raw rows read | 26 |
| Blank rows skipped | 3 |
| Incomplete rows skipped | 2 |
| Clean rows written | 21 |
| Duplicates flagged | 1 |
| Months covered | 3 |
| Total invoiced | $16,282.25 |
| Total paid | $8,756.25 |
| Total outstanding | $7,526.00 |

**Sample monthly table:**

| Month | Invoices | Total Invoiced | Total Paid | Total Unpaid | Total Overdue | Outstanding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-10 | 3 | $2,510.50 | $2,090.50 | $420.00 | $0.00 | $420.00 |
| 2026-11 | 7 | $6,046.00 | $2,775.75 | $190.25 | $3,080.00 | $3,270.25 |
| 2026-12 | 10 | $7,725.75 | $3,890.00 | $1,375.50 | $2,460.25 | $3,835.75 |
| Total | 20 | $16,282.25 | $8,756.25 | $1,985.75 | $5,540.25 | $7,526.00 |

## 6. Worked before/after cases

The `Before vs After` sheet in the workbook documents ten cases: client spacing, client casing, status casing/spaces, text dates, blank rows, duplicate invoice, incomplete row, credit/refund, monthly summary totals and speed. Each row lists the raw input, the old macro behavior, the rebuilt macro behavior and the rule applied.

## 7. Error handling and edge cases

- Missing required sheet (`Raw Export`, `Clean Ledger`, `Summary`, `Expected Ledger`, `Expected Summary`, `Test Results`) → clear error message naming the missing sheet.
- `Raw Export` with no rows below the header → message and no output written.
- No clean rows → `Clean Ledger` is rebuilt with headers only and the `Summary` shows a Total row of zeros plus KPIs.
- A 100% or zero fee-style edge does not apply here; the relevant edges are blank rows, missing IDs/dates/clients, text dates, duplicate IDs, negative amounts and unknown statuses (`Review`).
- On any runtime error, the macro restores `ScreenUpdating`, `EnableEvents` and `Calculation` before showing the error message.

## 8. Compatibility and constraints

- Desktop Microsoft Excel for Windows or macOS. Not compatible with Excel for the web, Google Sheets, Apple Numbers or LibreOffice Basic without porting.
- No macros in the deliverable workbook until the client imports the `.bas` module (the workbook is `.xlsx`, not `.xlsm`); the client saves a copy as `.xlsm` to keep the macro.
- Workbook locale: dates are written as real Excel date values, not locale-dependent text.

## 9. Acceptance criteria (checked by `RunSelfTests` and `reference-check.mjs`)

1. `Clean Ledger` row count equals `Expected Ledger` row count (21).
2. Every cell in `Clean Ledger` from header row 4 through the last row matches `Expected Ledger` (dates compared as real dates, amounts within $0.005).
3. Every date in `Clean Ledger` column B is a real Excel date matching `Expected Ledger`.
4. `Summary` monthly table rows and Total row match `Expected Summary`.
5. `Summary` Run summary KPIs match `Expected Summary`.
6. `Raw Export` is unchanged after the run.
