# Renaming Checklist — Data Room Document Indexing

Use this checklist on every collection, whether you run `rename-data-room.py` or rename by hand. Tick every box before the cleaned data room is shared with counsel or investors.

**Client / collection:** ______________________  **Prepared by:** __________  **Date:** __________

## A. Before renaming

- [ ] Client's written confirmation received that the collection may be copied, indexed and renamed.
- [ ] Complete copy of the collection received (not a partial folder); file count recorded.
- [ ] Folder map and classification rules (`folder-map.json`) updated with the client's categories, document types and title qualifiers.
- [ ] Protect list agreed for files that must not be renamed or moved (for example executed originals the client wants kept under their original names).
- [ ] Reference date agreed for the index (used for the "Days since document" formula).
- [ ] Backup of the source collection taken; renaming will run on a copy, never in place.

## B. Inventory and duplicate check

- [ ] Every source file appears in `document-inventory.csv` — nothing skipped silently, including hidden and temporary files.
- [ ] SHA-256 hash and size recorded for every file and verified against disk.
- [ ] Exact duplicate groups identified and each group has one canonical copy and explicit `exclude-duplicate` rows for the rest.
- [ ] Version groups (same type/title/extension, different content) reviewed; older versions marked `superseded` only after confirming the newer date is authoritative.
- [ ] Any "latest" or "final" file whose date contradicts its name flagged in the duplicate report for client confirmation.
- [ ] Files that match no rule listed in the manual-review section and placed in `99_Unsorted/`.

## C. Naming and dates

- [ ] Every retained file has a unique DocID (`DR-001` onward) in the index and the same DocID in its new file name.
- [ ] Every new file name follows `<DocID>_<CategoryCode>_<DocType>_<Title>_<YYYY-MM-DD>_<Status>_v<NN>.<ext>`.
- [ ] Status words are from the controlled list (`executed`, `signed`, `final`, `reviewed`, `draft`, `redline`, `unsigned`, `superseded`, `export`, `review`); nothing invented.
- [ ] Document dates are ISO dates; any date taken from a file modified date or a month-only file name is marked in `date_basis` and listed for client confirmation.
- [ ] Versions parsed from file names where present (`v3` → `v03`), otherwise `v01`; status and version are consistent (a `v02` can still be `draft`).
- [ ] File names contain only letters, digits, hyphens, underscores and one extension — no spaces, parentheses, commas or slashes.

## D. Folder structure

- [ ] Every retained file maps to one of the numbered folders in `folder-map.md`.
- [ ] No file is filed in a category that contradicts its document type (for example a tax return is not in `02_Financials/`).
- [ ] `99_Unsorted/` contains only files explicitly flagged for review.
- [ ] Folder names match the `Category` / `Folder` columns in `index.xlsx`.

## E. Dry run and application

- [ ] Dry-run preview generated (`--preview rename-plan-preview.txt`) and reviewed line by line with the client.
- [ ] Preview summary counts equal the inventory counts: files scanned = copy + rename + skipped duplicates + review.
- [ ] Apply run uses `--dest` into a new folder; source files remain untouched (verify by comparing source hashes after the run).
- [ ] Rename log (`rename-log.csv`) written with source path, destination path, DocID, SHA-256, size, date and status.
- [ ] Destination contains exactly the expected number of files; no duplicates copied; no conflicting overwrite.
- [ ] Every destination file's SHA-256 matches its source (byte-identical copy).

## F. Index spreadsheet

- [ ] `index.xlsx` Index sheet has one row per retained document with DocID, category, folder, document type, title, new filename, document date, date basis, status, version and source path.
- [ ] Dates are real spreadsheet dates; the "Days since document" formula calculates from the reference date cell.
- [ ] Categories sheet counts documents by category with live formulas and totals match the index row count.
- [ ] Duplicates sheet lists every duplicate group with the canonical DocID and excluded copies.
- [ ] Missing sheet lists every open item from `missing-documents.csv`; counts match.
- [ ] Workbook opens with zero formula errors after recalculation (checked in Excel or LibreOffice).
- [ ] Dropdown validation present for status and category columns.

## G. Missing-document report

- [ ] Collection compared against the agreed checklist (standard Series A SaaS checklist for this sample).
- [ ] Every item is marked `missing`, `partial` (draft, unsigned, redline only) or `pending` with the evidence DocID recorded.
- [ ] Each open item has a priority, a plain-language reason, a suggested owner and a next step.
- [ ] Report states clearly that it is a gap list, not legal, tax or investment advice.
- [ ] Summary counts in the report match `missing-documents.csv`.

## H. Handover

- [ ] Client receives: cleaned data room folder (or zip), `index.xlsx`, `document-inventory.csv`, `duplicate-check-report.md`, `naming-convention.md`, `folder-map.md`, `missing-document-report.md`, `missing-documents.csv` and the rename log.
- [ ] Sample data from this kit is never mixed with a real client's files; real client files are never used in a public portfolio without written permission.
- [ ] Revision window start date and revision rounds confirmed in the handover email.
- [ ] Client reminded to keep the source collection untouched until they sign off on the cleaned copy.

## Sample sign-off (recorded for this kit)

| Check | Result |
| --- | --- |
| Files scanned | 48 |
| Retained documents (copy + rename / review) | 41 (40 copy-rename + 1 review) |
| Exact duplicates excluded | 7 in 7 groups |
| Version groups | 1 (cap table; older marked superseded) |
| Missing-document open items | 12 (6 missing, 5 partial, 1 pending; 6 High, 5 Medium, 1 Low) |
| Dry-run preview | `rename-plan-preview.txt` matches inventory counts |
| Apply test | Run on a temporary copy; 41 files copied, SHA-256 matched, source unchanged |
| Index workbook | 4 sheets; live formulas recalculated with zero errors in LibreOffice |
| Validator | `python3 verify_sample.py` exits 0 with all checks passed |
