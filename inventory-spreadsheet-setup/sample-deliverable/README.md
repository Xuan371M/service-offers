# Sample deliverable — Cedar & Clay Goods inventory spreadsheet

A real, worked sample inventory workbook built for a fictional small retailer, **Cedar & Clay Goods**. It proves the Inventory Spreadsheet Setup service can be delivered: SKU and location schema, a stock in/out transaction log with live formulas, reorder points and low-stock flags, an inventory valuation summary and barcode-friendly import instructions.

**SAMPLE DATA — FICTIONAL SHOP.** Cedar & Clay Goods is a made-up shop. Every SKU, barcode, supplier, cost, price, quantity and transaction in this folder is invented for demonstration only. The 12-digit barcodes starting with `200` are fictional and are not valid retail GTIN/UPC codes.

## Files

| File | What it is |
| --- | --- |
| `inventory-setup-sample.xlsx` | The worked sample workbook — 6 sheets: Read Me, SKU & Locations, Transactions, Stock Summary, Valuation Summary, Barcode Import |
| `barcode-import-template.csv` | Barcode-friendly CSV export of the SKU master (header + 12 sample rows, barcodes preserved as text) |
| `build_inventory_sample.mjs` | Deterministic Node + exceljs build script that regenerates the workbook and CSV from the sample data |
| `verify_sample.mjs` | Standalone verifier: structure, formula counts, validation, LibreOffice forced recalculation, stale-cache test, 12 SKU results, valuation by category and location, reconciliation checks, barcode table and CSV |
| `README.md` | This file |

## The fictional client scenario

Cedar & Clay Goods is a small gift and home-goods shop with three locations — **LOC-01 Shop Floor**, **LOC-02 Back Stock** and **LOC-03 Market Booth**. The sample covers 12 SKUs across five categories (Candles, Ceramics, Textiles, Paper, Gift Sets), supplied by five fictional vendors, and 52 stock movements from December 1 to December 22, 2026:

- 22 opening stock `IN` entries across the three locations;
- 1 supplier restock `IN` for CC-1009 (PO-1204, 20 units);
- 27 sales `OUT` entries through the counter, online orders and two weekend markets;
- 2 cycle-count `ADJUST` entries (one chipped mug removed, one towel added).

## Sheet map

| Sheet | What it contains | What calculates |
| --- | --- | --- |
| **Read Me** | What the workbook is, sheet map, formula explanations, sample data notes, assumptions and limits | — |
| **SKU & Locations** | Locations table (ID, name, type, notes) and SKU master: SKU, barcode/UPC (text), description, category, supplier, UOM, unit cost, retail price, home location, reorder point, reorder quantity, lead time, active flag, notes | Margin % = (retail − unit cost) ÷ retail; dropdown validation for category, UOM, home location and active |
| **Transactions** | 52 sample rows plus 148 blank prepared rows: date, type (IN, OUT, ADJUST), SKU, location, quantity, reference, notes | Description and unit cost look up from the SKU master; signed qty is +qty for IN, −qty for OUT and your signed entry for ADJUST; line value = unit cost × signed qty; KPI strip for transactions, units in, units out and net units |
| **Stock Summary** | One formula row per SKU (up to 20 SKUs pulled from the master): stock in, stock out, adjustments, on hand, reorder point, reorder qty, lead time, stock value, average daily out, days of cover, status flag, suggested order qty | Every figure: SUMIFS over Transactions, VLOOKUP from the SKU master, on hand = in − out + adjustments, status flag and suggested order quantity |
| **Valuation Summary** | KPIs linked to Stock Summary; value by category (5 categories + total); value by location (3 locations + total); reconciliation checks; valuation method notes | Category value = SUMIF over Stock Summary; location value = SUMIFS over Transactions signed line values; % of total; reconciliation Yes/Check |
| **Barcode Import** | Six-step instructions for barcode label printers, scanner apps and CSV imports, plus a 12-row table (Barcode, SKU, Description, Location, UOM, Reorder Point) pulled from the SKU master | All six columns via formulas so the table stays in sync with the SKU master |

## Key sample results (verified after LibreOffice recalculation)

**Totals**

- 52 transactions logged; 339 units in, 158 units out, 181 net units on hand.
- 12 SKUs; inventory value **$866.70**; period length 22 days (Dec 1–22, 2026).

**Reorder points and low-stock flags**

Status rules on Stock Summary:

- `OUT OF STOCK` when on hand is 0;
- `LOW STOCK` when on hand is at or below the SKU's reorder point;
- `CHECK LOG` when on hand is negative (missing or duplicate transaction);
- `OK` otherwise.

Suggested order qty equals the SKU's reorder quantity when the status is `LOW STOCK` or `OUT OF STOCK`, otherwise 0.

| SKU | Product | On hand | Reorder point | Status | Suggested order |
| --- | --- | ---: | ---: | --- | ---: |
| CC-1001 | Amber Jar Candle — Cedar & Smoke | 23 | 12 | OK | 0 |
| CC-1002 | Amber Jar Candle — Fig & Bergamot | 5 | 12 | LOW STOCK | 24 |
| CC-1003 | Travel Tin Candle — Pine Trail | 18 | 18 | LOW STOCK | 36 |
| CC-1004 | Speckled Stoneware Mug — Oat | 16 | 8 | OK | 0 |
| CC-1005 | Speckled Stoneware Mug — Moss | 6 | 8 | LOW STOCK | 16 |
| CC-1006 | Small Ceramic Bud Vase — Sand | 9 | 6 | OK | 0 |
| CC-1007 | Linen Tea Towel — Stripe | 20 | 10 | OK | 0 |
| CC-1008 | Cotton Market Tote — Natural | 12 | 10 | OK | 0 |
| CC-1009 | Recycled Notebook — A5 Dot Grid | 59 | 15 | OK | 0 |
| CC-1010 | Letterpress Card Set — Botanicals | 10 | 8 | OK | 0 |
| CC-1011 | Gift Box — Weekend Retreat | 3 | 4 | LOW STOCK | 8 |
| CC-1012 | Gift Box — New Home | 0 | 4 | OUT OF STOCK | 8 |

**Inventory valuation by category**

| Category | Units on hand | Stock value |
| --- | ---: | ---: |
| Candles | 46 | $235.00 |
| Ceramics | 31 | $231.90 |
| Textiles | 32 | $145.20 |
| Paper | 69 | $210.20 |
| Gift Sets | 3 | $44.40 |
| **Total** | **181** | **$866.70** |

**Inventory valuation by location**

| Location | Units on hand | Stock value |
| --- | ---: | ---: |
| LOC-01 Shop Floor | 80 | $383.90 |
| LOC-02 Back Stock | 100 | $477.20 |
| LOC-03 Market Booth | 1 | $5.60 |
| **Total** | **181** | **$866.70** |

All three reconciliation checks on Valuation Summary read **Yes**: category total equals Stock Summary value, location total equals Stock Summary value, and units reconcile across category, location and Stock Summary.

## Barcode-friendly import instructions

1. Fill in the SKU master on **SKU & Locations** first: SKU, Barcode / UPC, Description, UOM, Home location and Reorder point. The Barcode Import table pulls those fields by formula.
2. Copy columns A–F of the Barcode Import table, or use `barcode-import-template.csv` in this folder.
3. Keep the CSV header exactly as shown: `Barcode,SKU,Description,Location,UOM,Reorder Point`. Most label printers and scanner apps match columns by header name.
4. Format the Barcode column as **Text** before pasting codes so leading zeros are preserved and codes are not converted to numbers or scientific notation. The CSV stores every barcode as a 12-digit string.
5. Use your own supplier or GS1 barcodes for real products. The sample codes (`200100100011`, …) are fictional 12-digit numbers starting with 200 and are not valid retail UPC codes; replace them before printing labels.
6. Print one test label and scan it before printing a full sheet. Confirm the scanned code matches the SKU and that the description and location print readably.

## Build and verify

Run from this folder (`outputs/service-offers/inventory-spreadsheet-setup/sample-deliverable/`). The build script needs Node 18+, `exceljs` and (for verification) LibreOffice (`soffice`).

```bash
npm install exceljs        # or set EXCELJS_PATH to a node_modules folder containing exceljs
node build_inventory_sample.mjs
node verify_sample.mjs
```

Real verification output on Node 24.24.0, exceljs 4.4.0 and LibreOffice 24.2 (`soffice --headless` with a temporary profile forcing OOXML recalculation):

```text
PASS  workbook file exists — 45460 bytes
PASS  CSV file exists — 873 bytes
PASS  6 expected sheets exist — Read Me, SKU & Locations, Transactions, Stock Summary, Valuation Summary, Barcode Import
PASS  workbook contains real formulas — 1365 formula cells
PASS  no TODO/TBD/FIXME/lorem/placeholder tokens in workbook cells
PASS  workbook labels the sample as fictional
PASS  SKU master has dropdown validation (category, UOM, location, active) — 200 validation entries
PASS  Transactions has dropdown validation (type, SKU, location) — 600 validation entries
PASS  LibreOffice recalculation produced no error values
PASS  no non-IF formula returns a blank result
PASS  stale cached result is restored by formula recalculation — I7 recalculated to 23
PASS  Transactions KPI: 52 transactions logged — C3=52
PASS  Transactions KPI: 339 units in — F3=339
PASS  Transactions KPI: 158 units out — I3=158
PASS  Transactions KPI: 181 net units — K3=181
PASS  Stock Summary KPI: 12 SKUs listed — C3=12
PASS  Stock Summary KPI: 181 units on hand — F3=181
PASS  Stock Summary KPI: $866.70 stock value — I3=866.7
PASS  Stock Summary KPI: 4 low-stock SKUs — L3=4
PASS  Stock Summary KPI: 1 out-of-stock SKU — O3=1
PASS  Stock Summary period is 22 days — B4=22
PASS  all 12 SKUs: stock in/out, adjustments, on hand, value, status flag and suggested order match — 12/12 SKUs match
PASS  Valuation by category matches hand-computed units and values — 5/5 categories match; total $866.70 / 181 units
PASS  Valuation by location matches hand-computed units and values — 3/3 locations match; total $866.70 / 181 units
PASS  Valuation reconciliation checks all read Yes — C23=Yes C24=Yes C25=Yes
PASS  Valuation KPI links match Stock Summary
PASS  Barcode Import table has 12 rows matching the SKU master — 12/12 barcode rows match
PASS  Barcode Import row 13 is blank (table stops at 12 sample SKUs) — A28=null
PASS  CSV header matches the barcode table header — Barcode,SKU,Description,Location,UOM,Reorder Point
PASS  CSV has 12 data rows with matching barcodes and SKUs — 12 rows
PASS  CSV barcodes are preserved as text (12 digits, no scientific notation)

32 passed, 0 failed
```

The cache check line from the same run: `1365 formula cells recalculated; 14 with cached results compared; mismatches: 0`.

## Assumptions and limits

- Inventory value uses the current unit cost on the SKU master, not a weighted-average or FIFO cost layer. Update the unit cost when supplier prices change; moving-average costing is a separate scope option.
- Stock on hand comes from the transaction log. Missing opening counts or duplicate sales make on-hand wrong; run a physical count and post the difference as an `ADJUST` transaction.
- The model covers quantities and cost value only: no sales tax, freight-in, duties, markdowns, consignment stock, purchase orders, invoicing, label printing or accounting integrations.
- Reorder points and reorder quantities are per-SKU inputs. The sample values are fictional; a real shop should set them from supplier lead time, average daily sales and its chosen safety stock.
- This workbook is an inventory record-keeping and planning tool and general information, not accounting, tax, legal or financial advice. Confirm valuation and record-keeping choices with a qualified professional where needed.

## Reusing this sample for a client project

1. Copy `build_inventory_sample.mjs` and replace the `LOCATIONS`, `SKUS` and `TXNS` arrays with the client's locations, SKU master and opening counts; run it to rebuild the workbook and CSV.
2. Update the expected values in `verify_sample.mjs` to match hand calculations for the client's data, then run it until every check passes.
3. Delete the `SAMPLE DATA — FICTIONAL SHOP` banner from the Read Me and sheet subtitles only in the client's private copy; keep it on the public portfolio copy.
4. Share the workbook and CSV together as the portfolio piece, with the verification summary, and never share a real client's SKU costs or supplier list without written permission.
