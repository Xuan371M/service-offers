# Folder Taxonomy — Marlow & Finch Studio

> **Sample data (fictional).** "Marlow & Finch Studio" is an invented three-person branding studio. Clients, projects, files and dates in this package are fictional and exist to show the exact format of a delivered system. Replace them with the client's own folder listing during delivery.

## Design principles

1. **Two levels of thinking.** Top level answers "what kind of work is this?" Second level answers "which client / project / year?" Nothing deeper than `Client / Year_Project` is required; subfolders inside a project are allowed only for exports and photos.
2. **Numbers sort the top level.** `00_` to `06_` keep working folders in a predictable order; `_Archive` sorts last because the underscore comes after digits in most file managers and cloud drives.
3. **One purpose per folder.** If a new file could reasonably go in two folders, the purpose lines below decide.
4. **Dates live in file names, not folder names**, except the year prefix on project folders (`2026_Brand-Refresh`) which keeps years grouped when a client returns.

## Target tree

```text
00_Inbox/
01_Clients/
  2026_Arden-Bakery/
    2026_Brand-Refresh/
      logos/
      photos/
  2026_Copper-Kettle-Cafe/
    2026_Spring-Menu/
      photos/
  2026_Northgate-Dental/
    2026_Website-Redesign/
02_Projects/
  2026_Studio-Ops/
03_Finance/
  2025/
  2026/
04_Operations/
05_Marketing/
06_Team/
_Archive/
  2025/
  2026/
```

## Folder purposes

| Folder | Level | Purpose | Goes here | Does not go here |
| --- | --- | --- | --- | --- |
| `00_Inbox` | 1 | Landing zone for unsorted downloads, screenshots and scans | New downloads, screenshots, untitled files, scans until sorted | Anything older than 7 days — empty the inbox weekly |
| `01_Clients` | 1 | One folder per client, then one folder per project (`<year>_<Project>`) | Contracts, proposals, briefs, moodboards, client logos, client photos | Internal studio admin, invoices |
| `02_Projects` | 1 | Internal and non-client project work by `<year>_<Project>` | Studio website, internal campaigns, product experiments | Client deliverables (those go in `01_Clients`) |
| `03_Finance` | 1 | Money records by year | Invoices, receipts, tax summaries, expense records | Contracts (those are client documents) |
| `04_Operations` | 1 | How the studio runs | Checklists, SOPs, templates, meeting notes | Finance records, client deliverables |
| `05_Marketing` | 1 | Outreach and content | Social posts, newsletters, campaign drafts | Client social assets (those stay in the client folder) |
| `06_Team` | 1 | People and policies | Handbook, policies, timesheets, team admin | Client work |
| `_Archive` | 1 | Closed projects and records past their review date, by year | Whole closed project folders, old finance years | Active work; the cleanup script never touches this folder |

## Mapping from the current top-level folders

The client's messy demo drive has six top-level folders. Every one is mapped below; nothing is dropped.

| Current top-level folder | Files in sample | Maps to | Rule |
| --- | --- | --- | --- |
| `Clients/` | 10 | `01_Clients/<Client>/<Year>_<Project>/` | Client and project read from the path or file name; document type and status from the file name |
| `Old Invoices/` | 4 | `03_Finance/<Year>/` | Year from the date in the file name, otherwise the workspace reference date (or modified date if unset) |
| `Downloads/` | 5 | `00_Inbox/` | Landing zone; files are renamed to convention and sorted weekly into a real folder |
| `Operations/` | 2 | `04_Operations/` | Project token `Studio-Ops` for checklists and meeting notes |
| `Marketing/` | 2 | `05_Marketing/` | Social and newsletter drafts named by convention |
| `Misc/` | 2 | `06_Team/` or `00_Inbox/` | Handbooks and policies to `06_Team`; random scans to `00_Inbox` for sorting |
| `_Archive/` | 1 | unchanged | Skipped by the cleanup script; excluded from renames |

## Adding a new client or project

1. Create `01_Clients/<Client-Folder>/<YYYY>_<Project>/` using hyphenated tokens (`Arden-Bakery`, `2026_Brand-Refresh`).
2. If the client uses a trade name different from the folder name, add an alias to `convention.json` under `clients` so the script recognises it in file names.
3. Add the project and its aliases to `projects` in `convention.json`.
4. If the client's files need a document type not in the list, add it to `document_types` (and to the retention table in `file-index.xlsx` → Rules).
