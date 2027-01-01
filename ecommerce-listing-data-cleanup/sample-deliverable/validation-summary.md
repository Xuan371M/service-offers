# Validation summary against import-schema.json

**FICTIONAL SAMPLE DATA — Fern & Field Home Goods (synthetic catalog; not real products, prices or people)**

Validated `clean-import.csv` against `import-schema.json` on 2026-12-31.

## Row reconciliation

- Input data rows: **61**
- Duplicate rows merged: **12**
- Output rows: **49** (61 − 12 = 49)
- Output rows `ready`: **29**; `needs_review`: **20**
- Source rows accounted for exactly once across `source_rows`: **PASS** (61 entries, expected 61)

## Schema checks

| Check | Result | Detail |
| --- | --- | --- |
| output columns | PASS | 23 columns in schema order |
| required fields on ready rows | PASS | 29 ready rows x 11 required fields; gaps: 0 |
| review_status consistency | PASS | 20 needs_review rows all flagged; 29 ready rows unflagged |
| ready rows: types, patterns, enums and lengths | PASS | 29 ready rows checked; 0 violations |
| needs_review rows: present values use valid enums and numeric types | PASS | 20 needs_review rows checked; 0 violations |
| uniqueness on importable values (sku, handle, barcode) | PASS | 0 duplicates |
| EAN-13 checksum on unflagged barcodes | PASS | 48 barcodes checked; 2 flagged barcode-invalid for review; unflagged failures: 0 |
| compare_at_price >= price on unflagged rows | PASS | unflagged violations: 0 |
| source-row reconciliation | PASS | 61 source-row entries cover rows 2..62 exactly once |

## Rows flagged `needs_review`

| SKU | Source row(s) | Flags |
| --- | --- | --- |
| FF-1001 | 2;5 | barcode-invalid; conflict-inventory_qty; conflict-price |
| FF-1004 | 6;61 | conflict-inventory_qty |
| FF-1005 | 7 | barcode-invalid; title-length-review |
| FF-1006 | 8 | barcode-duplicate |
| FF-1010 | 10;17 | conflict-inventory_qty |
| FF-1011 | 12 | barcode-duplicate |
| FF-1012 | 13;46 | conflict-handle; conflict-sku |
| FF-1016 | 18 | missing-price |
| FF-1030 | 22;24 | conflict-price; conflict-sku |
| FF-1040 | 29;31 | conflict-sku |
| FF-1042 | 32 | missing-status |
| FF-1052 | 37 | compare-at-below-price |
| FF-1062 | 41 | missing-title |
| FF-1070 | 44;51 | conflict-handle; conflict-price; conflict-sku |
| FF-1090 | 54 | missing-category; possible-duplicate:FF-1095; unmapped-category |
| FF-1091 | 55 | missing-category; unmapped-category |
| FF-1092 | 57 | title-length-review |
| FF-1093 | 58 | missing-currency |
| FF-1095 | 62 | possible-duplicate:FF-1090 |
| (blank) | 23 | missing-sku |

## Column order in clean-import.csv

`sku`, `handle`, `title`, `category_id`, `category_path`, `tags`, `price`, `compare_at_price`, `currency`, `size`, `color`, `material`, `weight_g`, `barcode`, `status`, `inventory_qty`, `vendor`, `image_url`, `description`, `source_rows`, `duplicate_count`, `review_status`, `review_flags`

## Overall result

**PASS** — every schema check passed. The 49-row output reconciles to the 61-row source export, all 29 ready rows satisfy every required field, and the 20 remaining gaps are listed above as `needs_review` flags for the client.

_Prepared 2026-12-31 from fictional sample data. Validation covers structure, formats, uniqueness and reconciliation for this sample; it is not legal, tax or compliance advice._
