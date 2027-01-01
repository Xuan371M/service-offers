# Sample deliverable — E-commerce product listing data cleanup

**All data in this folder is fictional.** The catalog belongs to "Fern & Field Home Goods," a made-up home-goods store, and the SKUs, product names, prices, barcodes, image URLs and descriptions were generated for this sample. Nothing here is a real client file, a real product or real pricing.

This folder is the worked proof that the service described in `../offer.md` can be delivered: a messy 61-row store export is cleaned, mapped, deduplicated and validated into a 49-row import file plus an audit trail and reports. Everything is reproducible with the two scripts below.

## What was in the source export

`source-export.csv` — 61 data rows, 18 columns, exported from a fictional store with:

- mixed title casing, extra whitespace, promotional noise words (`NEW`, `SALE`), an abbreviation (`w/`), a repeated word and one over-long keyword-stuffed title;
- 47 different raw category strings that should map to 11 canonical categories, plus 2 unmapped values (`Gift Sets`, `New Arrivals`);
- prices written as `$18.00`, `USD 14.00`, `18`, `64.00` and one blank;
- weights in grams (`420g`, `420`) and kilograms (`0.42 kg`, `1.24 kg`);
- size, color, material, status and currency values in mixed case and aliases (`12oz`, `sm`, `med`, `off white`, `charcoal grey`, `stone ware`, `rPET`, `Active`, `usd`);
- pipe-separated and unsorted tags, `34 units` in inventory quantities, vendor casing differences;
- barcodes that are valid EAN-13, blank, invalid check digits, non-numeric, and one barcode duplicated across two different products;
- 12 duplicate rows across 12 groups (same SKU with case/space differences, same handle with a legacy SKU, same title + variant with a different SKU, and exact copies) with conflicting prices and inventory counts;
- one near-duplicate pair that shares title, size and color but differs in material and SKU;
- missing required fields: price, status, title, currency, SKU, and two unmapped categories.

## What the pipeline produced

| File | What it is |
| --- | --- |
| `clean-import.csv` | 49 cleaned rows, 23 columns: canonical fields plus `source_rows`, `duplicate_count`, `review_status` and `review_flags`. 29 rows are `ready`; 20 are `needs_review` with explicit flags. |
| `change-log.csv` | 475 line-by-line entries: 421 normalizations, 12 merges, 12 conflicts kept for review and 30 flag-review entries. |
| `data-audit-and-missing-fields.md` | Column audit, format issues found, missing required and optional fields with source rows and SKUs, flag counts and client follow-up actions. |
| `title-attribute-standardization.md` | Title and attribute rules, rule counts, before → after examples, flagged titles and standardized value distribution. |
| `category-mapping-and-duplicates.md` | Raw category → canonical mapping table, unmapped values, duplicate match keys, all 12 merge groups with fills and conflicts, the possible-duplicate pair flagged not merged. |
| `validation-summary.md` | Row reconciliation and nine schema checks against `import-schema.json`, all passing, with the list of `needs_review` rows. |
| `import-schema.json` | Machine-readable schema for the clean import row: required fields, types, patterns, enums, uniqueness and custom rules. |
| `taxonomy.json` | Canonical 11-category taxonomy with raw aliases, plus canonical attribute values and their aliases. |
| `clean_catalog.py` | Deterministic Python 3 standard-library pipeline. Reads `source-export.csv` + `taxonomy.json` + `import-schema.json`, writes the clean CSV, change log and four reports. |
| `verify_sample.py` | Independent verifier: re-runs the pipeline into a temp folder, checks byte-identical reproduction, validates the output against the schema, checks uniqueness, EAN-13 checksums, reconciliation, change-log integrity, report content and absence of placeholder markers. |

## Headline numbers

- Input: **61** rows → Output: **49** rows (**29** ready to import, **20** flagged `needs_review`).
- Duplicates: **12** rows merged across **12** groups; **1** possible-duplicate pair flagged and left unmerged.
- Categories: 47 distinct raw values mapped to **11** canonical categories; **2** raw values unmapped and flagged rather than guessed.
- Conflicts kept for review: **12** (price, inventory, SKU and handle differences between duplicate rows).
- Missing required fields: **7** rows flagged (price, status, title, currency, SKU, 2 unmapped categories).
- Other flags: 2 invalid barcodes, 2 duplicate barcodes, 1 compare-at price below price, 2 title-length issues.
- Schema validation: **9/9 checks PASS**; verifier: all checks PASS.

## Reproduce it

```bash
python3 clean_catalog.py --input source-export.csv --output-dir .
python3 verify_sample.py
```

`clean_catalog.py` only rewrites the six generated files (`clean-import.csv`, `change-log.csv` and the four Markdown reports) in place; the inputs (`source-export.csv`, `taxonomy.json`, `import-schema.json`) are never modified. `verify_sample.py` runs the pipeline in a temporary directory and compares bytes, so it does not touch the committed files.

## Using this sample with a real client

1. Replace `taxonomy.json` with the client's approved category tree, aliases and attribute lists, and adjust `import-schema.json` (required fields, SKU pattern, enums) to match their store.
2. Update the SKU prefix pattern (`^FF-[0-9]{4}$` in this sample), vendor normalization rule and any title rules in `clean_catalog.py` to fit the client's conventions.
3. Run the pipeline on the client's export in a private folder, review the four reports, send the draft for confirmation and apply the included revision rounds.
4. Never publish a real client's file. Use this fictional sample as the public portfolio piece instead.
