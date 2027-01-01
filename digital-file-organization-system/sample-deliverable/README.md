# Sample Deliverable — Starter-Tier File Organization System

**SAMPLE DATA — FICTIONAL CLIENT.** "Marlow & Finch Studio" is an invented three-person branding studio. Every client, project, file name, date and retention note in this folder is fictional. It is the worked sample that proves the service in `offer.md` can be delivered at Starter-tier depth; it is not a real client engagement.

This is a complete Starter-tier package, matching the scope promised in `../offer.md` and checked against `../delivery-checklist.md`:

| File | Purpose |
| --- | --- |
| `folder-taxonomy.md` | Numbered folder tree, purpose of every folder, mapping from the six current top-level folders |
| `naming-convention.md` | `YYYY-MM-DD_Client_Project_DocType_Status_vNN.ext` rule, token lists, edge cases, 20 before/after examples |
| `archive-retention-rules.md` | Archive triggers, retention defaults by document type, deletion review process, backup rules |
| `cleanup_organize.py` | Dry-run-first cleanup and renaming script (Python 3.9+, standard library only) |
| `convention.json` | Rules and lists the script reads: folders, clients, projects, document types, status words, protect list, allowed extensions |
| `sample-drive/` | The fictional 27-file messy drive used for the preview |
| `dry-run-preview.txt` | Actual output of `python cleanup_organize.py --source sample-drive` |
| `file-index.xlsx` | Index spreadsheet: `Index` (27 sample rows + dropdown validation + archive-review formula), `Rules` (retention table, naming rule, taxonomy), `Summary` (live COUNTIF/COUNTIFS formulas) |
| `quick-reference.md` / `quick-reference.html` | One-page team guide (Markdown + printable HTML) |
| `handover-notes.md` | Handover instructions: what to apply first and how to run the script |

## What the sample run shows

| Result | Count |
| --- | --- |
| Files scanned | 27 |
| Move + rename mapped | 22 |
| Skipped (protected / hidden / already in `_Archive`) | 3 |
| Conflicts flagged and left untouched | 1 |
| Unmapped extensions left untouched | 1 |

## Try it

Requires Python 3.9+ (no third-party packages).

```bash
cd sample-deliverable

# Dry-run preview — changes nothing
python cleanup_organize.py --source sample-drive

# Regenerate the saved preview
python cleanup_organize.py --source sample-drive --output dry-run-preview.txt

# Test --apply on a temporary copy (keep the fixture untouched)
cp -r sample-drive /tmp/sample-drive-copy
python cleanup_organize.py --source /tmp/sample-drive-copy --apply --log /tmp/cleanup-log.csv
```

Notes:

- `--apply` leaves every `[CONFLICT]` and `[UNMAPPED]` item untouched and reports it in the output and CSV log. Resolve conflicts by renaming one source file or adding a protect rule, then re-run the preview.
- `sample-drive/` is the messy input fixture. Running `--apply` directly on it will reorganise it; do that only on a copy.
- The index spreadsheet uses plain Excel formulas and list validation, no macros or external links. After editing rows, check the `Summary` sheet recalculates in your spreadsheet app.
- Retention periods are practical housekeeping defaults, **not legal, tax or compliance advice**.

## Customising for a real client

1. Replace `clients`, `projects`, `document_types`, `status_words` and `categories` in `convention.json` with the client's own lists (from their intake form).
2. Update the protect list with files that must never be renamed or moved.
3. Run the dry-run against the client's listing/drive, check every conflict and unmapped line, then regenerate `file-index.xlsx` with the client's rows.
4. Replace the fictional names in the docs and quick reference with the client's folder names. Never publish a real client's listing or file names in a public portfolio.
