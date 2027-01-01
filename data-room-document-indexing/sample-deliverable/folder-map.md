# Folder Map — Cedarline Analytics Sample Data Room

**SAMPLE DATA — FICTIONAL CLIENT.** The cleaned data room uses the eight numbered folders below. Every folder has a one-line purpose, and the table at the end maps every folder in the messy source collection (`source-files/`) to its new home. The same rules are in `folder-map.json` for `rename-data-room.py`.

## Target structure

```
data-room-clean/
├── 01_Corporate/
├── 02_Financials/
├── 03_Commercial/
├── 04_Technology_IP/
├── 05_People/
├── 06_Tax_Insurance/
├── 07_Governance_Legal/
└── 99_Unsorted/
```

| Folder | Code | Purpose | What belongs here | What does not |
| --- | --- | --- | --- | --- |
| `01_Corporate/` | `CORP` | Entity formation, charter documents, cap table, equity and fundraising records | Certificate of incorporation, articles of amendment, bylaws, EIN letter, good standing certificate, cap table, SAFEs, term sheets, pitch deck | Customer contracts, employee paperwork |
| `02_Financials/` | `FIN` | Financial statements, management accounts, model, bank statements and AR/AP aging | Annual and quarterly statements, operating model, bank statements, AR/AP aging, management accounts | Tax filings (→ `06_Tax_Insurance/`) |
| `03_Commercial/` | `COM` | Customer and partner contracts, pipeline, customer list and pricing | MSAs, order forms, NDAs, customer list, pricing sheet, reseller and partner agreements, DPA templates | Vendor employment or contractor paperwork (→ `05_People/`) |
| `04_Technology_IP/` | `IP` | IP assignments, architecture, security, penetration test and open-source inventory | Founder and employee IP assignments, architecture overview, security policy, pentest summary, open-source inventory, domain and trademark assignments | Employment agreements (→ `05_People/`) |
| `05_People/` | `PEOPLE` | Employment agreements, offer letters, equity grants, contractor agreements and handbook | Offer letters, employment agreements, CIIAAs, equity grants, contractor agreements, employee handbook | Cap table (→ `01_Corporate/`) |
| `06_Tax_Insurance/` | `TAX` | Tax returns and filings, 409A valuations, insurance certificates | Federal and state tax returns, 409A valuation report, certificate of insurance, sales tax registrations | Financial statements (→ `02_Financials/`) |
| `07_Governance_Legal/` | `GOV` | Board minutes and consents, litigation summaries, privacy and compliance policies | Board minutes, board consents, litigation summary, privacy policy, compliance policies | Commercial contracts (→ `03_Commercial/`) |
| `99_Unsorted/` | `REVIEW` | Files that need manual confirmation before filing | Anything the rules cannot classify with confidence; listed in the duplicate report and rename preview | Anything already classified |

## Mapping from the source collection

| Source location | Files | Target folder(s) | Notes |
| --- | --- | --- | --- |
| `Desktop/` | 5 | `01_Corporate/` (cap table ×2, pitch deck), `04_Technology_IP/` (open-source export duplicate), `99_Unsorted/` (scratch notes) | One exact duplicate (`oss inventory export.csv`), one older cap table marked `superseded`, one unmapped note flagged for review |
| `Downloads/` | 11 | `01_Corporate/` (certificate, bylaws draft, articles of amendment, EIN letter), `02_Financials/` (Q3 statements, bank statements ×2), `05_People/` (contractor agreement duplicate), `06_Tax_Insurance/` (2025 tax return draft) | Two exact duplicates excluded (`cert_of_incorporation_scan.pdf`, `Q3 2026 Financials FINAL(2).xlsx`, `contractor agreement brightwave copy.pdf`) |
| `Shared Drive/Founders/` | 4 | `04_Technology_IP/` (founder IP assignments ×2), `05_People/` (offer letters ×2) | Rohan Patel IP assignment is `unsigned` — flagged in the missing-document report |
| `Shared Drive/HR/` | 4 | `05_People/` | Employment agreement, handbook, equity grant, contractor agreement |
| `Shared Drive/Legal/` | 6 | `03_Commercial/` (NDAs, MSAs), `07_Governance_Legal/` (litigation summary, privacy policy) | One exact duplicate NDA excluded; Brightwave MSA is a `redline` |
| `Shared Drive/Finance/` | 7 | `02_Financials/` (statements ×2, AR/AP aging, model, bank statements are in Downloads), `01_Corporate/` (SAFEs ×2) | Older SAFE copy in `Old/` is an exact duplicate |
| `Shared Drive/Product and Tech/` | 6 | `04_Technology_IP/` (architecture, security policy, pentest summary, open-source inventory), `03_Commercial/` (customer list, pricing sheet) | Open-source inventory is the canonical copy of the Desktop export duplicate |
| `Shared Drive/Old/` | 4 | `01_Corporate/` (superseded term sheet), `07_Governance_Legal/` (board minutes, option-pool consent), `Shared Drive/Finance/` duplicate (SAFE copy) | Old location is not preserved as a folder; content is filed by category |

## Why this structure

- **Numbered top-level folders** sort in the order investors and counsel expect: corporate → financials → commercial → technology/IP → people → tax/insurance → governance/legal → unsorted.
- **Flat within each category.** Files live directly in the category folder with a DocID-prefixed name; sub-folders are only added if a single category grows past roughly 150 files (for example `01_Corporate/Board/`).
- **One place for open items.** `99_Unsorted/` makes gaps visible instead of hiding a file in a plausible-but-wrong folder.
- **Mirror of the index.** The `Category` and `Folder` columns in `index.xlsx` use the same folder names, so a DocID in the spreadsheet resolves directly to a file path.

## Applying the map

```bash
# Preview only — nothing is copied or renamed
python3 rename-data-room.py --source source-files --preview rename-plan-preview.txt

# Copy and rename into a clean output folder (source is untouched)
python3 rename-data-room.py --source source-files --apply --dest /tmp/cedarline-data-room-clean --log /tmp/cedarline-rename-log.csv
```

The script never deletes or moves source files. It copies the canonical documents into the numbered folders using the new names, skips exact duplicates (logged in `document-inventory.csv`), and keeps unmapped files in `99_Unsorted/` with status `review`.

**Note:** the folder map is an organizational standard, not legal, tax or compliance advice. Confirm the data-room structure and sharing permissions with counsel and the investor's diligence team.
