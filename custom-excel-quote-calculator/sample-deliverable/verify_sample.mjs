#!/usr/bin/env node
// Verifies the Custom Excel Quote Calculator sample deliverable.
// Checks workbook structure, formulas, cached-vs-LibreOffice recalculation, stale-cache
// recalculation, the three worked scenarios, the print-ready sheet and PDF proof.
//
// Usage (from sample-deliverable/):
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules directory containing exceljs
//   node verify_sample.mjs
import { execFileSync, spawnSync } from "node:child_process";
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

const XLSX_PATH = path.join(here, "quote-calculator-sample.xlsx");
const PDF_PATH = path.join(here, "sample-quote-print.pdf");
const PREVIEW_PATH = path.join(here, "print-preview.png");
const ERROR_RE = /^#(REF!|NAME\?|DIV\/0!|VALUE!|N\/A|NUM!|NULL!|SPILL!|CALC!)/;

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`PASS  ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.error(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
function close(actual, expected, tol = 0.005) {
  return typeof actual === "number" && Number.isFinite(actual) && Math.abs(actual - expected) <= tol;
}
function cellVal(ws, addr) {
  const cell = ws.getCell(addr);
  const v = cell.value;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    if ("result" in v && v.result !== undefined) return v.result;
    if ("formula" in v || cell.type === 6) return cell.result === undefined ? null : cell.result;
  }
  return v === undefined ? null : v;
}
function isFormula(v) {
  return v && typeof v === "object" && typeof v.formula === "string";
}
function norm(v) {
  if (v === undefined || v === null) return "";
  if (typeof v === "number") return Math.round(v * 1e6) / 1e6;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
}
function same(a, b) {
  const na = norm(a), nb = norm(b);
  if (typeof na === "number" && typeof nb === "number") return Math.abs(na - nb) <= 0.005;
  return na === nb;
}

function findSoffice() {
  const candidates = ["/usr/bin/soffice", "/usr/local/bin/soffice", "/opt/libreoffice/program/soffice"];
  return candidates.find((c) => fs.existsSync(c)) || "soffice";
}
function recalcWorkbook(srcPath) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "quote-calc-verify-"));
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
// Hand-computed expected values for the three worked scenarios (fictional data)
// Rates: Lead carpenter $46 + 55% = $71.30/hr; Apprentice $26 + 55% = $40.30/hr;
// Tile setter $52 + 55% = $80.60/hr; Painter $30 + 55% = $46.50/hr;
// material markup 30%; subcontractor markup 15%; travel markup 25%
// (mileage $0.64 -> $0.80/mile, trip fee $28 -> $35); sales tax 7.5% on materials;
// target gross margin 30%; deposit 30%.
// ---------------------------------------------------------------------------
const EXPECTED = {
  A: {
    labor: 294.50, materials: 76.18, travel: 49.40, subcontractor: 0,
    subtotal: 420.08, tax: 5.71, total: 425.79,
    directCost: 288.12, grossProfit: 131.96, margin: 131.96 / 420.08,
    targetPrice: 411.60, cushion: 8.48, status: "On target",
  },
  B: {
    labor: 1351.60, materials: 509.60, travel: 54.20, subcontractor: 276.00,
    subtotal: 2191.40, tax: 38.22, total: 2229.62,
    directCost: 1547.36, grossProfit: 644.04, margin: 644.04 / 2191.40,
    targetPrice: 2210.51, cushion: -19.11, status: "Below target — raise price or cut cost",
  },
  C: {
    labor: 2374.60, materials: 1424.80, travel: 124.20, subcontractor: 483.00,
    subtotal: 4406.60, tax: 106.86, total: 4513.46,
    directCost: 3147.36, grossProfit: 1259.24, margin: 1259.24 / 4406.60,
    targetPrice: 4496.23, cushion: -89.63, status: "Below target — raise price or cut cost",
  },
};
const MAIN_DEPOSIT = 668.89;
const MAIN_BALANCE = 1560.73;

// ---------------------------------------------------------------------------
// 1. Workbook structure and hygiene
// ---------------------------------------------------------------------------
check("workbook file exists", fs.existsSync(XLSX_PATH), `${fs.statSync(XLSX_PATH).size} bytes`);
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(XLSX_PATH);
const sheetNames = wb.worksheets.map((w) => w.name);
check("5 expected sheets exist", ["Read Me", "Inputs", "Quote Calculator", "Quote Print", "Scenarios"].every((n) => sheetNames.includes(n)), sheetNames.join(", "));

let formulaCount = 0;
const bannedHits = [];
const allText = [];
for (const ws of wb.worksheets) {
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (isFormula(v)) formulaCount++;
      const text = typeof v === "string" ? v : (isFormula(v) && typeof cell.result === "string" ? cell.result : "");
      if (text) allText.push(text);
    });
  });
}
check("workbook contains real formulas", formulaCount >= 300, `${formulaCount} formula cells`);
check("no TODO/TBD/FIXME/lorem markers", !allText.some((t) => /lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(t)));
check("no unreplaced {{...}} tokens", !allText.some((t) => /\{\{[^}]+\}\}/.test(t)));
check("workbook labels sample/fictional data", allText.some((t) => /SAMPLE DATA — FICTIONAL/i.test(t)) && allText.some((t) => /Fictional sample — not a real quote/i.test(t)));
const dvCount = wb.getWorksheet("Quote Calculator").dataValidations.model ? Object.keys(wb.getWorksheet("Quote Calculator").dataValidations.model).length : 0;
check("Quote Calculator has Type dropdown validation on all 16 line rows", dvCount >= 16, `${dvCount} validation entries`);

// ---------------------------------------------------------------------------
// 2. Cached values vs LibreOffice recalculation (full workbook)
// ---------------------------------------------------------------------------
const recalc = recalcWorkbook(XLSX_PATH);
const wbRecalc = new ExcelJS.Workbook();
await wbRecalc.xlsx.readFile(recalc.out);
const mismatches = [];
const errors = [];
const blanks = [];
let checkedFormulaCells = 0;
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
      if ((typeof rv === "string" && ERROR_RE.test(rv))) errors.push(`${ws.name}!${cell.address} -> ${rv} (${v.formula})`);
      if ((rv === null || rv === undefined || rv === "") && !/IF\(/.test(v.formula)) blanks.push(`${ws.name}!${cell.address} (${v.formula})`);
      if (!same(cached, rv)) mismatches.push(`${ws.name}!${cell.address}: cached=${JSON.stringify(cached)} recalc=${JSON.stringify(rv)} (${v.formula})`);
    });
  });
}
check("LibreOffice recalculation produced no error values", errors.length === 0, errors.slice(0, 5).join(" | "));
check("no non-IF formula returns a blank result", blanks.length === 0, blanks.slice(0, 5).join(" | "));
check("cached results match LibreOffice recalculation", mismatches.length === 0, `${checkedFormulaCells} formula cells checked; mismatches: ${mismatches.slice(0, 8).join(" | ") || "0"}`);
recalc.cleanup();

// ---------------------------------------------------------------------------
// 3. Stale-cache test: corrupt cached results, recalc, confirm formulas recompute
// ---------------------------------------------------------------------------
const wsCalcLoaded = wb.getWorksheet("Quote Calculator");
const wsScenLoaded = wb.getWorksheet("Scenarios");
const scenarioBlocks = {};
{
  let current = null;
  wsScenLoaded.eachRow({ includeEmpty: false }, (row) => {
    const a = row.getCell(1).value;
    if (typeof a === "string" && /^Scenario ([ABC]) —/.test(a)) current = a.match(/^Scenario ([ABC]) —/)[1];
    if (!current) return;
    const label = row.getCell(3).value;
    if (typeof label === "string") {
      const key = {
        "Labor subtotal": "labor", "Materials subtotal": "materials", "Travel subtotal": "travel",
        "Subcontractor subtotal": "subcontractor", "Subtotal (pre-tax)": "subtotal",
        "Materials sales tax": "tax", "Quote total": "total", "Direct cost subtotal": "directCost",
        "Gross profit": "grossProfit", "Gross margin %": "margin", "Target gross margin %": "targetMargin",
        "Price needed for target margin": "targetPrice", "Margin cushion vs target": "cushion",
        "Margin status": "status",
      }[label];
      if (key) {
        scenarioBlocks[current] = scenarioBlocks[current] || {};
        scenarioBlocks[current][key] = { row: row.number, value: cellVal(wsScenLoaded, `F${row.number}`), addr: `F${row.number}` };
      }
    }
  });
}
check("Scenarios sheet contains 3 scenario blocks with all 14 indicators each",
  ["A", "B", "C"].every((id) => scenarioBlocks[id] && Object.keys(scenarioBlocks[id]).length === 14),
  ["A", "B", "C"].map((id) => `${id}:${scenarioBlocks[id] ? Object.keys(scenarioBlocks[id]).length : 0}`).join(" "));

const staleWb = new ExcelJS.Workbook();
await staleWb.xlsx.readFile(XLSX_PATH);
const staleTargets = [
  ["Quote Calculator", "B32", EXPECTED.B.subtotal],
  ["Quote Calculator", "B34", EXPECTED.B.total],
  ["Quote Calculator", "G29", EXPECTED.B.grossProfit],
  ["Quote Calculator", "G30", EXPECTED.B.margin],
  ["Quote Calculator", "G37", EXPECTED.B.status],
];
for (const id of ["A", "B", "C"]) {
  staleTargets.push(["Scenarios", scenarioBlocks[id].total.addr, EXPECTED[id].total]);
  staleTargets.push(["Scenarios", scenarioBlocks[id].margin.addr, EXPECTED[id].margin]);
  staleTargets.push(["Scenarios", scenarioBlocks[id].status.addr, EXPECTED[id].status]);
}
for (const [sheet, addr, expected] of staleTargets) {
  const cell = staleWb.getWorksheet(sheet).getCell(addr);
  const v = cell.value;
  if (isFormula(v)) cell.value = { formula: v.formula, result: typeof expected === "string" ? "WRONG" : -999 };
}
const tmpStale = fs.mkdtempSync(path.join(os.tmpdir(), "quote-stale-"));
const stalePath = path.join(tmpStale, "stale.xlsx");
await staleWb.xlsx.writeFile(stalePath);
const staleRecalc = recalcWorkbook(stalePath);
const wbStale = new ExcelJS.Workbook();
await wbStale.xlsx.readFile(staleRecalc.out);
let staleOk = 0;
const staleFail = [];
for (const [sheet, addr, expected] of staleTargets) {
  const actual = cellVal(wbStale.getWorksheet(sheet), addr);
  const ok = typeof expected === "string" ? actual === expected : close(actual, expected, 0.01);
  if (ok) staleOk++;
  else staleFail.push(`${sheet}!${addr}: expected ${expected}, got ${actual}`);
}
check("stale cached results are recomputed correctly by formulas", staleFail.length === 0, `${staleOk}/${staleTargets.length} cells corrected; ${staleFail.slice(0, 5).join(" | ")}`);
staleRecalc.cleanup();
fs.rmSync(tmpStale, { recursive: true, force: true });

// ---------------------------------------------------------------------------
// 4. Three worked scenarios: verify recalculated values against hand-computed expectations
// ---------------------------------------------------------------------------
const wbR = wbRecalc;
// wbRecalc was cleaned up's file, but its in-memory data is still valid.
for (const id of ["A", "B", "C"]) {
  const exp = EXPECTED[id];
  const block = scenarioBlocks[id];
  if (!block) { check(`scenario ${id}: present`, false); continue; }
  const got = {};
  for (const [k, info] of Object.entries(block)) got[k] = cellVal(wbR.getWorksheet("Scenarios"), info.addr);
  check(`scenario ${id}: labor subtotal = $${exp.labor.toFixed(2)}`, close(got.labor, exp.labor), `got ${got.labor}`);
  check(`scenario ${id}: materials subtotal = $${exp.materials.toFixed(2)}`, close(got.materials, exp.materials), `got ${got.materials}`);
  check(`scenario ${id}: travel subtotal = $${exp.travel.toFixed(2)}`, close(got.travel, exp.travel), `got ${got.travel}`);
  check(`scenario ${id}: subcontractor subtotal = $${exp.subcontractor.toFixed(2)}`, close(got.subcontractor, exp.subcontractor), `got ${got.subcontractor}`);
  check(`scenario ${id}: pre-tax subtotal = $${exp.subtotal.toFixed(2)}`, close(got.subtotal, exp.subtotal), `got ${got.subtotal}`);
  check(`scenario ${id}: sales tax = $${exp.tax.toFixed(2)}`, close(got.tax, exp.tax), `got ${got.tax}`);
  check(`scenario ${id}: quote total = $${exp.total.toFixed(2)}`, close(got.total, exp.total), `got ${got.total}`);
  check(`scenario ${id}: direct cost = $${exp.directCost.toFixed(2)}`, close(got.directCost, exp.directCost), `got ${got.directCost}`);
  check(`scenario ${id}: gross profit = $${exp.grossProfit.toFixed(2)}`, close(got.grossProfit, exp.grossProfit), `got ${got.grossProfit}`);
  check(`scenario ${id}: gross margin = ${(exp.margin * 100).toFixed(2)}%`, close(got.margin, exp.margin, 1e-6), `got ${got.margin}`);
  check(`scenario ${id}: target-margin price = $${exp.targetPrice.toFixed(2)}`, close(got.targetPrice, exp.targetPrice), `got ${got.targetPrice}`);
  check(`scenario ${id}: margin cushion = $${exp.cushion.toFixed(2)}`, close(got.cushion, exp.cushion), `got ${got.cushion}`);
  check(`scenario ${id}: margin status = "${exp.status}"`, got.status === exp.status, `got ${JSON.stringify(got.status)}`);
}

// ---------------------------------------------------------------------------
// 5. Quote Calculator (pre-filled with Scenario B) recalculated values
// ---------------------------------------------------------------------------
const wsCalcR = wbR.getWorksheet("Quote Calculator");
const calcChecks = [
  ["quote number", "B4", "Q-2026-1042", null],
  ["valid until", "H4", "2027-01-30", "date"],
  ["labor subtotal", "B28", EXPECTED.B.labor, "money"],
  ["materials subtotal", "B29", EXPECTED.B.materials, "money"],
  ["travel subtotal", "B30", EXPECTED.B.travel, "money"],
  ["subcontractor subtotal", "B31", EXPECTED.B.subcontractor, "money"],
  ["subtotal (pre-tax)", "B32", EXPECTED.B.subtotal, "money"],
  ["materials sales tax", "B33", EXPECTED.B.tax, "money"],
  ["quote total", "B34", EXPECTED.B.total, "money"],
  ["deposit due", "B35", MAIN_DEPOSIT, "money"],
  ["balance due", "B36", MAIN_BALANCE, "money"],
  ["direct cost subtotal", "B37", EXPECTED.B.directCost, "money"],
  ["line items used", "B38", 11, "num"],
  ["gross profit", "G29", EXPECTED.B.grossProfit, "money"],
  ["gross margin %", "G30", EXPECTED.B.margin, "pct"],
  ["target gross margin %", "G31", 0.30, "pct"],
  ["zero-profit break-even subtotal", "G32", EXPECTED.B.directCost, "money"],
  ["price needed for target margin", "G33", EXPECTED.B.targetPrice, "money"],
  ["cushion above target-margin price", "G34", EXPECTED.B.cushion, "money"],
  ["price increase needed to hit target", "G35", -EXPECTED.B.cushion, "money"],
  ["markup on cost %", "G36", EXPECTED.B.grossProfit / EXPECTED.B.directCost, "pct"],
  ["margin status", "G37", EXPECTED.B.status, null],
];
for (const [label, addr, expected, kind] of calcChecks) {
  const actual = cellVal(wsCalcR, addr);
  if (kind === "date") check(`Quote Calculator ${label} = ${expected}`, actual instanceof Date ? actual.toISOString().slice(0, 10) === expected : String(actual).slice(0, 10) === expected, `got ${actual}`);
  else if (kind === "money" || kind === "num") check(`Quote Calculator ${label} = ${expected}`, close(actual, expected, kind === "num" ? 0.001 : 0.005), `got ${actual}`);
  else if (kind === "pct") check(`Quote Calculator ${label} = ${(expected * 100).toFixed(2)}%`, close(actual, expected, 1e-6), `got ${actual}`);
  else check(`Quote Calculator ${label} = ${JSON.stringify(expected)}`, actual === expected, `got ${JSON.stringify(actual)}`);
}
// Line item unit prices and totals spot checks (recalculated)
const lineSpot = [
  ["J10", 71.30, "line 1 unit price"], ["K10", 427.80, "line 1 total"],
  ["J11", 80.60, "line 2 unit price"], ["K11", 644.80, "line 2 total"],
  ["J13", 5.20, "line 4 unit price"], ["K13", 234.00, "line 4 total"],
  ["K18", 276.00, "line 9 subcontractor total"],
  ["K19", 35.00, "line 10 trip fee"], ["K20", 19.20, "line 11 mileage"],
  ["K21", "", "blank line 12 total"],
];
for (const [addr, expected, label] of lineSpot) {
  const actual = cellVal(wsCalcR, addr);
  if (expected === "") check(`Quote Calculator ${label} is blank`, actual === "" || actual === null, `got ${JSON.stringify(actual)}`);
  else check(`Quote Calculator ${label} = $${expected.toFixed(2)}`, close(actual, expected), `got ${actual}`);
}

// ---------------------------------------------------------------------------
// 6. Quote Print sheet: print-ready layout, no internal costs, PDF proof
// ---------------------------------------------------------------------------
const wsPrintLoaded = wb.getWorksheet("Quote Print");
const ps = wsPrintLoaded.pageSetup || {};
check("Quote Print has a print area set", ps.printArea === "A1:F40", `printArea=${ps.printArea}`);
check("Quote Print fits to one page wide", ps.fitToPage === true && Number(ps.fitToWidth) === 1, `fitToPage=${ps.fitToPage} fitToWidth=${ps.fitToWidth}`);
check("Quote Print is portrait Letter", String(ps.paperSize) === "1" && ps.orientation === "portrait", `paper=${ps.paperSize} orientation=${ps.orientation}`);
let printText = "";
let printHasInternal = false;
wsPrintLoaded.eachRow({ includeEmpty: false }, (row) => {
  row.eachCell({ includeEmpty: false }, (cell) => {
    const v = cell.value;
    const t = typeof v === "string" ? v : "";
    if (t) {
      printText += " " + t;
      if (/gross margin|unit cost|markup %|direct cost|profit/i.test(t)) printHasInternal = true;
    }
  });
});
check("Quote Print hides internal costs, markups and margin", !printHasInternal, printHasInternal ? "found internal cost/margin text" : "customer-facing only");
check("Quote Print includes the SAMPLE label", /SAMPLE — fictional quote/i.test(printText));
check("Quote Print references Quote Calculator formulas", printText.length > 0 && isFormula(wsPrintLoaded.getCell("B4").value) && isFormula(wsPrintLoaded.getCell("F28").value));

check("PDF proof exists", fs.existsSync(PDF_PATH), `${fs.statSync(PDF_PATH).size} bytes`);
const pdfInfo = execFileSync("pdfinfo", [PDF_PATH], { encoding: "utf8" });
check("PDF has 1 page", /Pages:\s+1\b/.test(pdfInfo), (pdfInfo.match(/Pages:.*/) || [""])[0]);
check("PDF page size is Letter (612 x 792 pts)", /Page size:\s+612 x 792 pts/.test(pdfInfo), (pdfInfo.match(/Page size:.*/) || [""])[0]);
const pdfText = execFileSync("pdftotext", ["-layout", PDF_PATH, "-"], { encoding: "utf8" });
const pdfExpect = [
  "Cedar & Stone Home Services (sample)", "Q-2026-1042", "Maple Street Residence (sample client)",
  "Kitchen refresh — cabinets, backsplash, paint and hardware", "SAMPLE — fictional quote",
  "Subtotal", "$2,191.40", "$38.22", "Quote total", "$2,229.62", "Deposit due (30%)", "$668.89", "Balance due", "$1,560.73",
  "Terms & notes", "Acceptance",
];
for (const s of pdfExpect) check(`PDF text contains "${s}"`, pdfText.includes(s));
check("PDF text has no spreadsheet error values", !/#(NAME\?|REF!|VALUE!|DIV\/0!|N\/A|NUM!)/.test(pdfText));
check("PDF text has no TODO/TBD/FIXME or raw placeholders", !/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|\{\{/.test(pdfText));

// Preview PNG: render from the PDF if missing, then check it is non-blank via PIL.
if (!fs.existsSync(PREVIEW_PATH)) {
  spawnSync("pdftoppm", ["-png", "-r", "110", "-singlefile", PDF_PATH, path.join(here, "print-preview")], { encoding: "utf8" });
}
check("print preview PNG exists", fs.existsSync(PREVIEW_PATH));
const pil = execFileSync("python3", ["-c", `
import sys
from PIL import Image, ImageStat
img = Image.open(sys.argv[1]).convert("L")
stat = ImageStat.Stat(img)
print(f"{img.width}x{img.height} stddev={stat.stddev[0]:.2f} min={stat.extrema[0][0]} max={stat.extrema[0][1]}")
`, PREVIEW_PATH], { encoding: "utf8" }).trim();
const m = pil.match(/^(\d+)x(\d+) stddev=([\d.]+) min=(\d+) max=(\d+)$/);
check("print preview PNG dimensions match Letter at 110 DPI", !!m && Number(m[1]) === 935 && Number(m[2]) === 1210, pil);
check("print preview PNG is non-blank", !!m && Number(m[3]) > 10 && Number(m[5]) - Number(m[4]) > 50, pil);

// ---------------------------------------------------------------------------
// 7. Deliverable files present (offer kit + sample)
// ---------------------------------------------------------------------------
const parent = path.resolve(here, "..");
const kitFiles = ["offer.md", "landing.html", "intake-form.md", "proposal-template.md", "outreach-sequence.md", "delivery-checklist.md", "README.md"];
for (const f of kitFiles) check(`offer kit file exists: ${f}`, fs.existsSync(path.join(parent, f)));
check("sample-deliverable README exists", fs.existsSync(path.join(here, "README.md")));
check("build script exists", fs.existsSync(path.join(here, "build_quote_calculator.mjs")));
check("verify script exists", fs.existsSync(path.join(here, "verify_sample.mjs")));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
