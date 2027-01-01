# Sample deliverable — Custom Excel Quote Calculator Build

A real, worked sample of what a client receives from the Custom Excel Quote Calculator Build service. **All data in this folder is fictional sample data**: the business "Cedar & Stone Home Services (sample)", its clients, rates, costs and the three worked scenarios are invented for demonstration and are not real quotes or real business records.

## Files

| File | What it is |
| --- | --- |
| `quote-calculator-sample.xlsx` | Five-sheet Excel workbook: Read Me, Inputs, Quote Calculator, Quote Print, Scenarios |
| `sample-quote-print.pdf` | One-page Letter (612 × 792 pt) PDF proof of the Quote Print sheet |
| `print-preview.png` | Rendered preview of the PDF (935 × 1210 at 110 DPI) used for visual inspection |
| `build_quote_calculator.mjs` | Deterministic build script (Node + exceljs + LibreOffice) that regenerates the workbook, PDF proof and preview |
| `verify_sample.mjs` | Verifier that recalculates the workbook in LibreOffice and checks every deliverable requirement |
| `README.md` | This file: sample overview, sheet map, worked scenarios, assumptions, build/verify commands |

## What the workbook demonstrates

1. **Inputs sheet** — editable business details, labor rates (role, hourly cost, markup %, billed hourly rate formula), material markup, subcontractor markup, sales tax rate on materials, target gross margin, deposit %, travel mileage cost and trip fee cost, with billed travel rates calculated by formula.
2. **Line-item Quote Calculator** — 16 line-item rows with a Type dropdown (Labor, Materials, Travel, Subcontractor). Labor and Travel rows look up cost and markup from Inputs by role/option name; Materials and Subcontractor rows use the Custom unit cost column and apply the markup from Inputs. Each line calculates unit price and line total. The summary block calculates subtotals by type, pre-tax subtotal, materials sales tax, quote total, deposit due, balance due, direct cost subtotal and line-item count.
3. **Margin and break-even indicators** — direct cost subtotal, gross profit, gross margin %, target gross margin %, zero-profit break-even subtotal, price needed for the target margin (direct cost ÷ (1 − target margin)), cushion above that price, price increase needed to hit the target, markup on cost % and a plain-language margin status ("On target" or "Below target — raise price or cut cost").
4. **Print-ready Quote Print sheet** — customer-facing one-page layout that pulls the quote number, dates, client, job, line items, unit prices and totals from the Quote Calculator, hides internal costs and markups, and includes a sample label, terms, acceptance lines and page setup (Letter portrait, fit to one page, print area A1:F40).
5. **Three worked test scenarios** — formula-driven mini-quotes on the Scenarios sheet using the same Inputs rates and line formulas, covering a small repair (A), a medium kitchen refresh (B, also pre-filled in the Quote Calculator) and a larger bathroom + deck project (C).

## Sample rates (Inputs)

| Input | Value |
| --- | --- |
| Lead carpenter | $46.00/hr cost + 55% markup = $71.30/hr billed |
| Apprentice | $26.00/hr cost + 55% markup = $40.30/hr billed |
| Tile setter | $52.00/hr cost + 55% markup = $80.60/hr billed |
| Painter | $30.00/hr cost + 55% markup = $46.50/hr billed |
| Material markup | 30% |
| Subcontractor markup | 15% |
| Sales tax rate on materials | 7.5% |
| Target gross margin | 30% |
| Travel | mileage cost $0.64/mile + 25% = $0.80/mile; trip fee cost $28.00 + 25% = $35.00/trip |
| Deposit | 30% |

## Three worked test scenarios

All amounts are fictional sample data. Values below are the verified results after LibreOffice recalculation (see "Verification" for the command and result).

### Scenario A — Small repair: trim repair and backsplash touch-up

| Line | Type | Item | Qty | Unit | Unit price | Line total |
| --- | --- | --- | ---: | --- | ---: | ---: |
| 1 | Labor | Apprentice | 2 | hr | $40.30 | $80.60 |
| 2 | Labor | Lead carpenter | 3 | hr | $71.30 | $213.90 |
| 3 | Materials | Porcelain tile 12x12 | 4 | ea | $8.45 | $33.80 |
| 4 | Materials | Thin-set mortar 25 lb | 1 | ea | $23.40 | $23.40 |
| 5 | Materials | Sanded grout 10 lb | 1 | ea | $18.98 | $18.98 |
| 6 | Travel | Trip fee | 1 | trip | $35.00 | $35.00 |
| 7 | Travel | Mileage | 18 | mile | $0.80 | $14.40 |

- Labor $294.50 · Materials $76.18 · Travel $49.40 · Subcontractor $0.00
- Pre-tax subtotal **$420.08** · materials sales tax (7.5%) **$5.71** · quote total **$425.79**
- Direct cost $288.12 · gross profit $131.96 · gross margin **31.41%** · target-margin price $411.60 · cushion +$8.48 · status **On target**

### Scenario B — Medium kitchen refresh (pre-filled in Quote Calculator and Quote Print)

| Line | Type | Item | Qty | Unit | Unit price | Line total |
| --- | --- | --- | ---: | --- | ---: | ---: |
| 1 | Labor | Lead carpenter | 6 | hr | $71.30 | $427.80 |
| 2 | Labor | Tile setter | 8 | hr | $80.60 | $644.80 |
| 3 | Labor | Painter | 6 | hr | $46.50 | $279.00 |
| 4 | Materials | Subway tile 3x6 | 45 | sq ft | $5.20 | $234.00 |
| 5 | Materials | Thin-set mortar 50 lb | 2 | ea | $31.20 | $62.40 |
| 6 | Materials | Grout and sealer kit | 1 | ea | $42.25 | $42.25 |
| 7 | Materials | Cabinet paint (quart) | 3 | ea | $24.05 | $72.15 |
| 8 | Materials | Cabinet hardware pack (10 pulls) | 2 | ea | $49.40 | $98.80 |
| 9 | Subcontractor | Electrician | 1 | lump sum | $276.00 | $276.00 |
| 10 | Travel | Trip fee | 1 | trip | $35.00 | $35.00 |
| 11 | Travel | Mileage | 24 | mile | $0.80 | $19.20 |

- Labor $1,351.60 · Materials $509.60 · Travel $54.20 · Subcontractor $276.00
- Pre-tax subtotal **$2,191.40** · materials sales tax (7.5%) **$38.22** · quote total **$2,229.62**
- Deposit due (30%) $668.89 · balance due $1,560.73
- Direct cost $1,547.36 · gross profit $644.04 · gross margin **29.39%** · target-margin price $2,210.51 · cushion −$19.11 · price increase needed $19.11 · status **Below target — raise price or cut cost**

### Scenario C — Larger project: hall bathroom refresh and deck restain

| Line | Type | Item | Qty | Unit | Unit price | Line total |
| --- | --- | --- | ---: | --- | ---: | ---: |
| 1 | Labor | Lead carpenter | 10 | hr | $71.30 | $713.00 |
| 2 | Labor | Tile setter | 16 | hr | $80.60 | $1,289.60 |
| 3 | Labor | Painter | 8 | hr | $46.50 | $372.00 |
| 4 | Materials | Shower wall tile | 70 | sq ft | $7.15 | $500.50 |
| 5 | Materials | Porcelain floor tile | 40 | sq ft | $8.06 | $322.40 |
| 6 | Materials | Thin-set mortar 50 lb | 5 | ea | $31.20 | $156.00 |
| 7 | Materials | Grout and sealer kit | 2 | ea | $42.25 | $84.50 |
| 8 | Materials | Bathroom paint and primer (gal) | 3 | ea | $54.60 | $163.80 |
| 9 | Materials | Deck stain (gal) | 4 | ea | $49.40 | $197.60 |
| 10 | Subcontractor | Plumber | 1 | lump sum | $483.00 | $483.00 |
| 11 | Travel | Trip fee | 3 | trip | $35.00 | $105.00 |
| 12 | Travel | Mileage | 24 | mile | $0.80 | $19.20 |

- Labor $2,374.60 · Materials $1,424.80 · Travel $124.20 · Subcontractor $483.00
- Pre-tax subtotal **$4,406.60** · materials sales tax (7.5%) **$106.86** · quote total **$4,513.46**
- Direct cost $3,147.36 · gross profit $1,259.24 · gross margin **28.58%** · target-margin price $4,496.23 · cushion −$89.63 · price increase needed $89.63 · status **Below target — raise price or cut cost**

## Assumptions and limitations

- Sales tax is applied to the Materials subtotal only, at the rate in `Inputs!B23`. Service businesses should confirm their own tax treatment and adjust the formula if needed.
- Labor billed rate = hourly cost × (1 + markup); material/subcontractor price = cost × (1 + markup); travel price = mileage or trip fee cost × (1 + travel markup). Unit prices and line totals round to cents.
- Gross margin = (pre-tax subtotal − direct cost) ÷ pre-tax subtotal. Direct cost = qty × unit cost for every line (labor at hourly cost, materials at supplier cost, subcontractor at their cost, travel at mileage/trip cost).
- Target-margin price = direct cost ÷ (1 − target gross margin). It is a planning figure, not a guaranteed profit.
- The workbook is a quoting and estimating tool, not accounting, tax, legal or financial advice.

## Build and verify

Requires Node 18+, `exceljs`, LibreOffice (`soffice`), poppler-utils (`pdfinfo`, `pdftotext`, `pdftoppm`) and Python 3 with Pillow (for the preview non-blank check).

```bash
# from sample-deliverable/
npm install exceljs        # or set EXCELJS_PATH=/path/to/node_modules containing exceljs
node build_quote_calculator.mjs
node verify_sample.mjs
```

`build_quote_calculator.mjs` writes `quote-calculator-sample.xlsx`, then loads it, keeps only the Quote Print sheet with formula results frozen to values, exports `sample-quote-print.pdf` through LibreOffice and renders `print-preview.png` with `pdftoppm`.

`verify_sample.mjs` checks the workbook and offer-kit files, recalculates the workbook in LibreOffice with a temporary profile that forces OOXML recalculation (`OOXMLRecalcMode=0`), compares every cached formula result with the recalculated result, runs a stale-cache test (corrupts cached results on the Quote Calculator and all three scenarios and confirms formulas restore the expected values), verifies all three scenarios against the hand-computed totals in this README, checks the Quote Print print setup and customer-facing text, checks the PDF (1 page, Letter, key text present, no spreadsheet error values) and checks the preview PNG dimensions and non-blank variance.

## Verification record

The sample was verified with `node verify_sample.mjs`:

- Workbook: 5 sheets, 423 formula cells; LibreOffice recalculation produced 0 error values and 0 mismatches between cached and recalculated results.
- Stale-cache test: all 14 corrupted cells restored to the correct values by formula recalculation.
- Scenarios A/B/C: all subtotals, tax, total, direct cost, gross profit, gross margin, target-margin price, cushion and margin status match the hand-computed values above.
- Quote Print: print area A1:F40, fit to one page wide, portrait Letter; no internal costs or markups shown; PDF 1 page, 612 × 792 pt, all key text present; preview PNG 935 × 1210, non-blank, visually inspected.
- All 123 verifier checks passed with 0 failures.
