#!/usr/bin/env node
// Verifies the Inventory Spreadsheet Setup sample deliverable.
// Checks workbook structure, formulas, cached-vs-LibreOffice forced recalculation,
// stale-cache recalculation, per-SKU stock and reorder results, valuation totals,
// reconciliation checks, the barcode table and the CSV export.
//
// Usage (from sample-deliverable/):
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules directory containing exceljs
//   node verify_sample.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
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
    try { return require(path.join(base, "exceljs")); } catch { /* next */ }
  }
  try { return require("exceljs"); } catch { /* fall through */ }
  console.error("ERROR: exceljs not found. Run `npm install exceljs` here or set EXCELJS_PATH.");
  process.exit(1);
}
const ExcelJS = loadExcelJS();

const XLSX_PATH = path.join(here, "inventory-setup-sample.xlsx");
const CSV_PATH = path.join(here, "barcode-import-template.csv");
const ERROR_RE = /^#(REF!|NAME\?|DIV\/0!|VALUE!|N\/A|NUM!|NULL!|SPILL!|CALC!)/;

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`PASS  ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.error(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const close = (a, b, tol = 0.005) => typeof a === "number" && Number.isFinite(a) && Math.abs(a - b) <= tol;
const cellVal = (ws, addr) => {
  const cell = ws.getCell(addr);
  const v = cell.value;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    if ("result" in v && v.result !== undefined) return v.result;
    if ("formula" in v || cell.type === 6) return cell.result === undefined ? null : cell.result;
  }
  return v === undefined ? null : v;
};
const isFormula = (v) => v && typeof v === "object" && typeof v.formula === "string";
const norm = (v) => {
  if (v === undefined || v === null) return "";
  if (typeof v === "number") return Math.round(v * 1e6) / 1e6;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
};
const same = (a, b) => {
  const na = norm(a), nb = norm(b);
  if (typeof na === "number" && typeof nb === "number") return Math.abs(na - nb) <= 0.005;
  return na === nb;
};
function findSoffice() {
  const candidates = ["/usr/bin/soffice", "/usr/local/bin/soffice", "/opt/libreoffice/program/soffice"];
  return candidates.find((c) => fs.existsSync(c)) || "soffice";
}
function recalcWorkbook(srcPath) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "inventory-verify-"));
  const profileDir = path.join(tmp, "lo-profile");
  fs.mkdirSync(path.join(profileDir, "user"), { recursive: true });
  fs.writeFileSync(path.join(profileDir, "user", "registrymodifications.xcu"), `<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item>
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="ODFRecalcMode" oor:op="fuse"><value>0</value></prop></item>
</oor:items>
`, "utf8");
  const outDir = path.join(tmp, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const copy = path.join(tmp, "input.xlsx");
  fs.copyFileSync(srcPath, copy);
  const res = spawnSync(findSoffice(), [
    `-env:UserInstallation=file://${profileDir}`,
    "--headless", "--convert-to", "xlsx", "--outdir", outDir, copy,
  ], { encoding: "utf8" });
  const out = path.join(outDir, "input.xlsx");
  if (res.status !== 0 || !fs.existsSync(out)) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw new Error("LibreOffice recalculation failed: " + (res.stderr || res.stdout || res.error));
  }
  return { out, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

// ---------------------------------------------------------------------------
// 1. Workbook structure and hygiene
// ---------------------------------------------------------------------------
check("workbook file exists", fs.existsSync(XLSX_PATH), `${fs.statSync(XLSX_PATH).size} bytes`);
check("CSV file exists", fs.existsSync(CSV_PATH), `${fs.statSync(CSV_PATH).size} bytes`);
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(XLSX_PATH);
const sheetNames = wb.worksheets.map((w) => w.name);
const expectedSheets = ["Read Me", "SKU & Locations", "Transactions", "Stock Summary", "Valuation Summary", "Barcode Import"];
check("6 expected sheets exist", expectedSheets.every((n) => sheetNames.includes(n)) && sheetNames.length === 6, sheetNames.join(", "));

let formulaCount = 0;
const bannedHits = [];
const allText = [];
for (const ws of wb.worksheets) {
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (isFormula(v)) formulaCount++;
      const text = typeof v === "string" ? v : (isFormula(v) && typeof cell.result === "string" ? cell.result : "");
      if (text) {
        allText.push(text);
        if (/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|\{\{[^}]+\}\}/i.test(text)) bannedHits.push(`${ws.name}!${cell.address}: ${text.slice(0, 60)}`);
      }
    });
  });
}
check("workbook contains real formulas", formulaCount >= 900, `${formulaCount} formula cells`);
check("no TODO/TBD/FIXME/lorem/placeholder tokens in workbook cells", bannedHits.length === 0, bannedHits.slice(0, 3).join(" | "));
check("workbook labels the sample as fictional", allText.some((t) => /SAMPLE DATA — FICTIONAL SHOP/i.test(t)));
const dvCount = (name) => {
  const ws = wb.getWorksheet(name);
  return ws.dataValidations && ws.dataValidations.model ? Object.keys(ws.dataValidations.model).length : 0;
};
check("SKU master has dropdown validation (category, UOM, location, active)", dvCount("SKU & Locations") >= 48, `${dvCount("SKU & Locations")} validation entries`);
check("Transactions has dropdown validation (type, SKU, location)", dvCount("Transactions") >= 600, `${dvCount("Transactions")} validation entries`);

// ---------------------------------------------------------------------------
// 2. Cached values vs LibreOffice forced recalculation
// ---------------------------------------------------------------------------
const recalc = recalcWorkbook(XLSX_PATH);
const wbRecalc = new ExcelJS.Workbook();
await wbRecalc.xlsx.readFile(recalc.out);
const mismatches = [];
const errors = [];
const blanks = [];
let checkedFormulaCells = 0;
let cachedFormulaCells = 0;
for (const ws of wb.worksheets) {
  const rs = wbRecalc.getWorksheet(ws.name);
  if (!rs) { errors.push(`${ws.name}: missing after recalculation`); continue; }
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (!isFormula(v)) return;
      checkedFormulaCells++;
      const rv = cellVal(rs, cell.address);
      const cached = "result" in v && v.result !== undefined ? v.result : cell.result;
      if (typeof rv === "string" && ERROR_RE.test(rv)) errors.push(`${ws.name}!${cell.address} -> ${rv} (${v.formula})`);
      if ((rv === null || rv === undefined || rv === "") && !/IF\(|IFERROR\(/.test(v.formula)) blanks.push(`${ws.name}!${cell.address} (${v.formula})`);
      if (cached === undefined || cached === null) return;
      cachedFormulaCells++;
      if (!same(cached, rv)) mismatches.push(`${ws.name}!${cell.address}: cached=${JSON.stringify(cached)} recalc=${JSON.stringify(rv)} (${v.formula})`);
    });
  });
}
check("LibreOffice recalculation produced no error values", errors.length === 0, errors.slice(0, 5).join(" | "));
check("no non-IF formula returns a blank result", blanks.length === 0, blanks.slice(0, 5).join(" | "));
check("cached results match LibreOffice recalculation", mismatches.length === 0, `${checkedFormulaCells} formula cells recalculated; ${cachedFormulaCells} with cached results compared; mismatches: ${mismatches.slice(0, 8).join(" | ") || "0"}`);

// ---------------------------------------------------------------------------
// 3. Stale-cache test: corrupt a cached result, recalc, confirm formula restores it
// ---------------------------------------------------------------------------
{
  const staleWb = new ExcelJS.Workbook();
  await staleWb.xlsx.readFile(XLSX_PATH);
  const ss = staleWb.getWorksheet("Stock Summary");
  const target = ss.getCell("I7");
  const orig = target.value;
  target.value = { formula: orig.formula, result: 999 };
  const stalePath = path.join(os.tmpdir(), `inventory-stale-${process.pid}.xlsx`);
  await staleWb.xlsx.writeFile(stalePath);
  const staleRecalc = recalcWorkbook(stalePath);
  const wbStale = new ExcelJS.Workbook();
  await wbStale.xlsx.readFile(staleRecalc.out);
  const restored = cellVal(wbStale.getWorksheet("Stock Summary"), "I7");
  check("stale cached result is restored by formula recalculation", close(restored, 23), `I7 recalculated to ${restored}`);
  fs.rmSync(stalePath, { force: true });
  staleRecalc.cleanup();
}

// ---------------------------------------------------------------------------
// 4. Expected sample results after recalculation
// ---------------------------------------------------------------------------
const wsTxn = wbRecalc.getWorksheet("Transactions");
const wsStock = wbRecalc.getWorksheet("Stock Summary");
const wsVal = wbRecalc.getWorksheet("Valuation Summary");
const wsBar = wbRecalc.getWorksheet("Barcode Import");

check("Transactions KPI: 52 transactions logged", close(cellVal(wsTxn, "C3"), 52, 0.001), `C3=${cellVal(wsTxn, "C3")}`);
check("Transactions KPI: 339 units in", close(cellVal(wsTxn, "F3"), 339, 0.001), `F3=${cellVal(wsTxn, "F3")}`);
check("Transactions KPI: 158 units out", close(cellVal(wsTxn, "I3"), 158, 0.001), `I3=${cellVal(wsTxn, "I3")}`);
check("Transactions KPI: 181 net units", close(cellVal(wsTxn, "K3"), 181, 0.001), `K3=${cellVal(wsTxn, "K3")}`);

check("Stock Summary KPI: 12 SKUs listed", close(cellVal(wsStock, "C3"), 12, 0.001), `C3=${cellVal(wsStock, "C3")}`);
check("Stock Summary KPI: 181 units on hand", close(cellVal(wsStock, "F3"), 181, 0.001), `F3=${cellVal(wsStock, "F3")}`);
check("Stock Summary KPI: $866.70 stock value", close(cellVal(wsStock, "I3"), 866.7), `I3=${cellVal(wsStock, "I3")}`);
check("Stock Summary KPI: 4 low-stock SKUs", close(cellVal(wsStock, "L3"), 4, 0.001), `L3=${cellVal(wsStock, "L3")}`);
check("Stock Summary KPI: 1 out-of-stock SKU", close(cellVal(wsStock, "O3"), 1, 0.001), `O3=${cellVal(wsStock, "O3")}`);
check("Stock Summary period is 22 days", close(cellVal(wsStock, "B4"), 22, 0.001), `B4=${cellVal(wsStock, "B4")}`);

const EXPECTED_SKUS = [
  { sku: "CC-1001", in: 42, out: 19, adj: 0, onHand: 23, value: 147.2, status: "OK", order: 0 },
  { sku: "CC-1002", in: 24, out: 19, adj: 0, onHand: 5, value: 32.0, status: "LOW STOCK", order: 24 },
  { sku: "CC-1003", in: 38, out: 20, adj: 0, onHand: 18, value: 55.8, status: "LOW STOCK", order: 36 },
  { sku: "CC-1004", in: 26, out: 9, adj: -1, onHand: 16, value: 132.0, status: "OK", order: 0 },
  { sku: "CC-1005", in: 18, out: 12, adj: 0, onHand: 6, value: 49.5, status: "LOW STOCK", order: 16 },
  { sku: "CC-1006", in: 16, out: 7, adj: 0, onHand: 9, value: 50.4, status: "OK", order: 0 },
  { sku: "CC-1007", in: 32, out: 13, adj: 1, onHand: 20, value: 84.0, status: "OK", order: 0 },
  { sku: "CC-1008", in: 20, out: 8, adj: 0, onHand: 12, value: 61.2, status: "OK", order: 0 },
  { sku: "CC-1009", in: 85, out: 26, adj: 0, onHand: 59, value: 165.2, status: "OK", order: 0 },
  { sku: "CC-1010", in: 20, out: 10, adj: 0, onHand: 10, value: 45.0, status: "OK", order: 0 },
  { sku: "CC-1011", in: 10, out: 7, adj: 0, onHand: 3, value: 44.4, status: "LOW STOCK", order: 8 },
  { sku: "CC-1012", in: 8, out: 8, adj: 0, onHand: 0, value: 0, status: "OUT OF STOCK", order: 8 },
];
const skuProblems = [];
EXPECTED_SKUS.forEach((exp, i) => {
  const r = 7 + i;
  const got = {
    sku: cellVal(wsStock, `A${r}`),
    in: cellVal(wsStock, `F${r}`),
    out: cellVal(wsStock, `G${r}`),
    adj: cellVal(wsStock, `H${r}`),
    onHand: cellVal(wsStock, `I${r}`),
    value: cellVal(wsStock, `M${r}`),
    status: cellVal(wsStock, `P${r}`),
    order: cellVal(wsStock, `Q${r}`),
  };
  if (got.sku !== exp.sku) skuProblems.push(`row ${r}: sku ${got.sku} != ${exp.sku}`);
  if (!close(got.in, exp.in, 0.001)) skuProblems.push(`${exp.sku} stock in ${got.in} != ${exp.in}`);
  if (!close(got.out, exp.out, 0.001)) skuProblems.push(`${exp.sku} stock out ${got.out} != ${exp.out}`);
  if (!close(got.adj, exp.adj, 0.001)) skuProblems.push(`${exp.sku} adjustments ${got.adj} != ${exp.adj}`);
  if (!close(got.onHand, exp.onHand, 0.001)) skuProblems.push(`${exp.sku} on hand ${got.onHand} != ${exp.onHand}`);
  if (!close(got.value, exp.value)) skuProblems.push(`${exp.sku} value ${got.value} != ${exp.value}`);
  if (got.status !== exp.status) skuProblems.push(`${exp.sku} status ${got.status} != ${exp.status}`);
  if (!close(got.order, exp.order, 0.001)) skuProblems.push(`${exp.sku} order ${got.order} != ${exp.order}`);
});
check("all 12 SKUs: stock in/out, adjustments, on hand, value, status flag and suggested order match", skuProblems.length === 0, skuProblems.slice(0, 5).join(" | ") || "12/12 SKUs match");

const EXPECTED_CATEGORIES = [
  { row: 8, cat: "Candles", units: 46, value: 235.0 },
  { row: 9, cat: "Ceramics", units: 31, value: 231.9 },
  { row: 10, cat: "Textiles", units: 32, value: 145.2 },
  { row: 11, cat: "Paper", units: 69, value: 210.2 },
  { row: 12, cat: "Gift Sets", units: 3, value: 44.4 },
];
const catProblems = [];
for (const exp of EXPECTED_CATEGORIES) {
  if (cellVal(wsVal, `A${exp.row}`) !== exp.cat) catProblems.push(`category label row ${exp.row}`);
  if (!close(cellVal(wsVal, `B${exp.row}`), exp.units, 0.001)) catProblems.push(`${exp.cat} units ${cellVal(wsVal, `B${exp.row}`)} != ${exp.units}`);
  if (!close(cellVal(wsVal, `C${exp.row}`), exp.value)) catProblems.push(`${exp.cat} value ${cellVal(wsVal, `C${exp.row}`)} != ${exp.value}`);
}
if (!close(cellVal(wsVal, "B13"), 181, 0.001)) catProblems.push(`category total units ${cellVal(wsVal, "B13")}`);
if (!close(cellVal(wsVal, "C13"), 866.7)) catProblems.push(`category total value ${cellVal(wsVal, "C13")}`);
check("Valuation by category matches hand-computed units and values", catProblems.length === 0, catProblems.slice(0, 5).join(" | ") || "5/5 categories match; total $866.70 / 181 units");

const EXPECTED_LOCS = [
  { row: 17, id: "LOC-01", name: "Shop Floor", units: 80, value: 383.9 },
  { row: 18, id: "LOC-02", name: "Back Stock", units: 100, value: 477.2 },
  { row: 19, id: "LOC-03", name: "Market Booth", units: 1, value: 5.6 },
];
const locProblems = [];
for (const exp of EXPECTED_LOCS) {
  if (cellVal(wsVal, `A${exp.row}`) !== exp.id) locProblems.push(`location id row ${exp.row}: ${cellVal(wsVal, `A${exp.row}`)}`);
  if (cellVal(wsVal, `B${exp.row}`) !== exp.name) locProblems.push(`location name row ${exp.row}: ${cellVal(wsVal, `B${exp.row}`)}`);
  if (!close(cellVal(wsVal, `C${exp.row}`), exp.units, 0.001)) locProblems.push(`${exp.id} units ${cellVal(wsVal, `C${exp.row}`)} != ${exp.units}`);
  if (!close(cellVal(wsVal, `D${exp.row}`), exp.value)) locProblems.push(`${exp.id} value ${cellVal(wsVal, `D${exp.row}`)} != ${exp.value}`);
}
if (!close(cellVal(wsVal, "C20"), 181, 0.001)) locProblems.push(`location total units ${cellVal(wsVal, "C20")}`);
if (!close(cellVal(wsVal, "D20"), 866.7)) locProblems.push(`location total value ${cellVal(wsVal, "D20")}`);
check("Valuation by location matches hand-computed units and values", locProblems.length === 0, locProblems.slice(0, 5).join(" | ") || "3/3 locations match; total $866.70 / 181 units");

check("Valuation reconciliation checks all read Yes", ["C23", "C24", "C25"].every((a) => cellVal(wsVal, a) === "Yes"), ["C23", "C24", "C25"].map((a) => `${a}=${cellVal(wsVal, a)}`).join(" "));
check("Valuation KPI links match Stock Summary", close(cellVal(wsVal, "B3"), 12, 0.001) && close(cellVal(wsVal, "D3"), 181, 0.001) && close(cellVal(wsVal, "F3"), 866.7) && close(cellVal(wsVal, "B4"), 4, 0.001) && close(cellVal(wsVal, "D4"), 1, 0.001) && close(cellVal(wsVal, "F4"), 5, 0.001));

// Barcode Import table
const barProblems = [];
const EXPECTED_BARCODES = ["200100100011", "200100200028", "200100300035", "200100400042", "200100500059", "200100600066", "200100700073", "200100800080", "200100900097", "200101000010", "200101100027", "200101200034"];
EXPECTED_BARCODES.forEach((code, i) => {
  const r = 16 + i;
  if (String(cellVal(wsBar, `A${r}`)) !== code) barProblems.push(`row ${r} barcode ${cellVal(wsBar, `A${r}`)}`);
  if (cellVal(wsBar, `B${r}`) !== EXPECTED_SKUS[i].sku) barProblems.push(`row ${r} sku ${cellVal(wsBar, `B${r}`)}`);
  if (!cellVal(wsBar, `C${r}`)) barProblems.push(`row ${r} description missing`);
  if (!/^LOC-0[123]$/.test(cellVal(wsBar, `D${r}`) || "")) barProblems.push(`row ${r} location ${cellVal(wsBar, `D${r}`)}`);
  if (!["Each", "Pack", "Box"].includes(cellVal(wsBar, `E${r}`))) barProblems.push(`row ${r} uom ${cellVal(wsBar, `E${r}`)}`);
  if (typeof cellVal(wsBar, `F${r}`) !== "number") barProblems.push(`row ${r} reorder point`);
});
check("Barcode Import table has 12 rows matching the SKU master", barProblems.length === 0, barProblems.slice(0, 5).join(" | ") || "12/12 barcode rows match");
check("Barcode Import row 13 is blank (table stops at 12 sample SKUs)", cellVal(wsBar, "A28") === "" || cellVal(wsBar, "A28") === null, `A28=${JSON.stringify(cellVal(wsBar, "A28"))}`);

// CSV export
const csvLines = fs.readFileSync(CSV_PATH, "utf8").trim().split(/\r?\n/);
const csvHeader = csvLines[0];
const csvRows = csvLines.slice(1);
check("CSV header matches the barcode table header", csvHeader === "Barcode,SKU,Description,Location,UOM,Reorder Point", csvHeader);
check("CSV has 12 data rows with matching barcodes and SKUs", csvRows.length === 12 && EXPECTED_BARCODES.every((code, i) => csvRows[i].startsWith(`${code},${EXPECTED_SKUS[i].sku},`)), `${csvRows.length} rows`);
check("CSV barcodes are preserved as text (12 digits, no scientific notation)", csvRows.every((line) => /^2\d{11},/.test(line)));

recalc.cleanup();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
