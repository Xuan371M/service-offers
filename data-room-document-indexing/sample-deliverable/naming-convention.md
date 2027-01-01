# Naming Convention — Cedarline Analytics Sample Data Room

**SAMPLE DATA — FICTIONAL CLIENT.** This convention is the one applied to `source-files/` in this sample. Every example below is taken from the real output of `rename-data-room.py` in `document-inventory.csv`.

## The pattern

```
<DocID>_<CategoryCode>_<DocType>_<Title>_<YYYY-MM-DD>_<Status>_v<NN>.<ext>
```

Example: `DR-001_CORP_Certificate-of-Incorporation_cedarline_2023-03-14_executed_v01.pdf`

| Token | Meaning | Rules | Examples |
| --- | --- | --- | --- |
| `DocID` | Stable document number assigned in index order | `DR-` + three digits, assigned by category order, then document date, document type, title. Never reused or renumbered when new files are added; new files take the next free number. | `DR-001`, `DR-042` |
| `CategoryCode` | Short code for the folder category | One of the eight codes in `folder-map.json`; must match the folder the file sits in. | `CORP`, `FIN`, `COM`, `IP`, `PEOPLE`, `TAX`, `GOV`, `REVIEW` |
| `DocType` | Controlled document type | Kebab-case, from the document-type list below; no spaces, no abbreviations invented on the fly. | `Certificate-of-Incorporation`, `Bank-Statement`, `MSA`, `SAFE`, `Employment-Agreement` |
| `Title` | Short human qualifier | Lower-case kebab-case, up to 5 words: counterparty, person, period or plan. Must distinguish the document from others of the same type. | `cedarline`, `maya-chen`, `2026-10`, `brightwave-logistics`, `option-pool-2025` |
| `YYYY-MM-DD` | Document date | ISO date of the document (signature date, statement date or issue date). If the exact date is unknown, the file modified date is used and `date_basis` in the inventory records that it needs confirming. | `2023-03-14`, `2026-10-01` |
| `Status` | Execution state | One of the ten controlled status words below. | `executed`, `signed`, `final`, `draft`, `redline`, `unsigned`, `superseded`, `reviewed`, `export`, `review` |
| `v<NN>` | Version | Two digits, `v01` to `v99`. Taken from the file name when present (`v3` → `v03`), otherwise `v01`. | `v01`, `v02`, `v07` |
| `.ext` | Original extension | Lower-case, unchanged from the source file. Never converted during renaming. | `.pdf`, `.docx`, `.xlsx`, `.csv`, `.md` |

## Category codes and folders

| Code | Folder | Use for |
| --- | --- | --- |
| `CORP` | `01_Corporate/` | Certificate of incorporation, articles of amendment, bylaws, EIN letter, cap table, SAFEs, term sheets, pitch deck |
| `FIN` | `02_Financials/` | Financial statements, management accounts, financial model, bank statements, AR/AP aging |
| `COM` | `03_Commercial/` | MSAs, NDAs, customer list, pricing sheet, order forms, partner agreements |
| `IP` | `04_Technology_IP/` | Founder and employee IP assignments, architecture, security policy, pentest summary, open-source inventory |
| `PEOPLE` | `05_People/` | Offer letters, employment agreements, equity grants, contractor agreements, employee handbook |
| `TAX` | `06_Tax_Insurance/` | Tax returns, 409A valuations, insurance certificates |
| `GOV` | `07_Governance_Legal/` | Board minutes and consents, litigation summary, privacy policy, compliance policies |
| `REVIEW` | `99_Unsorted/` | Anything with no confident category — reviewed by a person before it is filed or shared |

## Controlled status words

| Status | Meaning |
| --- | --- |
| `executed` | Signed by all parties (agreements, consents, filed formation documents) |
| `signed` | Signed by the relevant party (offer letters, IP assignments, NDAs) |
| `final` | Final version of an internal or reporting document |
| `reviewed` | Financial statements with a review engagement report |
| `draft` | Draft; not signed, adopted or filed |
| `redline` | Marked-up draft with open comments |
| `unsigned` | Signature block present but blank |
| `superseded` | Older version or replaced document — keep for history, do not share without checking |
| `export` | Data export (customer list, AR/AP aging, open-source inventory) |
| `review` | Unclassified file awaiting manual confirmation |

## Rules

1. **One document, one file name.** Exact duplicates (same SHA-256) are excluded from the cleaned data room; the canonical copy keeps the name.
2. **DocID first.** Sorting by file name sorts by DocID, which matches the index and the data-room order investors see.
3. **No spaces, no parentheses, no commas.** Only letters, digits, hyphens, underscores and one final extension. This keeps links and zip archives intact on Windows, macOS and Linux.
4. **Title case is not preserved.** Titles are lower-cased kebab-case so names stay predictable across operating systems (case-sensitive Linux vs case-insensitive macOS/Windows).
5. **Dates are ISO and always real dates.** `2026-09-01` means the date used is 1 September 2026 (the file name said "sep 2026"; the day is set to 01 and the inventory's `date_basis` column says so).
6. **Version numbers are explicit.** A file name containing `v3` becomes `v03`; a file with no version becomes `v01`. Version and status are separate: `v02` may still be a `draft`.
7. **Never invent a status.** If a signature page is blank the status is `unsigned`; if a document is a marked-up copy it is `redline`.
8. **Long titles are shortened, not truncated mid-word.** Pick the 1–5 word qualifier that distinguishes the document (counterparty name, person, period).
9. **Renaming never changes content.** The script copies bytes and records SHA-256 in the inventory and log; source files stay untouched.

## Document types (initial list)

`Certificate-of-Incorporation`, `Articles-of-Amendment`, `Bylaws`, `EIN-Letter`, `Good-Standing`, `Cap-Table`, `Stockholder-Agreement`, `SAFE`, `Term-Sheet`, `Pitch-Deck`, `Board-Minutes`, `Board-Consent`, `Financial-Statements`, `Management-Accounts`, `Financial-Model`, `Bank-Statement`, `AR-Aging`, `AP-Aging`, `Tax-Return`, `409A-Valuation`, `MSA`, `Order-Form`, `NDA`, `Customer-List`, `Pricing-Sheet`, `Founder-IP-Assignment`, `Employee-IP-Assignment`, `Employment-Agreement`, `Offer-Letter`, `Equity-Grant`, `Employee-Handbook`, `Contractor-Agreement`, `Privacy-Policy`, `DPA`, `Architecture-Overview`, `Security-Policy`, `Pentest-Summary`, `Open-Source-Inventory`, `Litigation-Summary`, `Insurance-Certificate`, `Misc`.

## Before / after examples (from this sample run)

| Original path in `source-files/` | Renamed path in the cleaned data room |
| --- | --- |
| `Downloads/Certificate of Incorporation.pdf` | `01_Corporate/DR-001_CORP_Certificate-of-Incorporation_cedarline_2023-03-14_executed_v01.pdf` |
| `Downloads/Bylaws draft v1.docx` | `01_Corporate/DR-002_CORP_Bylaws_cedarline_2023-03-20_draft_v01.docx` |
| `Downloads/Articles of Amendment 2024-06-12.pdf` | `01_Corporate/DR-005_CORP_Articles-of-Amendment_cedarline_2024-06-12_executed_v01.pdf` |
| `Desktop/cap table 2026-01.xlsx` | `01_Corporate/DR-009_CORP_Cap-Table_cedarline_2026-01-01_final_v01.xlsx` |
| `Desktop/Cedarline Series A Deck FINAL v3.pdf` | `01_Corporate/DR-010_CORP_Pitch-Deck_cedarline-series-a_2026-10-02_final_v03.pdf` |
| `Downloads/bank statement sep 2026.pdf` | `02_Financials/DR-013_FIN_Bank-Statement_2026-09_2026-09-01_final_v01.pdf` |
| `Downloads/Q3 2026 Financials final v2.xlsx` | `02_Financials/DR-015_FIN_Financial-Statements_q3-2026_2026-10-05_final_v02.xlsx` |
| `Shared Drive/Finance/Financial model v7.xlsx` | `02_Financials/DR-018_FIN_Financial-Model_operating-model_2026-11-10_final_v07.xlsx` |
| `Shared Drive/Legal/MSA - Brightwave Logistics - redline.docx` | `03_Commercial/DR-022_COM_MSA_brightwave-logistics_2026-09-18_redline_v01.docx` |
| `Shared Drive/Founders/Founder IP Assignment - Maya Chen signed.pdf` | `04_Technology_IP/DR-024_IP_Founder-IP-Assignment_maya-chen_2023-04-02_signed_v01.pdf` |
| `Shared Drive/Founders/Founder IP Assignment - Rohan Patel unsigned.pdf` | `04_Technology_IP/DR-025_IP_Founder-IP-Assignment_rohan-patel_2023-04-02_unsigned_v01.pdf` |
| `Shared Drive/HR/Employment Agreement - Jane Okafor - v2.docx` | `05_People/DR-033_PEOPLE_Employment-Agreement_jane-okafor_2025-02-10_executed_v02.docx` |
| `Downloads/2025 Federal Tax Return - DRAFT.docx` | `06_Tax_Insurance/DR-036_TAX_Tax-Return_2025-federal_2026-04-10_draft_v01.docx` |
| `Shared Drive/Old/Board consent - option pool 2025-01-10.pdf` | `07_Governance_Legal/DR-038_GOV_Board-Consent_option-pool-2025_2025-01-10_executed_v01.pdf` |
| `Desktop/scratch notes.txt` | `99_Unsorted/DR-041_REVIEW_Misc_scratch-notes_2026-11-28_review_v01.txt` |

## Edge cases and how they are handled

| Edge case | Handling |
| --- | --- |
| Two files with identical content under different names (`Certificate of Incorporation.pdf` and `cert_of_incorporation_scan.pdf`) | SHA-256 match → one canonical DocID (`DR-001`); the other is logged as `exclude-duplicate` and not copied. |
| A file named "latest" that is actually older (`cap table latest.xlsx` modified 2025-11-20 vs `cap table 2026-01.xlsx` dated 2026-01-01) | Same category, type, title and extension with different hashes → version check keeps the newer date as current (`DR-009`) and marks the older one `superseded` (`DR-008`) with a note to confirm with the client. |
| A draft with "v1" in the name (`Bylaws draft v1.docx`) | Version parsed from the name (`v01`), status parsed from "draft" (`draft`). |
| A year-only or month-only date in the name (`bank statement sep 2026.pdf`, `Security policy 2025.pdf`) | Month + year → first day of that month with `date_basis = filename month (day set to 01)`; year only or no date → file modified date with `date_basis = file modified date (confirm with document)`. |
| A file with commas or special characters in the name (`Equity Grant - Jane Okafor - ISO 12,000.docx`) | Title token strips punctuation and commas → `jane-okafor-iso-12000`. |
| A file that matches no rule (`scratch notes.txt`) | Placed in `99_Unsorted/` with code `REVIEW`, status `review`, action `review`; listed in the duplicate report and preview so it is never silently filed. |
| A name already containing `(1)` or `copy` | Penalised when choosing the canonical copy of a duplicate group; still retained in the inventory. |
| Two different documents of the same type with the same title | Titles must be made distinct at intake (for example `2026-09` vs `2026-10` for bank statements), otherwise they would be flagged as a version group. |
| Files that must never be renamed | Add the name pattern to a protect list in `folder-map.json` during intake and keep them out of the rename run; record the reason in the handover note. |

**Note:** this naming convention is an organizational standard for the sample collection. It is not legal, tax or records-retention advice; confirm with counsel which documents and versions may be shared in a data room.
