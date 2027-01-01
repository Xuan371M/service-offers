// Independent reference check for the Invoice Export Cleaner sample.
//
// It re-implements the cleaning rules documented in requirements-and-io-spec.md
// and implemented in invoice-export-cleaner.bas, applies them to the Raw Export
// sheet of invoice-cleaner-test-workbook.xlsx, and verifies that:
//   - Clean Ledger and Expected Ledger both equal the reference output
//   - Summary and Expected Summary both equal the reference summary and KPIs
//   - Raw Export still holds the intended messy sample rows
//   - Before vs After documents 10 worked cases
//   - invoice-export-cleaner.bas has balanced VBA blocks and the expected entry points
//
// Usage:
//   npm install exceljs        # or set EXCELJS_PATH to a node_modules folder containing exceljs
//   node reference-check.mjs

import fs from "node:fs";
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

let passed = 0, failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS | ${name}${detail ? " | " + detail : ""}`); }
  else { failed++; console.log(`FAIL | ${name}${detail ? " | " + detail : ""}`); }
};
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const close = (a, b, eps = 0.005) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= eps;
const cellValue = (cell) => {
  const v = cell.value;
  if (v && typeof v === "object" && "formula" in v) return cell.result;
  if (v instanceof Date) return v;
  return v;
};
const cellDate = (cell) => {
  const v = cell.value;
  if (v instanceof Date) return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, "0")}-${String(v.getUTCDate()).padStart(2, "0")}`;
  return null;
};

const WORKBOOK = resolve(here, "invoice-cleaner-test-workbook.xlsx");
const VBA = resolve(here, "invoice-export-cleaner.bas");
check("test workbook exists", fs.existsSync(WORKBOOK), `${fs.statSync(WORKBOOK).size} bytes`);
check("VBA module exists", fs.existsSync(VBA), `${fs.statSync(VBA).size} bytes`);

const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(WORKBOOK);
const expectedSheets = ["Read Me", "Raw Export", "Clean Ledger", "Expected Ledger", "Summary", "Expected Summary", "Before vs After", "Test Results"];
const names = wb.worksheets.map((w) => w.name);
check("workbook sheets match the sample design", JSON.stringify(names) === JSON.stringify(expectedSheets), names.join(", "));

const wsRaw = wb.getWorksheet("Raw Export");
const wsClean = wb.getWorksheet("Clean Ledger");
const wsExpLedger = wb.getWorksheet("Expected Ledger");
const wsSummary = wb.getWorksheet("Summary");
const wsExpSummary = wb.getWorksheet("Expected Summary");
const wsBva = wb.getWorksheet("Before vs After");
const wsTests = wb.getWorksheet("Test Results");

// ---- Reference rules (mirrors invoice-export-cleaner.bas) -------------------
const isBlank = (v) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");
const normalizeId = (v) => String(v ?? "").trim().toUpperCase();
const normalizeClient = (v) => String(v ?? "").trim().replace(/\s+/g, " ").split(" ").map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w)).join(" ");
const normalizeStatus = (v) => {
  const s = String(v ?? "").trim().toLowerCase();
  return s === "paid" ? "Paid" : s === "unpaid" ? "Unpaid" : s === "overdue" ? "Overdue" : "Review";
};
const toYmd = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
const parseDate = (v) => {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return new Date(Date.UTC(Number(m[3]), Number(m[1]) - 1, Number(m[2])));
  return null;
};

const RAW_HEADER_ROW = 4, RAW_FIRST_ROW = 5, RAW_COLS = 6;
let lastRaw = RAW_HEADER_ROW;
for (let r = RAW_FIRST_ROW; r <= 200; r++) {
  let any = false;
  for (let c = 1; c <= RAW_COLS; c++) if (!isBlank(cellValue(wsRaw.getCell(r, c)))) { any = true; break; }
  if (any) lastRaw = r;
}
const rawRowsRead = lastRaw - RAW_FIRST_ROW + 1;
check("Raw Export holds 26 raw rows", rawRowsRead === 26, `${rawRowsRead} rows (rows ${RAW_FIRST_ROW}-${lastRaw})`);
check("Raw Export keeps messy sample values (spaces, text dates, duplicate, blank rows)",
  wsRaw.getCell(5, 3).value === "  Alder & Co. " &&
  wsRaw.getCell(14, 2).value === "11/18/2026" &&
  wsRaw.getCell(23, 2).value === "12/18/2026" &&
  wsRaw.getCell(12, 1).value === "INV-1007" && wsRaw.getCell(13, 1).value === "INV-1007" &&
  isBlank(wsRaw.getCell(7, 1).value) && isBlank(wsRaw.getCell(16, 1).value) &&
  String(wsRaw.getCell(25, 1).value ?? "").trim() === "" &&
  isBlank(wsRaw.getCell(29, 1).value) && isBlank(wsRaw.getCell(30, 2).value),
  "row 5 client has spaces, row 14/23 dates are text, rows 12-13 duplicate, rows 7/16/25 blank, rows 29/30 incomplete");

const seen = new Set();
const ledger = [];
let blankSkipped = 0, incompleteSkipped = 0;
for (let r = RAW_FIRST_ROW; r <= lastRaw; r++) {
  const row = [];
  for (let c = 1; c <= RAW_COLS; c++) row.push(cellValue(wsRaw.getCell(r, c)));
  if (row.every((v) => isBlank(v))) { blankSkipped++; continue; }
  const id = normalizeId(row[0]);
  const date = parseDate(row[1]);
  const client = normalizeClient(row[2]);
  if (!id || !date || !client) { incompleteSkipped++; continue; }
  const status = normalizeStatus(row[3]);
  const amount = typeof row[4] === "number" && Number.isFinite(row[4]) ? round2(row[4]) : 0;
  let flag = "OK";
  if (seen.has(id)) flag = "Duplicate"; else seen.add(id);
  ledger.push({ id, date, client, status, amount, flag, sourceRow: r });
}
ledger.sort((a, b) => a.date.getTime() - b.date.getTime() || a.id.localeCompare(b.id) || a.sourceRow - b.sourceRow);
const summaryRows = [];
const months = new Map();
for (const row of ledger) {
  if (row.flag === "Duplicate") continue;
  const key = `${row.date.getUTCFullYear()}-${String(row.date.getUTCMonth() + 1).padStart(2, "0")}`;
  if (!months.has(key)) months.set(key, { month: key, invoices: 0, invoiced: 0, paid: 0, unpaid: 0, overdue: 0 });
  const m = months.get(key);
  m.invoices++; m.invoiced += row.amount;
  if (row.status === "Paid") m.paid += row.amount;
  else if (row.status === "Unpaid") m.unpaid += row.amount;
  else if (row.status === "Overdue") m.overdue += row.amount;
}
for (const m of [...months.values()].sort((a, b) => a.month.localeCompare(b.month))) {
  summaryRows.push({ month: m.month, invoices: m.invoices, invoiced: round2(m.invoiced), paid: round2(m.paid), unpaid: round2(m.unpaid), overdue: round2(m.overdue), outstanding: round2(m.unpaid + m.overdue) });
}
const total = summaryRows.reduce((t, m) => ({ month: "Total", invoices: t.invoices + m.invoices, invoiced: round2(t.invoiced + m.invoiced), paid: round2(t.paid + m.paid), unpaid: round2(t.unpaid + m.unpaid), overdue: round2(t.overdue + m.overdue), outstanding: round2(t.outstanding + m.outstanding) }), { month: "Total", invoices: 0, invoiced: 0, paid: 0, unpaid: 0, overdue: 0, outstanding: 0 });
const kpis = { rawRowsRead, blankSkipped, incompleteSkipped, cleanRowsWritten: ledger.length, duplicatesFlagged: ledger.filter((r) => r.flag === "Duplicate").length, monthsCovered: summaryRows.length, totalInvoiced: total.invoiced, totalPaid: total.paid, totalOutstanding: total.outstanding };

check("reference rules produce 21 clean rows (20 unique + 1 duplicate)", ledger.length === 21 && kpis.duplicatesFlagged === 1 && blankSkipped === 3 && incompleteSkipped === 2, `rows=${ledger.length} blank=${blankSkipped} incomplete=${incompleteSkipped} dup=${kpis.duplicatesFlagged}`);
check("reference summary totals are hand-checked values", total.invoices === 20 && total.invoiced === 16282.25 && total.paid === 8756.25 && total.unpaid === 1985.75 && total.overdue === 5540.25 && total.outstanding === 7526, `invoices=${total.invoices} invoiced=${total.invoiced} paid=${total.paid} unpaid=${total.unpaid} overdue=${total.overdue} outstanding=${total.outstanding}`);

// ---- Compare ledger sheets --------------------------------------------------
function compareLedgerSheet(ws, label) {
  let ok = true;
  const headers = ["Invoice ID", "Invoice Date", "Client", "Status", "Amount", "Flag", "Source Row"];
  for (let c = 0; c < 7; c++) if (ws.getCell(4, c + 1).value !== headers[c]) ok = false;
  ledger.forEach((row, idx) => {
    const r = 5 + idx;
    const got = {
      id: cellValue(ws.getCell(r, 1)), date: cellDate(ws.getCell(r, 2)), client: cellValue(ws.getCell(r, 3)),
      status: cellValue(ws.getCell(r, 4)), amount: cellValue(ws.getCell(r, 5)), flag: cellValue(ws.getCell(r, 6)), sourceRow: cellValue(ws.getCell(r, 7)),
    };
    if (got.id !== row.id || got.date !== toYmd(row.date) || got.client !== row.client || got.status !== row.status || !close(got.amount, row.amount) || got.flag !== row.flag || got.sourceRow !== row.sourceRow) {
      ok = false;
      console.log(`  mismatch ${label} row ${r}:`, JSON.stringify(got), "expected", row.id, toYmd(row.date), row.client, row.status, row.amount, row.flag, row.sourceRow);
    }
  });
  if (!isBlank(cellValue(ws.getCell(5 + ledger.length, 1)))) ok = false;
  return ok;
}
check("Expected Ledger matches the reference rules", compareLedgerSheet(wsExpLedger, "Expected Ledger"));
check("Clean Ledger (shipped sample output) matches the reference rules", compareLedgerSheet(wsClean, "Clean Ledger"));

// ---- Compare summary sheets -------------------------------------------------
const KPI_LABELS = [["Raw rows read", "rawRowsRead", "int"], ["Blank rows skipped", "blankSkipped", "int"], ["Incomplete rows skipped", "incompleteSkipped", "int"], ["Clean rows written", "cleanRowsWritten", "int"], ["Duplicates flagged", "duplicatesFlagged", "int"], ["Months covered", "monthsCovered", "int"], ["Total invoiced", "totalInvoiced", "money"], ["Total paid", "totalPaid", "money"], ["Total outstanding", "totalOutstanding", "money"]];
function compareSummarySheet(ws, label) {
  let ok = true;
  const headers = ["Month", "Invoices", "Total Invoiced", "Total Paid", "Total Unpaid", "Total Overdue", "Outstanding"];
  for (let c = 0; c < 7; c++) if (ws.getCell(4, c + 1).value !== headers[c]) ok = false;
  summaryRows.forEach((m, idx) => {
    const r = 5 + idx;
    if (cellValue(ws.getCell(r, 1)) !== m.month || cellValue(ws.getCell(r, 2)) !== m.invoices || !close(cellValue(ws.getCell(r, 3)), m.invoiced) || !close(cellValue(ws.getCell(r, 4)), m.paid) || !close(cellValue(ws.getCell(r, 5)), m.unpaid) || !close(cellValue(ws.getCell(r, 6)), m.overdue) || !close(cellValue(ws.getCell(r, 7)), m.outstanding)) {
      ok = false; console.log(`  mismatch ${label} month row ${r}`);
    }
  });
  const tr = 5 + summaryRows.length;
  if (cellValue(ws.getCell(tr, 1)) !== "Total" || cellValue(ws.getCell(tr, 2)) !== total.invoices || !close(cellValue(ws.getCell(tr, 3)), total.invoiced) || !close(cellValue(ws.getCell(tr, 7)), total.outstanding)) ok = false;
  const kpiStart = tr + 2;
  if (cellValue(ws.getCell(kpiStart, 1)) !== "Run summary") ok = false;
  KPI_LABELS.forEach(([lbl, key], i) => {
    const r = kpiStart + 1 + i;
    if (cellValue(ws.getCell(r, 1)) !== lbl || !close(cellValue(ws.getCell(r, 2)), kpis[key])) { ok = false; console.log(`  mismatch ${label} KPI ${lbl}:`, cellValue(ws.getCell(r, 2)), "expected", kpis[key]); }
  });
  return ok;
}
check("Expected Summary matches the reference rules (table + KPIs)", compareSummarySheet(wsExpSummary, "Expected Summary"));
check("Summary (shipped sample output) matches the reference rules (table + KPIs)", compareSummarySheet(wsSummary, "Summary"));

// ---- Before vs After and Test Results --------------------------------------
let bvaCount = 0;
for (let r = 5; r <= 30; r++) if (wsBva.getCell(r, 1).value !== null && wsBva.getCell(r, 1).value !== undefined) bvaCount++;
check("Before vs After documents 10 worked cases", bvaCount === 10, `${bvaCount} cases`);
const bvaText = [];
wsBva.eachRow((row) => row.eachCell((cell) => { if (typeof cell.value === "string") bvaText.push(cell.value); }));
const bvaJoined = bvaText.join(" ");
check("Before vs After references the key fixed outcomes",
  bvaJoined.includes("Cedar Lane Cafe") && bvaJoined.includes("2026-11-18") && bvaJoined.includes("$16,282.25") && bvaJoined.includes("$8,756.25") && bvaJoined.includes("$7,526.00") && bvaJoined.includes("Duplicate"));
let testChecks = 0;
for (let r = 5; r <= 15; r++) if (wsTests.getCell(r, 1).value) testChecks++;
check("Test Results template lists the 6 planned self-test checks", testChecks === 6, `${testChecks} checks`);

// ---- No placeholder tokens --------------------------------------------------
const badHits = [];
for (const ws of wb.worksheets) ws.eachRow((row) => row.eachCell((cell) => {
  const s = typeof cell.value === "string" ? cell.value : "";
  if (/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|\{\{/i.test(s)) badHits.push(`${ws.name}!${cell.address}`);
}));
check("no lorem/TODO/TBD/FIXME/placeholder cells in the workbook", badHits.length === 0, badHits.join(", "));

// ---- VBA static checks ------------------------------------------------------
const vba = fs.readFileSync(VBA, "utf8");
check("VBA has Option Explicit", /^Option Explicit\s*$/m.test(vba));
check("VBA exposes CleanInvoiceExport and RunSelfTests", /Public Sub CleanInvoiceExport\(\)/.test(vba) && /Public Sub RunSelfTests\(\)/.test(vba));
const count = (re) => (vba.match(re) || []).length;
check("VBA Sub/End Sub balanced", count(/^\s*(Public |Private )?Sub\s+\w+/gm) === count(/^\s*End Sub\s*$/gm), `${count(/^\s*(Public |Private )?Sub\s+\w+/gm)} Subs, ${count(/^\s*End Sub\s*$/gm)} End Subs`);
check("VBA Function/End Function balanced", count(/^\s*(Public |Private )?Function\s+\w+/gm) === count(/^\s*End Function\s*$/gm), `${count(/^\s*(Public |Private )?Function\s+\w+/gm)} Functions, ${count(/^\s*End Function\s*$/gm)} End Functions`);
const vbaLogical = vba.replace(/ _\r?\n\s*/g, " ");
const logicalLines = vbaLogical.split("\n");
const ifOpen = logicalLines.filter((l) => /^\s*If\b.*\bThen\s*$/.test(l)).length;
const ifClose = logicalLines.filter((l) => /^\s*End If\s*$/.test(l)).length;
check("VBA block If/End If balanced", ifOpen === ifClose, `${ifOpen} block If, ${ifClose} End If`);
check("VBA For/Next balanced", count(/^\s*For\s+\w+\s*=/gm) === count(/^\s*Next\b/gm), `${count(/^\s*For\s+\w+\s*=/gm)} For, ${count(/^\s*Next\b/gm)} Next`);
check("VBA With/End With balanced", count(/^\s*With\s+/gm) === count(/^\s*End With\s*$/gm), `${count(/^\s*With\s+/gm)} With, ${count(/^\s*End With\s*$/gm)} End With`);
check("VBA Select Case/End Select balanced", count(/^\s*Select Case\s+/gm) === count(/^\s*End Select\s*$/gm), `${count(/^\s*Select Case\s+/gm)} Select, ${count(/^\s*End Select\s*$/gm)} End Select`);
check("VBA Do/Loop balanced", count(/^\s*Do\b/gm) === count(/^\s*Loop\s*$/gm), `${count(/^\s*Do\b/gm)} Do, ${count(/^\s*Loop\s*$/gm)} Loop`);
check("VBA avoids Select, Shell, network and file access", !/\.Select\b/.test(vba) && !/\bShell\s*\(/.test(vba) && !/CreateObject\(\s*"WScript/i.test(vba) && !/https?:\/\//i.test(vba) && !/Open\s+.*\s+For\s+(Input|Output|Append)/i.test(vba));
check("VBA comments explain the rules and entry points", (vba.match(/^\s*'/gm) || []).length >= 40, `${(vba.match(/^\s*'/gm) || []).length} comment lines`);

console.log(`SUMMARY ${passed}/${passed + failed} checks passed`);
process.exit(failed ? 1 : 0);
