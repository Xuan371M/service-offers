# Sample Deliverable — Data Room Document Indexing & Renaming

**SAMPLE DATA — FICTIONAL CLIENT.** "Cedarline Analytics Inc." is an invented B2B analytics company preparing a fictional Series A data room. Every person, company, date, amount, file name and document in `source-files/` is synthetic sample data created to demonstrate the service. It is not a real company, a real diligence review or legal advice.

This is a complete worked sample matching the scope promised in `../offer.md` and checked against `../delivery-checklist.md`: a messy 48-file collection was inventoried, de-duplicated, classified, renamed and indexed, with a missing-document report against a standard Series A SaaS checklist.

## What is in this folder

| File | Purpose |
| --- | --- |
| `source-files/` | The fictional messy collection as "received" from the client: 48 files across `Desktop/`, `Downloads/` and a `Shared Drive/` with subfolders (`Founders`, `HR`, `Legal`, `Finance`, `Product and Tech`, `Old`). Includes 7 exact duplicate copies, 1 older cap-table version, 3 drafts, 1 unsigned IP assignment, 1 redline and 1 unmapped note. |
| `document-inventory.csv` | One row per source file (48 rows): path, size, SHA-256, modified date, category, document type, title, document date and date basis, status, version, duplicate group, DocID, proposed filename/path and action (`copy-rename`, `exclude-duplicate`, `review`). |
| `duplicate-check-report.md` | Duplicate check: SHA-256 method, 7 exact duplicate groups with canonical copy and excluded copies, 1 version group (older cap table marked superseded), manual-review flags and client notes. |
| `naming-convention.md` | The naming rule `<DocID>_<CategoryCode>_<DocType>_<Title>_<YYYY-MM-DD>_<Status>_v<NN>.<ext>`, token rules, category codes, controlled status words, document types, 15 before/after examples from the real output and edge-case handling. |
| `folder-map.md` | The numbered target folder tree (8 folders), purpose and contents of each, mapping from the source locations, and how to apply it. |
| `folder-map.json` | Machine-readable rules read by `rename-data-room.py`: categories/codes/folders and the ordered classification rules. |
| `index.xlsx` | The index spreadsheet: `Index` (41 retained documents with DocID, category, folder, document type, title, new filename, document date, date basis, status, version, live "Days since document" formula, modified date, original path, size, SHA-256 prefix, duplicate group, action, notes, dropdown validation), `Categories` (live COUNTIF/SUMIF counts, total size, latest/earliest document date per category, status summary, duplicate check summary), `Duplicates` (14 rows: canonical and excluded copy for each of 7 groups) and `Missing` (the 12 open items from the missing-document report with live summary counts). |
| `rename-data-room.py` | The renaming and indexing script (Python 3.9+, standard library only). Dry run by default; `--apply --dest <folder>` copies and renames into a clean folder without touching the source; writes inventory, duplicate report, preview and rename log. |
| `rename-plan-preview.txt` | Actual dry-run output of `rename-data-room.py` on `source-files/`: 40 copy+rename lines, 7 skipped duplicates, 1 review line, summary counts. |
| `renaming-checklist.md` | The human checklist for every rename run (before renaming, inventory/duplicates, naming/dates, folders, dry run/apply, index, missing report, handover) plus the sample sign-off table. |
| `missing-documents.csv` | The 12 open items in structured form: item ID, category, expected document, status (`missing` / `partial` / `pending`), evidence DocID, priority, why it matters, suggested owner and next step. |
| `missing-document-report.md` | Client-ready gap report: method, summary counts (6 missing, 5 partial, 1 pending; 6 High, 5 Medium, 1 Low), table and detail for every item with evidence and next step, and a not-legal-advice disclaimer. |
| `verify_sample.py` | Offline validator (standard library only) checking fixture/inventory/report/index consistency and sample-data labels. |

## What the sample run shows

| Result | Count |
| --- | --- |
| Source files scanned | 48 |
| Unique documents retained | 41 (40 filed by category + 1 in `99_Unsorted/` for review) |
| Exact duplicate copies excluded (identical SHA-256) | 7 in 7 duplicate groups |
| Version group flagged | 1 — `cap table latest.xlsx` is older than `cap table 2026-01.xlsx`; older file marked `superseded` |
| Drafts / unsigned / redline documents | 3 drafts, 1 unsigned, 1 redline (all surfaced in the missing-document report) |
| Missing-document open items | 12 (6 missing, 5 partial, 1 pending) |
| Categories | 8 folders, 41 documents, 53,967 bytes in the index |

## Try it

Requires Python 3.9+ (no third-party packages for the script and validator; `index.xlsx` is already built and opens in Excel, LibreOffice Calc, Apple Numbers and Google Sheets).

```bash
cd sample-deliverable

# 1. Dry-run preview — prints the plan, changes nothing
python3 rename-data-room.py --source source-files

# 2. Regenerate the inventory, duplicate report and saved preview
python3 rename-data-room.py --source source-files \
  --inventory document-inventory.csv \
  --duplicates duplicate-check-report.md \
  --preview rename-plan-preview.txt

# 3. Apply the plan to a temporary folder (source files stay untouched)
python3 rename-data-room.py --source source-files --apply \
  --dest /tmp/cedarline-data-room-clean --log /tmp/cedarline-rename-log.csv
find /tmp/cedarline-data-room-clean -type f | wc -l   # 41

# 4. Validate the sample package
python3 verify_sample.py
```

Notes:

- `--apply` copies the 41 retained documents into the numbered folders using the new names, skips the 7 exact duplicate copies and logs every action in the rename log CSV. It never deletes or modifies `source-files/`.
- The index workbook uses plain formulas (`COUNTIF`, `SUMIF`, `SUMPRODUCT`, subtraction) and list validation — no macros, add-ins or external links. The "Days since document" column calculates from the reference date in cell `H2` on the `Index` sheet (2026-12-31 at delivery).
- `missing-documents.csv` and `missing-document-report.md` reflect the collection as received; once the client supplies an item, add the file, re-run the script and update the status.
- The missing-document checklist is a practical Series A SaaS starting point, **not legal, tax or investment advice**; confirm requirements with counsel and each investor's own diligence list.

## Customising for a real client

1. Replace `categories`, `codes` and `rules` in `folder-map.json` with the client's own document types and title qualifiers (from the intake form). Keep the rule order specific → general; the first matching rule wins.
2. Keep the controlled status list unless the client has an existing convention; add new status words to `rename-data-room.py` and `naming-convention.md` together.
3. Run the dry run against the client's collection, review every `[SKIP]`, `[REVIEW]` and version-group line with the client, then `--apply` into a new destination folder.
4. Rebuild `index.xlsx` from the new `document-inventory.csv` (keep the four sheets and the live formulas) and update `missing-documents.csv` / `missing-document-report.md` against the client's agreed checklist.
5. Never use a real client's file names, document list or missing-document report in a public portfolio without written permission; this fictional sample is the portfolio piece.
