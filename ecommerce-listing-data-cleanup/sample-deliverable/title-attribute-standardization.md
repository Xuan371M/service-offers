# Standardized titles and attribute values

**FICTIONAL SAMPLE DATA — Fern & Field Home Goods (synthetic catalog; not real products, prices or people)**

Rules applied to `source-export.csv` on 2026-12-31. Every change is also recorded line by line in `change-log.csv`.

## Title rules

1. Trim and collapse repeated whitespace.
2. Expand the abbreviation `w/` to `with`.
3. Remove leading or trailing promotional noise words (`NEW`, `SALE`, `HOT ITEM`, `BEST SELLER`, `FREE SHIPPING`).
4. Collapse an adjacent repeated word (`Bin Bin` → `Bin`).
5. Convert ALL CAPS or all-lowercase titles to title case; short joining words stay lowercase and units (`oz`, `in`, `cm`, `mm`, `ml`, `qt`, `pk`, `l`) stay lowercase.
6. Remove spaces before punctuation.
7. Flag any title shorter than 10 or longer than 80 characters as `title-length-review` instead of inventing words.

### Title rule counts (raw rows touched)

| Rule | Rows changed |
| --- | --- |
| `title-abbreviation` | 2 |
| `title-case` | 6 |
| `title-duplicate-word` | 1 |
| `title-noise` | 2 |
| `title-standardize` | 2 |

### Title examples (before → after)

| Source row | SKU | Before | After |
| --- | --- | --- | --- |
| 2 | FF-1001 | `  STONEWARE   MUG  ` | `Stoneware Mug` |
| 3 | FF-1002 | `stoneware mug` | `Stoneware Mug` |
| 6 | FF-1004 | `NEW Ribbed Glass Tumbler Set of 4` | `Ribbed Glass Tumbler Set of 4` |
| 8 | FF-1006 | `Insulated Travel Tumbler w/ Lid` | `Insulated Travel Tumbler with Lid` |
| 9 | FF-1007 | `BAMBOO LID TUMBLER` | `Bamboo Lid Tumbler` |
| 14 | FF-1013 | `Bamboo Serving Board Small  ` | `Bamboo Serving Board Small` |
| 16 | FF-1015 | `LINEN NAPKIN SET` | `Linen Napkin Set` |
| 20 | FF-1021 | `stoneware baking dish` | `Stoneware Baking Dish` |
| 25 | FF-1032 | `CHUNKY KNIT THROW BLANKET` | `Chunky Knit Throw Blanket` |
| 28 | FF-1035 | `Cotton  Pillow  Cover` | `Cotton Pillow Cover` |
| 43 | FF-1063 | `Stoneware Table Vase SALE` | `Stoneware Table Vase` |
| 48 | FF-1073 | `Linen Storage Bin Bin` | `Linen Storage Bin` |
| 49 | FF-1080 | `Linen Table Runner w/ Hemmed Edge` | `Linen Table Runner with Hemmed Edge` |

### Titles flagged for review

| SKU | Source row(s) | Standardized title | Length | Flag |
| --- | --- | --- | --- | --- |
| FF-1005 | 7 | `Mug` | 3 | title-length-review |
| FF-1062 | 41 | `` | 0 | missing-title |
| FF-1092 | 57 | `Bamboo Plant Stand for Indoor Plants and Patio Balcony Garden Decor with Drainage Hole and Sauna` | 96 | title-length-review |

## Attribute rules

| Field | Rule | Canonical values |
| --- | --- | --- |
| `sku` | Trim, remove internal spaces, uppercase | `FF-####` |
| `handle` | Lowercase, spaces/underscores to hyphen, collapse repeated hyphens | `lowercase-with-hyphens` |
| `category` | Map raw value or alias to the canonical three-level taxonomy | See `taxonomy.json` |
| `tags` | Split on comma, semicolon or pipe; lowercase; spaces to hyphens; deduplicate and sort | Comma-separated |
| `price`, `compare_at_price` | Strip `$`, `USD`, commas and spaces; round half-up to 2 decimals | Decimal with 2 places |
| `currency` | Map aliases to ISO code | `USD` |
| `size` | Map aliases (`8oz`, `8 OZ`, `sm`, `med`, `lg`, `4-pack`) | See `taxonomy.json` |
| `color` | Map aliases (`charcoal grey`, `off white`, `navy blue`, `sage green`, `blush pink`) | See `taxonomy.json` |
| `material` | Map aliases (`stone ware`, `organic cotton`, `wool blend`, `rPET`) | See `taxonomy.json` |
| `weight_g` | Parse grams or kilograms (`0.42 kg` → 420; `420g` → 420) to whole grams | Integer grams |
| `barcode` | Trim; validate 13 digits and EAN-13 check digit; flag invalid values | 13-digit EAN-13 |
| `status` | Map case variants to lowercase enum | `active`, `draft`, `archived` |
| `inventory_qty` | Strip the word `units`, parse integer | Integer |
| `vendor` | Trim and normalize casing to `Fern & Field` | `Fern & Field` |

### Attribute examples (before → after)

| Source row | SKU | Field | Before | After |
| --- | --- | --- | --- | --- |
| 2 | FF-1001 | `price` | `$18.00` | `18.00` |
| 2 | FF-1001 | `compare_at_price` | `$22.00` | `22.00` |
| 2 | FF-1001 | `currency` | `usd` | `USD` |
| 2 | FF-1001 | `size` | `12oz` | `12 oz` |
| 2 | FF-1001 | `color` | `charcoal grey` | `Charcoal` |
| 2 | FF-1001 | `material` | `stone ware` | `Stoneware` |
| 2 | FF-1001 | `weight_g` | `420g` | `420` |
| 2 | FF-1001 | `status` | `Active` | `active` |
| 2 | FF-1001 | `inventory_qty` | `34 units` | `34` |
| 2 | FF-1001 | `tags` | `Mug \| Ceramic \| Charcoal \| Kitchen` | `ceramic, charcoal, kitchen, mug` |
| 2 | FF-1001 | `vendor` | `fern & field` | `Fern & Field` |
| 3 | FF-1002 | `price` | `18` | `18.00` |
| 3 | FF-1002 | `compare_at_price` | `22` | `22.00` |
| 3 | FF-1002 | `size` | `12 OZ` | `12 oz` |
| 3 | FF-1002 | `color` | `off white` | `Ivory` |
| 3 | FF-1002 | `weight_g` | `0.42 kg` | `420` |
| 3 | FF-1002 | `status` | `ACTIVE` | `active` |
| 3 | FF-1002 | `tags` | `mug, ceramic, ivory, kitchen` | `ceramic, ivory, kitchen, mug` |
| 3 | FF-1002 | `vendor` | `FERN & FIELD` | `Fern & Field` |
| 4 | FF-1003 | `price` | `USD 14.00` | `14.00` |
| 4 | FF-1003 | `size` | `16oz` | `16 oz` |
| 4 | FF-1003 | `color` | `clear` | `Clear` |
| 4 | FF-1003 | `material` | `glass` | `Glass` |
| 4 | FF-1003 | `tags` | `tumbler, glass, clear, kitchen` | `clear, glass, kitchen, tumbler` |
| 5 | FF-1001 | `sku` | `ff-1001 ` | `FF-1001` |
| 5 | FF-1001 | `price` | `$17.50` | `17.50` |
| 5 | FF-1001 | `compare_at_price` | `$22.00` | `22.00` |
| 5 | FF-1001 | `currency` | `usd` | `USD` |
| 5 | FF-1001 | `size` | `12oz` | `12 oz` |
| 5 | FF-1001 | `color` | `charcoal grey` | `Charcoal` |
| 5 | FF-1001 | `material` | `stone ware` | `Stoneware` |
| 5 | FF-1001 | `weight_g` | `420g` | `420` |
| 5 | FF-1001 | `tags` | `Mug \| Ceramic \| Charcoal \| Kitchen` | `ceramic, charcoal, kitchen, mug` |
| 6 | FF-1004 | `price` | `$48.00` | `48.00` |
| 6 | FF-1004 | `compare_at_price` | `$56.00` | `56.00` |
| 6 | FF-1004 | `currency` | `usd` | `USD` |
| 6 | FF-1004 | `size` | `set of 4` | `Set of 4` |
| 6 | FF-1004 | `weight_g` | `1.24 kg` | `1240` |
| 6 | FF-1004 | `tags` | `Tumbler, Glass, Clear, Set` | `clear, glass, set, tumbler` |
| 7 | FF-1005 | `price` | `$12.00` | `12.00` |

### Standardized attribute distribution (output rows)

| Field | Values across output rows |
| --- | --- |
| `size` | 12 oz (3), 16 oz (3), 4 oz (1), 8 oz (2), Large (17), Medium (12), Set of 2 (1), Set of 4 (5), Small (5) |
| `color` | Blush (2), Charcoal (3), Clear (3), Ivory (8), Natural (11), Navy (4), Oatmeal (5), Sage (7), Terracotta (6) |
| `material` | Bamboo (4), Beeswax (1), Ceramic (7), Cotton (10), Glass (3), Jute (2), Linen (7), Recycled PET (1), Soy Wax (3), Stainless Steel (1), Stoneware (9), Wool (1) |
| `status` | active (46), draft (2) |
| `currency` | USD (48) |

_Prepared 2026-12-31 from fictional sample data. Attribute values are normalized only when they match an approved alias in `taxonomy.json`; anything else is kept as-is and flagged, never guessed._
