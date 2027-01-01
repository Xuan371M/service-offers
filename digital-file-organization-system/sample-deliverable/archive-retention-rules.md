# Archive & Retention Rules — Marlow & Finch Studio

> **Sample data (fictional).** These retention periods are practical housekeeping defaults for a fictional three-person studio. They are **not legal, tax or records-management advice**. Confirm your own legal, accounting and contractual retention obligations with a qualified professional before deleting anything.

## 1. When work moves to `_Archive`

Archive a project folder when **any** of these is true:

- The client confirmed the project is closed and the final invoice is paid.
- There has been no activity in the project folder for **90 days** and no open proposal or contract covers it.
- A contract or agreement has ended and all deliverables have been sent.

Do **not** archive active projects just to tidy the top level. Closed client folders move whole: `01_Clients/<Client>/<Year>_<Project>/` → `_Archive/<Year>/<Client>/<Year>_<Project>/`.

## 2. What is kept

| Record type | Retention default | Review trigger | What happens at review |
| --- | --- | --- | --- |
| Signed contracts and agreements | 7 years after engagement ends | Archive review date in index | Keep; confirm with client/legal before any deletion |
| Invoices and receipts | 7 years | Archive review date in index | Keep; confirm with bookkeeper before any deletion |
| Tax summaries | 7 years | Archive review date in index | Keep; confirm with accountant |
| Proposals (not accepted) | 2 years | Archive review date in index | Safe to delete after review if no active client relationship |
| Briefs | 2 years after project closes | Archive review date in index | Safe to delete after review |
| Logos and brand assets | 3 years | Archive review date in index | Keep the delivered final version; delete working drafts |
| Moodboards | 1 year after project closes | Archive review date in index | Safe to delete after review |
| Photos | 1 year after project closes | Archive review date in index | Keep only photos used in final deliverables; review the rest |
| Menu versions | 2 years | Archive review date in index | Keep final issued menu per season; delete drafts |
| Reports | 2 years | Archive review date in index | Safe to delete after review |
| Meeting notes | 1 year after project closes | Archive review date in index | Safe to delete after review |
| Checklists and templates | 2 years | Archive review date in index | Update the master in `04_Operations` instead of keeping copies |
| Handbook and policies | 3 years | Archive review date in index | Keep prior versions needed for policy history |
| Social posts and newsletters | 1 year | Archive review date in index | Keep published copy if you need a portfolio record; delete working drafts |
| Screenshots and scans | 6 months | Archive review date in index | Sort into a real folder or delete after review |
| Uncategorised `File` items | 6 months | Archive review date in index | Sort into a real folder or delete after review |

The archive review date is calculated in `file-index.xlsx` as **modified date + retention months** for the document type. The index summarises counts per folder, action and document type with live formulas.

## 3. Archive naming

- Nothing is renamed when it moves to `_Archive`; keep the convention name so it can be restored without guessing.
- `_Archive` folders are grouped by the year the work was archived: `_Archive/2026/Arden-Bakery/2026_Brand-Refresh/`.
- The cleanup script skips `_Archive` entirely (`skip_dirs` in `convention.json`), so archived files are never re-processed.
- If a closed client returns, copy the project back to `01_Clients` and give the new project a new `<year>_<Project>` folder; do not reopen the archived folder.

## 4. Deletion rules (human review only)

1. The cleanup script **never deletes files**. It only moves and renames when `--apply` is passed.
2. Deletion happens in a quarterly review, by a named person (the Studio Lead for this sample), using the **Archive review date** column in `file-index.xlsx`.
3. Before deleting anything, move it to a `_Delete-Candidates/<YYYY-MM>/` folder for **30 days**. If nobody objects, delete the folder.
4. Never delete signed contracts, invoices, receipts or tax records without written confirmation from a qualified professional.
5. Record each deletion batch (date, folder, file count, who approved it) in a one-line entry in `04_Operations/deletion-log.md`.
6. Files on the protect list or subject to a client hold are excluded from deletion.

## 5. Backups

Keep the storage provider's version history or a separate backup before any `--apply` run. The cleanup script cannot undo moves by itself; the `cleanup-log.csv` written during `--apply` records every source and target path so a move can be reversed manually if needed.

> **Not professional advice.** This document is a practical housekeeping policy, not legal, tax, accounting or compliance advice. Retention periods vary by jurisdiction, record type and contract. Confirm your obligations with a qualified professional.
