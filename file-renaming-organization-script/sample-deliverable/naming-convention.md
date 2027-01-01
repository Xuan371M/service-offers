# Naming Convention Design — Client Files Sorted by Date, Client and Type

**Prepared for:** a fictional small creative studio ("Sample Client Co.") as a worked sample for the File Renaming & Organization Script service. All clients, file names, dates and contents in `sample-inbox/` are fictional sample data.

## The rule in one line

```
YYYY-MM-DD_client-type_description.ext
```

Every file is renamed to that pattern and moved into `sorted/<client>/<type>/`, where `<client>` and `<type>` are lowercase slugs.

**Examples**

| Before | After |
| --- | --- |
| `2026-03-14 Northwind Cafe invoice 2041.pdf` | `northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf` |
| `northwind_invoice_2042_2026-04-02.pdf` | `northwind-cafe/invoice/2026-04-02_northwind-cafe_invoice_2042.pdf` |
| `April 7 2026 Northwind Cafe report quarterly.pdf` | `northwind-cafe/report/2026-04-07_northwind-cafe_report_quarterly.pdf` |
| `20260406_invoice_harbor_3050.pdf` | `harbor-studio/invoice/2026-04-06_harbor-studio_invoice_3050.pdf` |
| `harbor studio logo final FINAL v2.png` | `harbor-studio/photo/2026-01-15_harbor-studio_photo_final-final-v2.png` |
| `IMG_2048.jpg` | `unassigned/photo/2026-01-20_unassigned_photo_2048.jpg` |
| `Scan 2026-03-10 Dr Chen lab report.pdf` | `dr-chen-clinic/scan/2026-03-10_dr-chen-clinic_scan_lab-report.pdf` |

## Tokens

| Token | Meaning | Rules |
| --- | --- | --- |
| `{date}` | Date the document belongs to, formatted `YYYY-MM-DD`. | Read from the file name first. If no date is in the name, the file's modified date is used and the row is flagged "no date in filename — used file modified date". Set `"missing_date": "undated"` in `convention.json` to write `undated` instead. |
| `{client}` | Client slug, matched from the configured client list and aliases. | Lowercase, hyphens. Longest alias match wins so "Dr. Chen Clinic" beats "Chen". If no client matches, the file goes to `unassigned/` and is flagged for review. |
| `{type}` | Document type slug, matched from keywords first and then extension. | Lowercase, hyphens. If no keyword or extension matches, the default type `other` is used and flagged. |
| `{description}` | Short slug built from the words left in the original filename after removing the date, client alias and type keywords. | Lowercase ASCII, hyphens only, collapsed repeats, trimmed to 40 characters. If nothing is left, the default `document` is used. |
| `{ext}` | Original extension, lowercased. | `.PDF` becomes `.pdf`; the extension is never part of the description. |

The template lives in `convention.json` as `"filename_template": "{date}_{client}_{type}_{description}{ext}"`, so a client who prefers `{client}_{date}_{type}_{description}{ext}` only needs a one-line config change.

## How each part is detected

### 1. Date

The script tries these formats in order and keeps the first valid calendar date:

1. ISO-style with `-`, `_` or `.`: `2026-03-14`, `2026_04_02`, `2026.03.14`
2. Compact eight digits: `20260406`
3. Numeric with separators: `04-05-2026` (default order `mdy`; set `"numeric_date_order": "dmy"` for day-first files)
4. Month name first: `April 7 2026`, `March 14th, 2026`, `Mar 14, 2026`
5. Day first: `14 March 2026`, `14 Mar 2026`

Invalid dates such as `2026-02-31` are ignored and the next pattern or the modified-date fallback is used.

### 2. Client

Clients and aliases are listed in `convention.json`:

```json
{ "name": "Dr. Chen Clinic", "aliases": ["Dr. Chen Clinic", "dr chen", "chen clinic", "chen"] }
```

Matching is case-insensitive, ignores punctuation and spacing differences (`harbor_studio` matches `Harbor Studio`), and treats `&` and `and` as equivalent (`Maple & Main` matches `maple main`). The longest matching alias for a client is removed from the description, and if two different clients tie on the same match the row is flagged "multiple client matches — check client".

### 3. Type

Types are checked in the order listed in `convention.json`. A keyword match beats an extension match. With the sample configuration the order is: `invoice`, `contract`, `receipt`, `scan`, `report`, `presentation`, `spreadsheet`, `photo`, `other`.

- `Scan 2026-03-10 Dr Chen lab report.pdf` becomes type `scan` because the `scan` type is listed before `report`.
- `harbor studio logo final FINAL v2.png` becomes type `photo` from the keyword `logo`, before the extension rule is needed.
- `random-notes.txt` matches no keyword and no extension, so it falls back to `other` and is flagged.

### 4. Description

The description is whatever meaningful words remain after removing the matched date text, the client alias, and every keyword belonging to the detected type. Examples:

- `2026-03-14 Northwind Cafe invoice 2041` → remove `2026-03-14`, `Northwind Cafe`, `invoice` → `2041`
- `2026-02-12 harbor_studio_q1 report final` → remove `2026-02-12`, `harbor studio`, `report` → `q1 final` → `q1-final`
- `2026-04-09 Dr Chen invoice` → nothing left → default `document`
- `2026-04-10 Northwind Cafe invoice 2043.PDF` → extension lowercased to `.pdf`, description `2043`

## Sorting folders

`"sort_folders": ["client", "type"]` produces `sorted/<client>/<type>/`. Other supported values are `year`, `month` (`YYYY-MM`) and `date`, so a date-first archive can be configured as `["year", "month", "type"]` without touching the script.

## Duplicates and name conflicts

| Situation | Behaviour |
| --- | --- |
| Two files map to the same target name and have identical SHA-256 content | The first is moved; the second is skipped and reported as a duplicate of the first. Nothing is overwritten. |
| Two files map to the same target name but have different content | The first keeps the clean name; the second gets `__2` before the extension (then `__3`, …) and is flagged "name conflict with a different file — added numeric suffix". |
| A file already exists at the target path with identical content | The source is skipped as a duplicate of the existing file. |
| A file already exists at the target path with different content | The source is moved to a `__2` name; the existing file is never overwritten. |

## Protected, hidden and system files

These are listed in the preview as skipped and are never moved:

- files whose name starts with `_` or `~$` (`protected_prefixes`)
- files and folders whose name starts with `.` (hidden)
- system files listed in `system_files` (`Thumbs.db`, `desktop.ini`, `.hidden-note.txt`)
- anything inside a folder listed in `protected_dirs` (`protected`, `_archive`)

## Change control

Every rule in this document is stored in `convention.json`. To adapt the convention to a client, edit the JSON (clients, aliases, type keywords, template, sort folders) and run a dry run first. No code changes are required for a different client list, type list, naming order or sort order.
