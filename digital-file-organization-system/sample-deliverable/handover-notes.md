# Handover Notes — Marlow & Finch Studio (Sample)

> **Sample data (fictional).** These notes accompany the worked sample package and show the handover you receive at the end of a Starter-tier project.

## What is in the package

| File | What it is |
| --- | --- |
| `folder-taxonomy.md` | Numbered top-level folder tree, purposes and a mapping from the six current top-level folders |
| `naming-convention.md` | The `YYYY-MM-DD_Client_Project_DocType_Status_vNN.ext` rule, token lists, edge cases and 20 before/after examples |
| `archive-retention-rules.md` | Archive triggers, retention defaults by record type, deletion review process and backup reminder |
| `cleanup_organize.py` | Dry-run-first cleanup script (Python 3.9+, standard library only) |
| `convention.json` | Script configuration: folders, clients, projects, document types, status words, protect list, allowed extensions |
| `sample-drive/` | The fictional 27-file messy drive the preview was generated from |
| `dry-run-preview.txt` | The actual output of the dry-run against `sample-drive/` |
| `file-index.xlsx` | Index spreadsheet (Index, Rules, Summary sheets) with 27 sample rows, dropdown validation and live formulas |
| `quick-reference.md` / `quick-reference.html` | One-page guide to print or pin in the drive root |
| `README.md` | Overview of the sample and how to use it |

## What to apply first

1. **Keep a backup** of the drive (or confirm version history is on) before touching anything.
2. **Copy the folder tree** from `folder-taxonomy.md` into the drive root. Create the seven top-level folders plus `_Archive`.
3. **Apply the naming convention to new files immediately.** You do not need the script to start: the quick reference is enough for day-to-day naming.
4. **Run the script in dry-run mode** on the real drive and read the preview. Resolve every `[CONFLICT]` and `[UNMAPPED]` line first.
5. **Apply in small batches** (`--apply`) after reviewing the preview, and keep `cleanup-log.csv` with the project records.
6. **Start using `file-index.xlsx`** by replacing the sample rows with your own listing (or use it as a template for your listing export).

## Running the script

```bash
cd sample-deliverable

# 1. Dry-run preview (default, changes nothing)
python cleanup_organize.py --source sample-drive

# 2. Save the preview
python cleanup_organize.py --source sample-drive --output dry-run-preview.txt

# 3. Apply after reviewing the preview (on a copy first)
python cleanup_organize.py --source /path/to/copy --apply --log cleanup-log.csv
```

- The script leaves `[CONFLICT]` and `[UNMAPPED]` items untouched during `--apply` and logs them.
- `[UNMAPPED]` files (for example `.tmp`) are left untouched and listed in the log; delete partial downloads manually.
- Protected files (`Brand-Guidelines-Locked.pdf` in the sample), hidden files and anything under `_Archive` are skipped.
- Dates missing from file names fall back to the workspace reference date in convention.json (or the file's modified date if no reference date is set) and are flagged in the preview and index.

## What the fictional sample demonstrates

- 27 files scanned from six messy top-level folders.
- 22 files mapped to a target folder and convention name.
- 3 files skipped: 1 protected file, 1 hidden file, 1 file already inside `_Archive`.
- 1 conflict flagged (two screenshots parse to the same date and target name) and left untouched.
- 1 unmapped file (`.tmp` extension) left untouched.
- Every row appears in `file-index.xlsx` with its action, document type, owner and an archive review date formula.

## Limits and next steps

- Retention periods in `archive-retention-rules.md` are practical defaults, **not legal, tax or compliance advice**. Confirm them with a qualified professional.
- The script does not read document contents, connect to cloud storage, delete files or manage permissions.
- Add new clients, projects and document types to `convention.json` as your work grows; the script and index summary pick them up on the next run.
- Included revision window: 14 calendar days from delivery for the Starter tier (1 revision round). Send consolidated feedback by email.
