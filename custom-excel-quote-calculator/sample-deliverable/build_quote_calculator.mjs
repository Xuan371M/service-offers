#!/usr/bin/env node
// Builds the sample deliverable for the Custom Excel Quote Calculator service offer.
// Fictional sample data only. Requires exceljs and LibreOffice (soffice) for the PDF proof.
//
// Usage (from sample-deliverable/):
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules directory containing exceljs
//   node build_quote_calculator.mjs
//
// Outputs:
//   quote-calculator-sample.xlsx  — 5 sheets: Read Me, Inputs, Quote Calculator, Quote Print, Scenarios
//   sample-quote-print.pdf        — 1-page PDF proof of the Quote Print sheet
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

const C = {
  navy: "FF1F2937",
  slate: "FF334155",
  teal: "FF0F766E",
  tealDark: "FF0F3D3A",
  tealLight: "FFCCFBF1",
  tealSoft: "FFE8F3F1",
  amber: "FFFEF3C7",
  amberText: "FF92400E",
  red: "FFFEE2E2",
  redText: "FF991B1B",
  blue: "FFDBEAFE",
  blueText: "FF1E40AF",
  gray: "FFF8FAFC",
  band: "FFF1EDE5",
  border: "FFD9D4C7",
  text: "FF1F2937",
  muted: "FF5B6472",
  white: "FFFFFFFF",
  green: "FFD1FAE5",
  greenText: "FF065F46",
};
const FONT = "Calibri";
const thin = { style: "thin", color: { argb: C.border } };
const box = { top: thin, left: thin, bottom: thin, right: thin };
const bottomOnly = { bottom: { style: "thin", color: { argb: C.border } } };
const moneyFmt = '"$"#,##0.00';
const pctFmt = "0.0%";
const dateFmt = "yyyy-mm-dd";

// ---------------------------------------------------------------------------
// Editable Inputs (fictional sample rates and settings)
// ---------------------------------------------------------------------------
const INPUTS = {
  businessName: "Cedar & Stone Home Services (sample)",
  quotePrefix: "Q-2026-",
  nextQuoteNumber: 1042,
  validDays: 30,
  depositPct: 0.30,
  preparedBy: "Jordan Avery",
  contactEmail: "hello@cedarstone.example",
  labor: [
    { role: "Lead carpenter", cost: 46, markup: 0.55, notes: "Crew lead: rough and finish carpentry" },
    { role: "Apprentice", cost: 26, markup: 0.55, notes: "Helper: demo, site prep, cleanup" },
    { role: "Tile setter", cost: 52, markup: 0.55, notes: "Tile, waterproofing and grout" },
    { role: "Painter", cost: 30, markup: 0.55, notes: "Prep, prime and finish coats" },
  ],
  materialMarkup: 0.30,
  subMarkup: 0.15,
  taxRate: 0.075,
  targetMargin: 0.30,
  mileageCost: 0.64,
  travelMarkup: 0.25,
  tripFeeCost: 28,
};

const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

// ---------------------------------------------------------------------------
// Three worked scenarios (fictional sample data)
// ---------------------------------------------------------------------------
const SCENARIOS = [
  {
    id: "A",
    name: "Small repair — trim repair and backsplash touch-up",
    client: "Harper Lane (sample client)",
    job: "Loose trim repair and two-tile backsplash touch-up",
    lines: [
      { type: "Labor", item: "Apprentice", desc: "Remove damaged caulk and prep trim", qty: 2, unit: "hr" },
      { type: "Labor", item: "Lead carpenter", desc: "Repair loose trim and reset two tiles", qty: 3, unit: "hr" },
      { type: "Materials", item: "Porcelain tile 12x12", desc: "Replacement tile for two damaged pieces", qty: 4, unit: "ea", customCost: 6.50 },
      { type: "Materials", item: "Thin-set mortar 25 lb", desc: "Mortar for tile reset", qty: 1, unit: "ea", customCost: 18.00 },
      { type: "Materials", item: "Sanded grout 10 lb", desc: "Grout for repaired area", qty: 1, unit: "ea", customCost: 14.60 },
      { type: "Travel", item: "Trip fee", desc: "One trip to the site", qty: 1, unit: "trip" },
      { type: "Travel", item: "Mileage", desc: "Round-trip mileage", qty: 18, unit: "mile" },
    ],
  },
  {
    id: "B",
    name: "Medium kitchen refresh — cabinets, backsplash, paint and hardware",
    client: "Maple Street Residence (sample client)",
    job: "Kitchen refresh — cabinets, backsplash, paint and hardware",
    lines: [
      { type: "Labor", item: "Lead carpenter", desc: "Remove old backsplash, prep walls and reset outlets", qty: 6, unit: "hr" },
      { type: "Labor", item: "Tile setter", desc: "Install subway tile backsplash and grout", qty: 8, unit: "hr" },
      { type: "Labor", item: "Painter", desc: "Prep and paint 8 upper cabinet doors and trim", qty: 6, unit: "hr" },
      { type: "Materials", item: "Subway tile 3x6", desc: "Backsplash tile", qty: 45, unit: "sq ft", customCost: 4.00 },
      { type: "Materials", item: "Thin-set mortar 50 lb", desc: "Mortar for backsplash", qty: 2, unit: "ea", customCost: 24.00 },
      { type: "Materials", item: "Grout and sealer kit", desc: "Grout, sealer and sponge", qty: 1, unit: "ea", customCost: 32.50 },
      { type: "Materials", item: "Cabinet paint (quart)", desc: "Paint for cabinet doors and trim", qty: 3, unit: "ea", customCost: 18.50 },
      { type: "Materials", item: "Cabinet hardware pack (10 pulls)", desc: "Pulls and knobs for 8 doors and drawers", qty: 2, unit: "ea", customCost: 38.00 },
      { type: "Subcontractor", item: "Electrician", desc: "GFCI outlet and switch updates", qty: 1, unit: "lump sum", customCost: 240.00 },
      { type: "Travel", item: "Trip fee", desc: "One trip to the site", qty: 1, unit: "trip" },
      { type: "Travel", item: "Mileage", desc: "Round-trip mileage", qty: 24, unit: "mile" },
    ],
  },
  {
    id: "C",
    name: "Larger project — hall bathroom refresh and deck restain",
    client: "Cedar Hollow Cottage (sample client)",
    job: "Hall bathroom refresh and exterior deck restain",
    lines: [
      { type: "Labor", item: "Lead carpenter", desc: "Demo vanity, patch subfloor and hang new vanity", qty: 10, unit: "hr" },
      { type: "Labor", item: "Tile setter", desc: "Tile shower surround and floor, grout and seal", qty: 16, unit: "hr" },
      { type: "Labor", item: "Painter", desc: "Prep and paint bathroom walls, ceiling and trim", qty: 8, unit: "hr" },
      { type: "Materials", item: "Shower wall tile", desc: "Shower surround tile", qty: 70, unit: "sq ft", customCost: 5.50 },
      { type: "Materials", item: "Porcelain floor tile", desc: "Bathroom floor tile", qty: 40, unit: "sq ft", customCost: 6.20 },
      { type: "Materials", item: "Thin-set mortar 50 lb", desc: "Mortar for shower and floor", qty: 5, unit: "ea", customCost: 24.00 },
      { type: "Materials", item: "Grout and sealer kit", desc: "Grout, sealer and sponges", qty: 2, unit: "ea", customCost: 32.50 },
      { type: "Materials", item: "Bathroom paint and primer (gal)", desc: "Paint and primer for walls, ceiling and trim", qty: 3, unit: "ea", customCost: 42.00 },
      { type: "Materials", item: "Deck stain (gal)", desc: "Exterior deck stain", qty: 4, unit: "ea", customCost: 38.00 },
      { type: "Subcontractor", item: "Plumber", desc: "Vanity and shower valve hookup", qty: 1, unit: "lump sum", customCost: 420.00 },
      { type: "Travel", item: "Trip fee", desc: "Three trips to the site", qty: 3, unit: "trip" },
      { type: "Travel", item: "Mileage", desc: "Round-trip mileage", qty: 24, unit: "mile" },
    ],
  },
];

function computeScenario(scenario) {
  const lines = scenario.lines.map((ln) => {
    let unitCost;
    let markup;
    if (ln.type === "Labor") {
      const role = INPUTS.labor.find((r) => r.role === ln.item);
      unitCost = role ? role.cost : 0;
      markup = role ? role.markup : 0;
    } else if (ln.type === "Travel") {
      unitCost = ln.item === "Mileage" ? INPUTS.mileageCost : ln.item === "Trip fee" ? INPUTS.tripFeeCost : 0;
      markup = INPUTS.travelMarkup;
    } else if (ln.type === "Subcontractor") {
      unitCost = ln.customCost || 0;
      markup = INPUTS.subMarkup;
    } else {
      unitCost = ln.customCost || 0;
      markup = INPUTS.materialMarkup;
    }
    const unitPrice = round2(unitCost * (1 + markup));
    const lineTotal = round2(ln.qty * unitPrice);
    return { ...ln, unitCost, markup, unitPrice, lineTotal };
  });
  const sumType = (type) => round2(lines.filter((l) => l.type === type).reduce((a, l) => a + l.lineTotal, 0));
  const labor = sumType("Labor");
  const materials = sumType("Materials");
  const travel = sumType("Travel");
  const subcontractor = sumType("Subcontractor");
  const subtotal = round2(labor + materials + travel + subcontractor);
  const tax = round2(materials * INPUTS.taxRate);
  const total = round2(subtotal + tax);
  const deposit = round2(total * INPUTS.depositPct);
  const balance = round2(total - deposit);
  const directCost = round2(lines.reduce((a, l) => a + l.qty * l.unitCost, 0));
  const grossProfit = round2(subtotal - directCost);
  const margin = subtotal === 0 ? 0 : grossProfit / subtotal;
  const targetPrice = INPUTS.targetMargin >= 1 ? 0 : round2(directCost / (1 - INPUTS.targetMargin));
  const cushion = round2(subtotal - targetPrice);
  const increaseNeeded = Math.max(0, round2(targetPrice - subtotal));
  const status = subtotal === 0 ? "Add line items" : margin >= INPUTS.targetMargin ? "On target" : "Below target — raise price or cut cost";
  const markupOnCost = directCost === 0 ? 0 : grossProfit / directCost;
  return { lines, labor, materials, travel, subcontractor, subtotal, tax, total, deposit, balance, directCost, grossProfit, margin, targetPrice, cushion, increaseNeeded, status, markupOnCost };
}

const MAIN = SCENARIOS[1];
const mainCalc = computeScenario(MAIN);
const calcByIndex = new Map(mainCalc.lines.map((l, i) => [i, l]));
const scenarioResults = [];

// ---------------------------------------------------------------------------
// Styling helpers
// ---------------------------------------------------------------------------
function put(ws, addr, value, opts = {}) {
  const cell = ws.getCell(addr);
  cell.value = value;
  if (opts.font) cell.font = { name: FONT, ...opts.font };
  if (opts.fill) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill } };
  if (opts.align) cell.alignment = opts.align;
  if (opts.fmt) cell.numFmt = opts.fmt;
  if (opts.border) cell.border = opts.border;
  return cell;
}
function band(ws, row, text, firstCol, lastCol, fill = C.tealSoft, color = C.tealDark) {
  ws.mergeCells(row, firstCol, row, lastCol);
  const c = ws.getCell(row, firstCol);
  c.value = text;
  c.font = { name: FONT, size: 11, bold: true, color: { argb: color } };
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
  c.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  for (let col = firstCol; col <= lastCol; col++) ws.getCell(row, col).border = box;
  ws.getRow(row).height = 22;
}
function title(ws, text, cols, sub) {
  ws.mergeCells(1, 1, 1, cols);
  const t = ws.getCell(1, 1);
  t.value = text;
  t.font = { name: FONT, size: 17, bold: true, color: { argb: C.white } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.navy } };
  t.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 32;
  if (sub) {
    ws.mergeCells(2, 1, 2, cols);
    const s = ws.getCell(2, 1);
    s.value = sub;
    s.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } };
    s.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
    ws.getRow(2).height = 28;
  }
}
function headerRow(ws, row, cols, labels, fill = C.navy) {
  labels.forEach((label, i) => {
    const c = ws.getCell(row, cols[i]);
    c.value = label;
    c.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    c.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    c.border = box;
  });
  ws.getRow(row).height = 24;
}
function inputCell(ws, addr, value, fmt) {
  return put(ws, addr, value, {
    font: { size: 11, color: { argb: C.blueText }, bold: true },
    fill: C.blue,
    align: { horizontal: fmt ? "right" : "left", vertical: "middle" },
    fmt,
    border: box,
  });
}
function formulaCell(ws, addr, formula, result, fmt, opts = {}) {
  return put(ws, addr, { formula, result }, {
    font: { size: opts.bold ? 11.5 : 11, bold: !!opts.bold, color: { argb: opts.color || C.text } },
    fill: opts.fill,
    align: { horizontal: opts.align || (fmt ? "right" : "left"), vertical: "middle" },
    fmt,
    border: box,
  });
}
function labelCell(ws, addr, text, opts = {}) {
  return put(ws, addr, text, {
    font: { size: 11, bold: opts.bold !== false, color: { argb: opts.color || C.slate } },
    align: { horizontal: "left", vertical: "middle" },
    border: opts.border,
  });
}
const setWidths = (ws, widths) => { ws.columns = widths.map((w) => ({ width: w })); };

// ---------------------------------------------------------------------------
// Workbook
// ---------------------------------------------------------------------------
const wb = new ExcelJS.Workbook();
wb.creator = "Fieldnote — Custom Excel Quote Calculator sample";
wb.title = "Cedar & Stone Home Services — Quote Calculator (fictional sample)";
wb.description = "Fictional sample deliverable: editable rates, line-item quote calculator, margin and break-even indicators, print-ready quote layout and three worked scenarios.";

// ---------------------------------------------------------------------------
// Sheet 1 — Read Me
// ---------------------------------------------------------------------------
{
  const ws = wb.addWorksheet("Read Me", { views: [{ showGridLines: false }] });
  ws.properties.tabColor = { argb: C.navy };
  setWidths(ws, [4, 26, 88, 4]);
  title(ws, "Quote Calculator — Sample Deliverable", 4, "Custom Excel Quote Calculator Build · Fictional sample data for demonstration only");
  put(ws, "B4", "SAMPLE DATA — FICTIONAL BUSINESS, CLIENT, RATES AND SCENARIOS", { font: { size: 11, bold: true, color: { argb: C.amberText } }, fill: C.amber, align: { horizontal: "left", vertical: "middle", indent: 1 }, border: box });
  ws.mergeCells("B4:C4");
  ws.getRow(4).height = 22;

  band(ws, 6, "What this workbook is", 2, 3);
  const intro = [
    "A custom quoting calculator for a service business (sample: Cedar & Stone Home Services, a fictional handyman and home-repair company).",
    "It turns editable labor rates, material costs, markups and travel charges into a line-item quote, with live margin and break-even indicators and a print-ready quote sheet.",
    "All names, rates, costs, clients and scenarios in this workbook are fictional sample data. Nothing here is a real quote or a real business record.",
  ];
  intro.forEach((text, i) => {
    ws.mergeCells(7 + i, 2, 7 + i, 3);
    put(ws, `B${7 + i}`, text, { font: { size: 11, color: { argb: C.text } }, align: { vertical: "top", wrapText: true, indent: 1 } });
    ws.getRow(7 + i).height = 30;
  });

  band(ws, 11, "Sheet map", 2, 3);
  const sheets = [
    ["Read Me", "This page: what the workbook does, how to use it, color legend and assumptions."],
    ["Inputs", "Editable business details, labor rates (cost + markup = billed rate), material/subcontractor/travel markups, sales tax rate, target gross margin and deposit %."],
    ["Quote Calculator", "The working quote: 16 line-item rows (Labor, Materials, Travel, Subcontractor), subtotals by type, sales tax, deposit and balance, plus margin and break-even indicators. Pre-filled with Scenario B."],
    ["Quote Print", "Print-ready one-page quote layout that pulls client details, line items and totals from the Quote Calculator. Print area and fit-to-page are already set."],
    ["Scenarios", "Three worked test scenarios (A small repair, B kitchen refresh, C bathroom + deck) using the same Inputs rates and formulas, with full subtotals and margin checks."],
  ];
  sheets.forEach(([name, desc], i) => {
    put(ws, `B${12 + i}`, name, { font: { size: 11, bold: true, color: { argb: C.tealDark } }, align: { vertical: "top", indent: 1 }, border: bottomOnly });
    put(ws, `C${12 + i}`, desc, { font: { size: 11, color: { argb: C.text } }, align: { vertical: "top", wrapText: true, indent: 1 }, border: bottomOnly });
    ws.getRow(12 + i).height = 30;
  });

  band(ws, 18, "How to use it", 2, 3);
  const steps = [
    "1. Open Inputs and review the blue-tinted editable cells: business details, labor roles and rates, material and subcontractor markups, travel rates, sales tax, target gross margin and deposit %.",
    "2. Open Quote Calculator and replace the sample client, job and line items. Use the Type dropdown (Labor, Materials, Travel, Subcontractor). For Labor and Travel lines use the exact role or option name from Inputs; for Materials and Subcontractor lines enter the supplier cost in the Custom unit cost column.",
    "3. Watch the Quote summary (subtotals, tax, total, deposit, balance) and the Margin & break-even indicators update automatically. If Margin status says 'Below target', the Price increase needed to hit target tells you exactly how much to add.",
    "4. Open Quote Print and print or save as PDF. The print area is set to one page; the sheet hides internal costs and markups and shows only customer-facing lines and totals.",
    "5. Use Scenarios to sanity-check changes to the Inputs sheet: each mini-quote recalculates from the same rates so you can see how a rate change affects three job sizes.",
  ];
  steps.forEach((text, i) => {
    ws.mergeCells(19 + i, 2, 19 + i, 3);
    put(ws, `B${19 + i}`, text, { font: { size: 11, color: { argb: C.text } }, align: { vertical: "top", wrapText: true, indent: 1 } });
    ws.getRow(19 + i).height = 32;
  });

  band(ws, 25, "Color legend", 2, 3);
  put(ws, "B26", "Blue-tinted cell", { font: { size: 11, bold: true, color: { argb: C.blueText } }, fill: C.blue, align: { horizontal: "left", vertical: "middle", indent: 1 }, border: box });
  put(ws, "C26", "Editable input — type or choose your own value.", { font: { size: 11, color: { argb: C.text } }, align: { vertical: "middle", indent: 1 }, border: box });
  put(ws, "B27", "White cell", { font: { size: 11, color: { argb: C.text } }, fill: C.white, align: { horizontal: "left", vertical: "middle", indent: 1 }, border: box });
  put(ws, "C27", "Formula — recalculates automatically; avoid typing over it.", { font: { size: 11, color: { argb: C.text } }, align: { vertical: "middle", indent: 1 }, border: box });
  put(ws, "B28", "Teal band / totals", { font: { size: 11, bold: true, color: { argb: C.tealDark } }, fill: C.tealSoft, align: { horizontal: "left", vertical: "middle", indent: 1 }, border: box });
  put(ws, "C28", "Key totals and section headers.", { font: { size: 11, color: { argb: C.text } }, align: { vertical: "middle", indent: 1 }, border: box });
  put(ws, "B29", "Amber cell", { font: { size: 11, bold: true, color: { argb: C.amberText } }, fill: C.amber, align: { horizontal: "left", vertical: "middle", indent: 1 }, border: box });
  put(ws, "C29", "Sample-data label or status warning.", { font: { size: 11, color: { argb: C.text } }, align: { vertical: "middle", indent: 1 }, border: box });

  band(ws, 31, "Assumptions and limitations", 2, 3);
  const notes = [
    "• Sales tax is calculated on the Materials subtotal only, at the rate in Inputs!B23. Many services are not taxed while materials are; confirm the rules for your state and business and adjust the formula if needed.",
    "• Labor billed rates = hourly cost × (1 + labor markup). Material and subcontractor prices = cost × (1 + markup). Travel = mileage cost or trip fee cost × (1 + travel markup). Unit prices and line totals round to cents.",
    "• Gross margin = (pre-tax subtotal − direct cost) ÷ pre-tax subtotal. Direct cost = qty × unit cost for every line (labor at hourly cost, materials at supplier cost, subcontractor at their cost, travel at mileage/trip cost).",
    "• The target-margin price is direct cost ÷ (1 − target gross margin). It is the pre-tax subtotal needed to hit the target margin; it is not a guaranteed profit figure.",
    "• This workbook is a quoting and estimating tool, not accounting, tax or legal advice. Have your rates, tax treatment and contract terms reviewed by a qualified professional before relying on them.",
  ];
  notes.forEach((text, i) => {
    ws.mergeCells(32 + i, 2, 32 + i, 3);
    put(ws, `B${32 + i}`, text, { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "top", wrapText: true, indent: 1 } });
    ws.getRow(32 + i).height = 28;
  });
  ws.pageSetup = { paperSize: 1, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
}

// ---------------------------------------------------------------------------
// Sheet 2 — Inputs
// ---------------------------------------------------------------------------
{
  const ws = wb.addWorksheet("Inputs", { views: [{ showGridLines: false }] });
  ws.properties.tabColor = { argb: C.teal };
  setWidths(ws, [38, 18, 12, 18, 44]);
  title(ws, "Inputs & Rates", 5, "Sample data — fictional business, rates and costs. Edit the blue-tinted cells; every other sheet recalculates.");

  band(ws, 4, "Business details", 1, 5);
  const biz = [
    ["Business name", INPUTS.businessName, null],
    ["Quote number prefix", INPUTS.quotePrefix, null],
    ["Next quote number", INPUTS.nextQuoteNumber, "0"],
    ["Quote valid (days)", INPUTS.validDays, "0"],
    ["Deposit (%)", INPUTS.depositPct, pctFmt],
    ["Prepared by", INPUTS.preparedBy, null],
    ["Contact email", INPUTS.contactEmail, null],
  ];
  biz.forEach(([label, value, fmt], i) => {
    const row = 5 + i;
    labelCell(ws, `A${row}`, label, { border: box });
    inputCell(ws, `B${row}`, value, fmt);
    ws.mergeCells(row, 2, row, 3);
    ws.getCell(`C${row}`).border = box;
    ws.getCell(`C${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.blue } };
  });

  band(ws, 13, "Labor rates", 1, 5);
  headerRow(ws, 14, [1, 2, 3, 4, 5], ["Role", "Hourly cost", "Markup %", "Billed hourly rate", "Notes"]);
  INPUTS.labor.forEach((r, i) => {
    const row = 15 + i;
    inputCell(ws, `A${row}`, r.role);
    inputCell(ws, `B${row}`, r.cost, moneyFmt);
    inputCell(ws, `C${row}`, r.markup, pctFmt);
    formulaCell(ws, `D${row}`, `=ROUND(B${row}*(1+C${row}),2)`, round2(r.cost * (1 + r.markup)), moneyFmt, { bold: true, fill: C.gray });
    put(ws, `E${row}`, r.notes, { font: { size: 10.5, color: { argb: C.muted } }, align: { vertical: "middle", wrapText: true }, border: box });
  });

  band(ws, 20, "Materials, travel and targets", 1, 5);
  const params = [
    ["Material markup (%)", INPUTS.materialMarkup, pctFmt],
    ["Subcontractor markup (%)", INPUTS.subMarkup, pctFmt],
    ["Sales tax rate on materials (%)", INPUTS.taxRate, pctFmt],
    ["Target gross margin (%)", INPUTS.targetMargin, pctFmt],
    ["Travel mileage cost per mile ($)", INPUTS.mileageCost, moneyFmt],
    ["Travel markup (%)", INPUTS.travelMarkup, pctFmt],
    ["Travel trip fee cost per trip ($)", INPUTS.tripFeeCost, moneyFmt],
  ];
  params.forEach(([label, value, fmt], i) => {
    const row = 21 + i;
    labelCell(ws, `A${row}`, label, { border: box });
    inputCell(ws, `B${row}`, value, fmt);
  });
  labelCell(ws, "A28", "Mileage billed per mile ($)", { border: box, color: C.muted });
  formulaCell(ws, "B28", "=ROUND(B25*(1+B26),2)", round2(INPUTS.mileageCost * (1 + INPUTS.travelMarkup)), moneyFmt, { fill: C.gray, bold: true });
  labelCell(ws, "A29", "Trip fee billed per trip ($)", { border: box, color: C.muted });
  formulaCell(ws, "B29", "=ROUND(B27*(1+B26),2)", round2(INPUTS.tripFeeCost * (1 + INPUTS.travelMarkup)), moneyFmt, { fill: C.gray, bold: true });

  band(ws, 31, "How to use this sheet", 1, 5);
  const help = [
    "Blue-tinted cells are editable inputs. White/gray cells with formulas recalculate automatically.",
    "Labor roles: rename or edit roles in rows 15–18, then use the exact role name in the Quote Calculator Item / Role column.",
    "Travel lines: use 'Mileage' or 'Trip fee' in the Item / Role column; Qty is miles or trips.",
    "Materials and subcontractor lines: enter the supplier cost in the Custom unit cost column; markup comes from B21 / B22.",
    "Sample data: this workbook, business, client, rates and scenarios are fictional and for demonstration only.",
  ];
  help.forEach((text, i) => {
    ws.mergeCells(32 + i, 1, 32 + i, 5);
    put(ws, `A${32 + i}`, text, { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "middle", wrapText: true, indent: 1 } });
    ws.getRow(32 + i).height = 20;
  });
  ws.pageSetup = { paperSize: 1, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
}

// Line-item formulas used by both Quote Calculator and Scenarios
function lineFormulas(r) {
  return {
    unitCost: `=IF($B${r}="","",IF($B${r}="Labor",IFERROR(VLOOKUP($C${r},Inputs!$A$15:$D$18,2,FALSE),0),IF($B${r}="Travel",IF($C${r}="Mileage",Inputs!$B$25,IF($C${r}="Trip fee",Inputs!$B$27,0)),IF($G${r}="",0,$G${r}))))`,
    markup: `=IF($B${r}="","",IF($B${r}="Labor",IFERROR(VLOOKUP($C${r},Inputs!$A$15:$D$18,3,FALSE),0),IF($B${r}="Travel",Inputs!$B$26,IF($B${r}="Subcontractor",Inputs!$B$22,Inputs!$B$21))))`,
    unitPrice: `=IF($B${r}="","",ROUND(H${r}*(1+I${r}),2))`,
    lineTotal: `=IF($B${r}="","",ROUND(E${r}*J${r},2))`,
  };
}

// ---------------------------------------------------------------------------
// Sheet 3 — Quote Calculator (pre-filled with Scenario B)
// ---------------------------------------------------------------------------
const QC_FIRST = 10;
const QC_LAST = 25;
{
  const ws = wb.addWorksheet("Quote Calculator", { views: [{ state: "frozen", ySplit: 9, showGridLines: false }] });
  ws.properties.tabColor = { argb: C.tealDark };
  setWidths(ws, [6, 15, 22, 46, 8, 10, 15, 12, 10, 12, 13, 30]);
  title(ws, "Quote Calculator", 12, "Sample quote — fictional client and sample data. Edit the line items; totals, tax, margin and break-even update automatically.");

  labelCell(ws, "A4", "Quote #", { border: box });
  formulaCell(ws, "B4", "=Inputs!B6&Inputs!B7", `${INPUTS.quotePrefix}${INPUTS.nextQuoteNumber}`, null, { bold: true });
  ws.mergeCells("B4:C4");
  ws.getCell("C4").border = box;
  labelCell(ws, "D4", "Quote date", { border: box });
  inputCell(ws, "E4", new Date(Date.UTC(2026, 11, 31)), dateFmt);
  labelCell(ws, "G4", "Valid until", { border: box });
  formulaCell(ws, "H4", "=E4+Inputs!B8", new Date(Date.UTC(2026, 11, 31) + INPUTS.validDays * 86400000), dateFmt);
  labelCell(ws, "J4", "Prepared by", { border: box });
  formulaCell(ws, "K4", "=Inputs!B10", INPUTS.preparedBy);
  ws.mergeCells("K4:L4");
  ws.getCell("L4").border = box;

  labelCell(ws, "A5", "Client", { border: box });
  inputCell(ws, "B5", MAIN.client);
  ws.mergeCells("B5:C5");
  ws.getCell("C5").border = box;
  ws.getCell("C5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.blue } };
  labelCell(ws, "D5", "Job", { border: box });
  inputCell(ws, "E5", MAIN.job);
  ws.mergeCells("E5:L5");
  for (let col = 6; col <= 12; col++) {
    ws.getCell(5, col).border = box;
    ws.getCell(5, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.blue } };
  }

  band(ws, 8, "Line items — 16 rows (Type: Labor, Materials, Travel or Subcontractor)", 1, 12);
  headerRow(ws, 9, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ["Line", "Type", "Item / Role", "Description", "Qty", "Unit", "Custom unit cost", "Unit cost", "Markup %", "Unit price", "Line total", "Notes"]);

  for (let r = QC_FIRST; r <= QC_LAST; r++) {
    const idx = r - QC_FIRST;
    const ln = MAIN.lines[idx];
    const calc = calcByIndex.get(idx);
    put(ws, `A${r}`, idx + 1, { font: { size: 10, color: { argb: C.muted } }, align: { horizontal: "center", vertical: "middle" }, border: box, fill: C.gray });
    if (ln) {
      inputCell(ws, `B${r}`, ln.type);
      inputCell(ws, `C${r}`, ln.item);
      inputCell(ws, `D${r}`, ln.desc);
      inputCell(ws, `E${r}`, ln.qty, "#,##0.##");
      inputCell(ws, `F${r}`, ln.unit);
      if (ln.customCost !== undefined) inputCell(ws, `G${r}`, ln.customCost, moneyFmt);
      else put(ws, `G${r}`, null, { border: box, fill: C.gray });
      formulaCell(ws, `H${r}`, lineFormulas(r).unitCost, calc.unitCost, moneyFmt, { fill: C.gray });
      formulaCell(ws, `I${r}`, lineFormulas(r).markup, calc.markup, pctFmt, { fill: C.gray });
      formulaCell(ws, `J${r}`, lineFormulas(r).unitPrice, calc.unitPrice, moneyFmt, { fill: C.white });
      formulaCell(ws, `K${r}`, lineFormulas(r).lineTotal, calc.lineTotal, moneyFmt, { fill: C.white, bold: true });
      put(ws, `L${r}`, null, { border: box, fill: C.gray });
    } else {
      inputCell(ws, `B${r}`, null);
      inputCell(ws, `C${r}`, null);
      inputCell(ws, `D${r}`, null);
      inputCell(ws, `E${r}`, null, "#,##0.##");
      inputCell(ws, `F${r}`, null);
      put(ws, `G${r}`, null, { border: box, fill: C.gray });
      formulaCell(ws, `H${r}`, lineFormulas(r).unitCost, "", moneyFmt, { fill: C.gray });
      formulaCell(ws, `I${r}`, lineFormulas(r).markup, "", pctFmt, { fill: C.gray });
      formulaCell(ws, `J${r}`, lineFormulas(r).unitPrice, "", moneyFmt, { fill: C.white });
      formulaCell(ws, `K${r}`, lineFormulas(r).lineTotal, "", moneyFmt, { fill: C.white, bold: true });
      put(ws, `L${r}`, null, { border: box, fill: C.gray });
    }
    ws.getCell(`B${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"Labor,Materials,Travel,Subcontractor"'] };
  }

  band(ws, 27, "Quote summary", 1, 2);
  band(ws, 27, "Margin & break-even indicators", 4, 7);
  const summary = [
    ["Labor subtotal", `=SUMIF($B$10:$B$25,"Labor",$K$10:$K$25)`, mainCalc.labor, moneyFmt],
    ["Materials subtotal", `=SUMIF($B$10:$B$25,"Materials",$K$10:$K$25)`, mainCalc.materials, moneyFmt],
    ["Travel subtotal", `=SUMIF($B$10:$B$25,"Travel",$K$10:$K$25)`, mainCalc.travel, moneyFmt],
    ["Subcontractor subtotal", `=SUMIF($B$10:$B$25,"Subcontractor",$K$10:$K$25)`, mainCalc.subcontractor, moneyFmt],
    ["Subtotal (pre-tax)", "=ROUND(SUM(B28:B31),2)", mainCalc.subtotal, moneyFmt],
    ["Materials sales tax", "=ROUND(B29*Inputs!$B$23,2)", mainCalc.tax, moneyFmt],
    ["Quote total", "=ROUND(B32+B33,2)", mainCalc.total, moneyFmt],
    ["Deposit due", "=ROUND(B34*Inputs!$B$9,2)", mainCalc.deposit, moneyFmt],
    ["Balance due", "=ROUND(B34-B35,2)", mainCalc.balance, moneyFmt],
    ["Direct cost subtotal", "=ROUND(SUMPRODUCT($E$10:$E$25,$H$10:$H$25),2)", mainCalc.directCost, moneyFmt],
    ["Line items used", "=COUNTA($B$10:$B$25)", mainCalc.lines.length, "0"],
  ];
  summary.forEach(([label, formula, result, fmt], i) => {
    const row = 28 + i;
    const strong = label === "Subtotal (pre-tax)" || label === "Quote total";
    labelCell(ws, `A${row}`, label, { border: box, bold: strong });
    formulaCell(ws, `B${row}`, formula, result, fmt, { bold: strong, fill: strong ? C.tealSoft : C.white, color: strong ? C.tealDark : C.text });
  });

  const indicators = [
    ["Direct cost subtotal", "=B37", mainCalc.directCost, moneyFmt],
    ["Gross profit", "=ROUND(B32-G28,2)", mainCalc.grossProfit, moneyFmt],
    ["Gross margin %", "=IF(B32=0,0,G29/B32)", mainCalc.margin, pctFmt],
    ["Target gross margin %", "=Inputs!$B$24", INPUTS.targetMargin, pctFmt],
    ["Zero-profit break-even subtotal", "=G28", mainCalc.directCost, moneyFmt],
    ["Price needed for target margin", "=IF(Inputs!$B$24>=1,0,ROUND(G28/(1-Inputs!$B$24),2))", mainCalc.targetPrice, moneyFmt],
    ["Cushion above target-margin price", "=ROUND(B32-G33,2)", mainCalc.cushion, moneyFmt],
    ["Price increase needed to hit target", "=MAX(0,ROUND(G33-B32,2))", mainCalc.increaseNeeded, moneyFmt],
    ["Markup on cost %", "=IF(G28=0,0,G29/G28)", mainCalc.markupOnCost, pctFmt],
    ["Margin status", '=IF(B32=0,"Add line items",IF(G30>=Inputs!$B$24,"On target","Below target — raise price or cut cost"))', mainCalc.status, null],
    ["Sample label", '="Fictional sample — not a real quote"', "Fictional sample — not a real quote", null],
  ];
  indicators.forEach(([label, formula, result, fmt], i) => {
    const row = 28 + i;
    ws.mergeCells(row, 4, row, 6);
    labelCell(ws, `D${row}`, label, { border: box });
    ws.getCell(`E${row}`).border = box;
    ws.getCell(`F${row}`).border = box;
    const strong = label === "Gross margin %" || label === "Margin status";
    formulaCell(ws, `G${row}`, formula, result, fmt, {
      bold: strong,
      fill: label === "Margin status" ? (String(result).startsWith("On target") ? C.green : C.amber) : strong ? C.tealSoft : C.white,
      color: label === "Margin status" ? (String(result).startsWith("On target") ? C.greenText : C.amberText) : strong ? C.tealDark : C.text,
      align: fmt ? "right" : "left",
    });
  });
  // Make the margin status and sample label span wider for readability
  ws.mergeCells("G37:H37");
  ws.mergeCells("G38:H38");
  ws.getCell("H37").border = box;
  ws.getCell("H38").border = box;

  ws.pageSetup = { paperSize: 1, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
}

// ---------------------------------------------------------------------------
// Sheet 4 — Quote Print (print-ready customer-facing layout)
// ---------------------------------------------------------------------------
const PRINT_FIRST = 9;
const PRINT_LAST = 24;
{
  const ws = wb.addWorksheet("Quote Print", { views: [{ showGridLines: false }] });
  ws.properties.tabColor = { argb: C.navy };
  setWidths(ws, [15, 44, 11, 13, 12, 15]);
  // Header
  ws.mergeCells("A1:B1");
  put(ws, "A1", "QUOTE", { font: { size: 26, bold: true, color: { argb: C.navy } }, align: { vertical: "middle", horizontal: "left" } });
  ws.getRow(1).height = 36;
  ws.mergeCells("C1:F1");
  put(ws, "C1", { formula: "=Inputs!B5", result: INPUTS.businessName }, { font: { size: 13, bold: true, color: { argb: C.tealDark } }, align: { horizontal: "right", vertical: "middle" } });
  ws.mergeCells("A2:B2");
  put(ws, "A2", "SAMPLE — fictional quote for demonstration only", { font: { size: 10, italic: true, bold: true, color: { argb: C.amberText } }, align: { vertical: "middle" } });
  ws.mergeCells("C2:F2");
  put(ws, "C2", { formula: "=Inputs!B11", result: INPUTS.contactEmail }, { font: { size: 10, color: { argb: C.muted } }, align: { horizontal: "right", vertical: "middle" } });

  // Metadata
  labelCell(ws, "A4", "Quote #", { border: box });
  formulaCell(ws, "B4", "='Quote Calculator'!B4", `${INPUTS.quotePrefix}${INPUTS.nextQuoteNumber}`, null, { bold: true, align: "left" });
  labelCell(ws, "C4", "Quote date", { border: box });
  formulaCell(ws, "D4", "='Quote Calculator'!E4", new Date(Date.UTC(2026, 11, 31)), dateFmt, { align: "left" });
  labelCell(ws, "E4", "Valid until", { border: box });
  formulaCell(ws, "F4", "='Quote Calculator'!H4", new Date(Date.UTC(2026, 11, 31) + INPUTS.validDays * 86400000), dateFmt, { align: "left" });

  labelCell(ws, "A5", "Prepared for", { border: box });
  formulaCell(ws, "B5", "='Quote Calculator'!B5", MAIN.client, null, { align: "left" });
  ws.mergeCells("B5:C5");
  ws.getCell("C5").border = box;
  labelCell(ws, "D5", "Prepared by", { border: box });
  formulaCell(ws, "E5", "='Quote Calculator'!K4", INPUTS.preparedBy, null, { align: "left" });
  ws.mergeCells("E5:F5");
  ws.getCell("F5").border = box;

  labelCell(ws, "A6", "Job", { border: box });
  formulaCell(ws, "B6", "='Quote Calculator'!E5", MAIN.job, null, { align: "left" });
  ws.mergeCells("B6:F6");
  for (let col = 3; col <= 6; col++) ws.getCell(6, col).border = box;

  // Line items
  headerRow(ws, 8, [1, 2, 3, 4, 5, 6], ["Line", "Description", "Qty", "Unit", "Unit price", "Line total"]);
  for (let r = PRINT_FIRST; r <= PRINT_LAST; r++) {
    const qr = QC_FIRST + (r - PRINT_FIRST);
    const idx = qr - QC_FIRST;
    const ln = MAIN.lines[idx];
    const calc = calcByIndex.get(idx);
    const zebra = (r - PRINT_FIRST) % 2 === 1 ? C.gray : C.white;
    put(ws, `A${r}`, { formula: `=IF('Quote Calculator'!B${qr}="","",${qr - QC_FIRST + 1})`, result: ln ? idx + 1 : "" }, { font: { size: 10.5, color: { argb: C.muted } }, align: { horizontal: "center", vertical: "middle" }, border: bottomOnly, fill: zebra });
    put(ws, `B${r}`, { formula: `=IF('Quote Calculator'!D${qr}="","",'Quote Calculator'!D${qr})`, result: ln ? ln.desc : "" }, { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "middle", wrapText: true }, border: bottomOnly, fill: zebra });
    put(ws, `C${r}`, { formula: `=IF('Quote Calculator'!B${qr}="","",'Quote Calculator'!E${qr})`, result: ln ? ln.qty : "" }, { font: { size: 10.5, color: { argb: C.text } }, align: { horizontal: "right", vertical: "middle" }, border: bottomOnly, fill: zebra });
    put(ws, `D${r}`, { formula: `=IF('Quote Calculator'!B${qr}="","",'Quote Calculator'!F${qr})`, result: ln ? ln.unit : "" }, { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "middle" }, border: bottomOnly, fill: zebra });
    put(ws, `E${r}`, { formula: `=IF('Quote Calculator'!B${qr}="","",'Quote Calculator'!J${qr})`, result: ln ? calc.unitPrice : "" }, { font: { size: 10.5, color: { argb: C.text } }, align: { horizontal: "right", vertical: "middle" }, border: bottomOnly, fill: zebra, fmt: moneyFmt });
    put(ws, `F${r}`, { formula: `=IF('Quote Calculator'!B${qr}="","",'Quote Calculator'!K${qr})`, result: ln ? calc.lineTotal : "" }, { font: { size: 10.5, bold: true, color: { argb: C.text } }, align: { horizontal: "right", vertical: "middle" }, border: bottomOnly, fill: zebra, fmt: moneyFmt });
  }

  // Totals
  const totals = [
    [26, "Subtotal", "='Quote Calculator'!B32", mainCalc.subtotal, false],
    [27, "Sales tax (materials)", "='Quote Calculator'!B33", mainCalc.tax, false],
    [28, "Quote total", "='Quote Calculator'!B34", mainCalc.total, true],
    [29, '="Deposit due ("&TEXT(Inputs!$B$9,"0%")&")"', "='Quote Calculator'!B35", mainCalc.deposit, false],
    [30, "Balance due", "='Quote Calculator'!B36", mainCalc.balance, true],
  ];
  totals.forEach(([row, label, formula, result, strong]) => {
    ws.mergeCells(row, 4, row, 5);
    const l = ws.getCell(row, 4);
    if (typeof label === "string" && label.startsWith("=")) l.value = { formula: label, result: `Deposit due (${Math.round(INPUTS.depositPct * 100)}%)` };
    else l.value = label;
    l.font = { name: FONT, size: strong ? 12 : 10.5, bold: strong || row === 28 || row === 30, color: { argb: strong ? C.navy : C.text } };
    l.alignment = { horizontal: "right", vertical: "middle" };
    l.border = box;
    l.fill = { type: "pattern", pattern: "solid", fgColor: { argb: strong ? C.tealLight : C.white } };
    ws.getCell(row, 5).border = box;
    ws.getCell(row, 5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: strong ? C.tealLight : C.white } };
    formulaCell(ws, `F${row}`, formula, result, moneyFmt, { bold: strong, fill: strong ? C.tealLight : C.white, color: strong ? C.navy : C.text });
    ws.getRow(row).height = strong ? 24 : 20;
  });

  // Terms
  band(ws, 32, "Terms & notes", 1, 6, C.band, C.slate);
  ws.mergeCells("A33:F35");
  put(ws, "A33", `This quote is valid for ${INPUTS.validDays} days from the quote date (until the date shown above). A deposit of ${Math.round(INPUTS.depositPct * 100)}% reserves your project dates; the balance is due on completion. Pricing assumes the scope, quantities and site conditions described above; changes to scope, materials or site conditions may require a revised quote. Sample document with fictional business, client and pricing.`, {
    font: { size: 10, color: { argb: C.text } },
    align: { vertical: "top", wrapText: true },
    border: box,
  });
  for (let r = 33; r <= 35; r++) for (let c = 1; c <= 6; c++) ws.getCell(r, c).border = box;

  band(ws, 37, "Acceptance", 1, 6, C.band, C.slate);
  put(ws, "A38", "Accepted by (signature): ____________________________________", { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "middle" } });
  ws.mergeCells("A38:D38");
  put(ws, "E38", "Date: ________________", { font: { size: 10.5, color: { argb: C.text } }, align: { vertical: "middle" } });
  ws.mergeCells("E38:F38");
  ws.getRow(38).height = 26;
  ws.mergeCells("A40:F40");
  put(ws, "A40", "Thank you for the opportunity to quote your project.", { font: { size: 10, italic: true, color: { argb: C.muted } }, align: { vertical: "middle" } });

  ws.pageSetup = {
    paperSize: 1,
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 1,
    printArea: "A1:F40",
    margins: { left: 0.45, right: 0.45, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
  };
}

// ---------------------------------------------------------------------------
// Sheet 5 — Scenarios (three formula-driven worked test scenarios)
// ---------------------------------------------------------------------------
{
  const ws = wb.addWorksheet("Scenarios", { views: [{ showGridLines: false }] });
  ws.properties.tabColor = { argb: C.amberText };
  setWidths(ws, [6, 15, 22, 44, 8, 10, 14, 12, 10, 12, 13]);
  title(ws, "Worked Test Scenarios", 11, "Three fictional sample quotes computed with the same Inputs rates and line-item formulas as the Quote Calculator. Change a rate on Inputs and every scenario updates.");

  let row = 4;
  for (const scenario of SCENARIOS) {
    const calc = computeScenario(scenario);
    scenarioResults.push({ scenario, calc });
    ws.mergeCells(row, 1, row, 11);
    const h = ws.getCell(row, 1);
    h.value = `Scenario ${scenario.id} — ${scenario.name}`;
    h.font = { name: FONT, size: 12, bold: true, color: { argb: C.white } };
    h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.tealDark } };
    h.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getRow(row).height = 24;
    row++;
    ws.mergeCells(row, 1, row, 11);
    put(ws, `A${row}`, `Fictional client: ${scenario.client} · Job: ${scenario.job}`, { font: { size: 10, italic: true, color: { argb: C.muted } }, align: { vertical: "middle", indent: 1 } });
    row++;
    headerRow(ws, row, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ["Line", "Type", "Item / Role", "Description", "Qty", "Unit", "Custom unit cost", "Unit cost", "Markup %", "Unit price", "Line total"]);
    row++;
    const first = row;
    for (let i = 0; i < 12; i++) {
      const ln = scenario.lines[i];
      const lc = calc.lines[i];
      put(ws, `A${row}`, i + 1, { font: { size: 10, color: { argb: C.muted } }, align: { horizontal: "center", vertical: "middle" }, border: box, fill: C.gray });
      if (ln) {
        inputCell(ws, `B${row}`, ln.type);
        inputCell(ws, `C${row}`, ln.item);
        inputCell(ws, `D${row}`, ln.desc);
        inputCell(ws, `E${row}`, ln.qty, "#,##0.##");
        inputCell(ws, `F${row}`, ln.unit);
        if (ln.customCost !== undefined) inputCell(ws, `G${row}`, ln.customCost, moneyFmt);
        else put(ws, `G${row}`, null, { border: box, fill: C.gray });
        formulaCell(ws, `H${row}`, lineFormulas(row).unitCost, lc.unitCost, moneyFmt, { fill: C.gray });
        formulaCell(ws, `I${row}`, lineFormulas(row).markup, lc.markup, pctFmt, { fill: C.gray });
        formulaCell(ws, `J${row}`, lineFormulas(row).unitPrice, lc.unitPrice, moneyFmt);
        formulaCell(ws, `K${row}`, lineFormulas(row).lineTotal, lc.lineTotal, moneyFmt, { bold: true });
      } else {
        inputCell(ws, `B${row}`, null);
        inputCell(ws, `C${row}`, null);
        inputCell(ws, `D${row}`, null);
        inputCell(ws, `E${row}`, null, "#,##0.##");
        inputCell(ws, `F${row}`, null);
        put(ws, `G${row}`, null, { border: box, fill: C.gray });
        formulaCell(ws, `H${row}`, lineFormulas(row).unitCost, "", moneyFmt, { fill: C.gray });
        formulaCell(ws, `I${row}`, lineFormulas(row).markup, "", pctFmt, { fill: C.gray });
        formulaCell(ws, `J${row}`, lineFormulas(row).unitPrice, "", moneyFmt);
        formulaCell(ws, `K${row}`, lineFormulas(row).lineTotal, "", moneyFmt, { bold: true });
      }
      ws.getCell(`B${row}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"Labor,Materials,Travel,Subcontractor"'] };
      row++;
    }
    const last = row - 1;
    const s = [
      ["Labor subtotal", `=SUMIF($B$${first}:$B$${last},"Labor",$K$${first}:$K$${last})`, calc.labor, moneyFmt],
      ["Materials subtotal", `=SUMIF($B$${first}:$B$${last},"Materials",$K$${first}:$K$${last})`, calc.materials, moneyFmt],
      ["Travel subtotal", `=SUMIF($B$${first}:$B$${last},"Travel",$K$${first}:$K$${last})`, calc.travel, moneyFmt],
      ["Subcontractor subtotal", `=SUMIF($B$${first}:$B$${last},"Subcontractor",$K$${first}:$K$${last})`, calc.subcontractor, moneyFmt],
      ["Subtotal (pre-tax)", "=ROUND(SUM(F_S1:F_S4),2)", calc.subtotal, moneyFmt],
      ["Materials sales tax", "=ROUND(F_S2*Inputs!$B$23,2)", calc.tax, moneyFmt],
      ["Quote total", "=ROUND(F_S5+F_S6,2)", calc.total, moneyFmt],
      ["Direct cost subtotal", `=ROUND(SUMPRODUCT($E$${first}:$E$${last},$H$${first}:$H$${last}),2)`, calc.directCost, moneyFmt],
      ["Gross profit", "=ROUND(F_S5-F_S8,2)", calc.grossProfit, moneyFmt],
      ["Gross margin %", "=IF(F_S5=0,0,F_S9/F_S5)", calc.margin, pctFmt],
      ["Target gross margin %", "=Inputs!$B$24", INPUTS.targetMargin, pctFmt],
      ["Price needed for target margin", "=IF(Inputs!$B$24>=1,0,ROUND(F_S8/(1-Inputs!$B$24),2))", calc.targetPrice, moneyFmt],
      ["Margin cushion vs target", "=ROUND(F_S5-F_S12,2)", calc.cushion, moneyFmt],
      ["Margin status", '=IF(F_S5=0,"Add line items",IF(F_S10>=Inputs!$B$24,"On target","Below target — raise price or cut cost"))', calc.status, null],
    ];
    const rowByKey = {};
    s.forEach(([label, formula, result, fmt], i) => {
      const r = row + i;
      rowByKey[`S${i + 1}`] = r;
      ws.mergeCells(r, 3, r, 5);
      labelCell(ws, `C${r}`, label, { border: box });
      ws.getCell(`D${r}`).border = box;
      ws.getCell(`E${r}`).border = box;
      const resolved = formula.replace(/F_S(\d+)/g, (_, n) => `F${rowByKey[`S${n}`]}`);
      const strong = label === "Subtotal (pre-tax)" || label === "Quote total" || label === "Gross margin %" || label === "Margin status";
      if (label === "Margin status") {
        ws.mergeCells(r, 6, r, 11);
        formulaCell(ws, `F${r}`, resolved, result, null, { bold: true, fill: String(result).startsWith("On target") ? C.green : C.amber, color: String(result).startsWith("On target") ? C.greenText : C.amberText, align: "left" });
        for (let c = 7; c <= 11; c++) ws.getCell(r, c).border = box;
      } else {
        formulaCell(ws, `F${r}`, resolved, result, fmt, { bold: strong, fill: strong ? C.tealSoft : C.white, color: strong ? C.tealDark : C.text });
      }
    });
    row += s.length + 1;
  }
  ws.pageSetup = { paperSize: 1, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
}

// ---------------------------------------------------------------------------
// Write workbook
// ---------------------------------------------------------------------------
const xlsxPath = path.join(here, "quote-calculator-sample.xlsx");
await wb.xlsx.writeFile(xlsxPath);
console.log(`wrote ${path.basename(xlsxPath)} (${fs.statSync(xlsxPath).size} bytes, ${wb.worksheets.length} sheets)`);

// ---------------------------------------------------------------------------
// PDF proof of the Quote Print sheet via LibreOffice
// ---------------------------------------------------------------------------
function findSoffice() {
  const candidates = ["/usr/bin/soffice", "/usr/local/bin/soffice", "/opt/libreoffice/program/soffice"];
  return candidates.find((c) => fs.existsSync(c)) || "soffice";
}
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "quote-calc-build-"));
try {
  // Build a one-sheet print copy: keep only Quote Print and freeze its formula results
  // to values so the PDF is a clean 1-page proof of the print-ready layout.
  const printWb = new ExcelJS.Workbook();
  await printWb.xlsx.readFile(xlsxPath);
  for (const ws of [...printWb.worksheets]) {
    if (ws.name !== "Quote Print") printWb.removeWorksheet(ws.id);
  }
  const printWs = printWb.getWorksheet("Quote Print");
  printWs.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (v && typeof v === "object" && typeof v.formula === "string") {
        cell.value = v.result === undefined ? null : v.result;
      }
    });
  });
  const printOnly = path.join(tmpDir, "quote-print-only.xlsx");
  await printWb.xlsx.writeFile(printOnly);
  // Force LibreOffice to recalculate on load so the PDF reflects formulas, not cached values.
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
    "--headless",
    "--convert-to", "pdf",
    "--outdir", outDir,
    printOnly,
  ], { encoding: "utf8" });
  const produced = path.join(outDir, "quote-print-only.pdf");
  if (res.status !== 0 || !fs.existsSync(produced)) {
    console.error("PDF export failed:", res.stderr || res.stdout || res.error);
    process.exit(1);
  }
  const pdfPath = path.join(here, "sample-quote-print.pdf");
  fs.copyFileSync(produced, pdfPath);
  console.log(`wrote ${path.basename(pdfPath)} (${fs.statSync(pdfPath).size} bytes)`);
  const preview = spawnSync("pdftoppm", ["-png", "-r", "110", "-singlefile", pdfPath, path.join(here, "print-preview")], { encoding: "utf8" });
  if (preview.status !== 0) {
    console.error("Preview render failed:", preview.stderr || preview.error);
    process.exit(1);
  }
  console.log(`wrote print-preview.png (${fs.statSync(path.join(here, "print-preview.png")).size} bytes)`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Print a short summary of expected scenario numbers for the docs / verifier
// ---------------------------------------------------------------------------
for (const { scenario, calc } of scenarioResults) {
  console.log(`Scenario ${scenario.id}: subtotal=$${calc.subtotal.toFixed(2)} tax=$${calc.tax.toFixed(2)} total=$${calc.total.toFixed(2)} directCost=$${calc.directCost.toFixed(2)} grossProfit=$${calc.grossProfit.toFixed(2)} margin=${(calc.margin * 100).toFixed(2)}% targetPrice=$${calc.targetPrice.toFixed(2)} status="${calc.status}"`);
}
console.log(`Main quote (Scenario B) deposit=$${mainCalc.deposit.toFixed(2)} balance=$${mainCalc.balance.toFixed(2)}`);
