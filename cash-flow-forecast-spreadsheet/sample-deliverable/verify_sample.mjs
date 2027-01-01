#!/usr/bin/env node
// Verifies the Cash Flow Forecast Spreadsheet sample deliverable.
// Checks workbook structure, formulas, cached-vs-LibreOffice recalculation, stale-cache
// recalculation, hand-computed Base/Best/Worst scenario values, the scenario toggle,
// the dashboard/runway calculations, and the Dashboard PDF + preview PNG.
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

const XLSX_PATH = path.join(here, "cash-flow-forecast-sample.xlsx");
const PDF_PATH = path.join(here, "sample-dashboard.pdf");
const PREVIEW_PATH = path.join(here, "dashboard-preview.png");
const ERROR_RE = /^#(REF!|NAME\?|DIV\/0!|VALUE!|N\/A|NUM!|NULL!|SPILL!|CALC!)/;

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`PASS  ${name}${detail ? " — " + detail : ""}`); }
  else { failed++; console.error(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
function close(actual, expected, tol = 0.005) {
  return typeof actual === "number" && Number.isFinite(actual) && Math.abs(actual - expected) <= tol;
}
function isFormula(v) {
  return v && typeof v === "object" && typeof v.formula === "string";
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
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cash-flow-verify-"));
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
// Hand-computed expected values (fictional sample data)
// Base monthly inflows/outflows come from Inputs rows 22–25 and 28–33.
// Scenario factors: Best 115% / 95%; Base 100% / 100%; Worst 80% / 110%.
// Opening cash balance $42,000; minimum cash buffer $15,000.
// ---------------------------------------------------------------------------
const BASE_INFLOWS = [21300, 23200, 26400, 24500, 28600, 24400, 20100, 21200, 27700, 30900, 27300, 24700];
const BASE_OUTFLOWS = [21700, 21000, 23200, 23400, 24400, 21700, 19100, 18300, 22700, 26300, 22300, 20100];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
function expectedModel(revFactor, expFactor) {
  const inflows = BASE_INFLOWS.map((v) => round2(v * revFactor));
  const outflows = BASE_OUTFLOWS.map((v) => round2(v * expFactor));
  const net = inflows.map((v, i) => round2(v - outflows[i]));
  const closing = [];
  let balance = 42000;
  for (let m = 0; m < 12; m++) { balance = round2(balance + net[m]); closing.push(balance); }
  const annualInflows = round2(sum(inflows));
  const annualOutflows = round2(sum(outflows));
  const annualNet = round2(sum(net));
  const avg = annualNet / 12;
  const burn = Math.max(0, -avg);
  const runway = burn > 0 ? 42000 / burn : "Cash-flow positive";
  return {
    inflows, outflows, net, closing, annualInflows, annualOutflows, annualNet,
    ending: closing[11], lowest: Math.min(...closing), lowestMonth: closing.indexOf(Math.min(...closing)),
    monthsBelowBuffer: closing.filter((b) => b - 15000 < 0).length, avg, burn, runway,
  };
}
const EXPECTED = {
  Best: expectedModel(1.15, 0.95),
  Base: expectedModel(1.0, 1.0),
  Worst: expectedModel(0.8, 1.1),
};

// ---------------------------------------------------------------------------
// 1. Workbook structure and hygiene
// ---------------------------------------------------------------------------
check("workbook file exists", fs.existsSync(XLSX_PATH), `${fs.statSync(XLSX_PATH).size} bytes`);
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(XLSX_PATH);
const sheetNames = wb.worksheets.map((w) => w.name);
check("5 expected sheets exist", ["Instructions", "Inputs", "Monthly Forecast", "Scenario Comparison", "Dashboard"].every((n) => sheetNames.includes(n)), sheetNames.join(", "));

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
check("workbook contains real formulas", formulaCount >= 200, `${formulaCount} formula cells`);
check("no TODO/TBD/FIXME/lorem markers", !allText.some((t) => /lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(t)));
check("no unreplaced {{...}} tokens", !allText.some((t) => /\{\{[^}]+\}\}/.test(t)));
check("workbook labels sample/fictional data", allText.some((t) => /SAMPLE DATA — FICTIONAL CLIENT/i.test(t)) && allText.some((t) => /Harbor & Pine Studio \(sample\)/i.test(t)));
check("workbook includes not-advice disclaimer", allText.some((t) => /not accounting, tax, legal or financial advice/i.test(t)));
const dv = wb.getWorksheet("Inputs").dataValidations.model || {};
const dvKeys = Object.keys(dv);
check("Inputs has scenario dropdown validation (Best/Base/Worst)", dvKeys.includes("B9"), `validation cells: ${dvKeys.join(",") || "none"}`);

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
      if (typeof rv === "string" && ERROR_RE.test(rv)) errors.push(`${ws.name}!${cell.address} -> ${rv} (${v.formula})`);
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
// 3. Hand-computed values on the loaded workbook (Base active scenario)
// ---------------------------------------------------------------------------
const wsIn = wb.getWorksheet("Inputs");
const wsFc = wb.getWorksheet("Monthly Forecast");
const wsSc = wb.getWorksheet("Scenario Comparison");
const wsDa = wb.getWorksheet("Dashboard");
check("Inputs opening balance is $42,000", cellVal(wsIn, "B7") === 42000);
check("Inputs minimum cash buffer is $15,000", cellVal(wsIn, "B8") === 15000);
check("Inputs active scenario defaults to Base", cellVal(wsIn, "B9") === "Base");
check("Inputs active revenue factor resolves to 100%", close(cellVal(wsIn, "B17"), 1));
check("Inputs active expense factor resolves to 100%", close(cellVal(wsIn, "B18"), 1));
check("Inputs total base inflows annual = $300,300.00", close(cellVal(wsIn, "O26"), 300300));
check("Inputs total base outflows annual = $264,200.00", close(cellVal(wsIn, "O34"), 264200));
check("Inputs net base cash flow annual = $36,100.00", close(cellVal(wsIn, "O36"), 36100));

const base = EXPECTED.Base;
check("Monthly Forecast Base annual inflows = $300,300.00", close(cellVal(wsFc, "B12"), base.annualInflows), `got ${cellVal(wsFc, "B12")}`);
check("Monthly Forecast Base annual outflows = $264,200.00", close(cellVal(wsFc, "B21"), base.annualOutflows), `got ${cellVal(wsFc, "B21")}`);
check("Monthly Forecast Base net cash flow = $36,100.00", close(cellVal(wsFc, "B23"), base.annualNet), `got ${cellVal(wsFc, "B23")}`);
check("Monthly Forecast Base ending cash = $78,100.00", close(cellVal(wsFc, "B25"), base.ending), `got ${cellVal(wsFc, "B25")}`);
let baseMonthlyOk = true;
const monthCols = ["C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N"];
for (let m = 0; m < 12; m++) {
  const c = monthCols[m];
  const opening = m === 0 ? 42000 : base.closing[m - 1];
  if (!close(cellVal(wsFc, `${c}12`), base.inflows[m]) || !close(cellVal(wsFc, `${c}21`), base.outflows[m]) ||
      !close(cellVal(wsFc, `${c}23`), base.net[m]) || !close(cellVal(wsFc, `${c}24`), opening) ||
      !close(cellVal(wsFc, `${c}25`), base.closing[m])) {
    baseMonthlyOk = false;
    console.error(`  Base mismatch month ${m + 1}: ${c}25 expected ${base.closing[m]} got ${cellVal(wsFc, `${c}25`)}`);
  }
}
check("Monthly Forecast Base opening/net/closing formulas match all 12 hand-computed months", baseMonthlyOk);
check("Monthly Forecast Base buffer status is OK all months", cellVal(wsFc, "C29") === "OK" && cellVal(wsFc, "N29") === "OK" && cellVal(wsFc, "B29") === "Within buffer all months");

for (const [name, row] of [["Best", 18], ["Base", 35], ["Worst", 52]]) {
  const e = EXPECTED[name];
  check(`Scenario Comparison ${name} annual inflows = ${e.annualInflows.toFixed(2)}`, close(cellVal(wsSc, `C${row}`), e.annualInflows), `got ${cellVal(wsSc, `C${row}`)}`);
  check(`Scenario Comparison ${name} annual outflows = ${e.annualOutflows.toFixed(2)}`, close(cellVal(wsSc, `D${row}`), e.annualOutflows), `got ${cellVal(wsSc, `D${row}`)}`);
  check(`Scenario Comparison ${name} net cash flow = ${e.annualNet.toFixed(2)}`, close(cellVal(wsSc, `E${row}`), e.annualNet), `got ${cellVal(wsSc, `E${row}`)}`);
  check(`Scenario Comparison ${name} ending cash = ${e.ending.toFixed(2)}`, close(cellVal(wsSc, `F${row}`), e.ending), `got ${cellVal(wsSc, `F${row}`)}`);
  check(`Scenario Comparison ${name} lowest closing = ${e.lowest.toFixed(2)}`, close(cellVal(wsSc, `G${row}`), e.lowest), `got ${cellVal(wsSc, `G${row}`)}`);
  if (typeof e.runway === "number") check(`Scenario Comparison ${name} runway ≈ ${e.runway.toFixed(3)} months`, close(cellVal(wsSc, `H${row}`), e.runway, 1e-6), `got ${cellVal(wsSc, `H${row}`)}`);
  else check(`Scenario Comparison ${name} runway = "${e.runway}"`, cellVal(wsSc, `H${row}`) === e.runway, `got ${cellVal(wsSc, `H${row}`)}`);
}

// Dashboard Base KPI cards
check("Dashboard Base annual inflows = $300,300.00", close(cellVal(wsDa, "B8"), base.annualInflows));
check("Dashboard Base annual outflows = $264,200.00", close(cellVal(wsDa, "B9"), base.annualOutflows));
check("Dashboard Base net cash flow = $36,100.00", close(cellVal(wsDa, "B10"), base.annualNet));
check("Dashboard Base ending cash = $78,100.00", close(cellVal(wsDa, "B11"), base.ending));
check("Dashboard Base lowest closing balance = $41,600.00", close(cellVal(wsDa, "B12"), base.lowest));
check("Dashboard Base month of lowest balance = Jan 2027", norm(cellVal(wsDa, "B13")) === "2027-01-01", `got ${norm(cellVal(wsDa, "B13"))}`);
check("Dashboard Base months below cash buffer = 0", cellVal(wsDa, "B14") === base.monthsBelowBuffer);
check("Dashboard Base average monthly net = $3,008.33", close(cellVal(wsDa, "B15"), base.avg));
check("Dashboard Base monthly burn rate = $0.00", close(cellVal(wsDa, "B16"), base.burn));
check("Dashboard Base runway = Cash-flow positive", cellVal(wsDa, "B17") === base.runway, `got ${cellVal(wsDa, "B17")}`);
check("Dashboard Base closing cash vs buffer = $63,100.00", close(cellVal(wsDa, "B18"), base.ending - 15000));
let dashScenarioOk = true;
for (const [name, r] of [["Best", 22], ["Base", 23], ["Worst", 24]]) {
  const e = EXPECTED[name];
  if (!close(cellVal(wsDa, `D${r}`), e.annualInflows) || !close(cellVal(wsDa, `E${r}`), e.annualOutflows) ||
      !close(cellVal(wsDa, `F${r}`), e.annualNet) || !close(cellVal(wsDa, `G${r}`), e.ending) ||
      !close(cellVal(wsDa, `H${r}`), e.lowest)) {
    dashScenarioOk = false;
    console.error(`  Dashboard scenario table mismatch for ${name}`);
  }
  if (typeof e.runway === "number" ? !close(cellVal(wsDa, `I${r}`), e.runway, 1e-6) : cellVal(wsDa, `I${r}`) !== e.runway) {
    dashScenarioOk = false;
    console.error(`  Dashboard runway mismatch for ${name}: got ${cellVal(wsDa, `I${r}`)}`);
  }
}
check("Dashboard 3-scenario comparison table matches hand-computed Best/Base/Worst values", dashScenarioOk);
let monthlyTableOk = true;
for (let m = 0; m < 12; m++) {
  const r = 28 + m;
  if (!close(cellVal(wsDa, `B${r}`), EXPECTED.Best.closing[m]) || !close(cellVal(wsDa, `C${r}`), EXPECTED.Base.closing[m]) ||
      !close(cellVal(wsDa, `D${r}`), EXPECTED.Worst.closing[m]) || !close(cellVal(wsDa, `E${r}`), EXPECTED.Base.closing[m])) {
    monthlyTableOk = false;
    console.error(`  Dashboard monthly table mismatch month ${m + 1}`);
  }
}
check("Dashboard monthly closing balances by scenario match all 12 hand-computed months", monthlyTableOk);

// ---------------------------------------------------------------------------
// 4. Stale-cache test: corrupt cached results, recalc in LibreOffice, confirm recovery
// ---------------------------------------------------------------------------
{
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cash-flow-stale-"));
  const stalePath = path.join(tmpDir, "stale.xlsx");
  const wbStale = new ExcelJS.Workbook();
  await wbStale.xlsx.readFile(XLSX_PATH);
  const corrupt = [
    ["Monthly Forecast", "B25", 999999],
    ["Monthly Forecast", "C25", -1],
    ["Scenario Comparison", "E52", 12345],
    ["Dashboard", "B11", -123],
    ["Dashboard", "B17", "corrupted"],
  ];
  for (const [sheet, addr, bad] of corrupt) {
    const cell = wbStale.getWorksheet(sheet).getCell(addr);
    const formula = cell.value.formula;
    cell.value = { formula, result: bad };
  }
  await wbStale.xlsx.writeFile(stalePath);
  const staleRecalc = recalcWorkbook(stalePath);
  const wbAfter = new ExcelJS.Workbook();
  await wbAfter.xlsx.readFile(staleRecalc.out);
  const recovered =
    close(cellVal(wbAfter.getWorksheet("Monthly Forecast"), "B25"), base.ending) &&
    close(cellVal(wbAfter.getWorksheet("Monthly Forecast"), "C25"), base.closing[0]) &&
    close(cellVal(wbAfter.getWorksheet("Scenario Comparison"), "E52"), EXPECTED.Worst.annualNet) &&
    close(cellVal(wbAfter.getWorksheet("Dashboard"), "B11"), base.ending) &&
    cellVal(wbAfter.getWorksheet("Dashboard"), "B17") === "Cash-flow positive";
  check("stale-cache test: LibreOffice recalculates corrupted cached results back to correct values", recovered);
  staleRecalc.cleanup();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// 5. Scenario toggle test: switch Inputs!B9 to Worst and Best, recalc, verify everything updates
// ---------------------------------------------------------------------------
{
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cash-flow-toggle-"));
  async function toggleAndRecalc(scenarioName) {
    const wbToggle = new ExcelJS.Workbook();
    await wbToggle.xlsx.readFile(XLSX_PATH);
    wbToggle.getWorksheet("Inputs").getCell("B9").value = scenarioName;
    const p = path.join(tmpDir, `toggle-${scenarioName}.xlsx`);
    await wbToggle.xlsx.writeFile(p);
    const r = recalcWorkbook(p);
    const wbOut = new ExcelJS.Workbook();
    await wbOut.xlsx.readFile(r.out);
    r.cleanup();
    return wbOut;
  }
  const worstWb = await toggleAndRecalc("Worst");
  const wf = worstWb.getWorksheet("Monthly Forecast");
  const wd = worstWb.getWorksheet("Dashboard");
  const worst = EXPECTED.Worst;
  check("toggle → Worst: Monthly Forecast annual inflows = $240,240.00", close(cellVal(wf, "B12"), worst.annualInflows), `got ${cellVal(wf, "B12")}`);
  check("toggle → Worst: Monthly Forecast annual outflows = $290,620.00", close(cellVal(wf, "B21"), worst.annualOutflows), `got ${cellVal(wf, "B21")}`);
  check("toggle → Worst: Monthly Forecast net cash flow = -$50,380.00", close(cellVal(wf, "B23"), worst.annualNet), `got ${cellVal(wf, "B23")}`);
  check("toggle → Worst: Monthly Forecast ending cash = -$8,380.00", close(cellVal(wf, "B25"), worst.ending), `got ${cellVal(wf, "B25")}`);
  check("toggle → Worst: January closing balance = $35,170.00", close(cellVal(wf, "C25"), worst.closing[0]), `got ${cellVal(wf, "C25")}`);
  check("toggle → Worst: December closing balance = -$8,380.00", close(cellVal(wf, "N25"), worst.ending), `got ${cellVal(wf, "N25")}`);
  check("toggle → Worst: Dashboard ending cash = -$8,380.00", close(cellVal(wd, "B11"), worst.ending), `got ${cellVal(wd, "B11")}`);
  check("toggle → Worst: Dashboard lowest closing = -$8,380.00", close(cellVal(wd, "B12"), worst.lowest), `got ${cellVal(wd, "B12")}`);
  check("toggle → Worst: Dashboard month of lowest = Dec 2027", norm(cellVal(wd, "B13")) === "2027-12-01", `got ${norm(cellVal(wd, "B13"))}`);
  check("toggle → Worst: Dashboard months below buffer = 7", cellVal(wd, "B14") === 7, `got ${cellVal(wd, "B14")}`);
  check("toggle → Worst: Dashboard average monthly net = -$4,198.33", close(cellVal(wd, "B15"), worst.avg), `got ${cellVal(wd, "B15")}`);
  check("toggle → Worst: Dashboard monthly burn = $4,198.33", close(cellVal(wd, "B16"), worst.burn), `got ${cellVal(wd, "B16")}`);
  check("toggle → Worst: Dashboard runway ≈ 10.004 months", close(cellVal(wd, "B17"), worst.runway, 1e-6), `got ${cellVal(wd, "B17")}`);
  check("toggle → Worst: Dashboard closing cash vs buffer = -$23,380.00", close(cellVal(wd, "B18"), worst.ending - 15000), `got ${cellVal(wd, "B18")}`);
  check("toggle → Worst: buffer status flags months below buffer", cellVal(wf, "B29") === "Below buffer in some months" && cellVal(wf, "L29") === "Below buffer", `got ${cellVal(wf, "B29")}`);

  const bestWb = await toggleAndRecalc("Best");
  const bf = bestWb.getWorksheet("Monthly Forecast");
  const bd = bestWb.getWorksheet("Dashboard");
  const best = EXPECTED.Best;
  check("toggle → Best: Monthly Forecast annual inflows = $345,345.00", close(cellVal(bf, "B12"), best.annualInflows), `got ${cellVal(bf, "B12")}`);
  check("toggle → Best: Monthly Forecast annual outflows = $250,990.00", close(cellVal(bf, "B21"), best.annualOutflows), `got ${cellVal(bf, "B21")}`);
  check("toggle → Best: Monthly Forecast ending cash = $136,355.00", close(cellVal(bf, "B25"), best.ending), `got ${cellVal(bf, "B25")}`);
  check("toggle → Best: Dashboard ending cash = $136,355.00", close(cellVal(bd, "B11"), best.ending), `got ${cellVal(bd, "B11")}`);
  check("toggle → Best: Dashboard runway = Cash-flow positive", cellVal(bd, "B17") === best.runway, `got ${cellVal(bd, "B17")}`);
  check("toggle → Best: Dashboard months below buffer = 0", cellVal(bd, "B14") === 0, `got ${cellVal(bd, "B14")}`);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// 6. Dashboard PDF proof and preview PNG
// ---------------------------------------------------------------------------
check("sample-dashboard.pdf exists", fs.existsSync(PDF_PATH), fs.existsSync(PDF_PATH) ? `${fs.statSync(PDF_PATH).size} bytes` : "missing");
if (fs.existsSync(PDF_PATH)) {
  const info = spawnSync("pdfinfo", [PDF_PATH], { encoding: "utf8" });
  const pages = (info.stdout.match(/^Pages:\s+(\d+)/m) || [])[1];
  check("Dashboard PDF is exactly 1 page", pages === "1", `Pages: ${pages || "unknown"}`);
  const text = spawnSync("pdftotext", [PDF_PATH, "-"], { encoding: "utf8" }).stdout || "";
  check("Dashboard PDF contains dashboard title, KPIs and scenario table values", ["Cash Flow Dashboard", "Cash-flow positive", "10.0 mo", "Dec 2027", "$78,100.00", "$136,355.00", "-$8,380.00"].every((s) => text.includes(s)));
}
check("dashboard-preview.png exists", fs.existsSync(PREVIEW_PATH), fs.existsSync(PREVIEW_PATH) ? `${fs.statSync(PREVIEW_PATH).size} bytes` : "missing");
if (fs.existsSync(PREVIEW_PATH)) {
  const py = spawnSync("python3", ["-c", `from PIL import Image, ImageStat; im=Image.open(r"${PREVIEW_PATH}").convert("L"); s=ImageStat.Stat(im); print(im.size, round(s.mean[0],1), round(s.stddev[0],1))`], { encoding: "utf8" });
  const [size, mean, stddev] = (py.stdout || "").trim().split(" ");
  check("dashboard-preview.png is non-blank", py.status === 0 && Number(stddev) > 8, `size=${size} mean=${mean} stddev=${stddev}`);
}

console.log("");
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
