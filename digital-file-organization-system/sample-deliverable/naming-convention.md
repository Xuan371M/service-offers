# Naming Convention — Marlow & Finch Studio

> **Sample data (fictional).** Every name, client and project below is invented for the sample deliverable.

## The rule

```text
YYYY-MM-DD_Client_Project_DocType_Status_vNN.ext
```

Example: `2026-03-04_Northgate-Dental_Website-Redesign_Brief_Approved_v01.docx`

| Token | Format | Rules | Examples |
| --- | --- | --- | --- |
| `YYYY-MM-DD` | ISO date | Date the document was created or issued. If the file name has no date, the workspace reference date in `convention.json` (2026-03-12 in the sample) is used and the dry-run preview flags `reference-date`; if no reference date is configured, the file's modified date is used. | `2026-03-04` |
| `Client` | Hyphenated name | Client folder name, or `Studio` for internal work. No spaces. | `Arden-Bakery`, `Copper-Kettle-Cafe`, `Studio` |
| `Project` | Hyphenated name | Project name from `convention.json`, or `General` when no project applies. | `Brand-Refresh`, `Spring-Menu`, `Studio-Ops` |
| `DocType` | Approved list | One of the document types below. Unknown files use `File` and land in `00_Inbox`. | `Contract`, `Invoice`, `Menu` |
| `Status` | Approved list | One of: `Draft`, `Review`, `Approved`, `Signed`, `Sent`, `Paid`, `Final`, `Archive`. Defaults to `Draft` when not stated. | `Signed`, `Final` |
| `vNN` | Two digits | Two-digit version, starting at `v01`. An existing `v3` becomes `v03`. | `v01`, `v02` |
| `.ext` | Lowercase extension | Keep the original extension, lowercased. | `.pdf`, `.xlsx` |

**Separators:** underscores (`_`) between tokens; hyphens (`-`) inside a token. No spaces anywhere. Never use `\ / : * ? " < > |` — these break Windows, macOS or cloud sync. Avoid accented characters and emoji in file names.

## Approved document types

`Contract`, `Proposal`, `Brief`, `Invoice`, `Receipt`, `Tax`, `Moodboard`, `Logo`, `Screenshot`, `Photo`, `Menu`, `Report`, `Notes`, `Checklist`, `Handbook`, `Social`, `Newsletter`, `Scan`, `File` (fallback).

## Approved status words

| Status | When to use |
| --- | --- |
| `Draft` | Work in progress; also the default when not stated |
| `Review` | Sent internally or to the client for feedback |
| `Approved` | Client approved; final production can start |
| `Final` | Final working version, not yet signed/paid/sent |
| `Sent` | Delivered to the client or a third party |
| `Signed` | Contract or agreement signed by both parties |
| `Paid` | Invoice or receipt marked paid |
| `Archive` | Closed record moved into `_Archive` |

Use exactly one status word per file. Do not invent `FINALfinal2` or `REAL` — if a document changes, bump the version (`v01` → `v02`) and keep the same status.

## Edge-case rules

1. **No date in the file name or path.** Use the workspace reference date in `convention.json` (or the file's modified date when no reference date is set) and note it in the index (`Date from reference date`). The dry-run preview prints a note on every such file.
2. **Multiple clients on one document.** Use the client who owns the document; if it is genuinely joint, use `Studio` and add both client names to the Notes column in the index.
3. **Exports and renders.** Keep the document type of the parent (`Logo`, `Moodboard`), put them in the project's `logos/` or `exports/` subfolder, and include the format in the extension only.
4. **Screenshots and scans.** `Screenshot` or `Scan` with status `Draft`; they start in `00_Inbox` and are sorted within a week.
5. **Duplicate target names.** The script never overwrites. The second file is flagged `[CONFLICT]` and left untouched; rename one source or add a protect rule, then re-run.
6. **Files whose names must not change.** Add a glob to `protect` in `convention.json` (sample: `Brand-Guidelines-Locked.pdf`). Protected files are skipped by both dry-run and apply.
7. **Unsupported extensions.** `.tmp`, `.part`, `.crdownload` and anything not in the allowed list are flagged `[UNMAPPED]` and left untouched — usually partial downloads to delete manually.
8. **Already-conforming files.** If a file already matches its target path and name, it is skipped with the reason "already follows the convention".
9. **Hidden files and `_Archive`.** Hidden files (`.DS_Store`) and anything under `_Archive` are skipped.
10. **Renaming an existing version.** Never overwrite `v01` with new content; add `v02`. Delete superseded drafts only after the final version is archived.

## Before / after examples

| # | Before | After | Why |
| --- | --- | --- | --- |
| 1 | `Clients/Arden/Brand Refresh/Contract final FINAL(2).pdf` | `01_Clients/Arden-Bakery/2026_Brand-Refresh/2026-03-12_Arden-Bakery_Brand-Refresh_Contract_Final_v01.pdf` | Client, project and doc type from path; `FINAL` → `Final`; date falls back to the workspace reference date |
| 2 | `Clients/Arden/Brand Refresh/Moodboard draft v3.png` | `01_Clients/Arden-Bakery/2026_Brand-Refresh/2026-03-12_Arden-Bakery_Brand-Refresh_Moodboard_Draft_v03.png` | `v3` → `v03`; status `Draft` |
| 3 | `Clients/Arden/Brand Refresh/notes 2026-01-22.txt` | `01_Clients/Arden-Bakery/2026_Brand-Refresh/2026-01-22_Arden-Bakery_Brand-Refresh_Notes_Draft_v01.txt` | Date read from file name |
| 4 | `Clients/Arden/Brand Refresh/logos/arden-logo-final.svg` | `01_Clients/Arden-Bakery/2026_Brand-Refresh/2026-03-12_Arden-Bakery_Brand-Refresh_Logo_Final_v01.svg` | `Logo` doc type; subfolder collapsed into the target project folder |
| 5 | `Clients/Copper/Spring Menu/Spring Menu Final.pdf` | `01_Clients/Copper-Kettle-Cafe/2026_Spring-Menu/2026-03-12_Copper-Kettle-Cafe_Spring-Menu_Menu_Final_v01.pdf` | Alias `Copper` resolves to `Copper-Kettle-Cafe` |
| 6 | `Clients/Copper/Spring Menu/spring-menu-draft.xlsx` | `01_Clients/Copper-Kettle-Cafe/2026_Spring-Menu/2026-03-12_Copper-Kettle-Cafe_Spring-Menu_Menu_Draft_v01.xlsx` | Status `Draft` from `draft` |
| 7 | `Clients/Copper/Spring Menu/photos/DSC_0042.jpg` | `01_Clients/Copper-Kettle-Cafe/2026_Spring-Menu/2026-03-12_Copper-Kettle-Cafe_Spring-Menu_Photo_Draft_v01.jpg` | `DSC_` maps to `Photo` |
| 8 | `Clients/Northgate/Website Redesign/2026-03-04_Northgate_Website_Brief_Approved_v01.docx` | `01_Clients/Northgate-Dental/2026_Website-Redesign/2026-03-04_Northgate-Dental_Website-Redesign_Brief_Approved_v01.docx` | Already close; tokens normalised and moved into the taxonomy |
| 9 | `Clients/Northgate/Website Redesign/website proposal v1.docx` | `01_Clients/Northgate-Dental/2026_Website-Redesign/2026-03-12_Northgate-Dental_Website-Redesign_Proposal_Draft_v01.docx` | `Proposal`, default `Draft` |
| 10 | `Old Invoices/2025-11-30_Studio_Finance_Invoice_Sent_v01.xlsx` | `03_Finance/2025/2025-11-30_Studio_General_Invoice_Sent_v01.xlsx` | Year folder from date; internal project becomes `General` |
| 11 | `Old Invoices/invoice_march.xlsx` | `03_Finance/2026/2026-03-12_Studio_General_Invoice_Draft_v01.xlsx` | Undated → workspace reference date; year folder follows |
| 12 | `Old Invoices/receipt - printer ink.pdf` | `03_Finance/2026/2026-03-12_Studio_General_Receipt_Draft_v01.pdf` | `Receipt` doc type |
| 13 | `Downloads/Screen Shot 2026-01-14 at 10.32.png` | `00_Inbox/2026-01-14_Studio_General_Screenshot_Draft_v01.png` | iPhone screenshot date parsed |
| 14 | `Downloads/screenshot 2026-01-14 draft.png` | `[CONFLICT]` — left untouched | Same target as example 13; resolve before applying |
| 15 | `Operations/onboarding checklist template.docx` | `04_Operations/2026-03-12_Studio_Studio-Ops_Checklist_Draft_v01.docx` | `onboarding` maps to project `Studio-Ops` |
| 16 | `Operations/team meeting notes 2026-02-16.md` | `04_Operations/2026-02-16_Studio_Studio-Ops_Notes_Draft_v01.md` | `meeting` maps to `Notes`; date from name |
| 17 | `Marketing/Instagram post - spring campaign.png` | `05_Marketing/2026-03-12_Studio_General_Social_Draft_v01.png` | `Social` doc type |
| 18 | `Misc/handbook draft.pdf` | `06_Team/2026-03-12_Studio_Studio-Ops_Handbook_Draft_v01.pdf` | `Handbook` routes to `06_Team` |
| 19 | `Clients/Arden/Brand Refresh/Brand-Guidelines-Locked.pdf` | skipped (protected) | On the protect list; never moved or renamed |
| 20 | `Downloads/xK9f2.tmp` | `[UNMAPPED]` — left untouched | Extension not in allowed list |
