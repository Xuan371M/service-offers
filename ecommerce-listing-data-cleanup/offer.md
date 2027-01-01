# E-commerce Product Listing Data Cleanup (CSV) — Service Offer

**Contact:** user.taken.371@gmail.com
**Payment link:** [Audit Lite $200](https://buy.stripe.com/fZu5kEbjzerHeRS8g03ZM22) · [Standard $400](https://buy.stripe.com/bJe6oIdrHcjz11267S3ZM24) · [Multi-store $700](https://buy.stripe.com/cNi6oI1IZ97n39a1RC3ZM26)
**Price range:** $200–$700 per catalog, fixed before work starts
**Turnaround:** 3–5 business days depending on tier, confirmed in writing before you pay

## Positioning

A fixed-price cleanup for a messy product export from any store platform. You send the catalog CSV (Shopify, WooCommerce, Squarespace, Etsy, BigCommerce or a spreadsheet export) and get back a clean, schema-validated import file plus the paperwork to trust it: a data audit and missing-field report, standardized titles and attribute values, a category mapping and duplicate-handling report, a clean import CSV, a line-by-line change log and a validation summary against an agreed schema.

No subscription, no new software to learn and no account for you to create. The deliverable is a plain CSV you can re-import anywhere, plus the reports that show exactly what was changed, what was merged and what still needs your decision. Product titles are standardized with documented rules, attribute values are mapped to your approved lists, categories are mapped to your taxonomy, duplicate listings are merged on documented match keys, and anything ambiguous is flagged for you rather than guessed.

## Ideal client

- **Small and mid-size online stores** whose catalog has grown through imports, migrations and copy-pasted spreadsheets, and whose product titles, categories and attributes no longer match from one listing to the next.
- **Stores moving to a new platform** that need a clean import CSV matching a target schema before a migration or re-platforming.
- **Brands preparing for a marketplace or wholesale feed** that requires consistent categories, titles, sizes, colors, materials, weights and barcodes.
- **Catalog managers and e-commerce freelancers** who need a one-off cleanup with an audit trail rather than an ongoing retainer or a new SaaS subscription.
- **Sellers with duplicate listings** created by re-listing, legacy SKUs or variant copy-paste, who need the duplicates merged and the conflicts surfaced.

Not a fit: ongoing catalog management, PIM or ERP implementation, product photography, copywriting of new descriptions, translation, scraping or enrichment, or fixing values that are wrong but well-formed (for example, an outdated price) unless you supply the correction list — see "What's not included" below.

## Promised outcome

One clean, validated import CSV plus the reports to trust it:

1. **Data audit and missing-field report** — column audit of the source export, the format issues found in each field, every missing required and optional field with the affected rows and SKUs, a flag summary and concrete follow-up actions. Nothing is guessed or imputed.
2. **Standardized titles and attribute values** — titles cleaned with documented rules (whitespace, casing, promotional noise, abbreviations, repeated words) and attributes mapped to your approved canonical lists: size, color, material, weight in grams, price to two decimals, currency, status, inventory quantity, tags, vendor and SKU/handle format.
3. **Category mapping and duplicate handling** — every raw category mapped to your canonical taxonomy (or flagged unmapped), duplicate groups merged on documented match keys (normalized SKU, handle, title + variant), blanks filled from duplicates, conflicting values kept from the primary row and flagged for your review, and near-duplicate pairs flagged rather than merged.
4. **Clean import CSV + change log** — the cleaned rows in the agreed column order with `source_rows`, `duplicate_count`, `review_status` and `review_flags`, plus a line-by-line change log recording every normalization, merge, fill, conflict and flag with the source row, field, before value, after value, rule and action.
5. **Validation summary against a schema** — a machine-readable import schema plus the results of validating the clean CSV against it: required fields on ready rows, types, patterns, enums, lengths, uniqueness (SKU, handle, barcode), EAN-13 check digits, compare-at price rules and row reconciliation (input rows = output rows + merged duplicates).
6. A short handover note explaining how to import the ready rows, what needs a decision first and how to re-run the same rules on the next export.

## Exact scope

Every project follows the five stages below, matching `delivery-checklist.md`:

1. **Intake and rule map.** Review the completed intake form and a 20-row preview of the export. Confirm the columns, the required fields, the SKU pattern, the category taxonomy (yours or a starter taxonomy we draft for your approval), the canonical attribute lists (size, color, material, status, currency), the title rules you want, the duplicate match keys and the barcode format. Anything ambiguous is listed as an assumption for you to confirm before cleaning starts.
2. **Audit.** Profile every column: populated and blank counts, distinct values, format variants found in prices, weights, casing, tags, categories, barcodes and inventory. Send the audit and assumptions note within one business day of receiving the file.
3. **Standardize and map.** Apply the agreed rules consistently: trim and collapse whitespace, fix title casing and noise words, expand abbreviations, map size/color/material/status/currency aliases, parse prices and weights, normalize tags and inventory, map categories to the canonical taxonomy. Values that do not match an approved alias are kept as-is and flagged, never guessed.
4. **Deduplicate.** Group rows by normalized SKU, then normalized handle, then standardized title + variant (size, color, material). The most complete row becomes primary; blanks are filled from duplicates; conflicting values keep the primary value and are flagged `conflict-<field>`; tags are unioned; possible duplicates that do not share a match key are flagged `possible-duplicate:*` and left unmerged.
5. **Validate and hand over.** Validate the output against the agreed schema, write the change log and the four reports, and send everything for review. Apply the included revision rounds and release the final files once any balance is paid.

## What's not included

- Ongoing catalog management, monthly retainers, PIM/ERP setup or software subscriptions.
- Writing new product copy, descriptions, SEO metadata or photography; descriptions are trimmed of stray whitespace only and otherwise left as supplied.
- Scraping, data enrichment, competitor price research or filling missing values from the web.
- Inventing missing required fields, prices, categories, barcodes or attributes; missing or unmappable values are flagged for the client instead.
- Correcting values that are wrong but well-formed (for example, a price that is out of date) unless you supply the correction list.
- Merging products that do not share an agreed match key; possible duplicates are flagged for your decision.
- Platform-side import, store migration, feed submission or marketplace setup — the deliverable is the clean CSV and reports.
- Legal, tax, accounting, privacy or compliance advice, and remediation of records subject to specific regulations. You confirm what data you are allowed to share and how long it may be kept.
- Guaranteed sales, traffic, conversion rates, ranking or any other business outcome. The service cleans, maps, deduplicates and documents the catalog you provide.

## Pricing

Fixed fee per catalog, quoted from the intake form and a 20-row preview before work begins. The exact scope is confirmed in the proposal.

| Tier | Typical scope | What's included | Price | Turnaround |
| --- | --- | --- | --- | --- |
| **Audit Lite** | One CSV, up to 150 rows and 15 columns | Data audit and missing-field report; standardized titles and attributes; category mapping; duplicate detection and merge; clean import CSV + change log; validation summary; one canonical taxonomy of up to 10 categories; 1 revision round | **$200** | 3 business days |
| **Standard** | One CSV, up to 1,000 rows and 25 columns | Everything in Audit Lite plus up to 25 canonical categories, EAN-13 barcode validation, weighted title rules, possible-duplicate review, schema file (`import-schema.json`) and reusable pipeline script; 2 revision rounds | **$400** | 4 business days |
| **Multi-store** | Up to 3 CSVs or one CSV up to 5,000 rows and 40 columns | Everything in Standard plus multi-file merge into one catalog, custom match-key rules, up to 50 categories, custom output columns, a walkthrough call and a re-run on one follow-up export within 30 days; 3 revision rounds | **$700** | 5 business days |

Notes on pricing:

- A 50% deposit is due via [Audit Lite $200](https://buy.stripe.com/fZu5kEbjzerHeRS8g03ZM22) · [Standard $400](https://buy.stripe.com/bJe6oIdrHcjz11267S3ZM24) · [Multi-store $700](https://buy.stripe.com/cNi6oI1IZ97n39a1RC3ZM26) before work starts; the balance is due before the final files are released.
- Larger catalogs, additional source files, extra attribute lists or unusual formats are quoted individually; you get a written quote before paying anything.
- Rush delivery (24–48 hours) may be available when capacity allows, at +25% of the tier price, confirmed in writing first. No rush is promised before confirmation.
- Prices are in US dollars and exclude any bank or payment-processor fees.

## Turnaround

- The clock starts when the deposit, the completed intake form and the export file (or a secure link to it) have all been received.
- Standard turnaround is 3 business days for Audit Lite, 4 business days for Standard and 5 business days for Multi-store. Business days exclude weekends and public holidays.
- An audit note with assumptions and any clarifying questions is sent within one business day of receiving the file.
- A first delivery is sent for review; client feedback is due within 5 business days of each delivery.
- If the file or scope changes substantially after the quote, the timeline is re-confirmed in writing.

## Revision policy

- **Audit Lite:** one revision round included.
- **Standard:** two revision rounds included.
- **Multi-store:** three revision rounds included.
- A revision round covers fixes against the agreed scope: corrections to normalization rules, added or renamed aliases within the tier limit, adjusted match-key order, output column order or naming, and regenerated reports.
- Revisions are included for **14 calendar days** after the first delivery. After that window, additional work is quoted at an hourly rate agreed in advance.
- New source files, a new taxonomy, extra columns beyond the tier limit or a major scope change count as a new scope and are quoted separately.
- Each revision round is returned within 2 business days of receiving consolidated feedback.

## Guarantees and limitations

- **Accuracy guarantee:** the delivered clean CSV passes every check listed in the validation summary (row reconciliation, required fields on ready rows, types, patterns, enums, uniqueness, EAN-13 check digits and compare-at rules), and the change log accounts for every merged row and every changed field. If a check in the delivered validation summary is wrong when the file is used as described, we fix it at no charge within the revision window.
- **Scope guarantee:** the deliverable matches the five stages in the proposal and the delivery checklist. Anything outside the agreed scope is quoted before work begins.
- **Client data responsibility:** you confirm you have the right to share the catalog, and that the taxonomy, required fields, attribute lists and match keys you specify are correct. You review the `needs_review` rows, conflict flags and possible-duplicate pairs before importing.
- **No outcome guarantee:** we do not guarantee sales, traffic, conversion, search ranking, marketplace approval, time savings or any other business outcome.
- **Not professional advice:** nothing in this service or the reports is legal, tax, accounting, privacy or compliance advice. Confirm your data-protection obligations, retention period and recordkeeping rules with a qualified professional.
- **Confidentiality:** client files are kept private, are not published as portfolio pieces without written permission, and are deleted on request after the revision window. The public sample uses fictional data only.
- **Liability:** liability is limited to the fee paid for the project.

## Account rail (Lawrence only)

Client contact happens through user.taken.371@gmail.com; invoices and payment collection happen through [Audit Lite $200](https://buy.stripe.com/fZu5kEbjzerHeRS8g03ZM22) · [Standard $400](https://buy.stripe.com/bJe6oIdrHcjz11267S3ZM24) · [Multi-store $700](https://buy.stripe.com/cNi6oI1IZ97n39a1RC3ZM26) (Stripe, PayPal, Wise or bank invoice — whichever rail Lawrence has set up). This kit does not create accounts, send outreach or collect payments on its own. See `README.md` for what Lawrence must set up and `outreach-sequence.md` for ready-to-send templates.
