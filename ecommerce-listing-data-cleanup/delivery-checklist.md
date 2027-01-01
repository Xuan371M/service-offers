# Delivery checklist — E-commerce product listing data cleanup

Use this checklist for every client catalog. Tick each item and keep the completed copy in the client's private project folder (never commit client files to a public repo).

**Client:** ______________________  **Tier:** ______________________  **Catalog file:** ______________________  **Start date:** __________  **Delivery due:** __________

---

## Stage 1 — Intake and rule map

- [ ] Completed `intake-form.md` received and read in full.
- [ ] 20-row preview (or full CSV) received; header row matches the agreed column list.
- [ ] Required fields confirmed in writing: `sku`, `title`, `category_id`, `price`, `currency`, `status` (plus any client additions).
- [ ] SKU pattern confirmed (for example `^FF-[0-9]{4}$`).
- [ ] Category taxonomy confirmed: either the client's approved taxonomy or a starter taxonomy sent for approval; alias table agreed.
- [ ] Canonical attribute lists confirmed: size, color, material, status, currency; barcode format; weight unit (grams).
- [ ] Title rules confirmed: casing, noise words, abbreviations, repeated words, length range.
- [ ] Duplicate match order confirmed: normalized SKU → normalized handle → standardized title + size + color + material; conflict rule confirmed (most complete row wins, tie-break lowest source row).
- [ ] Fixed price, turnaround, revision rounds and payment terms confirmed in the proposal; deposit received via `[Audit Lite $200](https://buy.stripe.com/fZu5kEbjzerHeRS8g03ZM22) · [Standard $400](https://buy.stripe.com/bJe6oIdrHcjz11267S3ZM24) · [Multi-store $700](https://buy.stripe.com/cNi6oI1IZ97n39a1RC3ZM26)`.
- [ ] Client data handling agreed: private folder, deletion on request after the revision window.

## Stage 2 — Audit

- [ ] Copy `taxonomy.json` and `import-schema.json` into the private project folder and edit them for this client's categories, aliases, required fields and SKU pattern.
- [ ] Run the audit pass on the source export: row count, column count, populated/blank counts per column, distinct values per column.
- [ ] Record format variants found: price prefixes, weight units, status casing, title casing/whitespace/noise, category variants, tag separators/casing, inventory text, vendor casing, barcode validity.
- [ ] Send the audit note and any assumptions or clarifying questions within one business day of receiving the file.
- [ ] Wait for the client's answers before cleaning if any assumption affects required fields, categories, prices or duplicate handling.

## Stage 3 — Standardize, map, deduplicate

- [ ] Run `clean_catalog.py --input <client-export>.csv --output-dir <private-folder> --taxonomy taxonomy.json --schema import-schema.json` (or the adapted pipeline for the client's rules).
- [ ] Spot-check at least 10 normalized rows across different categories and variants against the change log.
- [ ] Check that no value was guessed: every missing required field and unmapped category appears in the missing-field report with its source row and SKU.
- [ ] Check duplicate groups: primary row choice is sensible; every fill and every conflict is logged; possible duplicates are flagged and not merged.
- [ ] Check barcode flags: invalid check digits and duplicate barcodes are flagged for the client.
- [ ] Check tags, vendor, inventory, weight and price parsing on rows with unusual formats.

## Stage 4 — Validate

- [ ] `verify_sample.py`-style independent verification run against the client output (re-run pipeline to a temp folder, compare bytes, validate schema, uniqueness, reconciliation and change-log integrity).
- [ ] Row reconciliation: input rows = output rows + merged duplicate rows; every source row appears exactly once in `source_rows`.
- [ ] Required fields present on every `ready` row; `needs_review` rows all carry flags; no unflagged schema violations.
- [ ] Uniqueness: SKU, handle and barcode unique on importable values.
- [ ] EAN-13 check digits pass on all unflagged barcodes.
- [ ] `compare_at_price >= price` on all unflagged rows.
- [ ] Validation summary shows PASS on every check; any exception is explained in the handover note.
- [ ] Open all generated reports and read them end to end: numbers match the CSV (row counts, flag counts, group counts).

## Stage 5 — Delivery and handover

- [ ] Deliver the complete package: `clean-import.csv`, `change-log.csv`, `data-audit-and-missing-fields.md`, `title-attribute-standardization.md`, `category-mapping-and-duplicates.md`, `validation-summary.md`, `import-schema.json`, `taxonomy.json` and the pipeline script (per tier).
- [ ] Handover note lists: what was cleaned, how many rows are ready, what needs the client's decision (missing fields, unmapped categories, conflicts, possible duplicates, invalid/duplicate barcodes), and how to import the ready rows.
- [ ] Client review window noted (feedback due within 5 business days of each delivery).
- [ ] Included revision rounds applied within 2 business days of consolidated feedback; revision window (14 calendar days after first delivery) noted.
- [ ] Balance invoice sent via `[Audit Lite $200](https://buy.stripe.com/fZu5kEbjzerHeRS8g03ZM22) · [Standard $400](https://buy.stripe.com/bJe6oIdrHcjz11267S3ZM24) · [Multi-store $700](https://buy.stripe.com/cNi6oI1IZ97n39a1RC3ZM26)`; final files released once the balance is paid.
- [ ] Client confirms the `needs_review` rows before importing them; no guarantee of sales or platform acceptance is made.
- [ ] Client files kept private; deleted on request after the revision window.

## Handover log

| Date | Stage | What was done | Files sent | Open questions / client decisions |
| --- | --- | --- | --- | --- |
| | | | | |
| | | | | |
| | | | | |
| | | | | |

---

**Sign-off**

- Prepared by: ______________________  **Date:** __________
- Reviewed by: ______________________  **Date:** __________
- Client accepted final delivery: ______________________  **Date:** __________
