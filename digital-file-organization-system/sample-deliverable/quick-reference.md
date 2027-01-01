# Quick Reference — Marlow & Finch Studio File System

> **Sample data (fictional).** Pin this page in the team area or drop it in the drive root.

## Where does it go?

| If it is a… | It goes in |
| --- | --- |
| New download, screenshot, scan, untitled file | `00_Inbox` (sort within 7 days) |
| Client contract, proposal, brief, moodboard, logo, client photo | `01_Clients/<Client>/<Year>_<Project>` |
| Internal project work | `02_Projects/<Year>_<Project>` |
| Invoice, receipt, tax record | `03_Finance/<Year>` |
| Checklist, SOP, template, meeting notes | `04_Operations` |
| Social post, newsletter, campaign draft | `05_Marketing` |
| Handbook, policy, timesheet, team admin | `06_Team` |
| Closed project or record past its review date | `_Archive/<Year>` |

## How do I name it?

```text
YYYY-MM-DD_Client_Project_DocType_Status_vNN.ext
```

Example: `2026-03-04_Northgate-Dental_Website-Redesign_Brief_Approved_v01.docx`

- **Date:** `YYYY-MM-DD`. No date in the name? Use the workspace reference date in convention.json (or modified date if unset).
- **Client:** hyphenated folder name, or `Studio` for internal work.
- **Project:** from the list (`Brand-Refresh`, `Spring-Menu`, `Website-Redesign`, `Studio-Ops`, `General`).
- **DocType:** Contract, Proposal, Brief, Invoice, Receipt, Tax, Moodboard, Logo, Screenshot, Photo, Menu, Report, Notes, Checklist, Handbook, Social, Newsletter, Scan, File.
- **Status:** Draft, Review, Approved, Final, Sent, Signed, Paid, Archive.
- **Version:** `v01`, `v02`, … bump when content changes. Never overwrite an older version.

No spaces. No `\ / : * ? " < > |`. Underscores between tokens, hyphens inside tokens.

## Weekly 10-minute routine

1. Open `00_Inbox`: rename each file to the convention and move it to its real folder.
2. Check `01_Clients`: any project closed and paid? Move the whole project folder to `_Archive/<Year>/<Client>/`.
3. Skim the index `Archive review date` column: anything due gets a keep/delete decision in the quarterly review.
4. Run the cleanup script only in dry-run mode if you want a second opinion; don't apply without checking the preview.

## Running the cleanup script

```bash
# Preview only (default — changes nothing)
python cleanup_organize.py --source "path/to/drive"

# Save the preview to a file
python cleanup_organize.py --source "path/to/drive" --output dry-run-preview.txt

# Apply after reviewing the preview (keep a backup first)
python cleanup_organize.py --source "path/to/drive" --apply --log cleanup-log.csv
```

The script skips `_Archive`, hidden files and protected files, and leaves conflicts or unmapped files untouched.

## Protected files (never rename or move)

- `Brand-Guidelines-Locked.pdf`

## Questions?

Record decisions in `file-index.xlsx` → Notes, and update `convention.json` when a new client, project or document type becomes permanent.

> Retention periods are practical housekeeping defaults, not legal, tax or compliance advice.
