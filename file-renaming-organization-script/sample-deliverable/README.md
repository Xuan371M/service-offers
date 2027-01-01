# Sample Deliverable — File Renaming & Organization Script

This folder is a real, worked sample of the deliverable described in `../offer.md`: a naming convention, a dry-run preview report, a working rename-and-move script with an undo log, duplicate and conflict handling, a run guide and automated tests.

**Everything here is fictional sample data** for a made-up small creative studio and four made-up clients (Northwind Cafe, Harbor Studio, Maple & Main, Dr. Chen Clinic). File contents are short placeholder text; no real client names, documents, amounts or personal data are included.

## What is in the sample

| File | What it shows |
| --- | --- |
| `naming-convention.md` | The naming convention design: template, tokens, detection rules, examples, duplicate policy, protected files and how to change the rules |
| `convention.json` | The machine-readable rules: clients and aliases, document types and keywords, filename template, sort folders, fallbacks, protected patterns |
| `rename_organize.py` | The script: dry-run preview by default, `--apply` to move and rename, undo log CSV, `--undo` to reverse, duplicate and conflict handling, no third-party dependencies |
| `dry-run-preview.txt` | The real preview report generated from `sample-inbox/` (27 files: 21 planned renames/moves, 6 skipped) |
| `undo-log-sample.csv` | The real undo log written when `--apply` was run on a temporary copy of `sample-inbox/` (21 rows), followed by a verified `--undo` that restored every file |
| `run-guide.md` | How to run dry-run, apply, undo, configure and test the script, with troubleshooting |
| `sample-inbox/` | 27 fictional messy files: mixed date formats, client aliases, nested folders, a duplicate, a same-name conflict, undated files, protected and system files |
| `build_fixture.py` | Rebuilds `sample-inbox/` with the same contents and modified dates so the preview is reproducible |
| `tests/test_rename_organize.py` | 26 automated tests (unittest, standard library) |

## Try it in three commands

```bash
# 1. Dry run — prints the plan, changes nothing
python3 rename_organize.py --config convention.json --source sample-inbox

# 2. Apply on a copy
cp -r sample-inbox /tmp/demo-inbox
python3 rename_organize.py --config convention.json --source /tmp/demo-inbox --dest /tmp/demo-sorted --apply --log /tmp/demo-undo.csv

# 3. Undo
python3 rename_organize.py --undo /tmp/demo-undo.csv

# Tests
python3 -m unittest discover -s tests -v
```

## Edge cases demonstrated in the sample

| Edge case | Example in `sample-inbox/` | Result |
| --- | --- | --- |
| ISO date in name | `2026-03-14 Northwind Cafe invoice 2041.pdf` | `northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf` |
| Date with underscores and client first | `northwind_invoice_2042_2026-04-02.pdf` | `northwind-cafe/invoice/2026-04-02_northwind-cafe_invoice_2042.pdf` |
| Compact date | `20260406_invoice_harbor_3050.pdf` | `harbor-studio/invoice/2026-04-06_harbor-studio_invoice_3050.pdf` |
| Month name date | `April 7 2026 Northwind Cafe report quarterly.pdf` | `northwind-cafe/report/2026-04-07_northwind-cafe_report_quarterly.pdf` |
| Ampersand in client name | `Maple & Main receipt 118 2026-03-05.pdf` | `maple-main/receipt/2026-03-05_maple-main_receipt_118.pdf` |
| Uppercase extension | `2026-04-10 Northwind Cafe invoice 2043.PDF` | `northwind-cafe/invoice/2026-04-10_northwind-cafe_invoice_2043.pdf` |
| No description words left | `2026-04-09 Dr Chen invoice.pdf` | `dr-chen-clinic/invoice/2026-04-09_dr-chen-clinic_invoice_document.pdf` |
| No date in name | `harbor studio logo final FINAL v2.png` | date from modified date, flagged: `harbor-studio/photo/2026-01-15_harbor-studio_photo_final-final-v2.png` |
| No client in name | `IMG_2048.jpg` | `unassigned/photo/2026-01-20_unassigned_photo_2048.jpg`, flagged |
| No type match | `random-notes.txt` | `unassigned/other/2026-01-20_unassigned_other_random-notes.txt`, flagged |
| Duplicate with identical content | `old-copy/2026-03-05 Maple Main receipt 118.pdf` | skipped as duplicate of the top-level receipt; nothing overwritten |
| Same target, different content | `old/2026-03-09 Dr. Chen report.pdf` | moved to `..._report_document__2.pdf`, flagged as name conflict |
| Nested folder | `nested/2026-04-08 Northwind Cafe receipt 55.pdf` | included because `recursive` is on |
| Protected prefix | `_keep_me.txt`, `~$draft.docx` | skipped |
| Protected folder | `protected/2026-01-01 harbor contract.pdf` | skipped |
| Hidden / system files | `.hidden-note.txt`, `Thumbs.db` | skipped |

## Verification performed when this sample was built

- `python3 rename_organize.py --config convention.json --source sample-inbox --report dry-run-preview.txt` → 27 files scanned, 21 planned renames/moves, 6 skipped; no files changed.
- `--apply` on a temporary copy → 21 moved, 6 skipped, 0 errors; undo log written with 21 rows; `--undo` → 21 restored, 0 skipped, 0 errors; destination tree empty.
- `python3 -m unittest discover -s tests -v` → 26 tests, 26 passed.
