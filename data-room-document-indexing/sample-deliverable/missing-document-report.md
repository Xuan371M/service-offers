# Missing-Document Report — Cedarline Analytics Sample Collection

**SAMPLE DATA — FICTIONAL CLIENT.** "Cedarline Analytics Inc." is an invented company preparing a fictional Series A data room. Every document, date, person, amount and status in this report is synthetic sample data created to demonstrate the service; it is not a real company, a real diligence review or legal advice.

## How this report was prepared

1. The collection in `source-files/` was inventoried by `rename-data-room.py` into `document-inventory.csv` (48 source files → 41 unique documents after the duplicate check).
2. Each unique document was matched against a standard early-stage SaaS Series A data-room checklist (12 categories of expected documents across corporate, financials, commercial, IP, people, tax/insurance and governance).
3. An item is marked:
   - **missing** — no document for this item appears anywhere in the collection;
   - **partial** — a related file exists but is a draft, unsigned, a redline, or otherwise not the expected final/executed version (the DocID is recorded);
   - **pending** — not expected to exist yet because the period has not closed.
4. Priorities are practical: **High** items are the ones most likely to be asked for first by counsel or an investor; **Medium** items should be gathered during the same pass; **Low** items are timing items.

The checklist is a practical starting point for a small B2B SaaS company. This report is not legal advice and is not tax or financial advice. Confirm the actual requirements with counsel and with each investor's own diligence list.

## Summary

| Status | Count |
| --- | --- |
| Missing | 6 |
| Partial (draft, unsigned or redline only) | 5 |
| Pending (not yet issued) | 1 |
| **Total open items** | **12** |

| Priority | Count |
| --- | --- |
| High | 6 |
| Medium | 5 |
| Low | 1 |

## Open items

| Item | Category | Expected document | Status | Priority | Evidence in collection | Suggested owner |
| --- | --- | --- | --- | --- | --- | --- |
| MD-01 | Corporate | Executed Bylaws | Partial | High | DR-002 is a draft v1 only | CEO / counsel |
| MD-02 | Corporate | Delaware Certificate of Good Standing (current) | Missing | High | No good standing certificate | CEO / counsel |
| MD-03 | Technology & IP | Founder IP Assignment — Rohan Patel (signed) | Partial | High | DR-025 is unsigned | CTO / counsel |
| MD-04 | Commercial | Executed MSA — Brightwave Logistics | Partial | High | DR-022 is a redline draft | CEO |
| MD-05 | Tax & Insurance | 2025 Federal Tax Return (final, signed) | Partial | Medium | DR-036 is a draft only | Bookkeeper / CPA |
| MD-06 | Financials | 2023 Financial Statements (final or reviewed) | Partial | Medium | DR-011 is a draft only | Bookkeeper / CPA |
| MD-07 | Tax & Insurance | 409A Valuation Report | Missing | High | Not in collection | CFO / counsel |
| MD-08 | People | Employee IP Assignment / CIIAA — Jane Okafor | Missing | High | DR-033 references an addendum that is not present | Head of People / counsel |
| MD-09 | Commercial | Data Processing Addendum (standard customer DPA) | Missing | Medium | Only website privacy policy DR-039 is present | CTO / counsel |
| MD-10 | Tax & Insurance | Certificate of Insurance (E&O / cyber) | Missing | Medium | Not in collection | CEO / operations |
| MD-11 | Governance & Legal | Board Consent — SAFE Issuance (2025) | Missing | Medium | DR-006 and DR-007 are executed SAFEs; no consent present | CEO / counsel |
| MD-12 | Financials | Q4 2026 Bank Statement | Pending | Low | Latest statements are DR-013 (2026-09) and DR-014 (2026-10) | Operations |

## Detail by item

### MD-01 — Executed Bylaws (Partial, High)

- **What exists:** `Downloads/Bylaws draft v1.docx` → DR-002, status `draft`.
- **Gap:** only a draft is in the collection; there is no executed/adopted copy.
- **Why it matters:** investors and counsel expect the adopted bylaws next to the certificate of incorporation; a draft does not show what was adopted.
- **Owner / next step:** CEO or counsel — request the executed bylaws and replace DR-002.

### MD-02 — Delaware Certificate of Good Standing (Missing, High)

- **What exists:** nothing in the collection.
- **Why it matters:** confirms the company is in good standing in its state of incorporation; usually requested shortly before signing.
- **Owner / next step:** CEO or counsel — order a current certificate and file it under `01_Corporate/`.

### MD-03 — Founder IP Assignment — Rohan Patel (Partial, High)

- **What exists:** `Shared Drive/Founders/Founder IP Assignment - Rohan Patel unsigned.pdf` → DR-025, status `unsigned`.
- **Gap:** the signature block is blank; the Maya Chen assignment (DR-024) is signed.
- **Why it matters:** investors check that founders assigned pre-formation IP to the company; an unsigned assignment leaves a gap in the IP chain.
- **Owner / next step:** CTO or counsel — have Rohan Patel sign and replace DR-025 with the executed copy.

### MD-04 — Executed MSA — Brightwave Logistics (Partial, High)

- **What exists:** `Shared Drive/Legal/MSA - Brightwave Logistics - redline.docx` → DR-022, status `redline`.
- **Gap:** the redline still has open comments and is not executed.
- **Why it matters:** an unexecuted redline does not show final commercial terms; confirm whether the deal closed and include the executed agreement if it did, or remove the redline from the investor data room if it did not.
- **Owner / next step:** CEO — confirm deal status with the counterparty.

### MD-05 — 2025 Federal Tax Return (Partial, Medium)

- **What exists:** `Downloads/2025 Federal Tax Return - DRAFT.docx` → DR-036, status `draft`.
- **Gap:** the draft is not signed or filed.
- **Why it matters:** tax diligence usually asks for the filed return; the draft can be used internally while the filed copy is requested.
- **Owner / next step:** bookkeeper or CPA — request the filed 2025 return and replace DR-036.

### MD-06 — 2023 Financial Statements (Partial, Medium)

- **What exists:** `Shared Drive/Finance/2023 Financial Statements - draft.pdf` → DR-011, status `draft`.
- **Gap:** the 2023 statements are a draft; 2024 statements (DR-012) are reviewed.
- **Why it matters:** investors typically expect final or reviewed statements for each full year presented.
- **Owner / next step:** bookkeeper or CPA — confirm whether final 2023 statements exist or note that the first reviewed year was 2024.

### MD-07 — 409A Valuation Report (Missing, High)

- **What exists:** nothing in the collection; the equity grant DR-034 does not reference a 409A report.
- **Why it matters:** a current 409A valuation supports the option exercise price used for equity grants.
- **Owner / next step:** CFO or counsel — order or locate the latest report and file it under `06_Tax_Insurance/`.

### MD-08 — Employee IP Assignment / CIIAA — Jane Okafor (Missing, High)

- **What exists:** `Employment Agreement - Jane Okafor - v2.docx` → DR-033 references a confidentiality and invention assignment addendum that is not in the collection.
- **Gap:** no signed CIIAA / invention assignment addendum for Jane Okafor.
- **Why it matters:** employee invention assignment closes the IP chain for work created by staff; the employment agreement alone may not assign inventions.
- **Owner / next step:** Head of People or counsel — locate the signed addendum or have it signed.

### MD-09 — Data Processing Addendum (Missing, Medium)

- **What exists:** `Privacy Policy - website (2025).pdf` → DR-039 covers the website only.
- **Gap:** no standard customer DPA template in the collection.
- **Why it matters:** B2B analytics customers often require a DPA covering personal data processing, and diligence teams ask for the standard template.
- **Owner / next step:** CTO or counsel — confirm the standard customer DPA and add it under `03_Commercial/` or `07_Governance_Legal/`.

### MD-10 — Certificate of Insurance (Missing, Medium)

- **What exists:** nothing in the collection.
- **Why it matters:** investors and customers often ask to confirm professional liability (E&O) and cyber coverage limits.
- **Owner / next step:** CEO or operations — request the current certificate from the broker.

### MD-11 — Board Consent — SAFE Issuance (Missing, Medium)

- **What exists:** executed SAFEs DR-006 and DR-007; no board consent approving their issuance in the collection.
- **Why it matters:** board approval records support the validity of equity issuances and are a standard corporate diligence item.
- **Owner / next step:** CEO or counsel — locate the written consent or prepare a ratification consent with counsel.

### MD-12 — Q4 2026 Bank Statement (Pending, Low)

- **What exists:** bank statements DR-013 (September 2026) and DR-014 (October 2026).
- **Gap:** Q4 2026 has not closed yet, so the final statement is not expected to exist.
- **Owner / next step:** operations — add the Q4 statement after year end and refresh the index.

## What to send the client

A short covering note with this report and the High-priority asks first (MD-01, MD-02, MD-03, MD-04, MD-07, MD-08), since those are the items counsel and investors typically request earliest. The report is deliberately factual: it states what was found, what was not found and what to ask for, without predicting whether a deal will proceed.

**Not professional advice:** this report is an organizational gap list, not legal, tax, accounting or investment advice. Confirm diligence requirements with qualified counsel and the investor's own checklist.
