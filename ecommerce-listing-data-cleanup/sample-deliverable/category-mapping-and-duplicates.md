# Category mapping and duplicate handling

**FICTIONAL SAMPLE DATA — Fern & Field Home Goods (synthetic catalog; not real products, prices or people)**

Category mapping and duplicate decisions for `source-export.csv`, prepared 2026-12-31. Canonical categories and aliases live in `taxonomy.json`; every decision is also written to `change-log.csv`.

## Category mapping

Raw category strings are matched case-insensitively against the canonical paths and approved aliases in `taxonomy.json` (with `>` and `/` separators normalized). Unmatched values are **not** guessed: the row keeps a blank `category_id` and is flagged `unmapped-category` and `needs_review`.

| Raw category value | Category ID | Canonical path | Raw rows | Result |
| --- | --- | --- | --- | --- |
| `Baking Dishes` | `home-living/kitchen-dining/cookware` | `Home & Living > Kitchen & Dining > Cookware` | 1 | mapped |
| `Baskets` | `home-living/storage/baskets` | `Home & Living > Storage > Baskets` | 2 | mapped |
| `bath` | `home-living/bath/towels` | `Home & Living > Bath > Towels` | 1 | mapped |
| `Bath Towels` | `home-living/bath/towels` | `Home & Living > Bath > Towels` | 2 | mapped |
| `Bedding > Pillows` | `home-living/bedding/pillows` | `Home & Living > Bedding > Pillows` | 1 | mapped |
| `Bedding > Throws` | `home-living/bedding/throw-blankets` | `Home & Living > Bedding > Throw Blankets` | 1 | mapped |
| `Blankets` | `home-living/bedding/throw-blankets` | `Home & Living > Bedding > Throw Blankets` | 2 | mapped |
| `Candles` | `home-living/decor/candles` | `Home & Living > Decor > Candles` | 2 | mapped |
| `candles` | `home-living/decor/candles` | `Home & Living > Decor > Candles` | 1 | mapped |
| `cookware` | `home-living/kitchen-dining/cookware` | `Home & Living > Kitchen & Dining > Cookware` | 1 | mapped |
| `Cookware > Baking Dishes` | `home-living/kitchen-dining/cookware` | `Home & Living > Kitchen & Dining > Cookware` | 1 | mapped |
| `Drinkware` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 1 | mapped |
| `drinkware` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 2 | mapped |
| `Drinkware > Tumblers` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 2 | mapped |
| `espresso cups` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 1 | mapped |
| `garden planters` | `outdoor/garden/planters` | `Outdoor > Garden > Planters` | 1 | mapped |
| `Gift Sets` | — | — | 1 | **unmapped → needs_review** |
| `hand towels` | `home-living/bath/towels` | `Home & Living > Bath > Towels` | 1 | mapped |
| `Home Decor > Candles` | `home-living/decor/candles` | `Home & Living > Decor > Candles` | 1 | mapped |
| `Home Decor > Vases` | `home-living/decor/vases` | `Home & Living > Decor > Vases` | 1 | mapped |
| `Mugs` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 2 | mapped |
| `napkins` | `home-living/tabletop/table-linens` | `Home & Living > Tabletop > Table Linens` | 1 | mapped |
| `New Arrivals` | — | — | 1 | **unmapped → needs_review** |
| `pillow covers` | `home-living/bedding/pillows` | `Home & Living > Bedding > Pillows` | 1 | mapped |
| `Pillows` | `home-living/bedding/pillows` | `Home & Living > Bedding > Pillows` | 1 | mapped |
| `Placemats` | `home-living/tabletop/table-linens` | `Home & Living > Tabletop > Table Linens` | 2 | mapped |
| `Planters` | `outdoor/garden/planters` | `Outdoor > Garden > Planters` | 3 | mapped |
| `planters` | `outdoor/garden/planters` | `Outdoor > Garden > Planters` | 1 | mapped |
| `platters` | `home-living/kitchen-dining/serveware` | `Home & Living > Kitchen & Dining > Serveware` | 1 | mapped |
| `serveware` | `home-living/kitchen-dining/serveware` | `Home & Living > Kitchen & Dining > Serveware` | 2 | mapped |
| `Serveware > Boards` | `home-living/kitchen-dining/serveware` | `Home & Living > Kitchen & Dining > Serveware` | 1 | mapped |
| `Serveware > Bowls` | `home-living/kitchen-dining/serveware` | `Home & Living > Kitchen & Dining > Serveware` | 1 | mapped |
| `Serveware > Platters` | `home-living/kitchen-dining/serveware` | `Home & Living > Kitchen & Dining > Serveware` | 2 | mapped |
| `storage` | `home-living/storage/baskets` | `Home & Living > Storage > Baskets` | 1 | mapped |
| `Storage > Baskets` | `home-living/storage/baskets` | `Home & Living > Storage > Baskets` | 1 | mapped |
| `storage baskets` | `home-living/storage/baskets` | `Home & Living > Storage > Baskets` | 1 | mapped |
| `Table Linens` | `home-living/tabletop/table-linens` | `Home & Living > Tabletop > Table Linens` | 2 | mapped |
| `table linens` | `home-living/tabletop/table-linens` | `Home & Living > Tabletop > Table Linens` | 1 | mapped |
| `table runners` | `home-living/tabletop/table-linens` | `Home & Living > Tabletop > Table Linens` | 1 | mapped |
| `Taper Candles` | `home-living/decor/candles` | `Home & Living > Decor > Candles` | 1 | mapped |
| `throw blankets` | `home-living/bedding/throw-blankets` | `Home & Living > Bedding > Throw Blankets` | 1 | mapped |
| `Towels` | `home-living/bath/towels` | `Home & Living > Bath > Towels` | 1 | mapped |
| `Tumblers` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 1 | mapped |
| `tumblers` | `home-living/kitchen-dining/drinkware` | `Home & Living > Kitchen & Dining > Drinkware` | 1 | mapped |
| `vase` | `home-living/decor/vases` | `Home & Living > Decor > Vases` | 1 | mapped |
| `Vases` | `home-living/decor/vases` | `Home & Living > Decor > Vases` | 2 | mapped |
| `vases` | `home-living/decor/vases` | `Home & Living > Decor > Vases` | 1 | mapped |

### Unmapped categories flagged for the client

| SKU | Source row(s) | Raw value(s) | Action needed |
| --- | --- | --- | --- |
| FF-1090 | 54 | `Gift Sets` | Confirm the canonical category, then re-run the pipeline |
| FF-1091 | 55 | `New Arrivals` | Confirm the canonical category, then re-run the pipeline |

## Duplicate handling

Duplicate match keys are checked in this order and rows sharing any key are merged into one output row:

1. **Normalized SKU** — trim, remove spaces, uppercase.
2. **Normalized handle** — lowercase slug.
3. **Title + variant** — standardized title (case-insensitive) plus canonical size, color and material when all four are present.

Merge rules: the most complete row (most populated fields, tie-break lowest source row) becomes the primary row. Blank fields in the primary are filled from the duplicate and logged as `fill-from-duplicate`. When both rows have a value and they differ, the primary value is kept, the difference is logged as `conflict-kept-primary` and the row is flagged `conflict-<field>` for the client to confirm. Tags are unioned across the group. Near-duplicates that share title, size and color but differ in material or SKU are flagged `possible-duplicate:*` and **not** merged.

**Result:** 12 duplicate rows merged across 12 groups; 61 input rows → 49 output rows.

### Duplicate groups merged

| Group | Primary SKU | Match key | Source rows | Rows in group | Fields filled from duplicate | Conflicts kept for review |
| --- | --- | --- | --- | --- | --- | --- |
| D01 | FF-1001 | sku | 2, 5 | 2 | — | inventory_qty: kept `34` over `30` (row 5); price: kept `18.00` over `17.50` (row 5) |
| D02 | FF-1002 | sku | 3, 11 | 2 | — | — |
| D03 | FF-1004 | sku | 6, 61 | 2 | — | inventory_qty: kept `18` over `16` (row 61) |
| D04 | FF-1010 | sku | 10, 17 | 2 | — | inventory_qty: kept `14` over `12` (row 17) |
| D05 | FF-1012 | title+variant | 13, 46 | 2 | — | handle: kept `bamboo-serving-board-large-natural` over `bamboo-serving-board-large` (row 46); sku: kept `FF-1012` over `FF-9101` (row 46) |
| D06 | FF-1030 | handle | 22, 24 | 2 | — | price: kept `68.00` over `66.00` (row 24); sku: kept `FF-1030` over `FF-9030` (row 24) |
| D07 | FF-1040 | handle | 29, 31 | 2 | — | sku: kept `FF-1040` over `FF-9040` (row 31) |
| D08 | FF-1050 | sku | 34, 36 | 2 | — | — |
| D09 | FF-1060 | sku | 39, 42 | 2 | — | — |
| D10 | FF-1070 | title+variant | 44, 51 | 2 | — | handle: kept `woven-jute-basket-large-natural` over `woven-jute-basket-large` (row 51); price: kept `48.00` over `46.00` (row 51); sku: kept `FF-1070` over `FF-9102` (row 51) |
| D11 | FF-1082 | sku | 52, 56 | 2 | — | — |
| D12 | FF-1094 | sku | 59, 60 | 2 | — | — |

### Possible duplicates flagged, not merged

| SKU | Source row(s) | Title | Size | Color | Material | Flag |
| --- | --- | --- | --- | --- | --- | --- |
| FF-1090 | 54 | Ceramic Planter | Medium | Terracotta | Ceramic | possible-duplicate:FF-1095 |
| FF-1095 | 62 | Ceramic Planter | Medium | Terracotta | Stoneware | possible-duplicate:FF-1090 |

These rows share the same standardized title, size and color but differ in material or SKU, so they were kept separate and flagged for a human decision.

### Conflict flags

| SKU | Source row(s) | Conflict flags | All flags |
| --- | --- | --- | --- |
| FF-1001 | 2;5 | conflict-inventory_qty, conflict-price | barcode-invalid; conflict-inventory_qty; conflict-price |
| FF-1004 | 6;61 | conflict-inventory_qty | conflict-inventory_qty |
| FF-1010 | 10;17 | conflict-inventory_qty | conflict-inventory_qty |
| FF-1012 | 13;46 | conflict-handle, conflict-sku | conflict-handle; conflict-sku |
| FF-1030 | 22;24 | conflict-price, conflict-sku | conflict-price; conflict-sku |
| FF-1040 | 29;31 | conflict-sku | conflict-sku |
| FF-1070 | 44;51 | conflict-handle, conflict-price, conflict-sku | conflict-handle; conflict-price; conflict-sku |

_Prepared 2026-12-31 from fictional sample data._
