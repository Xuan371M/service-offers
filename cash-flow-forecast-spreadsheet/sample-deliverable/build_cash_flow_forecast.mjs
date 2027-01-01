#!/usr/bin/env node
// Builds the sample deliverable for the Cash Flow Forecast Spreadsheet Build service offer.
// Fictional sample data only. Requires exceljs and LibreOffice (soffice) + poppler-utils
// (pdftoppm) for the Dashboard PDF preview.
//
// Usage (from sample-deliverable/):
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules directory containing exceljs
//   node build_cash_flow_forecast.mjs
//
// Outputs:
//   cash-flow-forecast-sample.xlsx  — 5 sheets: Instructions, Inputs, Monthly Forecast,
//                                     Scenario Comparison, Dashboard
//   sample-dashboard.pdf            — 1-page PDF proof of the Dashboard sheet
//   dashboard-preview.png           — rendered preview of the Dashboard PDF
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
    try { return require(path.join(base, "exceljs")); } catch { /* try next */ }
  }
  try { return require("exceljs"); } catch { /* fall through */ }
  console.error("ERROR: exceljs not found. Run `npm install exceljs` here or set EXCELJS_PATH to a node_modules folder containing exceljs.");
  process.exit(1);
}
const ExcelJS = loadExcelJS();

// ---------------------------------------------------------------------------
// Palette & formats (Fieldnote style)
// ---------------------------------------------------------------------------
const C = {
  ink: "FF1F2937",
  muted: "FF5B6472",
  teal: "FF0F766E",
  tealDark: "FF0F3D3A",
  tealSoft: "FFE8F3F1",
  tealLight: "FFCCFBF1",
  cream: "FFF7F4EF",
  band: "FFF1EDE5",
  border: "FFD9D4C7",
  input: "FFEAF4FF",
  inputBorder: "FF9DB8D9",
  green: "FFD1FAE5",
  greenText: "FF065F46",
  amber: "FFFEF3C7",
  amberText: "FF92400E",
  red: "FFFEE2E2",
  redText: "FF991B1B",
  white: "FFFFFFFF",
  gray: "FFF8FAFC",
};
const FONT = "Calibri";
const thin = { style: "thin", color: { argb: C.border } };
const box = { top: thin, left: thin, bottom: thin, right: thin };
const bottomOnly = { bottom: { style: "thin", color: { argb: C.border } } };
const moneyFmt = '"$"#,##0.00';
const moneyWholeFmt = '"$"#,##0';
const pctFmt = "0%";
const monthFmt = "mmm yyyy";
const runwayFmt = '0.0" mo"';
const numFmt = "#,##0.00";

const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------
// Fictional sample inputs (clearly labelled sample data)
// ---------------------------------------------------------------------------
const START_DATE = new Date(Date.UTC(2027, 0, 1)); // Jan 2027
const OPENING_BALANCE = 42000;
const MIN_BUFFER = 15000;
const CLIENT_NAME = "Harbor & Pine Studio (sample)";

const SCENARIOS = [
  { name: "Best", revenueFactor: 1.15, expenseFactor: 0.95, notes: "Revenue +15%, expenses −5%" },
  { name: "Base", revenueFactor: 1.00, expenseFactor: 1.00, notes: "Plan as entered" },
  { name: "Worst", revenueFactor: 0.80, expenseFactor: 1.10, notes: "Revenue −20%, expenses +10%" },
];
const ACTIVE_SCENARIO = "Base";

const INFLOWS = [
  { name: "Client retainers", values: [14000, 14000, 14000, 14000, 15000, 15000, 15000, 15000, 16000, 16000, 16000, 16000] },
  { name: "Project fees", values: [6000, 8000, 11000, 9000, 12000, 8000, 4000, 5000, 10000, 13000, 9000, 6000] },
  { name: "Product sales", values: [800, 700, 900, 1000, 1100, 900, 600, 700, 1200, 1400, 1800, 2200] },
  { name: "Other income", values: [500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500] },
];
const OUTFLOWS = [
  { name: "Contractors", values: [10500, 11000, 12500, 11500, 13000, 11000, 8500, 9000, 12000, 13500, 11500, 10000] },
  { name: "Software & subscriptions", values: [1600, 1600, 1600, 1600, 1600, 1600, 1600, 1600, 1600, 1600, 1600, 1600] },
  { name: "Marketing", values: [2600, 2600, 3200, 3200, 3800, 3200, 2000, 2000, 3200, 3800, 3200, 2600] },
  { name: "Rent & utilities", values: [3600, 3600, 3600, 3600, 3600, 3600, 3600, 3600, 3600, 3600, 3600, 3600] },
  { name: "Professional fees", values: [2000, 700, 700, 2000, 700, 700, 2000, 700, 700, 2000, 700, 700] },
  { name: "Other operating", values: [1400, 1500, 1600, 1500, 1700, 1600, 1400, 1400, 1600, 1800, 1700, 1600] },
];

// ---------------------------------------------------------------------------
// Independent JS model (used for cached formula results and verification)
// ---------------------------------------------------------------------------
const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, i, 1)));
const MONTH_KEYS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (d) => `${MONTH_KEYS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const monthCols = ["C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N"];

const baseInflowByMonth = months.map((_, m) => sum(INFLOWS.map((c) => c.values[m])));
const baseOutflowByMonth = months.map((_, m) => sum(OUTFLOWS.map((c) => c.values[m])));
const baseInflowAnnual = sum(baseInflowByMonth);
const baseOutflowAnnual = sum(baseOutflowByMonth);
const baseNetAnnual = baseInflowAnnual - baseOutflowAnnual;

const activeScenarioDef = SCENARIOS.find((s) => s.name === ACTIVE_SCENARIO);

function scenarioModel(def) {
  const opening = [];
  const inflows = [];
  const outflows = [];
  const net = [];
  const closing = [];
  let balance = OPENING_BALANCE;
  for (let m = 0; m < 12; m++) {
    opening.push(balance);
    const inflow = round2(baseInflowByMonth[m] * def.revenueFactor);
    const outflow = round2(baseOutflowByMonth[m] * def.expenseFactor);
    const n = round2(inflow - outflow);
    balance = round2(balance + n);
    inflows.push(inflow);
    outflows.push(outflow);
    net.push(n);
    closing.push(balance);
  }
  const annualInflows = round2(sum(inflows));
  const annualOutflows = round2(sum(outflows));
  const annualNet = round2(sum(net));
  const avgMonthlyNet = annualNet / 12;
  const burn = Math.max(0, -avgMonthlyNet);
  const runway = burn > 0 ? OPENING_BALANCE / burn : "Cash-flow positive";
  const lowest = Math.min(...closing);
  const lowestMonthIndex = closing.indexOf(lowest);
  const monthsBelowBuffer = closing.filter((b) => b - MIN_BUFFER < 0).length;
  return {
    opening, inflows, outflows, net, closing,
    annualInflows, annualOutflows, annualNet, ending: closing[11],
    avgMonthlyNet, burn, runway, lowest, lowestMonthIndex, monthsBelowBuffer,
  };
}
const activeModel = scenarioModel(activeScenarioDef);
const scenarioModels = SCENARIOS.map(scenarioModel);
const modelByName = Object.fromEntries(SCENARIOS.map((s, i) => [s.name, scenarioModels[i]]));

// ---------------------------------------------------------------------------
// Styling helpers
// ---------------------------------------------------------------------------
function setWidths(ws, widths) {
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
}
function title(ws, text, row, sub) {
  ws.mergeCells(row, 1, row, 9);
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: FONT, size: 20, bold: true, color: { argb: C.ink } };
  cell.alignment = { vertical: "middle" };
  ws.getRow(row).height = 28;
  if (sub) {
    ws.mergeCells(row + 1, 1, row + 1, 9);
    const subCell = ws.getCell(row + 1, 1);
    subCell.value = sub;
    subCell.font = { name: FONT, size: 10.5, italic: true, color: { argb: C.tealDark } };
    subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.tealSoft } };
    subCell.alignment = { vertical: "middle", wrapText: true };
    ws.getRow(row + 1).height = 20;
  }
}
function section(ws, text, row, lastCol = 9) {
  ws.mergeCells(row, 1, row, lastCol);
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: FONT, size: 12, bold: true, color: { argb: C.white } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.tealDark } };
  cell.alignment = { vertical: "middle", indent: 1 };
  ws.getRow(row).height = 21;
  for (let c = 2; c <= lastCol; c++) ws.getCell(row, c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.tealDark } };
}
function headerCell(ws, addr, text, opts = {}) {
  const cell = ws.getCell(addr);
  cell.value = text;
  cell.font = { name: FONT, size: 10, bold: true, color: { argb: C.muted } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.band } };
  cell.alignment = { vertical: "middle", horizontal: opts.align || "left", wrapText: true };
  cell.border = box;
  return cell;
}
function labelCell(ws, addr, text, opts = {}) {
  const cell = ws.getCell(addr);
  cell.value = text;
  cell.font = { name: FONT, size: 10.5, bold: !!opts.bold, color: { argb: opts.color || C.ink } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill || C.white } };
  cell.alignment = { vertical: "middle", horizontal: opts.align || "left", indent: opts.indent === undefined ? 1 : opts.indent, wrapText: !!opts.wrap };
  cell.border = opts.border || box;
  return cell;
}
function inputCell(ws, addr, value, fmt, opts = {}) {
  const cell = ws.getCell(addr);
  cell.value = value;
  if (fmt) cell.numFmt = fmt;
  cell.font = { name: FONT, size: 11, bold: !!opts.bold, color: { argb: C.ink } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.input } };
  cell.alignment = { vertical: "middle", horizontal: opts.align || (typeof value === "number" || value instanceof Date ? "right" : "left"), indent: 1 };
  cell.border = { top: { style: "thin", color: { argb: C.inputBorder } }, left: { style: "thin", color: { argb: C.inputBorder } }, bottom: { style: "thin", color: { argb: C.inputBorder } }, right: { style: "thin", color: { argb: C.inputBorder } } };
  return cell;
}
function formulaCell(ws, addr, formula, result, fmt, opts = {}) {
  const cell = ws.getCell(addr);
  cell.value = { formula, result };
  if (fmt) cell.numFmt = fmt;
  cell.font = { name: FONT, size: 10.5, bold: !!opts.bold, color: { argb: opts.color || C.ink } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill || C.white } };
  cell.alignment = { vertical: "middle", horizontal: opts.align || "right", wrapText: !!opts.wrap, indent: opts.align === "left" ? 1 : 0 };
  cell.border = opts.border || box;
  return cell;
}
function noteCell(ws, row, lastCol, text, opts = {}) {
  ws.mergeCells(row, 1, row + (opts.rows || 1) - 1, lastCol);
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: FONT, size: 10, color: { argb: C.muted }, italic: !opts.bold, bold: !!opts.bold };
  cell.alignment = { vertical: "top", wrapText: true, indent: 1 };
  if (opts.fill) {
    for (let r = row; r < row + (opts.rows || 1); r++) {
      for (let c = 1; c <= lastCol; c++) ws.getCell(r, c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill } };
    }
  }
  if (opts.border) {
    for (let r = row; r < row + (opts.rows || 1); r++) for (let c = 1; c <= lastCol; c++) ws.getCell(r, c).border = opts.border;
  }
  return cell;
}
function pageSetup(ws, orientation = "landscape", fitToHeight = 0) {
  ws.pageSetup = { paperSize: 1, orientation, fitToPage: true, fitToWidth: 1, fitToHeight, margins: { left: 0.35, right: 0.35, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 } };
  ws.views = [{ state: "frozen", ySplit: 5, xSplit: 0, showGridLines: false }];
}

const wb = new ExcelJS.Workbook();
wb.creator = "Fieldnote service offer sample";
wb.created = new Date(Date.UTC(2026, 11, 31));
wb.modified = new Date(Date.UTC(2026, 11, 31));

// ===========================================================================
// Sheet 1 — Instructions
// ===========================================================================
const wsInstructions = wb.addWorksheet("Instructions", { views: [{ showGridLines: false }] });
setWidths(wsInstructions, [26, 22, 22, 22, 22, 22, 22, 22, 22]);
title(wsInstructions, "12-Month Cash Flow Forecast — Sample Deliverable", 1, "SAMPLE DATA — FICTIONAL CLIENT. Not a real business forecast. Prepared as a worked sample for the Cash Flow Forecast Spreadsheet Build service.");

section(wsInstructions, "What this workbook does", 4, 9);
noteCell(wsInstructions, 5, 9, "This 5-sheet Excel workbook turns a client's monthly revenue and expense categories into a 12-month cash flow forecast with opening balance, net cash flow, closing balance, Best/Base/Worst scenario factors, a scenario comparison and a dashboard with runway.", { rows: 2 });
wsInstructions.getRow(5).height = 18;
wsInstructions.getRow(6).height = 18;

section(wsInstructions, "Sheet map", 8, 9);
const sheetMap = [
  ["Sheet", "What it shows", "Edit or review"],
  ["Inputs", "Client name, start month, opening cash balance, minimum cash buffer, scenario toggle (Best / Base / Worst), scenario factors and the monthly base amounts for 4 inflow and 6 outflow categories.", "Blue cells are editable inputs. Start here."],
  ["Monthly Forecast", "The active scenario month by month: scenario-adjusted inflows and outflows, total inflows, total outflows, net cash flow, opening balance, closing balance, cumulative net cash flow, cash buffer headroom and buffer status.", "Formulas only — do not type over."],
  ["Scenario Comparison", "Three 12-month blocks (Best, Base, Worst) applying each scenario's revenue and expense factors to the same base amounts, each with annual totals, ending balance, lowest closing balance and runway.", "Formulas only — review side by side."],
  ["Dashboard", "Active-scenario KPI summary (annual inflows/outflows, net cash flow, ending cash, lowest balance and its month, months below buffer, average monthly net, burn rate, runway), a 3-scenario comparison table and monthly closing balances by scenario.", "Formulas only — read the summary."],
];
sheetMap.forEach((row, i) => {
  const r = 9 + i;
  [1, 2, 5].forEach((colIndex, idx) => {
    const cell = wsInstructions.getCell(r, colIndex);
    cell.value = row[idx];
    cell.font = { name: FONT, size: 10, bold: i === 0, color: { argb: i === 0 ? C.muted : C.ink } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i === 0 ? C.band : (i % 2 ? C.white : C.gray) } };
    cell.alignment = { vertical: "top", wrapText: true, indent: 1 };
  });
  for (let c = 1; c <= 9; c++) wsInstructions.getCell(r, c).border = box;
  wsInstructions.mergeCells(r, 2, r, 4);
  wsInstructions.mergeCells(r, 5, r, 9);
  wsInstructions.getRow(r).height = i === 0 ? 18 : 46;
});

section(wsInstructions, "How to use the workbook", 15, 9);
const howTo = [
  "1. Open Inputs and replace the sample client name, forecast start month, opening cash balance and minimum cash buffer with the client's real figures.",
  "2. Replace the 12 monthly base amounts for each inflow and outflow category. Keep the category names or rename them — the Monthly Forecast and Scenario Comparison pull the names from Inputs automatically.",
  "3. To add a category, insert a row inside the inflow or outflow block and copy the formula across; confirm the Total base inflows / Total base outflows SUM ranges include the new row.",
  "4. Choose Best, Base or Worst in the Active scenario dropdown (Inputs!B8). The Monthly Forecast and the Dashboard KPI cards update immediately.",
  "5. Adjust the scenario factors on Inputs (rows 12–14) to match the client's agreed upside and downside assumptions. Scenario Comparison always shows all three scenarios regardless of the dropdown.",
  "6. Review Monthly Forecast for month-by-month closing cash, cumulative net cash flow and months where the closing balance falls below the minimum cash buffer.",
  "7. Read the Dashboard for annual totals, lowest cash balance, burn rate and runway, then compare the three scenarios before agreeing the plan.",
];
howTo.forEach((line, i) => {
  const r = 16 + i;
  noteCell(wsInstructions, r, 9, line, { rows: 1 });
  wsInstructions.getRow(r).height = 28;
});

section(wsInstructions, "How the formulas work", 24, 9);
const formulas = [
  ["Formula", "Definition"],
  ["Monthly inflows", "Each inflow category = base monthly amount on Inputs × active revenue factor (Inputs!B16)."],
  ["Monthly outflows", "Each outflow category = base monthly amount on Inputs × active expense factor (Inputs!B17)."],
  ["Net cash flow", "Total inflows − total outflows for the month."],
  ["Opening cash balance", "First month = opening cash balance on Inputs!B6. Every later month = the previous month's closing cash balance."],
  ["Closing cash balance", "Opening cash balance + net cash flow."],
  ["Cumulative net cash flow", "Running total of monthly net cash flow from month 1."],
  ["Buffer headroom", "Closing cash balance − minimum cash buffer (Inputs!B7). Negative means the month closes below the buffer."],
  ["Average monthly net cash flow", "12-month net cash flow ÷ 12."],
  ["Monthly burn rate", "MAX(0, −average monthly net cash flow). Zero when the forecast is cash-flow positive on average."],
  ["Runway (months)", "Opening cash balance ÷ monthly burn rate when the burn rate is above zero; otherwise shown as 'Cash-flow positive'."],
];
formulas.forEach((row, i) => {
  const r = 25 + i;
  [1, 3].forEach((colIndex, idx) => {
    const cell = wsInstructions.getCell(r, colIndex);
    cell.value = row[idx];
    cell.font = { name: FONT, size: 10, bold: i === 0, color: { argb: i === 0 ? C.muted : C.ink } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i === 0 ? C.band : C.white } };
    cell.alignment = { vertical: "middle", wrapText: true, indent: 1 };
  });
  for (let c = 1; c <= 9; c++) wsInstructions.getCell(r, c).border = box;
  wsInstructions.mergeCells(r, 1, r, 2);
  wsInstructions.mergeCells(r, 3, r, 9);
  wsInstructions.getRow(r).height = i === 0 ? 18 : 26;
});

section(wsInstructions, "Worked example — Base scenario, January and February 2027", 37, 9);
noteCell(wsInstructions, 38, 9, "Base factors are revenue ×100% and expenses ×100% (Inputs!B13:C13). Opening cash balance is $42,000.00 and the minimum cash buffer is $15,000.00. Every number below can be checked against the Monthly Forecast sheet.", { rows: 2 });
wsInstructions.getRow(38).height = 18;
wsInstructions.getRow(39).height = 18;
const exampleHeaders = ["Line", "January 2027", "February 2027", "How it is calculated"];
const exampleRows = [
  ["Base inflows", baseInflowByMonth[0], baseInflowByMonth[1], "Sum of the 4 inflow categories on Inputs (columns C and D)"],
  ["Base outflows", baseOutflowByMonth[0], baseOutflowByMonth[1], "Sum of the 6 outflow categories on Inputs (columns C and D)"],
  ["Net cash flow", baseInflowByMonth[0] - baseOutflowByMonth[0], baseInflowByMonth[1] - baseOutflowByMonth[1], "Inflows − outflows"],
  ["Opening cash balance", activeModel.opening[0], activeModel.opening[1], "$42,000.00, then prior month's closing balance"],
  ["Closing cash balance", activeModel.closing[0], activeModel.closing[1], "Opening balance + net cash flow"],
  ["Buffer headroom", activeModel.closing[0] - MIN_BUFFER, activeModel.closing[1] - MIN_BUFFER, "Closing balance − $15,000.00 buffer"],
];
exampleHeaders.forEach((val, c) => {
  const cell = wsInstructions.getCell(40, c + 1);
  cell.value = val;
  cell.font = { name: FONT, size: 10, bold: true, color: { argb: C.muted } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.band } };
  cell.alignment = { vertical: "middle", indent: 1 };
  cell.border = box;
});
wsInstructions.mergeCells(40, 4, 40, 9);
exampleRows.forEach((row, i) => {
  const r = 41 + i;
  labelCell(wsInstructions, `A${r}`, row[0], { bold: i >= 4 });
  [["B", row[1]], ["C", row[2]]].forEach(([col, value]) => {
    const cell = wsInstructions.getCell(`${col}${r}`);
    cell.value = value;
    cell.numFmt = moneyFmt;
    cell.font = { name: FONT, size: 10.5, bold: i >= 4, color: { argb: C.ink } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i >= 4 ? C.tealSoft : C.white } };
    cell.alignment = { vertical: "middle", horizontal: "right" };
    cell.border = box;
  });
  wsInstructions.mergeCells(r, 4, r, 9);
  labelCell(wsInstructions, `D${r}`, row[3], { color: C.muted, indent: 1 });
  for (let c = 5; c <= 9; c++) wsInstructions.getCell(r, c).border = box;
});
noteCell(wsInstructions, 48, 9, `Base 12-month totals: inflows $${baseInflowAnnual.toLocaleString("en-US", { minimumFractionDigits: 2 })} − outflows $${baseOutflowAnnual.toLocaleString("en-US", { minimumFractionDigits: 2 })} = net $${baseNetAnnual.toLocaleString("en-US", { minimumFractionDigits: 2 })}; ending cash balance $${activeModel.ending.toLocaleString("en-US", { minimumFractionDigits: 2 })}.`, { bold: true, fill: C.tealSoft, rows: 2 });
wsInstructions.getRow(48).height = 18;
wsInstructions.getRow(49).height = 18;

section(wsInstructions, "Assumptions and limitations", 51, 9);
const assumptions = [
  "• All figures are in US dollars and are monthly totals. Timing within a month (for example, invoices paid on day 30) is not modelled.",
  "• Scenario factors apply uniformly to every inflow and outflow category in every month. Use the base amounts for category-specific seasonality.",
  "• The forecast excludes income taxes, sales taxes, VAT, loan repayments, financing, owner draws, depreciation and any balance-sheet items not entered as cash inflows or outflows.",
  "• The minimum cash buffer and opening cash balance are planning inputs supplied by the client; the workbook does not verify bank balances.",
  "• Runway is a simple planning estimate: opening cash balance ÷ average monthly burn when the 12-month net cash flow is negative. It is not a guarantee and does not account for changing burn rates.",
  "• This workbook and its sample data are not accounting, tax, legal or financial advice. Confirm assumptions and figures with a qualified professional before making decisions.",
];
assumptions.forEach((line, i) => {
  const r = 52 + i;
  noteCell(wsInstructions, r, 9, line, { rows: 1 });
  wsInstructions.getRow(r).height = 28;
});
wsInstructions.pageSetup = { paperSize: 1, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 } };

// ===========================================================================
// Sheet 2 — Inputs
// ===========================================================================
const wsInputs = wb.addWorksheet("Inputs", { views: [{ showGridLines: false }] });
setWidths(wsInputs, [30, 20, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 14]);
title(wsInputs, "Inputs & Scenario Settings", 1, "SAMPLE DATA — fictional client, not a real business. Edit the blue-tinted cells; every other sheet recalculates.");

section(wsInputs, "Client & forecast settings", 4, 15);
labelCell(wsInputs, "A5", "Client name", { bold: true });
wsInputs.mergeCells("B5:F5");
inputCell(wsInputs, "B5", CLIENT_NAME, null, { bold: true });
for (let c = 3; c <= 6; c++) wsInputs.getCell(5, c).border = wsInputs.getCell("B5").border;
labelCell(wsInputs, "A6", "Forecast start month", { bold: true });
inputCell(wsInputs, "B6", START_DATE, monthFmt);
labelCell(wsInputs, "A7", "Opening cash balance", { bold: true });
inputCell(wsInputs, "B7", OPENING_BALANCE, moneyFmt);
labelCell(wsInputs, "A8", "Minimum cash buffer", { bold: true });
inputCell(wsInputs, "B8", MIN_BUFFER, moneyFmt);
labelCell(wsInputs, "A9", "Active scenario (dropdown)", { bold: true });
inputCell(wsInputs, "B9", ACTIVE_SCENARIO, null, { bold: true, align: "center" });
wsInputs.getCell("B9").dataValidation = { type: "list", allowBlank: false, formulae: ['"Best,Base,Worst"'], showErrorMessage: true, errorTitle: "Choose a scenario", error: "Pick Best, Base or Worst." };
labelCell(wsInputs, "C9", "Choose Best, Base or Worst — drives Monthly Forecast and Dashboard KPIs", { color: C.muted, border: undefined, indent: 1 });
wsInputs.mergeCells("C9:I9");

section(wsInputs, "Scenario factors", 11, 15);
headerCell(wsInputs, "A12", "Scenario");
headerCell(wsInputs, "B12", "Revenue factor", { align: "right" });
headerCell(wsInputs, "C12", "Expense factor", { align: "right" });
headerCell(wsInputs, "D12", "Notes");
wsInputs.mergeCells("D12:I12");
for (let c = 5; c <= 9; c++) wsInputs.getCell(12, c).border = box;
SCENARIOS.forEach((s, i) => {
  const r = 13 + i;
  inputCell(wsInputs, `A${r}`, s.name, null, { bold: true, align: "left" });
  inputCell(wsInputs, `B${r}`, s.revenueFactor, pctFmt);
  inputCell(wsInputs, `C${r}`, s.expenseFactor, pctFmt);
  labelCell(wsInputs, `D${r}`, s.notes, { color: C.muted });
  wsInputs.mergeCells(`D${r}:I${r}`);
  for (let c = 5; c <= 9; c++) wsInputs.getCell(r, c).border = box;
});
labelCell(wsInputs, "A17", "Active revenue factor", { bold: true });
formulaCell(wsInputs, "B17", "INDEX($B$13:$B$15,MATCH($B$9,$A$13:$A$15,0))", activeScenarioDef.revenueFactor, pctFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
labelCell(wsInputs, "A18", "Active expense factor", { bold: true });
formulaCell(wsInputs, "B18", "INDEX($C$13:$C$15,MATCH($B$9,$A$13:$A$15,0))", activeScenarioDef.expenseFactor, pctFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });

section(wsInputs, "Monthly base amounts — replace the blue cells with the client's own numbers", 20, 15);
headerCell(wsInputs, "A21", "Category");
headerCell(wsInputs, "B21", "Type");
months.forEach((d, m) => {
  formulaCell(wsInputs, `${monthCols[m]}21`, `DATE(YEAR($B$6),MONTH($B$6)+${m},1)`, d, monthFmt, { bold: true, fill: C.band, color: C.muted, align: "center" });
});
headerCell(wsInputs, "O21", "Annual total", { align: "right" });

const inflowStart = 22;
INFLOWS.forEach((cat, i) => {
  const r = inflowStart + i;
  inputCell(wsInputs, `A${r}`, cat.name, null, { align: "left" });
  labelCell(wsInputs, `B${r}`, "Inflow", { color: C.greenText, fill: C.green, align: "center" });
  cat.values.forEach((v, m) => inputCell(wsInputs, `${monthCols[m]}${r}`, v, moneyWholeFmt));
  formulaCell(wsInputs, `O${r}`, `SUM(C${r}:N${r})`, sum(cat.values), moneyWholeFmt, { bold: true, fill: C.gray });
});
const inflowTotalRow = inflowStart + INFLOWS.length; // 26
labelCell(wsInputs, `A${inflowTotalRow}`, "Total base inflows", { bold: true, fill: C.tealSoft, color: C.tealDark });
labelCell(wsInputs, `B${inflowTotalRow}`, "", { fill: C.tealSoft });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsInputs, `${col}${inflowTotalRow}`, `SUM(${col}${inflowStart}:${col}${inflowTotalRow - 1})`, baseInflowByMonth[m], moneyWholeFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});
formulaCell(wsInputs, `O${inflowTotalRow}`, `SUM(O${inflowStart}:O${inflowTotalRow - 1})`, baseInflowAnnual, moneyWholeFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });

const outflowStart = inflowTotalRow + 2; // 28
headerCell(wsInputs, `A${outflowStart - 1}`, "Outflow categories");
headerCell(wsInputs, `B${outflowStart - 1}`, "Type");
months.forEach((_, m) => headerCell(wsInputs, `${monthCols[m]}${outflowStart - 1}`, monthLabel(months[m]), { align: "center" }));
headerCell(wsInputs, `O${outflowStart - 1}`, "Annual total", { align: "right" });
OUTFLOWS.forEach((cat, i) => {
  const r = outflowStart + i;
  inputCell(wsInputs, `A${r}`, cat.name, null, { align: "left" });
  labelCell(wsInputs, `B${r}`, "Outflow", { color: C.amberText, fill: C.amber, align: "center" });
  cat.values.forEach((v, m) => inputCell(wsInputs, `${monthCols[m]}${r}`, v, moneyWholeFmt));
  formulaCell(wsInputs, `O${r}`, `SUM(C${r}:N${r})`, sum(cat.values), moneyWholeFmt, { bold: true, fill: C.gray });
});
const outflowTotalRow = outflowStart + OUTFLOWS.length; // 34
labelCell(wsInputs, `A${outflowTotalRow}`, "Total base outflows", { bold: true, fill: C.tealSoft, color: C.tealDark });
labelCell(wsInputs, `B${outflowTotalRow}`, "", { fill: C.tealSoft });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsInputs, `${col}${outflowTotalRow}`, `SUM(${col}${outflowStart}:${col}${outflowTotalRow - 1})`, baseOutflowByMonth[m], moneyWholeFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});
formulaCell(wsInputs, `O${outflowTotalRow}`, `SUM(O${outflowStart}:O${outflowTotalRow - 1})`, baseOutflowAnnual, moneyWholeFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });

const netBaseRow = outflowTotalRow + 2; // 36
labelCell(wsInputs, `A${netBaseRow}`, "Net base cash flow", { bold: true });
labelCell(wsInputs, `B${netBaseRow}`, "");
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsInputs, `${col}${netBaseRow}`, `${col}${inflowTotalRow}-${col}${outflowTotalRow}`, baseInflowByMonth[m] - baseOutflowByMonth[m], moneyWholeFmt, { bold: true });
});
formulaCell(wsInputs, `O${netBaseRow}`, `O${inflowTotalRow}-O${outflowTotalRow}`, baseNetAnnual, moneyWholeFmt, { bold: true });

noteCell(wsInputs, netBaseRow + 2, 15, "Blue cells are editable inputs. White/gray cells are formulas and recalculate automatically. Category names in column A can be renamed; the Monthly Forecast pulls them through. Scenario factors apply to every month uniformly.", { rows: 2, fill: C.cream, border: box });
wsInputs.getRow(netBaseRow + 2).height = 20;
wsInputs.getRow(netBaseRow + 3).height = 20;
pageSetup(wsInputs);

// ===========================================================================
// Sheet 3 — Monthly Forecast
// ===========================================================================
const wsForecast = wb.addWorksheet("Monthly Forecast", { views: [{ showGridLines: false }] });
setWidths(wsForecast, [30, 15, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5]);
title(wsForecast, "Monthly Cash Flow Forecast", 1, "SAMPLE DATA — fictional client. All figures are formulas driven by the Inputs sheet and the active scenario dropdown.");
wsForecast.mergeCells("A3:N3");
formulaCell(wsForecast, "A3", '="Scenario: "&Inputs!B9&"  |  Client: "&Inputs!B5', `Scenario: ${ACTIVE_SCENARIO}  |  Client: ${CLIENT_NAME}`, null, { align: "left", bold: true, color: C.tealDark, fill: C.tealSoft });

headerCell(wsForecast, "A5", "Line item");
headerCell(wsForecast, "B5", "Annual total", { align: "right" });
months.forEach((d, m) => {
  formulaCell(wsForecast, `${monthCols[m]}5`, `Inputs!${monthCols[m]}21`, d, monthFmt, { bold: true, fill: C.band, color: C.muted, align: "center" });
});

section(wsForecast, "INFLOWS — scenario-adjusted", 7, 14);
const fInflowStart = 8;
INFLOWS.forEach((cat, i) => {
  const r = fInflowStart + i;
  const inputsRow = inflowStart + i;
  formulaCell(wsForecast, `A${r}`, `Inputs!A${inputsRow}`, cat.name, null, { align: "left", bold: false });
  formulaCell(wsForecast, `B${r}`, `SUM(C${r}:N${r})`, round2(sum(cat.values) * activeScenarioDef.revenueFactor), moneyFmt, { bold: true, fill: C.gray });
  cat.values.forEach((v, m) => {
    const col = monthCols[m];
    formulaCell(wsForecast, `${col}${r}`, `Inputs!${col}${inputsRow}*Inputs!$B$17`, round2(v * activeScenarioDef.revenueFactor), moneyFmt);
  });
});
const fInflowTotal = fInflowStart + INFLOWS.length; // 12
labelCell(wsForecast, `A${fInflowTotal}`, "Total inflows", { bold: true, fill: C.tealSoft, color: C.tealDark });
formulaCell(wsForecast, `B${fInflowTotal}`, `SUM(C${fInflowTotal}:N${fInflowTotal})`, activeModel.annualInflows, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsForecast, `${col}${fInflowTotal}`, `SUM(${col}${fInflowStart}:${col}${fInflowTotal - 1})`, activeModel.inflows[m], moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});

section(wsForecast, "OUTFLOWS — scenario-adjusted", 14, 14);
const fOutflowStart = 15;
OUTFLOWS.forEach((cat, i) => {
  const r = fOutflowStart + i;
  const inputsRow = outflowStart + i;
  formulaCell(wsForecast, `A${r}`, `Inputs!A${inputsRow}`, cat.name, null, { align: "left" });
  formulaCell(wsForecast, `B${r}`, `SUM(C${r}:N${r})`, round2(sum(cat.values) * activeScenarioDef.expenseFactor), moneyFmt, { bold: true, fill: C.gray });
  cat.values.forEach((v, m) => {
    const col = monthCols[m];
    formulaCell(wsForecast, `${col}${r}`, `Inputs!${col}${inputsRow}*Inputs!$B$18`, round2(v * activeScenarioDef.expenseFactor), moneyFmt);
  });
});
const fOutflowTotal = fOutflowStart + OUTFLOWS.length; // 21
labelCell(wsForecast, `A${fOutflowTotal}`, "Total outflows", { bold: true, fill: C.tealSoft, color: C.tealDark });
formulaCell(wsForecast, `B${fOutflowTotal}`, `SUM(C${fOutflowTotal}:N${fOutflowTotal})`, activeModel.annualOutflows, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsForecast, `${col}${fOutflowTotal}`, `SUM(${col}${fOutflowStart}:${col}${fOutflowTotal - 1})`, activeModel.outflows[m], moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});

const fNet = fOutflowTotal + 2; // 23
const fOpening = fNet + 1; // 24
const fClosing = fNet + 2; // 25
const fCumulative = fNet + 3; // 26
const fBuffer = fNet + 4; // 27
const fHeadroom = fNet + 5; // 28
const fStatus = fNet + 6; // 29

labelCell(wsForecast, `A${fNet}`, "Net cash flow", { bold: true, fill: C.cream });
formulaCell(wsForecast, `B${fNet}`, `SUM(C${fNet}:N${fNet})`, activeModel.annualNet, moneyFmt, { bold: true, fill: C.cream });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsForecast, `${col}${fNet}`, `${col}${fInflowTotal}-${col}${fOutflowTotal}`, activeModel.net[m], moneyFmt, { bold: true, fill: C.cream });
});

labelCell(wsForecast, `A${fOpening}`, "Opening cash balance", { bold: true });
formulaCell(wsForecast, `B${fOpening}`, `C${fOpening}`, activeModel.opening[0], moneyFmt, { bold: true, fill: C.gray });
months.forEach((_, m) => {
  const col = monthCols[m];
  if (m === 0) formulaCell(wsForecast, `${col}${fOpening}`, "Inputs!$B$7", activeModel.opening[0], moneyFmt);
  else formulaCell(wsForecast, `${col}${fOpening}`, `${monthCols[m - 1]}${fClosing}`, activeModel.opening[m], moneyFmt);
});

labelCell(wsForecast, `A${fClosing}`, "Closing cash balance", { bold: true, fill: C.tealSoft, color: C.tealDark });
formulaCell(wsForecast, `B${fClosing}`, `N${fClosing}`, activeModel.ending, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsForecast, `${col}${fClosing}`, `${col}${fOpening}+${col}${fNet}`, activeModel.closing[m], moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});

labelCell(wsForecast, `A${fCumulative}`, "Cumulative net cash flow");
formulaCell(wsForecast, `B${fCumulative}`, `N${fCumulative}`, activeModel.annualNet, moneyFmt, { fill: C.gray });
let running = 0;
months.forEach((_, m) => {
  const col = monthCols[m];
  running = round2(running + activeModel.net[m]);
  if (m === 0) formulaCell(wsForecast, `${col}${fCumulative}`, `${col}${fNet}`, running, moneyFmt);
  else formulaCell(wsForecast, `${col}${fCumulative}`, `${monthCols[m - 1]}${fCumulative}+${col}${fNet}`, running, moneyFmt);
});

labelCell(wsForecast, `A${fBuffer}`, "Minimum cash buffer", { color: C.muted });
formulaCell(wsForecast, `B${fBuffer}`, "Inputs!$B$8", MIN_BUFFER, moneyFmt, { fill: C.gray, color: C.muted });
months.forEach((_, m) => {
  const col = monthCols[m];
  formulaCell(wsForecast, `${col}${fBuffer}`, "Inputs!$B$8", MIN_BUFFER, moneyFmt, { color: C.muted });
});

labelCell(wsForecast, `A${fHeadroom}`, "Buffer headroom (closing − buffer)", { bold: true });
formulaCell(wsForecast, `B${fHeadroom}`, `N${fHeadroom}`, activeModel.closing[11] - MIN_BUFFER, moneyFmt, { bold: true, fill: C.gray });
months.forEach((_, m) => {
  const col = monthCols[m];
  const headroom = round2(activeModel.closing[m] - MIN_BUFFER);
  formulaCell(wsForecast, `${col}${fHeadroom}`, `${col}${fClosing}-${col}${fBuffer}`, headroom, moneyFmt, { bold: true, fill: headroom < 0 ? C.red : C.white, color: headroom < 0 ? C.redText : C.ink });
});

labelCell(wsForecast, `A${fStatus}`, "Buffer status");
const overallStatus = activeModel.monthsBelowBuffer > 0 ? "Below buffer in some months" : "Within buffer all months";
formulaCell(wsForecast, `B${fStatus}`, `IF(MIN(C${fHeadroom}:N${fHeadroom})<0,"Below buffer in some months","Within buffer all months")`, overallStatus, null, { align: "center", bold: true, fill: C.gray });
months.forEach((_, m) => {
  const col = monthCols[m];
  const status = activeModel.closing[m] - MIN_BUFFER < 0 ? "Below buffer" : "OK";
  formulaCell(wsForecast, `${col}${fStatus}`, `IF(${col}${fHeadroom}<0,"Below buffer","OK")`, status, null, { align: "center", fill: status === "OK" ? C.green : C.red, color: status === "OK" ? C.greenText : C.redText });
});

noteCell(wsForecast, fStatus + 2, 14, "Opening cash balance for month 1 comes from Inputs!B7; each later month opens with the previous month's closing balance. Blue cells are inputs on the Inputs sheet — every figure on this sheet is a formula. The minimum cash buffer is a planning input, not a bank balance.", { rows: 2, fill: C.cream, border: box });
wsForecast.getRow(fStatus + 2).height = 18;
wsForecast.getRow(fStatus + 3).height = 18;
pageSetup(wsForecast);

// ===========================================================================
// Sheet 4 — Scenario Comparison
// ===========================================================================
const wsScenarios = wb.addWorksheet("Scenario Comparison", { views: [{ showGridLines: false }] });
setWidths(wsScenarios, [28, 16, 14, 14, 14, 15, 15, 15]);
title(wsScenarios, "Scenario Comparison — Best / Base / Worst", 1, "SAMPLE DATA — fictional client. Each block applies the scenario factors from Inputs!B13:C15 to the same base monthly amounts; all three blocks recalculate automatically.");
noteCell(wsScenarios, 3, 8, "The active scenario dropdown on Inputs does not change this sheet — Best, Base and Worst are always shown side by side. Lowest closing balance and runway appear in the summary row of each block.", { rows: 1 });
wsScenarios.getRow(3).height = 20;

const scenarioBlockSummaries = {};
SCENARIOS.forEach((def, i) => {
  const model = modelByName[def.name];
  const start = 4 + i * 17;
  const factorRow = 13 + i; // Inputs row 13=Best, 14=Base, 15=Worst
  wsScenarios.mergeCells(start, 1, start, 8);
  const h = wsScenarios.getCell(start, 1);
  h.value = { formula: `"${def.name} scenario — revenue ×"&TEXT(Inputs!B${factorRow},"0%")&", expenses ×"&TEXT(Inputs!C${factorRow},"0%")`, result: `${def.name} scenario — revenue ×${Math.round(def.revenueFactor * 100)}%, expenses ×${Math.round(def.expenseFactor * 100)}%` };
  h.font = { name: FONT, size: 12, bold: true, color: { argb: C.white } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i === 1 ? C.tealDark : i === 0 ? C.teal : C.ink } };
  h.alignment = { vertical: "middle", indent: 1 };
  for (let c = 2; c <= 8; c++) wsScenarios.getCell(start, c).fill = h.fill;
  wsScenarios.getRow(start).height = 22;

  ["Month", "Opening balance", "Inflows", "Outflows", "Net cash flow", "Closing balance", "Lowest closing", "Runway (months)"].forEach((text, c) => {
    headerCell(wsScenarios, `${String.fromCharCode(65 + c)}${start + 1}`, text, { align: c === 0 ? "left" : "right" });
  });
  const first = start + 2;
  for (let m = 0; m < 12; m++) {
    const r = first + m;
    const col = monthCols[m];
    formulaCell(wsScenarios, `A${r}`, `Inputs!${col}21`, months[m], monthFmt, { align: "left", fill: m % 2 ? C.gray : C.white });
    formulaCell(wsScenarios, `B${r}`, m === 0 ? "Inputs!$B$7" : `F${r - 1}`, model.opening[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
    formulaCell(wsScenarios, `C${r}`, `Inputs!${col}$26*Inputs!$B$${factorRow}`, model.inflows[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
    formulaCell(wsScenarios, `D${r}`, `Inputs!${col}$34*Inputs!$C$${factorRow}`, model.outflows[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
    formulaCell(wsScenarios, `E${r}`, `C${r}-D${r}`, model.net[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
    formulaCell(wsScenarios, `F${r}`, `B${r}+E${r}`, model.closing[m], moneyFmt, { bold: true, fill: m % 2 ? C.gray : C.white });
  }
  const last = first + 11; // 17, 34, 51
  const summary = last + 1; // 18, 35, 52
  labelCell(wsScenarios, `A${summary}`, "12-month total / ending", { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `B${summary}`, "Inputs!$B$7", OPENING_BALANCE, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `C${summary}`, `SUM(C${first}:C${last})`, model.annualInflows, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `D${summary}`, `SUM(D${first}:D${last})`, model.annualOutflows, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `E${summary}`, `SUM(E${first}:E${last})`, model.annualNet, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `F${summary}`, `F${last}`, model.ending, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `G${summary}`, `MIN(F${first}:F${last})`, model.lowest, moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
  formulaCell(wsScenarios, `H${summary}`, `IF(MAX(0,-E${summary}/12)>0,Inputs!$B$7/MAX(0,-E${summary}/12),"Cash-flow positive")`, model.runway, typeof model.runway === "number" ? runwayFmt : null, { bold: true, fill: C.tealSoft, color: C.tealDark });
  scenarioBlockSummaries[def.name] = { summaryRow: summary, first, last };
});
pageSetup(wsScenarios);

// ===========================================================================
// Sheet 5 — Dashboard
// ===========================================================================
const wsDash = wb.addWorksheet("Dashboard", { views: [{ showGridLines: false }] });
setWidths(wsDash, [32, 16, 15, 15, 15, 15, 15, 15, 15]);
title(wsDash, "Cash Flow Dashboard", 1, "SAMPLE DATA — fictional client. KPI cards show the active scenario selected on Inputs!B9; the comparison table and monthly table show all three scenarios.");
formulaCell(wsDash, "A3", '="Client: "&Inputs!B5&"  |  Scenario: "&Inputs!B9&"  |  Period: "&TEXT(Inputs!B6,"mmm yyyy")&" – "&TEXT(EDATE(Inputs!B6,11),"mmm yyyy")', `Client: ${CLIENT_NAME}  |  Scenario: ${ACTIVE_SCENARIO}  |  Period: Jan 2027 – Dec 2027`, null, { align: "left", bold: true, color: C.tealDark, fill: C.tealSoft });

section(wsDash, "Active scenario KPIs", 5, 9);
headerCell(wsDash, "A6", "Metric");
headerCell(wsDash, "B6", "Value", { align: "right" });
headerCell(wsDash, "C6", "How it is calculated");
wsDash.mergeCells("C6:I6");
for (let c = 4; c <= 9; c++) wsDash.getCell(6, c).border = box;

const kpis = [
  ["Opening cash balance", "Inputs!B7", OPENING_BALANCE, moneyFmt, "Inputs!B7"],
  ["Annual inflows", "'Monthly Forecast'!B12", activeModel.annualInflows, moneyFmt, "Monthly Forecast annual total"],
  ["Annual outflows", "'Monthly Forecast'!B21", activeModel.annualOutflows, moneyFmt, "Monthly Forecast annual total"],
  ["Net cash flow (12 months)", "'Monthly Forecast'!B23", activeModel.annualNet, moneyFmt, "Annual inflows − annual outflows"],
  ["Ending cash balance", "'Monthly Forecast'!B25", activeModel.ending, moneyFmt, "Closing balance in the final month"],
  ["Lowest closing balance", "MIN('Monthly Forecast'!C25:N25)", activeModel.lowest, moneyFmt, "Lowest month-end cash balance in the forecast"],
  ["Month of lowest balance", "INDEX('Monthly Forecast'!C5:N5,MATCH(B12,'Monthly Forecast'!C25:N25,0))", months[activeModel.lowestMonthIndex], monthFmt, "Month matching the lowest closing balance"],
  ["Months below cash buffer", "COUNTIF('Monthly Forecast'!C28:N28,\"<0\")", activeModel.monthsBelowBuffer, "0", "Months where closing balance is below Inputs!B8"],
  ["Average monthly net cash flow", "B10/12", activeModel.avgMonthlyNet, moneyFmt, "12-month net cash flow ÷ 12"],
  ["Monthly burn rate", "MAX(0,-B15)", activeModel.burn, moneyFmt, "Average monthly net outflow if negative, else $0"],
  ["Runway (months)", "IF(B16>0,Inputs!B7/B16,\"Cash-flow positive\")", activeModel.runway, typeof activeModel.runway === "number" ? runwayFmt : null, "Opening cash balance ÷ monthly burn; 'Cash-flow positive' when not burning cash"],
  ["Closing cash vs buffer", "B11-Inputs!B8", activeModel.closing[11] - MIN_BUFFER, moneyFmt, "Ending cash balance − minimum cash buffer"],
];
kpis.forEach(([label, formula, result, fmt, how], i) => {
  const r = 7 + i;
  labelCell(wsDash, `A${r}`, label, { bold: true });
  const isKey = ["Net cash flow (12 months)", "Ending cash balance", "Lowest closing balance", "Runway (months)"].includes(label);
  const isWarning = (label === "Runway (months)" && typeof result === "number") || (label === "Months below cash buffer" && result > 0);
  formulaCell(wsDash, `B${r}`, formula, result, fmt, {
    bold: true,
    align: typeof result === "string" && label === "Runway (months)" ? "center" : (fmt === monthFmt ? "center" : "right"),
    fill: isKey ? C.tealSoft : C.white,
    color: isWarning ? C.redText : (isKey ? C.tealDark : C.ink),
  });
  labelCell(wsDash, `C${r}`, how, { color: C.muted, border: undefined });
  wsDash.mergeCells(`C${r}:I${r}`);
  for (let c = 4; c <= 9; c++) wsDash.getCell(r, c).border = box;
});

const compSectionRow = 7 + kpis.length + 1; // 20
section(wsDash, "Scenario comparison — all three scenarios", compSectionRow, 9);
const compHeader = compSectionRow + 1; // 21
["Scenario", "Revenue factor", "Expense factor", "Annual inflows", "Annual outflows", "Net cash flow", "Ending cash balance", "Lowest closing balance", "Runway (months)"].forEach((text, c) => {
  headerCell(wsDash, `${String.fromCharCode(65 + c)}${compHeader}`, text, { align: c === 0 ? "left" : "right" });
});
SCENARIOS.forEach((def, i) => {
  const r = compHeader + 1 + i; // 22, 23, 24
  const model = modelByName[def.name];
  const factorRow = 13 + i;
  const sumRow = scenarioBlockSummaries[def.name].summaryRow;
  labelCell(wsDash, `A${r}`, def.name, { bold: true, fill: i === 1 ? C.tealSoft : C.white });
  formulaCell(wsDash, `B${r}`, `Inputs!B${factorRow}`, def.revenueFactor, pctFmt);
  formulaCell(wsDash, `C${r}`, `Inputs!C${factorRow}`, def.expenseFactor, pctFmt);
  formulaCell(wsDash, `D${r}`, `'Scenario Comparison'!C${sumRow}`, model.annualInflows, moneyFmt);
  formulaCell(wsDash, `E${r}`, `'Scenario Comparison'!D${sumRow}`, model.annualOutflows, moneyFmt);
  formulaCell(wsDash, `F${r}`, `'Scenario Comparison'!E${sumRow}`, model.annualNet, moneyFmt, { bold: true, fill: i === 1 ? C.tealSoft : C.white });
  formulaCell(wsDash, `G${r}`, `'Scenario Comparison'!F${sumRow}`, model.ending, moneyFmt, { bold: true, fill: i === 1 ? C.tealSoft : C.white });
  formulaCell(wsDash, `H${r}`, `'Scenario Comparison'!G${sumRow}`, model.lowest, moneyFmt, { fill: i === 1 ? C.tealSoft : C.white });
  formulaCell(wsDash, `I${r}`, `'Scenario Comparison'!H${sumRow}`, model.runway, typeof model.runway === "number" ? runwayFmt : null, { bold: true, align: typeof model.runway === "string" ? "center" : "right", fill: i === 1 ? C.tealSoft : C.white });
});

const monthlySectionRow = compHeader + 5; // 26
section(wsDash, "Monthly closing cash balance by scenario", monthlySectionRow, 9);
const monthlyHeader = monthlySectionRow + 1; // 27
["Month", "Best", "Base", "Worst", "Active scenario"].forEach((text, c) => headerCell(wsDash, `${String.fromCharCode(65 + c)}${monthlyHeader}`, text, { align: c === 0 ? "left" : "right" }));
months.forEach((d, m) => {
  const r = monthlyHeader + 1 + m; // 28..39
  formulaCell(wsDash, `A${r}`, `Inputs!${monthCols[m]}21`, d, monthFmt, { align: "left", fill: m % 2 ? C.gray : C.white });
  formulaCell(wsDash, `B${r}`, `'Scenario Comparison'!F${scenarioBlockSummaries.Best.first + m}`, modelByName.Best.closing[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
  formulaCell(wsDash, `C${r}`, `'Scenario Comparison'!F${scenarioBlockSummaries.Base.first + m}`, modelByName.Base.closing[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
  formulaCell(wsDash, `D${r}`, `'Scenario Comparison'!F${scenarioBlockSummaries.Worst.first + m}`, modelByName.Worst.closing[m], moneyFmt, { fill: m % 2 ? C.gray : C.white });
  formulaCell(wsDash, `E${r}`, `'Monthly Forecast'!${monthCols[m]}25`, activeModel.closing[m], moneyFmt, { bold: true, fill: C.tealSoft, color: C.tealDark });
});
const dashNoteRow = monthlyHeader + 13; // 40
noteCell(wsDash, dashNoteRow, 9, "Runway = opening cash balance ÷ average monthly burn when the 12-month net cash flow is negative; otherwise shown as 'Cash-flow positive'. Lowest closing balance and months below buffer use the minimum cash buffer on Inputs!B8. This is a simple planning estimate based on the inputs, not accounting, tax, legal or financial advice.", { rows: 3, fill: C.cream, border: box });
wsDash.getRow(dashNoteRow).height = 16;
wsDash.getRow(dashNoteRow + 1).height = 16;
wsDash.getRow(dashNoteRow + 2).height = 16;
pageSetup(wsDash, "landscape", 1);

// ---------------------------------------------------------------------------
// Write workbook
// ---------------------------------------------------------------------------
const xlsxPath = path.join(here, "cash-flow-forecast-sample.xlsx");
await wb.xlsx.writeFile(xlsxPath);
console.log(`wrote ${path.basename(xlsxPath)} (${fs.statSync(xlsxPath).size} bytes, ${wb.worksheets.length} sheets)`);

// ---------------------------------------------------------------------------
// Dashboard PDF proof + preview PNG via LibreOffice + pdftoppm
// ---------------------------------------------------------------------------
function findSoffice() {
  const candidates = ["/usr/bin/soffice", "/usr/local/bin/soffice", "/opt/libreoffice/program/soffice"];
  return candidates.find((c) => fs.existsSync(c)) || "soffice";
}
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cash-flow-build-"));
try {
  const printWb = new ExcelJS.Workbook();
  await printWb.xlsx.readFile(xlsxPath);
  for (const ws of [...printWb.worksheets]) {
    if (ws.name !== "Dashboard") printWb.removeWorksheet(ws.id);
  }
  const printWs = printWb.getWorksheet("Dashboard");
  printWs.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (v && typeof v === "object" && typeof v.formula === "string") {
        cell.value = v.result === undefined ? null : v.result;
      }
    });
  });
  const dashOnly = path.join(tmpDir, "dashboard-only.xlsx");
  await printWb.xlsx.writeFile(dashOnly);
  const profileDir = path.join(tmpDir, "lo-profile");
  fs.mkdirSync(path.join(profileDir, "user"), { recursive: true });
  fs.writeFileSync(path.join(profileDir, "user", "registrymodifications.xcu"), `<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item>
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="ODFRecalcMode" oor:op="fuse"><value>0</value></prop></item>
</oor:items>
`, "utf8");
  const outDir = path.join(tmpDir, "pdf");
  fs.mkdirSync(outDir, { recursive: true });
  const res = spawnSync(findSoffice(), [
    `-env:UserInstallation=file://${profileDir}`,
    "--headless", "--convert-to", "pdf", "--outdir", outDir, dashOnly,
  ], { encoding: "utf8" });
  const produced = path.join(outDir, "dashboard-only.pdf");
  if (res.status !== 0 || !fs.existsSync(produced)) {
    console.error("Dashboard PDF export failed:", res.stderr || res.stdout || res.error);
    process.exit(1);
  }
  fs.copyFileSync(produced, path.join(here, "sample-dashboard.pdf"));
  const preview = spawnSync("pdftoppm", ["-png", "-r", "110", "-singlefile", path.join(here, "sample-dashboard.pdf"), path.join(here, "dashboard-preview")], { encoding: "utf8" });
  if (preview.status !== 0 || !fs.existsSync(path.join(here, "dashboard-preview.png"))) {
    console.error("Dashboard preview render failed:", preview.stderr || preview.stdout || preview.error);
    process.exit(1);
  }
  console.log(`wrote sample-dashboard.pdf (${fs.statSync(path.join(here, "sample-dashboard.pdf")).size} bytes) and dashboard-preview.png (${fs.statSync(path.join(here, "dashboard-preview.png")).size} bytes)`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
