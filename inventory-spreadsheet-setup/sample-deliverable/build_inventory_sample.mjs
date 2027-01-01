#!/usr/bin/env node
// Builds the sample deliverable for the Inventory Spreadsheet Setup service offer.
// Fictional sample data only: Cedar & Clay Goods is a made-up shop and every SKU,
// barcode, cost, quantity and transaction below is invented for demonstration.
//
// Usage (from sample-deliverable/):
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules directory containing exceljs
//   node build_inventory_sample.mjs
//
// Outputs:
//   inventory-setup-sample.xlsx     — 6 sheets: Read Me, SKU & Locations, Transactions,
//                                      Stock Summary, Valuation Summary, Barcode Import
//   barcode-import-template.csv     — barcode-friendly CSV export of the SKU master
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
function loadExcelJS() {
  const candidates = [
    process.env.EXCELJS_PATH,
    path.join(here, "node_modules"),
    path.join(process.cwd(), "node_modules"),
  ].filter(Boolean);
  for (const base of candidates) {
    try { return require(path.join(base, "exceljs")); } catch { /* try next */ }
  }
  try { return require("exceljs"); } catch { /* fall through */ }
  console.error("ERROR: exceljs not found. Run `npm install exceljs` here or set EXCELJS_PATH to a node_modules folder containing exceljs.");
  process.exit(1);
}
const ExcelJS = loadExcelJS();

const C = {
  navy: "FF1F2937",
  teal: "FF0F766E",
  tealLight: "FFCCFBF1",
  mint: "FFD1FAE5",
  mintText: "FF065F46",
  amber: "FFFEF3C7",
  amberText: "FF92400E",
  red: "FFFEE2E2",
  redText: "FF991B1B",
  blue: "FFDBEAFE",
  blueText: "FF1E40AF",
  gray: "FFF8FAFC",
  border: "FFE2E8F0",
  text: "FF1F2937",
  muted: "FF64748B",
  white: "FFFFFFFF",
};
const FONT = "Calibri";
const thin = { style: "thin", color: { argb: C.border } };
const box = { top: thin, left: thin, bottom: thin, right: thin };
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const setCols = (ws, widths) => (ws.columns = widths.map((w) => ({ width: w })));
const money = (c) => (c.numFmt = '"$"#,##0.00');
const pct1 = (c) => (c.numFmt = "0.0%");
const pct0 = (c) => (c.numFmt = "0%");
const dateFmt = (c) => (c.numFmt = "yyyy-mm-dd");

function styleTitle(ws, text, cols, sub = null) {
  ws.mergeCells(1, 1, 1, cols);
  const t = ws.getCell(1, 1);
  t.value = text;
  t.font = { name: FONT, size: 16, bold: true, color: { argb: C.white } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.navy } };
  t.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 32;
  if (sub) {
    ws.mergeCells(2, 1, 2, cols);
    const s = ws.getCell(2, 1);
    s.value = sub;
    s.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } };
    s.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
    ws.getRow(2).height = 24;
  }
}
function band(ws, row, text, cols, fill = C.tealLight, color = C.teal, firstCol = 1) {
  ws.mergeCells(row, firstCol, row, firstCol + cols - 1);
  const c = ws.getCell(row, firstCol);
  c.value = text;
  c.font = { name: FONT, size: 11, bold: true, color: { argb: color } };
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
  c.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(row).height = 22;
}
function styleHeaderRow(ws, row, cols, fill = C.navy, firstCol = 1) {
  for (let i = firstCol; i < firstCol + cols; i++) {
    const cell = ws.getCell(row, i);
    cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = box;
  }
  ws.getRow(row).height = 30;
}
function kpi(ws, row, col, label, formula, result, { labelSpan = 2, numFmt = null, fill = C.gray } = {}) {
  if (labelSpan > 1) ws.mergeCells(row, col, row, col + labelSpan - 1);
  const l = ws.getCell(row, col);
  l.value = label;
  l.font = { name: FONT, size: 9, bold: true, color: { argb: C.muted } };
  l.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
  l.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
  const v = ws.getCell(row, col + labelSpan);
  v.value = { formula, result };
  v.font = { name: FONT, size: 12, bold: true, color: { argb: C.text } };
  v.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
  v.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  if (numFmt) v.numFmt = numFmt;
  for (let i = 0; i < labelSpan + 1; i++) ws.getCell(row, col + i).border = box;
  ws.getRow(row).height = 24;
}
function styleData(c, { wrap = false, align = "left", fill = null, bold = false } = {}) {
  c.font = { name: FONT, size: 10.5, bold, color: { argb: C.text } };
  c.alignment = { vertical: "top", horizontal: align, wrapText: wrap };
  c.border = box;
  if (fill) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
}
function styleInput(c, opts = {}) {
  styleData(c, { ...opts, fill: C.amber });
  c.font = { name: FONT, size: 10.5, color: { argb: C.amberText } };
}
function styleCalc(c, opts = {}) {
  styleData(c, { ...opts, fill: C.gray });
}

const LOCATIONS = [
  ["LOC-01", "Shop Floor", "Retail floor", "Front counter, shelves and window display"],
  ["LOC-02", "Back Stock", "Stockroom", "Reserve stock, receiving and packing bench"],
  ["LOC-03", "Market Booth", "Pop-up stall", "Weekend market table and display crates"],
];
const CATEGORIES = ["Candles", "Ceramics", "Textiles", "Paper", "Gift Sets"];
const UOMS = ["Each", "Pack", "Box"];
const SKUS = [
  ["CC-1001", "200100100011", "Amber Jar Candle — Cedar & Smoke, 8 oz", "Candles", "Northlight Candle Co.", "Each", 6.4, 18, "LOC-01", 12, 24, 7, "Yes", "Best seller; order with CC-1002 to fill a case"],
  ["CC-1002", "200100200028", "Amber Jar Candle — Fig & Bergamot, 8 oz", "Candles", "Northlight Candle Co.", "Each", 6.4, 18, "LOC-01", 12, 24, 7, "Yes", "Seasonal scent; review stock weekly"],
  ["CC-1003", "200100300035", "Travel Tin Candle — Pine Trail", "Candles", "Northlight Candle Co.", "Each", 3.1, 9, "LOC-02", 18, 36, 7, "Yes", "Market booth staple"],
  ["CC-1004", "200100400042", "Speckled Stoneware Mug — Oat", "Ceramics", "Kiln & Co. Studio", "Each", 8.25, 24, "LOC-01", 8, 16, 10, "Yes", "Log breakage as an ADJUST transaction"],
  ["CC-1005", "200100500059", "Speckled Stoneware Mug — Moss", "Ceramics", "Kiln & Co. Studio", "Each", 8.25, 24, "LOC-01", 8, 16, 10, "Yes", "Pairs with the Oat mug"],
  ["CC-1006", "200100600066", "Small Ceramic Bud Vase — Sand", "Ceramics", "Kiln & Co. Studio", "Each", 5.6, 16, "LOC-01", 6, 12, 10, "Yes", "Gift wrap available"],
  ["CC-1007", "200100700073", "Linen Tea Towel — Stripe", "Textiles", "Loom & Thread", "Each", 4.2, 14, "LOC-01", 10, 20, 14, "Yes", "Wash before display"],
  ["CC-1008", "200100800080", "Cotton Market Tote — Natural", "Textiles", "Loom & Thread", "Each", 5.1, 16, "LOC-01", 10, 20, 14, "Yes", "Popular add-on for gift boxes"],
  ["CC-1009", "200100900097", "Recycled Notebook — A5 Dot Grid", "Paper", "Paper Mill Press", "Each", 2.8, 9, "LOC-01", 15, 30, 5, "Yes", "Fast mover; check weekly"],
  ["CC-1010", "200101000010", "Letterpress Card Set — Botanicals", "Paper", "Paper Mill Press", "Pack", 4.5, 14, "LOC-02", 8, 16, 5, "Yes", "Pack of six cards and envelopes"],
  ["CC-1011", "200101100027", "Gift Box — Weekend Retreat", "Gift Sets", "Harbor Giftworks", "Box", 14.8, 42, "LOC-02", 4, 8, 12, "Yes", "Assembled in store from candle, towel and card"],
  ["CC-1012", "200101200034", "Gift Box — New Home", "Gift Sets", "Harbor Giftworks", "Box", 16.2, 46, "LOC-03", 4, 8, 12, "Yes", "Market booth exclusive in December"],
];
const TXNS = [
  // Opening stock counts, 2026-12-01
  [utc(2026, 12, 1), "IN", "CC-1001", "LOC-01", 30, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1001", "LOC-02", 12, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1002", "LOC-01", 24, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1003", "LOC-02", 18, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1003", "LOC-03", 20, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1004", "LOC-01", 10, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1004", "LOC-02", 16, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1005", "LOC-01", 18, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1006", "LOC-01", 12, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1006", "LOC-03", 4, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1007", "LOC-01", 24, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1007", "LOC-02", 5, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1007", "LOC-03", 3, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1008", "LOC-01", 17, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1008", "LOC-03", 3, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1009", "LOC-01", 44, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1009", "LOC-02", 15, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1009", "LOC-03", 6, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1010", "LOC-02", 16, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1010", "LOC-03", 4, "OPEN-2026-12", "Opening stock at market booth"],
  [utc(2026, 12, 1), "IN", "CC-1011", "LOC-02", 10, "OPEN-2026-12", "Opening stock count"],
  [utc(2026, 12, 1), "IN", "CC-1012", "LOC-03", 8, "OPEN-2026-12", "Opening stock at market booth"],
  // Sales and market movements
  [utc(2026, 12, 5), "OUT", "CC-1001", "LOC-01", 8, "SALE-1205", "Counter sales"],
  [utc(2026, 12, 5), "OUT", "CC-1004", "LOC-01", 5, "SALE-1205", "Counter sales"],
  [utc(2026, 12, 5), "OUT", "CC-1009", "LOC-01", 12, "SALE-1205", "Counter sales"],
  [utc(2026, 12, 5), "OUT", "CC-1011", "LOC-02", 4, "SALE-1205", "Online order packed from back stock"],
  [utc(2026, 12, 7), "OUT", "CC-1003", "LOC-03", 10, "MARKET-1207", "Weekend market sales"],
  [utc(2026, 12, 7), "OUT", "CC-1006", "LOC-03", 3, "MARKET-1207", "Weekend market sales"],
  [utc(2026, 12, 7), "OUT", "CC-1007", "LOC-03", 3, "MARKET-1207", "Weekend market sales"],
  [utc(2026, 12, 7), "OUT", "CC-1010", "LOC-03", 4, "MARKET-1207", "Weekend market sales"],
  [utc(2026, 12, 7), "OUT", "CC-1012", "LOC-03", 4, "MARKET-1207", "Weekend market sales"],
  [utc(2026, 12, 10), "OUT", "CC-1002", "LOC-01", 10, "SALE-1210", "Counter sales"],
  [utc(2026, 12, 10), "OUT", "CC-1005", "LOC-01", 7, "SALE-1210", "Counter sales"],
  [utc(2026, 12, 10), "OUT", "CC-1007", "LOC-01", 6, "SALE-1210", "Counter sales"],
  [utc(2026, 12, 10), "OUT", "CC-1009", "LOC-01", 8, "SALE-1210", "Counter sales"],
  [utc(2026, 12, 12), "OUT", "CC-1003", "LOC-03", 10, "MARKET-1212", "Weekend market sales"],
  [utc(2026, 12, 12), "OUT", "CC-1008", "LOC-03", 3, "MARKET-1212", "Weekend market sales"],
  [utc(2026, 12, 12), "OUT", "CC-1009", "LOC-03", 6, "MARKET-1212", "Weekend market sales"],
  [utc(2026, 12, 12), "OUT", "CC-1012", "LOC-03", 4, "MARKET-1212", "Weekend market sales"],
  [utc(2026, 12, 14), "OUT", "CC-1001", "LOC-01", 6, "SALE-1214", "Counter sales"],
  [utc(2026, 12, 14), "OUT", "CC-1004", "LOC-01", 4, "SALE-1214", "Counter sales"],
  [utc(2026, 12, 14), "OUT", "CC-1007", "LOC-01", 4, "SALE-1214", "Counter sales"],
  [utc(2026, 12, 17), "OUT", "CC-1002", "LOC-01", 9, "SALE-1217", "Counter sales"],
  [utc(2026, 12, 17), "OUT", "CC-1005", "LOC-01", 5, "SALE-1217", "Counter sales"],
  [utc(2026, 12, 17), "OUT", "CC-1010", "LOC-02", 6, "SALE-1217", "Online order packed from back stock"],
  [utc(2026, 12, 17), "OUT", "CC-1011", "LOC-02", 3, "SALE-1217", "Online order packed from back stock"],
  [utc(2026, 12, 18), "IN", "CC-1009", "LOC-02", 20, "PO-1204", "Supplier restock, Paper Mill Press"],
  [utc(2026, 12, 20), "OUT", "CC-1001", "LOC-01", 5, "SALE-1220", "Counter sales"],
  [utc(2026, 12, 20), "OUT", "CC-1008", "LOC-01", 5, "SALE-1220", "Counter sales"],
  [utc(2026, 12, 20), "OUT", "CC-1006", "LOC-01", 4, "SALE-1220", "Counter sales"],
  [utc(2026, 12, 22), "ADJUST", "CC-1004", "LOC-01", -1, "COUNT-1222", "Cycle count: one mug chipped and removed from sale"],
  [utc(2026, 12, 22), "ADJUST", "CC-1007", "LOC-02", 1, "COUNT-1222", "Cycle count: one towel found in unpacking"],
];

const MASTER_START = 11;
const MASTER_END = 60;
const TXN_START = 6;
const TXN_END = 205;
const STOCK_START = 7;
const STOCK_END = 26;
const BARCODE_START = 16;
const BARCODE_END = 35;
const LOC_START = 5;
const LOC_END = 7;
const MASTER = `'SKU & Locations'!$A$${MASTER_START}:$O$${MASTER_END}`;

const wb = new ExcelJS.Workbook();
wb.creator = "Fieldnote";
wb.lastModifiedBy = "Fieldnote";
wb.title = "Cedar & Clay Goods — Inventory Spreadsheet Sample";
wb.description = "Fictional sample inventory workbook: SKU and location schema, stock in/out transaction log with formulas, reorder point and low-stock flags, inventory valuation summary and barcode-friendly import.";
wb.created = utc(2026, 12, 31);

// ============================================================
// Read Me
// ============================================================
{
  const ws = wb.addWorksheet("Read Me", { views: [{ showGridLines: false }] });
  setCols(ws, [26, 30, 34, 34, 24]);
  styleTitle(ws, "Cedar & Clay Goods — Inventory Spreadsheet Sample", 5, "SAMPLE DATA — FICTIONAL SHOP. Cedar & Clay Goods is a made-up retailer; every SKU, barcode, cost, quantity and transaction in this workbook is invented for demonstration only.");

  const para = (row, text, height = null, opts = {}) => {
    ws.mergeCells(row, 1, row, 5);
    const c = ws.getCell(row, 1);
    c.value = text;
    c.font = { name: FONT, size: 10.5, bold: !!opts.bold, color: { argb: opts.color || C.text } };
    c.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
    if (opts.fill) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill } };
    if (height) ws.getRow(row).height = height;
    return row + 1;
  };

  let r = 4;
  band(ws, r++, "What this workbook is", 5);
  r = para(r, "This is a complete sample inventory spreadsheet built for a small retailer: a SKU and location schema, a stock in/out transaction log with live formulas, a stock summary with reorder points and low-stock flags, an inventory valuation summary by category and location, and a barcode-friendly import table. It is the reference deliverable for the Inventory Spreadsheet Setup service offer and uses fictional sample data so it can be shared as a portfolio piece.", 46);
  r++;

  band(ws, r++, "Sheet map", 5);
  const head = r++;
  ["Sheet", "What it does", "You enter", "Calculates automatically", "Sample rows"].forEach((h, i) => (ws.getCell(head, i + 1).value = h));
  styleHeaderRow(ws, head, 5, C.teal);
  const guide = [
    ["Read Me", "Explains the workbook, formulas, assumptions and how to add your own data.", "Nothing", "Nothing", "n/a"],
    ["SKU & Locations", "Location list and SKU master: barcode, description, category, supplier, unit cost, retail price, home location, reorder point, reorder quantity and lead time.", "Locations and one row per SKU in the yellow cells", "Margin % from unit cost and retail price", "3 locations, 12 SKUs"],
    ["Transactions", "Every stock movement: stock IN, stock OUT and signed ADJUST entries, with SKU description, unit cost, signed quantity and line value calculated by formula.", "Date, type, SKU, location, quantity, reference and notes", "Description, unit cost lookup, signed quantity and line value", "52 transactions"],
    ["Stock Summary", "Per-SKU stock in, stock out, adjustments, on hand, reorder point, reorder quantity, stock value, average daily out, days of cover, status flag and suggested order quantity.", "Nothing — rows pull from the SKU master", "Every stock figure, status flag and suggested order quantity", "12 SKUs with 4 low-stock and 1 out-of-stock"],
    ["Valuation Summary", "Inventory value by category and by location, with totals, percentage of total value, reconciliation checks and valuation assumptions.", "Nothing", "Value by category, value by location, shares and reconciliation checks", "5 categories, 3 locations"],
    ["Barcode Import", "A barcode-friendly table and step-by-step instructions for label printers, scanner apps and CSV imports, plus the matching CSV file.", "Nothing — pulls barcode, SKU, description, location, UOM and reorder point from the SKU master", "All columns", "12 rows"],
  ];
  for (const row of guide) {
    row.forEach((val, i) => {
      const c = ws.getCell(r, i + 1);
      c.value = val;
      c.font = { name: FONT, size: 10, bold: i === 0, color: { argb: C.text } };
      c.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
      c.border = box;
      if (i === 0) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.gray } };
    });
    ws.getRow(r).height = 46;
    r++;
  }
  r++;

  band(ws, r++, "How the formulas work", 5);
  const formulas = [
    "Transactions — Description and Unit cost look up the SKU on SKU & Locations with VLOOKUP. Signed quantity is positive for IN, negative for OUT, and takes your signed entry for ADJUST (enter a positive quantity to add or a negative quantity to remove). Line value = unit cost × signed quantity, rounded to cents.",
    "Stock Summary — Stock in = SUMIFS of signed quantities where type is IN; Stock out = the positive total of OUT; Adjustments = SUMIFS where type is ADJUST. On hand = Stock in − Stock out + Adjustments. Reorder point, reorder quantity and lead time are looked up from the SKU master. Stock value = on hand × unit cost.",
    "Stock Summary status — OUT OF STOCK when on hand is 0, LOW STOCK when on hand is at or below the reorder point, CHECK LOG when on hand is negative (a sign of a missing or duplicate transaction), and OK otherwise. Suggested order quantity equals the SKU's reorder quantity whenever the status is LOW STOCK or OUT OF STOCK, and 0 otherwise.",
    "Stock Summary days of cover — the period length is the latest transaction date minus the earliest plus one day (cell B4 on Stock Summary). Average daily out = stock out ÷ period days. Days of cover = on hand ÷ average daily out; blank when there have been no OUT transactions.",
    "Valuation Summary — value by category sums Stock Summary stock value for each category. Value by location sums the signed line values in Transactions for each location. Both totals reconcile to the Stock Summary stock value, and the sheet shows a Yes check when they match.",
    "Barcode Import — pulls barcode, SKU, description, home location, unit of measure and reorder point from the SKU master so the table and CSV stay in sync with your SKU list.",
  ];
  for (const f of formulas) {
    ws.mergeCells(r, 1, r, 5);
    const c = ws.getCell(r, 1);
    c.value = "• " + f;
    c.font = { name: FONT, size: 10.5, color: { argb: C.text } };
    c.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
    ws.getRow(r).height = 32;
    r++;
  }
  r++;

  band(ws, r++, "Sample data and how to make it yours", 5);
  r = para(r, "The sample models Cedar & Clay Goods, a fictional gift and home-goods shop with three locations (Shop Floor, Back Stock and Market Booth), 12 SKUs across five categories and 52 stock movements from December 1 to December 22, 2026. It is designed to show every status flag: four SKUs fall at or below their reorder point, one SKU is out of stock and the rest are OK.", 34);
  r = para(r, "To use the workbook for a real shop: replace the location list and SKU master with your own SKUs and costs, delete the sample transactions and enter your opening counts as IN transactions dated the day you start, then log every sale, receipt and count as they happen. Yellow cells are inputs; grey cells are formulas. Nothing is locked or protected, so you can add rows or copy the workbook.", 46);
  r++;

  band(ws, r++, "Assumptions and limits", 5);
  const limits = [
    "Inventory value uses the current unit cost on the SKU master, not a weighted-average or FIFO cost layer. Update the unit cost when supplier prices change and re-check the valuation; moving-average costing is a separate scope option.",
    "Stock on hand comes from the transaction log. If the opening count is missing or a sale is logged twice, the on-hand figure will be wrong; run a physical count and post the difference as an ADJUST transaction.",
    "The model tracks quantities and cost value only. It does not include sales tax, freight-in, shrink beyond logged adjustments, consignment stock, purchase orders, invoicing, barcode label printing or accounting integrations.",
    "Reorder points and reorder quantities are set per SKU on the SKU master. The sample figures are fictional; a real shop should set them from supplier lead time, average daily sales and the safety stock the owner chooses.",
    "The sample barcodes are fictional 12-digit numbers starting with 200 and are not valid retail GTIN/UPC codes. Replace them with your own supplier or GS1 codes before printing labels.",
    "This workbook is an inventory planning and record-keeping tool and general information, not accounting, tax, legal or financial advice. Confirm valuation and record-keeping choices with a qualified professional where needed. All names, products, barcodes, prices and transactions in this sample are fictional.",
  ];
  for (const l of limits) r = para(r, "• " + l, 30);
}

// ============================================================
// SKU & Locations
// ============================================================
{
  const ws = wb.addWorksheet("SKU & Locations", { views: [{ showGridLines: false }] });
  setCols(ws, [13, 15, 34, 14, 20, 11, 11, 11, 10, 12, 11, 11, 10, 9, 34]);
  styleTitle(ws, "SKU & Locations", 15, "SAMPLE DATA — FICTIONAL SHOP. Location list and SKU master: yellow cells are inputs; Margin % calculates from unit cost and retail price.");

  band(ws, 3, "Locations", 15);
  ["Location ID", "Location name", "Type", "Notes"].forEach((h, i) => (ws.getCell(4, i + 1).value = h));
  ws.mergeCells(4, 4, 4, 15);
  styleHeaderRow(ws, 4, 4, C.teal);
  for (let i = 4; i <= 15; i++) {
    ws.getCell(4, i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.teal } };
    ws.getCell(4, i).border = box;
  }
  LOCATIONS.forEach((loc, idx) => {
    const r = LOC_START + idx;
    loc.forEach((val, i) => {
      const c = ws.getCell(r, i + 1);
      c.value = val;
      if (i < 3) styleInput(c);
      else {
        ws.mergeCells(r, 4, r, 15);
        styleInput(c);
        for (let col = 4; col <= 15; col++) ws.getCell(r, col).border = box;
      }
    });
    ws.getRow(r).height = 20;
  });

  band(ws, 9, "SKU master", 15);
  const headers = ["SKU", "Barcode / UPC", "Description", "Category", "Supplier", "UOM", "Unit cost", "Retail price", "Margin %", "Home location", "Reorder point", "Reorder qty", "Lead time (days)", "Active", "Notes"];
  headers.forEach((h, i) => (ws.getCell(10, i + 1).value = h));
  styleHeaderRow(ws, 10, 15);

  for (let r = MASTER_START; r <= MASTER_END; r++) {
    const sample = SKUS[r - MASTER_START];
    if (sample) {
      const [sku, barcode, desc, cat, supplier, uom, cost, retail, home, reorder, reorderQty, lead, active, notes] = sample;
      const vals = [sku, barcode, desc, cat, supplier, uom, cost, retail, null, home, reorder, reorderQty, lead, active, notes];
      vals.forEach((val, i) => {
        if (i === 8) return;
        const c = ws.getCell(r, i + 1);
        c.value = val;
        if (i === 1) c.numFmt = "@";
        if (i === 6 || i === 7) c.numFmt = '"$"#,##0.00';
        if (i >= 10 && i <= 12) c.numFmt = "0";
        styleInput(c, { wrap: i === 2 || i === 14, align: [6, 7, 10, 11, 12].includes(i) ? "right" : "left" });
      });
    } else {
      const b = ws.getCell(r, 2);
      b.numFmt = "@";
      for (const col of [1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15]) styleInput(ws.getCell(r, col), { wrap: col === 3 || col === 15 });
      for (const col of [7, 8]) {
        const c = ws.getCell(r, col);
        c.numFmt = '"$"#,##0.00';
        styleInput(c, { align: "right" });
      }
      for (const col of [11, 12, 13]) {
        const c = ws.getCell(r, col);
        c.numFmt = "0";
        styleInput(c, { align: "right" });
      }
    }
    ws.getCell(r, 4).dataValidation = { type: "list", allowBlank: true, formulae: [`"${CATEGORIES.join(",")}"`] };
    ws.getCell(r, 6).dataValidation = { type: "list", allowBlank: true, formulae: [`"${UOMS.join(",")}"`] };
    ws.getCell(r, 10).dataValidation = { type: "list", allowBlank: true, formulae: [`'SKU & Locations'!$A$${LOC_START}:$A$${LOC_END}`] };
    ws.getCell(r, 14).dataValidation = { type: "list", allowBlank: true, formulae: ['"Yes,No"'] };
    const m = ws.getCell(r, 9);
    m.value = { formula: `IF(OR($G${r}="",$H${r}="",$H${r}=0),"",($H${r}-$G${r})/$H${r})` };
    pct1(m);
    styleCalc(m, { align: "right" });
    ws.getRow(r).height = sample ? 22 : 20;
  }
}

// ============================================================
// Transactions
// ============================================================
{
  const ws = wb.addWorksheet("Transactions", { views: [{ state: "frozen", ySplit: 5, showGridLines: false }] });
  setCols(ws, [12, 11, 13, 36, 12, 10, 11, 11, 12, 16, 40]);
  styleTitle(ws, "Transactions", 11, "SAMPLE DATA — FICTIONAL SHOP. Log every stock movement here: IN adds stock, OUT removes stock, and ADJUST takes a signed quantity for counts and corrections.");

  kpi(ws, 3, 1, "Transactions logged", `SUMPRODUCT(--($A$${TXN_START}:$A$${TXN_END}<>""))`, TXNS.length, { labelSpan: 2, numFmt: "0" });
  kpi(ws, 3, 4, "Units in", `SUMIF($B$${TXN_START}:$B$${TXN_END},"IN",$H$${TXN_START}:$H$${TXN_END})`, 339, { labelSpan: 2, numFmt: "#,##0" });
  kpi(ws, 3, 7, "Units out", `-SUMIF($B$${TXN_START}:$B$${TXN_END},"OUT",$H$${TXN_START}:$H$${TXN_END})`, 158, { labelSpan: 2, numFmt: "#,##0" });
  kpi(ws, 3, 10, "Net units", `SUM($H$${TXN_START}:$H$${TXN_END})`, 181, { labelSpan: 1, numFmt: "#,##0" });

  const headers = ["Date", "Type", "SKU", "Description", "Location", "Quantity", "Unit cost", "Signed qty", "Line value", "Reference", "Notes"];
  headers.forEach((h, i) => (ws.getCell(5, i + 1).value = h));
  styleHeaderRow(ws, 5, 11);

  for (let r = TXN_START; r <= TXN_END; r++) {
    const sample = TXNS[r - TXN_START];
    if (sample) {
      const [d, type, sku, loc, qty, ref, note] = sample;
      const a = ws.getCell(r, 1);
      a.value = d;
      dateFmt(a);
      styleInput(a);
      ws.getCell(r, 2).value = type;
      ws.getCell(r, 3).value = sku;
      ws.getCell(r, 5).value = loc;
      const f = ws.getCell(r, 6);
      f.value = qty;
      f.numFmt = "#,##0";
      styleInput(f, { align: "right" });
      ws.getCell(r, 10).value = ref;
      ws.getCell(r, 11).value = note;
    } else {
      dateFmt(ws.getCell(r, 1));
      styleInput(ws.getCell(r, 1));
      const f = ws.getCell(r, 6);
      f.numFmt = "#,##0";
      styleInput(f, { align: "right" });
    }
    ws.getCell(r, 2).dataValidation = { type: "list", allowBlank: true, formulae: ['"IN,OUT,ADJUST"'] };
    ws.getCell(r, 3).dataValidation = { type: "list", allowBlank: true, formulae: [`'SKU & Locations'!$A$${MASTER_START}:$A$${MASTER_END}`] };
    ws.getCell(r, 5).dataValidation = { type: "list", allowBlank: true, formulae: [`'SKU & Locations'!$A$${LOC_START}:$A$${LOC_END}`] };
    styleInput(ws.getCell(r, 2));
    styleInput(ws.getCell(r, 3));
    styleInput(ws.getCell(r, 5));
    styleInput(ws.getCell(r, 10));
    styleInput(ws.getCell(r, 11), { wrap: true });

    const d = ws.getCell(r, 4);
    d.value = { formula: `IF($C${r}="","",IFERROR(VLOOKUP($C${r},${MASTER},3,FALSE),""))` };
    styleCalc(d, { wrap: true });
    const g = ws.getCell(r, 7);
    g.value = { formula: `IF($C${r}="","",IFERROR(VLOOKUP($C${r},${MASTER},7,FALSE),""))` };
    money(g);
    styleCalc(g, { align: "right" });
    const h = ws.getCell(r, 8);
    h.value = { formula: `IF(OR($B${r}="",$F${r}=""),"",IF($B${r}="IN",$F${r},IF($B${r}="OUT",-$F${r},$F${r})))` };
    h.numFmt = "#,##0";
    styleCalc(h, { align: "right" });
    const i = ws.getCell(r, 9);
    i.value = { formula: `IF(OR($G${r}="",$H${r}=""),"",ROUND($G${r}*$H${r},2))` };
    money(i);
    styleCalc(i, { align: "right" });
    ws.getRow(r).height = sample ? 20 : 18;
  }
  ws.addConditionalFormatting({
    ref: `B${TXN_START}:B${TXN_END}`,
    rules: [
      { type: "containsText", operator: "containsText", text: "IN", priority: 1, style: { font: { bold: true, color: { argb: C.mintText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.mint } } } },
      { type: "containsText", operator: "containsText", text: "OUT", priority: 2, style: { font: { bold: true, color: { argb: C.amberText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.amber } } } },
      { type: "containsText", operator: "containsText", text: "ADJUST", priority: 3, style: { font: { bold: true, color: { argb: C.blueText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.blue } } } },
    ],
  });
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: 11 } };
}

// ============================================================
// Stock Summary
// ============================================================
{
  const ws = wb.addWorksheet("Stock Summary", { views: [{ state: "frozen", ySplit: 6, showGridLines: false }] });
  setCols(ws, [13, 34, 14, 12, 11, 10, 10, 11, 10, 11, 11, 10, 12, 11, 11, 15, 12]);
  styleTitle(ws, "Stock Summary", 17, "SAMPLE DATA — FICTIONAL SHOP. Every row pulls from the SKU master and totals the transaction log; on hand, value, days of cover and reorder flags calculate automatically.");

  kpi(ws, 3, 1, "SKUs listed", `SUMPRODUCT(--($A$${STOCK_START}:$A$${STOCK_END}<>""))`, SKUS.length, { labelSpan: 2, numFmt: "0" });
  kpi(ws, 3, 4, "Units on hand", `SUM($I$${STOCK_START}:$I$${STOCK_END})`, 181, { labelSpan: 2, numFmt: "#,##0" });
  kpi(ws, 3, 7, "Stock value", `SUM($M$${STOCK_START}:$M$${STOCK_END})`, 866.7, { labelSpan: 2, numFmt: '"$"#,##0.00' });
  kpi(ws, 3, 10, "Low-stock SKUs", `COUNTIF($P$${STOCK_START}:$P$${STOCK_END},"LOW STOCK")`, 4, { labelSpan: 2, numFmt: "0" });
  kpi(ws, 3, 13, "Out of stock", `COUNTIF($P$${STOCK_START}:$P$${STOCK_END},"OUT OF STOCK")`, 1, { labelSpan: 2, numFmt: "0" });

  ws.getCell(4, 1).value = "Days in period (earliest to latest transaction date)";
  ws.getCell(4, 1).font = { name: FONT, size: 10, bold: true, color: { argb: C.muted } };
  ws.getCell(4, 1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  const daysCell = ws.getCell(4, 2);
  daysCell.value = { formula: `IF(COUNT(Transactions!$A$${TXN_START}:$A$${TXN_END})=0,0,MAX(Transactions!$A$${TXN_START}:$A$${TXN_END})-MIN(Transactions!$A$${TXN_START}:$A$${TXN_END})+1)` };
  daysCell.numFmt = "0";
  styleCalc(daysCell, { align: "left" });
  ws.getRow(4).height = 20;

  const headers = ["SKU", "Description", "Category", "Home location", "Unit cost", "Stock in", "Stock out", "Adjustments", "On hand", "Reorder point", "Reorder qty", "Lead time (days)", "Stock value", "Avg daily out", "Days of cover", "Status", "Suggested order qty"];
  headers.forEach((h, i) => (ws.getCell(6, i + 1).value = h));
  styleHeaderRow(ws, 6, 17);

  const txnH = `Transactions!$H$${TXN_START}:$H$${TXN_END}`;
  const txnC = `Transactions!$C$${TXN_START}:$C$${TXN_END}`;
  const txnB = `Transactions!$B$${TXN_START}:$B$${TXN_END}`;
  for (let r = STOCK_START; r <= STOCK_END; r++) {
    const m = MASTER_START + (r - STOCK_START);
    const a = ws.getCell(r, 1);
    a.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$A$${m})` };
    styleCalc(a, { bold: true });
    const b = ws.getCell(r, 2);
    b.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},3,FALSE),""))` };
    styleCalc(b, { wrap: true });
    const c = ws.getCell(r, 3);
    c.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},4,FALSE),""))` };
    styleCalc(c);
    const d = ws.getCell(r, 4);
    d.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},10,FALSE),""))` };
    styleCalc(d);
    const e = ws.getCell(r, 5);
    e.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},7,FALSE),""))` };
    money(e);
    styleCalc(e, { align: "right" });
    const f = ws.getCell(r, 6);
    f.value = { formula: `IF($A${r}="","",SUMIFS(${txnH},${txnC},$A${r},${txnB},"IN"))` };
    f.numFmt = "#,##0";
    styleCalc(f, { align: "right" });
    const g = ws.getCell(r, 7);
    g.value = { formula: `IF($A${r}="","",-SUMIFS(${txnH},${txnC},$A${r},${txnB},"OUT"))` };
    g.numFmt = "#,##0";
    styleCalc(g, { align: "right" });
    const h = ws.getCell(r, 8);
    h.value = { formula: `IF($A${r}="","",SUMIFS(${txnH},${txnC},$A${r},${txnB},"ADJUST"))` };
    h.numFmt = "#,##0";
    styleCalc(h, { align: "right" });
    const i = ws.getCell(r, 9);
    i.value = { formula: `IF($A${r}="","",$F${r}-$G${r}+$H${r})` };
    i.numFmt = "#,##0";
    styleCalc(i, { align: "right", bold: true });
    const j = ws.getCell(r, 10);
    j.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},11,FALSE),""))` };
    j.numFmt = "0";
    styleCalc(j, { align: "right" });
    const k = ws.getCell(r, 11);
    k.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},12,FALSE),""))` };
    k.numFmt = "0";
    styleCalc(k, { align: "right" });
    const l = ws.getCell(r, 12);
    l.value = { formula: `IF($A${r}="","",IFERROR(VLOOKUP($A${r},${MASTER},13,FALSE),""))` };
    l.numFmt = "0";
    styleCalc(l, { align: "right" });
    const mm = ws.getCell(r, 13);
    mm.value = { formula: `IF($A${r}="","",ROUND($I${r}*$E${r},2))` };
    money(mm);
    styleCalc(mm, { align: "right" });
    const n = ws.getCell(r, 14);
    n.value = { formula: `IF($A${r}="","",IF($B$4=0,0,IFERROR($G${r}/$B$4,0)))` };
    n.numFmt = "0.00";
    styleCalc(n, { align: "right" });
    const o = ws.getCell(r, 15);
    o.value = { formula: `IF($A${r}="","",IF($N${r}=0,"",IFERROR($I${r}/$N${r},0)))` };
    o.numFmt = "0.0";
    styleCalc(o, { align: "right" });
    const p = ws.getCell(r, 16);
    p.value = { formula: `IF($A${r}="","",IF($I${r}<0,"CHECK LOG",IF($I${r}=0,"OUT OF STOCK",IF($I${r}<=$J${r},"LOW STOCK","OK"))))` };
    styleCalc(p, { bold: true });
    const q = ws.getCell(r, 17);
    q.value = { formula: `IF($A${r}="","",IF(OR($P${r}="OK",$P${r}="CHECK LOG"),0,$K${r}))` };
    q.numFmt = "0";
    styleCalc(q, { align: "right" });
    ws.getRow(r).height = 20;
  }
  ws.addConditionalFormatting({
    ref: `P${STOCK_START}:P${STOCK_END}`,
    rules: [
      { type: "containsText", operator: "containsText", text: "OUT OF STOCK", priority: 1, style: { font: { bold: true, color: { argb: C.redText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.red } } } },
      { type: "containsText", operator: "containsText", text: "LOW STOCK", priority: 2, style: { font: { bold: true, color: { argb: C.amberText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.amber } } } },
      { type: "containsText", operator: "containsText", text: "OK", priority: 3, style: { font: { bold: true, color: { argb: C.mintText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.mint } } } },
      { type: "containsText", operator: "containsText", text: "CHECK LOG", priority: 4, style: { font: { bold: true, color: { argb: C.blueText } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: C.blue } } } },
    ],
  });
}

// ============================================================
// Valuation Summary
// ============================================================
{
  const ws = wb.addWorksheet("Valuation Summary", { views: [{ showGridLines: false }] });
  setCols(ws, [20, 18, 14, 14, 12, 14]);
  styleTitle(ws, "Valuation Summary", 6, "SAMPLE DATA — FICTIONAL SHOP. Inventory value by category and by location, with reconciliation checks against the Stock Summary.");

  kpi(ws, 3, 1, "Total SKUs", "='Stock Summary'!$C$3", SKUS.length, { labelSpan: 1, numFmt: "0" });
  kpi(ws, 3, 3, "Units on hand", "='Stock Summary'!$F$3", 181, { labelSpan: 1, numFmt: "#,##0" });
  kpi(ws, 3, 5, "Inventory value", "='Stock Summary'!$I$3", 866.7, { labelSpan: 1, numFmt: '"$"#,##0.00' });
  kpi(ws, 4, 1, "Low-stock SKUs", "='Stock Summary'!$L$3", 4, { labelSpan: 1, numFmt: "0" });
  kpi(ws, 4, 3, "Out-of-stock SKUs", "='Stock Summary'!$O$3", 1, { labelSpan: 1, numFmt: "0" });
  kpi(ws, 4, 5, "Categories", `${CATEGORIES.length}`, 5, { labelSpan: 1, numFmt: "0" });
  // Replace the static categories KPI with a formula counting populated category rows
  ws.getCell(4, 6).value = { formula: `SUMPRODUCT(--($A$8:$A$12<>""))` };

  band(ws, 6, "Value by category", 6);
  ["Category", "Units on hand", "Stock value", "% of total value"].forEach((h, i) => (ws.getCell(7, i + 1).value = h));
  styleHeaderRow(ws, 7, 4, C.teal);
  for (let i = 5; i <= 6; i++) {
    ws.getCell(7, i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.teal } };
    ws.getCell(7, i).border = box;
  }
  CATEGORIES.forEach((cat, idx) => {
    const r = 8 + idx;
    const a = ws.getCell(r, 1);
    a.value = cat;
    styleData(a, { fill: C.gray, bold: true });
    const b = ws.getCell(r, 2);
    b.value = { formula: `SUMIF('Stock Summary'!$C$${STOCK_START}:$C$${STOCK_END},$A${r},'Stock Summary'!$I$${STOCK_START}:$I$${STOCK_END})` };
    b.numFmt = "#,##0";
    styleCalc(b, { align: "right" });
    const c = ws.getCell(r, 3);
    c.value = { formula: `SUMIF('Stock Summary'!$C$${STOCK_START}:$C$${STOCK_END},$A${r},'Stock Summary'!$M$${STOCK_START}:$M$${STOCK_END})` };
    money(c);
    styleCalc(c, { align: "right" });
    const d = ws.getCell(r, 4);
    d.value = { formula: `IFERROR($C${r}/$C$13,0)` };
    pct1(d);
    styleCalc(d, { align: "right" });
    ws.getRow(r).height = 20;
  });
  const catTotal = 13;
  const catTotals = [["Total", 181, 866.7, 1]];
  for (let col = 1; col <= 4; col++) {
    const c = ws.getCell(catTotal, col);
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.navy } };
    c.border = box;
    c.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
  }
  ws.getCell(catTotal, 1).value = "Total";
  const ct2 = ws.getCell(catTotal, 2);
  ct2.value = { formula: "SUM(B8:B12)" };
  ct2.numFmt = "#,##0";
  const ct3 = ws.getCell(catTotal, 3);
  ct3.value = { formula: "SUM(C8:C12)" };
  money(ct3);
  const ct4 = ws.getCell(catTotal, 4);
  ct4.value = { formula: "SUM(D8:D12)" };
  pct1(ct4);
  for (const c of [ct2, ct3, ct4]) c.alignment = { vertical: "middle", horizontal: "right" };

  band(ws, 15, "Value by location", 6);
  ["Location ID", "Location name", "Units on hand", "Stock value", "% of total value"].forEach((h, i) => (ws.getCell(16, i + 1).value = h));
  styleHeaderRow(ws, 16, 5, C.teal);
  ws.getCell(16, 6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.teal } };
  ws.getCell(16, 6).border = box;
  const txnE = `Transactions!$E$${TXN_START}:$E$${TXN_END}`;
  const txnH = `Transactions!$H$${TXN_START}:$H$${TXN_END}`;
  const txnI = `Transactions!$I$${TXN_START}:$I$${TXN_END}`;
  LOCATIONS.forEach((loc, idx) => {
    const r = 17 + idx;
    const a = ws.getCell(r, 1);
    a.value = { formula: `'SKU & Locations'!$A$${LOC_START + idx}` };
    styleCalc(a, { bold: true });
    const b = ws.getCell(r, 2);
    b.value = { formula: `IFERROR(VLOOKUP($A${r},'SKU & Locations'!$A$${LOC_START}:$D$${LOC_END},2,FALSE),"")` };
    styleCalc(b);
    const c = ws.getCell(r, 3);
    c.value = { formula: `SUMIFS(${txnH},${txnE},$A${r})` };
    c.numFmt = "#,##0";
    styleCalc(c, { align: "right" });
    const d = ws.getCell(r, 4);
    d.value = { formula: `SUMIFS(${txnI},${txnE},$A${r})` };
    money(d);
    styleCalc(d, { align: "right" });
    const e = ws.getCell(r, 5);
    e.value = { formula: `IFERROR($D${r}/$D$20,0)` };
    pct1(e);
    styleCalc(e, { align: "right" });
    ws.getRow(r).height = 20;
  });
  const locTotal = 20;
  for (let col = 1; col <= 5; col++) {
    const c = ws.getCell(locTotal, col);
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.navy } };
    c.border = box;
    c.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
  }
  ws.getCell(locTotal, 1).value = "Total";
  const lt3 = ws.getCell(locTotal, 3);
  lt3.value = { formula: "SUM(C17:C19)" };
  lt3.numFmt = "#,##0";
  const lt4 = ws.getCell(locTotal, 4);
  lt4.value = { formula: "SUM(D17:D19)" };
  money(lt4);
  const lt5 = ws.getCell(locTotal, 5);
  lt5.value = { formula: "SUM(E17:E19)" };
  pct1(lt5);
  for (const c of [lt3, lt4, lt5]) c.alignment = { vertical: "middle", horizontal: "right" };

  band(ws, 22, "Reconciliation checks", 6);
  ws.getCell(23, 1).value = "Category total equals Stock Summary value";
  ws.mergeCells(23, 1, 23, 2);
  const rc1 = ws.getCell(23, 3);
  rc1.value = { formula: 'IF(ROUND($C$13-\'Stock Summary\'!$I$3,2)=0,"Yes","Check")' };
  styleCalc(rc1);
  ws.getCell(24, 1).value = "Location total equals Stock Summary value";
  ws.mergeCells(24, 1, 24, 2);
  const rc2 = ws.getCell(24, 3);
  rc2.value = { formula: 'IF(ROUND($D$20-\'Stock Summary\'!$I$3,2)=0,"Yes","Check")' };
  styleCalc(rc2);
  ws.getCell(25, 1).value = "Units on hand reconcile across category, location and Stock Summary";
  ws.mergeCells(25, 1, 25, 2);
  const rc3 = ws.getCell(25, 3);
  rc3.value = { formula: 'IF(AND(ROUND($B$13-\'Stock Summary\'!$F$3,0)=0,ROUND($C$20-\'Stock Summary\'!$F$3,0)=0),"Yes","Check")' };
  styleCalc(rc3);
  for (const r of [23, 24, 25]) {
    ws.getCell(r, 1).font = { name: FONT, size: 10.5, color: { argb: C.text } };
    ws.getCell(r, 1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getRow(r).height = 20;
  }

  band(ws, 27, "Valuation method and assumptions", 6);
  const notes = [
    "Stock value on the Stock Summary = on hand × the current unit cost on the SKU master, rounded to cents. The category table sums those values; the location table sums the signed line values in the transaction log by location. Both reconcile to the Stock Summary total.",
    "This is a current-cost valuation, not a weighted-average or FIFO cost layer. If supplier costs change during the period, update the unit cost on the SKU master and the valuation updates; historical cost layers are outside this sample's scope.",
    "Inventory value excludes sales tax, freight-in, duties, markdowns, shrink beyond logged ADJUST entries and consignment stock. The sample numbers are fictional and for illustration only.",
    "This workbook is an inventory record-keeping and planning tool and general information, not accounting, tax, legal or financial advice. Confirm how you value inventory for tax and reporting with a qualified professional.",
  ];
  let r = 28;
  for (const n of notes) {
    ws.mergeCells(r, 1, r, 6);
    const c = ws.getCell(r, 1);
    c.value = "• " + n;
    c.font = { name: FONT, size: 10.5, color: { argb: C.text } };
    c.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
    ws.getRow(r).height = 32;
    r++;
  }
}

// ============================================================
// Barcode Import
// ============================================================
{
  const ws = wb.addWorksheet("Barcode Import", { views: [{ showGridLines: false }] });
  setCols(ws, [18, 14, 38, 14, 10, 14]);
  styleTitle(ws, "Barcode Import", 6, "SAMPLE DATA — FICTIONAL SHOP. A barcode-friendly table and step-by-step instructions for label printers, scanner apps and CSV imports.");

  band(ws, 4, "How to use this sheet", 6);
  const steps = [
    "1. Fill in the SKU master on SKU & Locations first: SKU, Barcode / UPC, Description, UOM, Home location and Reorder point. The table below pulls those fields by formula so it always matches your SKU list.",
    "2. To create labels or import into a scanner app, select the table header and rows below (columns A to F) and copy them, or use the matching barcode-import-template.csv file saved next to this workbook.",
    "3. Save the CSV as UTF-8 with the header row exactly as shown: Barcode, SKU, Description, Location, UOM, Reorder Point. Most label printers and inventory apps match columns by header name.",
    "4. Keep the Barcode column formatted as Text so leading zeros are preserved, and do not let the spreadsheet convert the code to a number or scientific notation. In Excel, select column A, open Format Cells, and choose Text before pasting codes.",
    "5. Use your own supplier or GS1 barcode numbers for real products. The barcodes in this sample are fictional 12-digit numbers starting with 200 and are not valid retail UPC codes; replace them before printing labels.",
    "6. Print one test label and scan it before printing a full sheet. Confirm the scanned code matches the SKU and that the description and location print at a readable size.",
  ];
  let r = 5;
  for (const s of steps) {
    ws.mergeCells(r, 1, r, 6);
    const c = ws.getCell(r, 1);
    c.value = s;
    c.font = { name: FONT, size: 10.5, color: { argb: C.text } };
    c.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
    ws.getRow(r).height = 32;
    r++;
  }

  band(ws, 13, "Barcode-friendly import table", 6);
  ["Barcode (text)", "SKU", "Description", "Location", "UOM", "Reorder point"].forEach((h, i) => (ws.getCell(15, i + 1).value = h));
  styleHeaderRow(ws, 15, 6, C.teal);
  for (let r2 = BARCODE_START; r2 <= BARCODE_END; r2++) {
    const m = MASTER_START + (r2 - BARCODE_START);
    const a = ws.getCell(r2, 1);
    a.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$B$${m})` };
    a.numFmt = "@";
    styleCalc(a);
    const b = ws.getCell(r2, 2);
    b.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$A$${m})` };
    styleCalc(b, { bold: true });
    const c = ws.getCell(r2, 3);
    c.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$C$${m})` };
    styleCalc(c, { wrap: true });
    const d = ws.getCell(r2, 4);
    d.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$J$${m})` };
    styleCalc(d);
    const e = ws.getCell(r2, 5);
    e.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$F$${m})` };
    styleCalc(e);
    const f = ws.getCell(r2, 6);
    f.value = { formula: `IF('SKU & Locations'!$A$${m}="","",'SKU & Locations'!$K$${m})` };
    f.numFmt = "0";
    styleCalc(f, { align: "right" });
    ws.getRow(r2).height = 20;
  }
  ws.mergeCells(37, 1, 37, 6);
  const note = ws.getCell(37, 1);
  note.value = "CSV file: barcode-import-template.csv in this folder uses the same six columns and the same 12 fictional sample rows.";
  note.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } };
  note.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 1 };
  ws.getRow(37).height = 24;
}

const outFile = path.join(here, "inventory-setup-sample.xlsx");
await wb.xlsx.writeFile(outFile);
console.log("wrote", outFile);

const csvEscape = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const csvRows = [["Barcode", "SKU", "Description", "Location", "UOM", "Reorder Point"]];
for (const s of SKUS) csvRows.push([s[1], s[0], s[2], s[8], s[5], s[10]]);
const csvFile = path.join(here, "barcode-import-template.csv");
fs.writeFileSync(csvFile, csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n");
console.log("wrote", csvFile);
