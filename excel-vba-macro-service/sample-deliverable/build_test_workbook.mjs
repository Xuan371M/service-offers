// Builds invoice-cleaner-test-workbook.xlsx — the fictional worked sample for the
// "Excel VBA Macro Fix or Build (One Macro)" service offer.
//
// The workbook contains a messy raw invoice export, the cleaned ledger and monthly
// summary that the rebuilt VBA macro (invoice-export-cleaner.bas) produces, untouched
// reference copies for the macro's RunSelfTests check, a Before vs After case table
// and a Test Results template.
//
// Usage:
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules folder containing exceljs
//   node build_test_workbook.mjs

import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
function loadExcelJS() {
  const candidates = [process.env.EXCELJS_PATH, resolve(here, "node_modules"), resolve(process.cwd(), "node_modules")].filter(Boolean);
  for (const base of candidates) {
    try { return require(resolve(base, "exceljs")); } catch { /* next */ }
  }
  try { return require("exceljs"); } catch { /* fall through */ }
  console.error("ERROR: exceljs not found. Run `npm install exceljs` here or set EXCELJS_PATH.");
  process.exit(1);
}
const ExcelJS = loadExcelJS();

// ---------------------------------------------------------------------------
// Fictional sample data — Raw Export rows 2-27 (26 rows).
// Blank rows and incomplete rows are intentional so the cleaning rules are visible.
// ---------------------------------------------------------------------------
const RAW_HEADERS = ["Invoice ID", "Invoice Date", "Client", "Status", "Amount", "Notes"];
const RAW_ROWS = [
  ["INV-1001", "2026-10-03", "  Alder & Co. ", "paid", 1250, "Net 30"],
  ["INV-1002", "2026-10-15", "Brightwater Studio", "PAID ", 840.5, ""],
  ["", "", "", "", null, ""],
  ["INV-1003", "2026-10-21", "cedar   lane cafe", "Unpaid", 420, "Reminder sent"],
  ["INV-1004", "2026-11-02", "Delta Print Works", "  paid", 1560.75, "Wire transfer"],
  ["INV-1005", "2026-11-05", "Alder & Co.", "unpaid ", -120, "Credit note: returned deposit"],
  ["INV-1006", "2026-11-11", "Elm Street Dental", "Overdue", 980, ""],
  ["INV-1007", "2026-11-14", "Brightwater Studio", "Paid", 675, "Duplicate export row"],
  ["INV-1007", "2026-11-14", "Brightwater Studio", "Paid", 675, "Duplicate export row"],
  ["INV-1008", "11/18/2026", "  Cedar Lane Cafe", "UNPAID", 310.25, "Date stored as mm/dd/yyyy text"],
  ["INV-1009", "2026-11-22", "Fern & Field Florist", "Paid ", 540, ""],
  ["", "", "", "", null, ""],
  ["INV-1010", "2026-11-28", "Grove Coworking", "overdue ", 2100, "PO 8841"],
  ["INV-1011", "2026-12-01", "Harbor Bike Repair", "Paid", 725, ""],
  ["INV-1012", "2026-12-04", "Brightwater Studio ", "unpaid", 455.5, ""],
  ["INV-1013", "2026-12-08", "Alder & Co.", "Paid", 1890, "Annual retainer"],
  ["INV-1014", "2026-12-12", "Elm Street Dental", "UNPAID ", 615, "Second location"],
  ["INV-1015", "2026-12-15", "cedar lane cafe", "paid", 285, ""],
  ["INV-1016", "12/18/2026", "Delta Print Works", "Overdue", 1340, "Date stored as mm/dd/yyyy text"],
  ["INV-1017", "2026-12-20", "Fern & Field Florist", "unpaid", -75, "Refund: damaged vase"],
  ["   ", "", "", "", null, ""],
  ["INV-1018", "2026-12-22", "Grove Coworking", "paid ", 990, ""],
  ["INV-1019", "2026-12-27", "Harbor Bike Repair", "UNPAID", 380, "Deposit invoice"],
  ["INV-1020", "2026-12-29", "Alder & Co.", "overdue", 1120.25, ""],
  ["", "2026-12-30", "No ID Client", "Paid", 500, "Missing invoice ID — skipped"],
  ["INV-1021", "", "Missing Date Co.", "Paid", 300, "Missing invoice date — skipped"],
];

// ---------------------------------------------------------------------------
// Reference implementation of the exact rules in invoice-export-cleaner.bas.
// The VBA module and this script implement the same specification; RunSelfTests
// inside the workbook checks the macro output against the Expected sheets.
// ---------------------------------------------------------------------------
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const isBlank = (v) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");
const normalizeId = (v) => String(v ?? "").trim().toUpperCase();
const normalizeClient = (v) =>
  String(v ?? "").trim().replace(/\s+/g, " ").split(" ").map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w)).join(" ");
const normalizeStatus = (v) => {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "paid") return "Paid";
  if (s === "unpaid") return "Unpaid";
  if (s === "overdue") return "Overdue";
  return "Review";
};
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const parseInvoiceDate = (v) => {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return D(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return D(Number(m[1]), Number(m[2]), Number(m[3]));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return D(Number(m[3]), Number(m[1]), Number(m[2]));
  return null;
};
const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

function cleanRows(rawRows) {
  let blankSkipped = 0, incompleteSkipped = 0;
  const seen = new Set();
  const ledger = [];
  rawRows.forEach((row, idx) => {
    const sourceRow = idx + 5;
    const allBlank = row.every((c) => isBlank(c));
    if (allBlank) { blankSkipped++; return; }
    const id = normalizeId(row[0]);
    const date = parseInvoiceDate(row[1]);
    const client = normalizeClient(row[2]);
    if (!id || !date || !client) { incompleteSkipped++; return; }
    const status = normalizeStatus(row[3]);
    const amount = typeof row[4] === "number" && Number.isFinite(row[4]) ? round2(row[4]) : 0;
    let flag = "OK";
    if (seen.has(id)) flag = "Duplicate"; else seen.add(id);
    ledger.push({ id, date, client, status, amount, flag, sourceRow });
  });
  ledger.sort((a, b) => (a.date.getTime() - b.date.getTime()) || a.id.localeCompare(b.id) || a.sourceRow - b.sourceRow);
  return { ledger, blankSkipped, incompleteSkipped, rawRowsRead: rawRows.length };
}

function summarize(ledger, stats) {
  const months = new Map();
  for (const r of ledger) {
    if (r.flag === "Duplicate") continue;
    const key = monthKey(r.date);
    if (!months.has(key)) months.set(key, { month: key, invoices: 0, invoiced: 0, paid: 0, unpaid: 0, overdue: 0 });
    const m = months.get(key);
    m.invoices++;
    m.invoiced += r.amount;
    if (r.status === "Paid") m.paid += r.amount;
    else if (r.status === "Unpaid") m.unpaid += r.amount;
    else if (r.status === "Overdue") m.overdue += r.amount;
  }
  const rows = [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).map((m) => ({
    month: m.month, invoices: m.invoices, invoiced: round2(m.invoiced), paid: round2(m.paid), unpaid: round2(m.unpaid), overdue: round2(m.overdue), outstanding: round2(m.unpaid + m.overdue),
  }));
  const total = rows.reduce((t, m) => ({
    month: "Total", invoices: t.invoices + m.invoices, invoiced: round2(t.invoiced + m.invoiced), paid: round2(t.paid + m.paid), unpaid: round2(t.unpaid + m.unpaid), overdue: round2(t.overdue + m.overdue), outstanding: round2(t.outstanding + m.outstanding),
  }), { month: "Total", invoices: 0, invoiced: 0, paid: 0, unpaid: 0, overdue: 0, outstanding: 0 });
  const duplicates = ledger.filter((r) => r.flag === "Duplicate").length;
  return {
    rows, total, duplicates,
    kpis: {
      rawRowsRead: stats.rawRowsRead,
      blankSkipped: stats.blankSkipped,
      incompleteSkipped: stats.incompleteSkipped,
      cleanRowsWritten: ledger.length,
      duplicatesFlagged: duplicates,
      monthsCovered: rows.length,
      totalInvoiced: total.invoiced,
      totalPaid: total.paid,
      totalOutstanding: total.outstanding,
    },
  };
}

const { ledger, blankSkipped, incompleteSkipped, rawRowsRead } = cleanRows(RAW_ROWS);
const summary = summarize(ledger, { rawRowsRead, blankSkipped, incompleteSkipped });

// ---------------------------------------------------------------------------
// Workbook styling helpers (Fieldnote palette)
// ---------------------------------------------------------------------------
const C = {
  ink: "FF1F2937", deep: "FF0F3D3A", teal: "FF0F766E", tealSoft: "FFE8F3F1",
  amber: "FFFEF3C7", amberText: "FF92400E", green: "FFD1FAE5", greenText: "FF065F46",
  red: "FFFEE2E2", redText: "FF991B1B", blue: "FFDBEAFE", blueText: "FF1E40AF",
  gray: "FFF8FAFC", paper: "FFF7F4EF", border: "FFE4DFD5", muted: "FF64748B", white: "FFFFFFFF",
};
const FONT = "Calibri";
const thin = { style: "thin", color: { argb: C.border } };
const box = { top: thin, left: thin, bottom: thin, right: thin };
const moneyFmt = '"$"#,##0.00';
const dateFmt = "yyyy-mm-dd";

function styleTitle(ws, title, subtitle, cols) {
  ws.mergeCells(1, 1, 1, cols);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { name: FONT, size: 16, bold: true, color: { argb: C.white } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deep } };
  t.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 32;
  ws.mergeCells(2, 1, 2, cols);
  const s = ws.getCell(2, 1);
  s.value = subtitle;
  s.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } };
  s.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
  ws.getRow(2).height = 30;
}
function sectionHeader(ws, row, text, cols) {
  ws.mergeCells(row, 1, row, cols);
  const c = ws.getCell(row, 1);
  c.value = text;
  c.font = { name: FONT, size: 11.5, bold: true, color: { argb: C.white } };
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.teal } };
  c.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(row).height = 22;
}
function styleHeaderRow(ws, row, cols) {
  for (let i = 1; i <= cols; i++) {
    const cell = ws.getCell(row, i);
    cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.ink } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = box;
  }
  ws.getRow(row).height = 26;
}
function styleDataCell(cell, row, opts = {}) {
  cell.border = box;
  cell.font = { name: FONT, size: 10.5, color: { argb: C.ink } };
  if (row % 2 === 0) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.gray } };
  if (opts.date) cell.numFmt = dateFmt;
  if (opts.money) cell.numFmt = moneyFmt;
  if (opts.int) cell.numFmt = "0";
  cell.alignment = { vertical: "middle", horizontal: opts.center ? "center" : "left", wrapText: !!opts.wrap };
}

const wb = new ExcelJS.Workbook();
wb.creator = "Fieldnote";
wb.title = "Invoice Export Cleaner — test workbook (fictional sample)";
wb.description = "Fictional sample workbook for the Excel VBA Macro Fix or Build service: raw messy invoice export, cleaned ledger, monthly summary, before/after cases and self-test sheet.";
wb.calcProperties.fullCalcOnLoad = true;

// =====================================================================
// Read Me
// =====================================================================
const readme = wb.addWorksheet("Read Me", { properties: { tabColor: { argb: C.deep } } });
readme.columns = [{ width: 26 }, { width: 96 }];
styleTitle(readme, "Invoice Export Cleaner — Fictional Sample Test Workbook", "Sample deliverable for the Fieldnote 'Excel VBA Macro Fix or Build (One Macro)' service. All names, invoices, dates and amounts are fictional sample data.", 2);
sectionHeader(readme, 4, "The fictional client scenario", 2);
const scenario = [
  "Client: a small design studio (fictional) that exports invoices from its booking system to Excel each month.",
  "Old macro: 'CleanInvoiceExport' broke on blank rows, left client names and statuses inconsistent, did not detect duplicate export rows, treated some dates as text and ran slowly on large exports.",
  "Rebuilt macro: CleanInvoiceExport in invoice-export-cleaner.bas. It reads Raw Export, normalizes and validates each row, writes a sorted Clean Ledger with a Duplicate flag, and builds a monthly Summary with run KPIs. RunSelfTests checks the output against the Expected sheets.",
];
scenario.forEach((t, i) => {
  const r = 5 + i;
  readme.mergeCells(r, 1, r, 2);
  readme.getCell(r, 1).value = t;
  readme.getCell(r, 1).font = { name: FONT, size: 10.5, color: { argb: C.ink } };
  readme.getCell(r, 1).alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
  readme.getRow(r).height = 30;
});
sectionHeader(readme, 9, "How to run the sample in Excel (desktop)", 2);
const steps = [
  "1. Open invoice-cleaner-test-workbook.xlsx in Microsoft Excel for Windows or macOS. Enable macros for this file only when prompted (see security-and-macro-enable.md).",
  "2. Press Alt+F11 (Windows) or Option+F11 (Mac) to open the VBA editor, then File > Import File and choose invoice-export-cleaner.bas.",
  "3. Return to Excel and press Alt+F8 (Windows) or Option+F8 (Mac). Run CleanInvoiceExport to rebuild Clean Ledger and Summary from Raw Export.",
  "4. Run RunSelfTests. It calls CleanInvoiceExport, compares Clean Ledger and Summary with Expected Ledger and Expected Summary, and writes PASS/FAIL lines to Test Results.",
  "5. To restore the shipped sample values without running macros, close without saving and reopen the original file, or copy the Expected sheets back over Clean Ledger and Summary.",
];
steps.forEach((t, i) => {
  const r = 10 + i;
  readme.mergeCells(r, 1, r, 2);
  readme.getCell(r, 1).value = t;
  readme.getCell(r, 1).font = { name: FONT, size: 10.5, color: { argb: C.ink } };
  readme.getCell(r, 1).alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
  readme.getRow(r).height = 28;
});
sectionHeader(readme, 16, "Sheet map", 2);
const guide = [
  ["Raw Export", "Macro input: 26 rows of messy fictional invoice data, including blank rows, inconsistent client names and statuses, two text dates, a duplicate invoice and two incomplete rows. Do not edit."],
  ["Clean Ledger", "Macro output: 21 cleaned rows sorted by invoice date then invoice ID, with a Flag column (OK / Duplicate) and the original source row number. Pre-filled with the expected result."],
  ["Expected Ledger", "Reference copy of the expected Clean Ledger, used by RunSelfTests. Do not edit."],
  ["Summary", "Macro output: monthly totals (duplicates excluded) plus a Run summary block. Pre-filled with the expected result."],
  ["Expected Summary", "Reference copy of the expected Summary, used by RunSelfTests. Do not edit."],
  ["Before vs After", "Ten worked cases showing what the old macro did, what the rebuilt macro does and the rule behind it."],
  ["Test Results", "RunSelfTests writes one PASS/FAIL line per check here."],
];
guide.forEach(([sheet, desc], i) => {
  const r = 17 + i;
  const a = readme.getCell(r, 1);
  a.value = sheet;
  a.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.deep } };
  a.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  a.border = box;
  a.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.paper } };
  const b = readme.getCell(r, 2);
  b.value = desc;
  b.font = { name: FONT, size: 10.5, color: { argb: C.ink } };
  b.alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
  b.border = box;
  readme.getRow(r).height = 32;
});
sectionHeader(readme, 25, "Sample result with the shipped data", 2);
const shipped = [
  `Raw rows read: ${summary.kpis.rawRowsRead} · blank rows skipped: ${summary.kpis.blankSkipped} · incomplete rows skipped: ${summary.kpis.incompleteSkipped} · clean rows written: ${summary.kpis.cleanRowsWritten} · duplicates flagged: ${summary.kpis.duplicatesFlagged}`,
  `Months covered: ${summary.kpis.monthsCovered} · total invoiced: $${summary.kpis.totalInvoiced.toFixed(2)} · total paid: $${summary.kpis.totalPaid.toFixed(2)} · total outstanding: $${summary.kpis.totalOutstanding.toFixed(2)}`,
  "Clean Ledger: 21 rows (20 unique invoices + 1 flagged duplicate). Summary: 3 monthly rows plus a Total row, duplicates excluded.",
];
shipped.forEach((t, i) => {
  const r = 26 + i;
  readme.mergeCells(r, 1, r, 2);
  readme.getCell(r, 1).value = t;
  readme.getCell(r, 1).font = { name: FONT, size: 10.5, bold: i === 2, color: { argb: C.ink } };
  readme.getCell(r, 1).alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 1 };
  readme.getRow(r).height = 22;
});
sectionHeader(readme, 30, "Limitations to know", 2);
const limits = [
  "Desktop Microsoft Excel for Windows or macOS is required to run the VBA macro; it does not run in Excel for the web, Google Sheets, Apple Numbers or LibreOffice Basic without changes.",
  "The macro never edits Raw Export. Keep a backup copy of the workbook before running it on real data; Excel's undo history does not cover macro changes.",
  "Dates are accepted as real Excel dates, yyyy-mm-dd text or mm/dd/yyyy text. Other date formats are skipped as incomplete and counted in the Run summary.",
  "Duplicate detection uses the normalized Invoice ID and keeps the first row in raw row order. Amounts are rounded to two decimals.",
];
limits.forEach((t, i) => {
  const r = 31 + i;
  readme.mergeCells(r, 1, r, 2);
  readme.getCell(r, 1).value = "• " + t;
  readme.getCell(r, 1).font = { name: FONT, size: 10.5, color: { argb: C.ink } };
  readme.getCell(r, 1).alignment = { vertical: "top", horizontal: "left", wrapText: true, indent: 1 };
  readme.getRow(r).height = 28;
});

// =====================================================================
// Raw Export
// =====================================================================
const raw = wb.addWorksheet("Raw Export", { properties: { tabColor: { argb: "FFF59E0B" } } });
raw.columns = [{ width: 14 }, { width: 14 }, { width: 26 }, { width: 12 }, { width: 12 }, { width: 44 }];
styleTitle(raw, "Raw Export — messy fictional invoice data (macro input, do not edit)", "26 rows exported from the fictional booking system. Blank rows, spacing and casing issues, two text dates, a duplicate invoice and two incomplete rows are intentional.", 6);
const rawHeaderRow = 4;
RAW_HEADERS.forEach((h, i) => raw.getCell(rawHeaderRow, i + 1).value = h);
styleHeaderRow(raw, rawHeaderRow, RAW_HEADERS.length);
RAW_ROWS.forEach((row, idx) => {
  const r = rawHeaderRow + 1 + idx;
  const out = raw.getRow(r);
  for (let c = 0; c < 6; c++) {
    const v = row[c];
    if (v === null || v === undefined || v === "") { out.getCell(c + 1).value = null; continue; }
    if (c === 1) {
      const parsed = parseInvoiceDate(v);
      out.getCell(c + 1).value = parsed && !/\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v) : (parsed || String(v));
    } else {
      out.getCell(c + 1).value = v;
    }
  }
  const opts = { 1: { center: true }, 2: { center: true }, 3: { wrap: false }, 4: { center: true }, 5: { money: true }, 6: { wrap: true } };
  for (let c = 1; c <= 6; c++) styleDataCell(out.getCell(c), r, opts[c] || {});
  raw.getRow(r).height = 20;
});
raw.views = [{ state: "frozen", ySplit: 4 }];

// =====================================================================
// Clean Ledger / Expected Ledger
// =====================================================================
const LEDGER_HEADERS = ["Invoice ID", "Invoice Date", "Client", "Status", "Amount", "Flag", "Source Row"];
function buildLedgerSheet(name, tabColor, subtitle) {
  const ws = wb.addWorksheet(name, { properties: { tabColor: { argb: tabColor } } });
  ws.columns = [{ width: 14 }, { width: 14 }, { width: 26 }, { width: 12 }, { width: 13 }, { width: 12 }, { width: 12 }];
  styleTitle(ws, name === "Clean Ledger" ? "Clean Ledger — macro output" : "Expected Ledger — reference copy for RunSelfTests (do not edit)", subtitle, 7);
  const headerRow = 4;
  LEDGER_HEADERS.forEach((h, i) => ws.getCell(headerRow, i + 1).value = h);
  styleHeaderRow(ws, headerRow, LEDGER_HEADERS.length);
  ledger.forEach((row, idx) => {
    const r = headerRow + 1 + idx;
    const out = ws.getRow(r);
    out.getCell(1).value = row.id;
    out.getCell(2).value = row.date;
    out.getCell(3).value = row.client;
    out.getCell(4).value = row.status;
    out.getCell(5).value = row.amount;
    out.getCell(6).value = row.flag;
    out.getCell(7).value = row.sourceRow;
    const opts = { 1: { center: true }, 2: { date: true, center: true }, 3: { wrap: false }, 4: { center: true }, 5: { money: true }, 6: { center: true }, 7: { center: true, int: true } };
    for (let c = 1; c <= 7; c++) styleDataCell(out.getCell(c), r, opts[c] || {});
    if (row.flag === "Duplicate") {
      out.getCell(6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.amber } };
      out.getCell(6).font = { name: FONT, size: 10.5, bold: true, color: { argb: C.amberText } };
    }
    ws.getRow(r).height = 20;
  });
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return ws;
}
buildLedgerSheet("Clean Ledger", C.teal, "Macro output — sorted by invoice date, then invoice ID. Flag = Duplicate rows are kept for review but excluded from the Summary. Pre-filled with the sample result; CleanInvoiceExport rebuilds it.");
buildLedgerSheet("Expected Ledger", "FF64748B", "Untouched reference copy of the expected Clean Ledger. RunSelfTests compares Clean Ledger with this sheet.");

// =====================================================================
// Summary / Expected Summary
// =====================================================================
const SUMMARY_HEADERS = ["Month", "Invoices", "Total Invoiced", "Total Paid", "Total Unpaid", "Total Overdue", "Outstanding"];
const KPI_LABELS = [
  ["Raw rows read", summary.kpis.rawRowsRead, "int"],
  ["Blank rows skipped", summary.kpis.blankSkipped, "int"],
  ["Incomplete rows skipped", summary.kpis.incompleteSkipped, "int"],
  ["Clean rows written", summary.kpis.cleanRowsWritten, "int"],
  ["Duplicates flagged", summary.kpis.duplicatesFlagged, "int"],
  ["Months covered", summary.kpis.monthsCovered, "int"],
  ["Total invoiced", summary.kpis.totalInvoiced, "money"],
  ["Total paid", summary.kpis.totalPaid, "money"],
  ["Total outstanding", summary.kpis.totalOutstanding, "money"],
];
function buildSummarySheet(name, tabColor, subtitle) {
  const ws = wb.addWorksheet(name, { properties: { tabColor: { argb: tabColor } } });
  ws.columns = [{ width: 26 }, { width: 12 }, { width: 15 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }];
  styleTitle(ws, name === "Summary" ? "Invoice Summary — macro output" : "Expected Summary — reference copy for RunSelfTests (do not edit)", subtitle, 7);
  const headerRow = 4;
  SUMMARY_HEADERS.forEach((h, i) => ws.getCell(headerRow, i + 1).value = h);
  styleHeaderRow(ws, headerRow, SUMMARY_HEADERS.length);
  summary.rows.forEach((m, idx) => {
    const r = headerRow + 1 + idx;
    const out = ws.getRow(r);
    out.getCell(1).value = m.month;
    out.getCell(2).value = m.invoices;
    out.getCell(3).value = m.invoiced;
    out.getCell(4).value = m.paid;
    out.getCell(5).value = m.unpaid;
    out.getCell(6).value = m.overdue;
    out.getCell(7).value = m.outstanding;
    const opts = { 1: { center: true }, 2: { center: true, int: true }, 3: { money: true }, 4: { money: true }, 5: { money: true }, 6: { money: true }, 7: { money: true } };
    for (let c = 1; c <= 7; c++) styleDataCell(out.getCell(c), r, opts[c] || {});
    ws.getRow(r).height = 20;
  });
  const totalRow = headerRow + 1 + summary.rows.length;
  const t = summary.total;
  const tOut = ws.getRow(totalRow);
  tOut.getCell(1).value = t.month;
  tOut.getCell(2).value = t.invoices;
  tOut.getCell(3).value = t.invoiced;
  tOut.getCell(4).value = t.paid;
  tOut.getCell(5).value = t.unpaid;
  tOut.getCell(6).value = t.overdue;
  tOut.getCell(7).value = t.outstanding;
  for (let c = 1; c <= 7; c++) {
    const cell = tOut.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deep } };
    cell.border = box;
    cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.white } };
    cell.alignment = { vertical: "middle", horizontal: c === 1 || c === 2 ? "center" : "left" };
  }
  tOut.getCell(2).numFmt = "0";
  for (const c of [3, 4, 5, 6, 7]) tOut.getCell(c).numFmt = moneyFmt;
  ws.getRow(totalRow).height = 22;

  const kpiStart = totalRow + 2;
  sectionHeader(ws, kpiStart, "Run summary", 7);
  KPI_LABELS.forEach(([label, value, fmt], i) => {
    const r = kpiStart + 1 + i;
    const a = ws.getCell(r, 1);
    a.value = label;
    a.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.ink } };
    a.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.paper } };
    a.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    a.border = box;
    const b = ws.getCell(r, 2);
    b.value = value;
    b.font = { name: FONT, size: 10.5, bold: true, color: { argb: C.deep } };
    b.alignment = { vertical: "middle", horizontal: "center" };
    b.border = box;
    if (fmt === "money") b.numFmt = moneyFmt;
    if (fmt === "int") b.numFmt = "0";
    ws.getRow(r).height = 20;
  });
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return ws;
}
buildSummarySheet("Summary", "FF0E7490", "Monthly totals exclude Flag = Duplicate rows. Outstanding = Total Unpaid + Total Overdue. Pre-filled with the sample result; CleanInvoiceExport rebuilds it.");
buildSummarySheet("Expected Summary", "FF64748B", "Untouched reference copy of the expected Summary. RunSelfTests compares Summary with this sheet.");

// =====================================================================
// Before vs After cases
// =====================================================================
const bva = wb.addWorksheet("Before vs After", { properties: { tabColor: { argb: "FFF59E0B" } } });
bva.columns = [{ width: 5 }, { width: 24 }, { width: 30 }, { width: 38 }, { width: 38 }, { width: 34 }];
styleTitle(bva, "Before vs After — what the rebuild fixed", "Fictional sample cases. Each row shows a raw input from Raw Export, what the old macro did, what the rebuilt macro does, and the rule behind it.", 6);
const bvaHeaderRow = 4;
["#", "Case", "Raw input", "Before (old macro)", "After (rebuilt macro)", "Rule"].forEach((h, i) => bva.getCell(bvaHeaderRow, i + 1).value = h);
styleHeaderRow(bva, bvaHeaderRow, 6);
const CASES = [
  [1, "Leading and trailing spaces in client", "\"  Alder & Co. \" (row 5)", "Copied as typed; the same client appeared under several spellings in reports.", "\"Alder & Co.\"", "Trim, collapse internal spaces and title-case the client name."],
  [2, "Mixed case and extra spaces in client", "\"cedar   lane cafe\" (row 8)", "Left lower-case with triple space; grouped as a separate client.", "\"Cedar Lane Cafe\"", "Collapse whitespace, then title-case each word."],
  [3, "Status casing and spaces", "\"PAID \" (row 6), \"  paid\" (row 9), \"unpaid \" (row 10)", "Left as typed; Paid/Unpaid totals missed rows with stray spaces or casing.", "\"Paid\" / \"Unpaid\" / \"Overdue\"; unknown values become \"Review\"", "Trim, lower-case, map to Paid, Unpaid or Overdue."],
  [4, "Date stored as mm/dd/yyyy text", "\"11/18/2026\" (row 14)", "Skipped as invalid or written as text that broke the month grouping.", "2026-11-18 (real Excel date)", "Accept real dates, yyyy-mm-dd text and mm/dd/yyyy text; write a real date."],
  [5, "Blank row in the middle of the export", "Empty row 7 (also rows 16 and 25)", "Wrote a blank ledger row and could stop early when it hit an empty cell.", "Skipped; counted in \"Blank rows skipped\" (3).", "Skip rows where every cell is blank; keep reading to the last used row."],
  [6, "Duplicate invoice export row", "INV-1007 appears twice (rows 12 and 13)", "Both rows counted; total invoiced overstated by $675.00.", "Second row kept in Clean Ledger with Flag = Duplicate; excluded from Summary.", "Flag repeat normalized Invoice IDs; keep the first row in raw order."],
  [7, "Incomplete row (missing invoice ID)", "\"\" | 2026-12-30 | No ID Client | Paid | 500 (row 29)", "Wrote a ledger row with a blank ID and a $500 amount.", "Skipped; counted in \"Incomplete rows skipped\" (2 with row 30).", "Skip rows missing Invoice ID, a parseable Invoice Date or Client."],
  [8, "Credit note / refund (negative amount)", "INV-1005 amount -120 (row 10)", "Treated the negative as text or dropped it from totals.", "-120.00 kept in Clean Ledger and included in the November totals.", "Round amounts to 2 decimals; keep negative amounts as credits."],
  [9, "Monthly summary totals", "All raw rows", "Included blanks and duplicates; Paid/Unpaid split was wrong.", "3 months, 20 unique invoices: $16,282.25 invoiced, $8,756.25 paid, $7,526.00 outstanding.", "Summarize non-duplicate ledger rows by month; Outstanding = Unpaid + Overdue."],
  [10, "Speed on larger exports", "Whole sheet, cell by cell", "Select/Activate and cell-by-cell reads made large exports slow.", "Array read/write with ScreenUpdating off and no Select/Activate.", "Read the range into a Variant array, process in memory, write once."],
];
CASES.forEach((c, i) => {
  const r = bvaHeaderRow + 1 + i;
  const out = bva.getRow(r);
  c.forEach((v, j) => out.getCell(j + 1).value = v);
  const opts = { 1: { center: true }, 2: { wrap: true }, 3: { wrap: true }, 4: { wrap: true }, 5: { wrap: true }, 6: { wrap: true } };
  for (let j = 1; j <= 6; j++) styleDataCell(out.getCell(j), r, opts[j] || {});
  out.getCell(2).font = { name: FONT, size: 10.5, bold: true, color: { argb: C.deep } };
  bva.getRow(r).height = 42;
});
bva.views = [{ state: "frozen", ySplit: 4 }];

// =====================================================================
// Test Results (RunSelfTests writes here)
// =====================================================================
const tr = wb.addWorksheet("Test Results", { properties: { tabColor: { argb: C.teal } } });
tr.columns = [{ width: 42 }, { width: 22 }, { width: 22 }, { width: 12 }];
styleTitle(tr, "Test Results — written by RunSelfTests", "Run the RunSelfTests macro in desktop Excel to populate this sheet. It calls CleanInvoiceExport, compares Clean Ledger with Expected Ledger and Summary with Expected Summary, and writes one PASS/FAIL line per check.", 4);
const trHeaderRow = 4;
["Check", "Expected", "Actual", "Result"].forEach((h, i) => tr.getCell(trHeaderRow, i + 1).value = h);
styleHeaderRow(tr, trHeaderRow, 4);
const plannedChecks = [
  "Clean Ledger row count",
  "Clean Ledger cell values match Expected Ledger",
  "Clean Ledger dates match Expected Ledger",
  "Summary row count and totals match Expected Summary",
  "Summary Run summary KPIs match Expected Summary",
  "Raw Export unchanged",
];
plannedChecks.forEach((name, i) => {
  const r = trHeaderRow + 1 + i;
  tr.getCell(r, 1).value = name;
  tr.getCell(r, 4).value = "pending";
  for (let c = 1; c <= 4; c++) styleDataCell(tr.getCell(r, c), r, { wrap: true });
  tr.getRow(r).height = 22;
});

for (const ws of [readme, raw, wb.getWorksheet("Clean Ledger"), wb.getWorksheet("Expected Ledger"), wb.getWorksheet("Summary"), wb.getWorksheet("Expected Summary"), bva, tr]) {
  ws.pageSetup = { paperSize: 1, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
}

const outFile = resolve(here, "invoice-cleaner-test-workbook.xlsx");
await wb.xlsx.writeFile(outFile);
console.log(`Wrote ${outFile}`);
console.log(`Ledger rows: ${ledger.length} | blank skipped: ${blankSkipped} | incomplete skipped: ${incompleteSkipped} | duplicates: ${summary.duplicates}`);
console.log(`Summary total: invoices=${summary.total.invoices} invoiced=${summary.total.invoiced} paid=${summary.total.paid} unpaid=${summary.total.unpaid} overdue=${summary.total.overdue} outstanding=${summary.total.outstanding}`);
