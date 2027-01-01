# Data audit and missing-field report

**FICTIONAL SAMPLE DATA — Fern & Field Home Goods (synthetic catalog; not real products, prices or people)**

- Source file: `source-export.csv` — 61 data rows, 18 columns (header row 1; data rows numbered 2 to 62).
- Audit date: 2026-12-31
- Output: 49 cleaned rows after merging 12 duplicate rows.

## Column audit

| Column | Populated | Blank | Distinct values |
| --- | --- | --- | --- |
| `sku` | 60 | 1 | 55 |
| `handle` | 61 | 0 | 51 |
| `title` | 60 | 1 | 41 |
| `category` | 61 | 0 | 47 |
| `tags` | 61 | 0 | 44 |
| `price` | 60 | 1 | 31 |
| `compare_at_price` | 16 | 45 | 9 |
| `currency` | 60 | 1 | 2 |
| `size` | 61 | 0 | 21 |
| `color` | 61 | 0 | 18 |
| `material` | 61 | 0 | 22 |
| `weight_g` | 61 | 0 | 37 |
| `barcode` | 54 | 7 | 47 |
| `status` | 60 | 1 | 5 |
| `inventory_qty` | 59 | 2 | 37 |
| `vendor` | 61 | 0 | 3 |
| `image_url` | 61 | 0 | 48 |
| `description` | 61 | 0 | 48 |

## Format issues found in the source export

| Field | Issue observed | Rows |
| --- | --- | --- |
| `price` | Dollar sign prefix (`$18.00`) | 52 |
| `price` | `USD` prefix (`USD 14.00`) | 1 |
| `price` | Plain number (`18`, `64.00`) | 7 |
| `price` | Blank | 1 |
| `weight_g` | Kilogram units (`0.42 kg`, `1.45 kg`) | 14 |
| `weight_g` | Gram suffix (`420g`) | 44 |
| `weight_g` | Plain number (assumed grams) | 3 |
| `status` | Mixed case values (`Active`, `ACTIVE`, `DRAFT`) | 3 |
| `title` | ALL CAPS | 4 |
| `title` | all lowercase | 2 |
| `title` | Extra or leading/trailing whitespace | 3 |
| `title` | Blank | 1 |
| `category` | Blank | 0 |
| `tags` | Pipe-separated instead of comma-separated | 2 |
| `tags` | Contains uppercase words | 9 |
| `inventory_qty` | Includes the word `units` | 1 |
| `vendor` | Vendor casing differs from `Fern & Field` | 7 |
| `barcode` | Fails EAN-13 length or check digit | 3 |

## Missing required fields

Required fields for this catalog: `sku`, `title`, `category_id`, `price`, `currency`, `status`. Nothing is guessed or imputed: a blank or unmappable required field leaves the row flagged `needs_review` with the specific flag listed below.

| Flag | Field | SKU | Source row(s) | Raw value |
| --- | --- | --- | --- | --- |
| missing-price | price | FF-1016 | 18 | (blank) |
| missing-status | status | FF-1042 | 32 | (blank) |
| missing-title | title | FF-1062 | 41 | (blank) |
| missing-category | category | FF-1090 | 54 | Gift Sets |
| unmapped-category | category | FF-1090 | 54 | Gift Sets |
| missing-category | category | FF-1091 | 55 | New Arrivals |
| unmapped-category | category | FF-1091 | 55 | New Arrivals |
| missing-currency | currency | FF-1093 | 58 | (blank) |
| missing-sku | sku | (blank) | 23 | (blank) |

## Missing optional fields

| Optional field | Populated | Blank |
| --- | --- | --- |
| `handle` | 61 | 0 |
| `tags` | 61 | 0 |
| `compare_at_price` | 16 | 45 |
| `size` | 61 | 0 |
| `color` | 61 | 0 |
| `material` | 61 | 0 |
| `weight_g` | 61 | 0 |
| `barcode` | 54 | 7 |
| `inventory_qty` | 59 | 2 |
| `vendor` | 61 | 0 |
| `image_url` | 61 | 0 |
| `description` | 61 | 0 |

## Duplicate and review summary

- Duplicate rows merged: **12** across **12** duplicate groups (see `category-mapping-and-duplicates.md`).
- Output rows: **49** — **29** ready to import and **20** flagged `needs_review`.
- Flag counts: `barcode-duplicate` (2), `barcode-invalid` (2), `compare-at-below-price` (1), `conflict-handle` (2), `conflict-inventory_qty` (3), `conflict-price` (3), `conflict-sku` (4), `missing-category` (2), `missing-currency` (1), `missing-price` (1), `missing-sku` (1), `missing-status` (1), `missing-title` (1), `possible-duplicate:FF-1090` (1), `possible-duplicate:FF-1095` (1), `title-length-review` (2), `unmapped-category` (2).

## Follow-up actions for the client

1. Fill the missing required fields listed above (price, status, title, currency, SKU) and confirm the category for the unmapped values before importing those rows.
2. Resolve the `conflict-*` flags by confirming which value is correct; the primary row's value is kept in `clean-import.csv`.
3. Decide on the possible-duplicate pair flagged `possible-duplicate:*` — merge or keep both.
4. Correct or remove barcodes flagged `barcode-invalid` or `barcode-duplicate`.
5. Rows with `review_status = ready` can be imported as-is; rows with `needs_review` should wait until the flags are cleared.

_Prepared 2026-12-31 from fictional sample data. This report is data-quality documentation, not legal, tax or compliance advice._
