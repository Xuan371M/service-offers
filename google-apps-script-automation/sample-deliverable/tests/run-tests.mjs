#!/usr/bin/env node
// Local test harness for the Inquiry Router sample deliverable.
//
// Google Apps Script runs inside Google's cloud, which requires the client's
// Google account (an account rail). To prove the script logic works without
// touching any account, this harness runs the real Config.gs and Code.gs files
// in a Node vm with faithful mocks of the Apps Script services the workflow uses:
// SpreadsheetApp, MailApp, LockService, ScriptApp, Utilities, Logger,
// PropertiesService and the menu UI.
//
// Run: node tests/run-tests.mjs

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(here, "../src");
const configSource = fs.readFileSync(path.join(srcDir, "Config.gs"), "utf8");
const codeSource = fs.readFileSync(path.join(srcDir, "Code.gs"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(srcDir, "appsscript.json"), "utf8"));

class MockRange {
  constructor(sheet, row, col, numRows, numCols) {
    this.sheet = sheet;
    this.row = row;
    this.col = col;
    this.numRows = numRows;
    this.numCols = numCols;
  }
  getValues() {
    const out = [];
    for (let r = 0; r < this.numRows; r++) {
      const dataRow = this.sheet._data[this.row - 1 + r] || [];
      const line = [];
      for (let c = 0; c < this.numCols; c++) {
        const v = dataRow[this.col - 1 + c];
        line.push(v === undefined || v === null ? "" : v);
      }
      out.push(line);
    }
    return out;
  }
  setValues(values) {
    if (values.length !== this.numRows) throw new Error(`setValues row mismatch: expected ${this.numRows}, got ${values.length}`);
    for (let r = 0; r < this.numRows; r++) {
      if (values[r].length !== this.numCols) throw new Error(`setValues column mismatch: expected ${this.numCols}, got ${values[r].length}`);
      const targetRow = this.row - 1 + r;
      while (this.sheet._data.length <= targetRow) this.sheet._data.push([]);
      for (let c = 0; c < this.numCols; c++) {
        this.sheet._data[targetRow][this.col - 1 + c] = values[r][c];
      }
    }
    return this;
  }
  setValue(value) { return this.setValues([[value]]); }
  setFontWeight() { return this; }
  setBackground() { return this; }
  setFontColor() { return this; }
  setNumberFormat() { return this; }
  setDataValidation(rule) { this.sheet.validations.push({ range: { row: this.row, col: this.col, numRows: this.numRows }, rule }); return this; }
}

class MockSheet {
  constructor(name) {
    this.name = name;
    this._data = [];
    this.validations = [];
    this.frozen = 0;
    this.widths = {};
  }
  getName() { return this.name; }
  getLastRow() {
    let last = 0;
    for (let r = 0; r < this._data.length; r++) {
      const row = this._data[r] || [];
      const hasContent = row.some((v) => v !== "" && v !== null && v !== undefined);
      if (hasContent) last = r + 1;
    }
    return last;
  }
  getLastColumn() {
    let last = 0;
    for (const row of this._data) {
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const v = row[c];
        if (v !== "" && v !== null && v !== undefined && c + 1 > last) last = c + 1;
      }
    }
    return last;
  }
  getRange(row, col, numRows = 1, numCols = 1) {
    return new MockRange(this, row, col, numRows, numCols);
  }
  getDataRange() {
    return new MockRange(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn()));
  }
  appendRow(values) {
    const targetRow = this.getLastRow();
    while (this._data.length < targetRow) this._data.push([]);
    this._data[targetRow] = values.slice();
  }
  setFrozenRows(n) { this.frozen = n; }
  setColumnWidth(col, width) { this.widths[col] = width; }
}

class MockSpreadsheet {
  constructor(name) { this.name = name; this.sheets = []; }
  getSheetByName(name) { return this.sheets.find((s) => s.name === name) || null; }
  insertSheet(name) { const s = new MockSheet(name); this.sheets.push(s); return s; }
  getSheets() { return this.sheets.slice(); }
  getUrl() { return "https://docs.google.com/spreadsheets/d/SAMPLE_SPREADSHEET_ID/edit"; }
  getTimezone() { return "America/Los_Angeles"; }
}

function formatDateMock(date, timezone, pattern) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date).reduce((acc, p) => { acc[p.type] = p.value; return acc; }, {});
  return String(pattern).replace(/yyyy|MM|dd|HH|mm|ss/g, (token) => parts[{
    yyyy: "year", MM: "month", dd: "day", HH: "hour", mm: "minute", ss: "second",
  }[token]]);
}

function createWorld() {
  const ss = new MockSpreadsheet("Inquiry Router sample");
  const mail = {
    sent: [],
    quota: 1500,
    failNext: 0,
    failRecipients: new Set(),
    sendEmail(options) {
      if (this.failNext > 0) { this.failNext--; throw new Error("Simulated MailApp failure"); }
      if (this.failRecipients.has(options.to)) throw new Error("Simulated failure for " + options.to);
      this.sent.push({ ...options });
    },
    getRemainingDailyQuota() { return this.quota; },
  };
  const triggers = [];
  const menu = { items: [], added: false };
  const state = { lockBusy: false, loggerLines: [], props: {} };
  const sandbox = {
    console,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      getUi: () => ({
        createMenu: (title) => {
          const builder = {
            addItem: (label, fn) => { menu.items.push({ label, fn }); return builder; },
            addToUi: () => { menu.added = true; menu.title = title; },
          };
          return builder;
        },
      }),
      newDataValidation: () => ({
        requireValueInList: (list, showDropdown) => ({
          build: () => ({ type: "list", list: list.slice(), showDropdown: Boolean(showDropdown) }),
        }),
      }),
    },
    MailApp: mail,
    LockService: {
      getScriptLock: () => ({
        tryLock: () => !state.lockBusy,
        waitLock: () => { if (state.lockBusy) throw new Error("lock busy"); },
        releaseLock: () => {},
      }),
    },
    ScriptApp: {
      newTrigger: (handler) => ({
        forSpreadsheet: () => ({
          onFormSubmit: () => ({ create: () => { triggers.push({ handler, type: "formSubmit" }); } }),
        }),
        timeBased: () => {
          const spec = {};
          const builder = {
            everyMinutes: (m) => { spec.everyMinutes = m; return builder; },
            atHour: (h) => { spec.atHour = h; return builder; },
            everyDays: (d) => { spec.everyDays = d; return builder; },
            inTimezone: (tz) => { spec.timezone = tz; return builder; },
            create: () => { triggers.push({ handler, type: "clock", ...spec }); },
          };
          return builder;
        },
      }),
      getProjectTriggers: () => triggers.map((t) => ({ getHandlerFunction: () => t.handler, _ref: t })),
      deleteTrigger: (t) => {
        const index = triggers.indexOf(t._ref);
        if (index >= 0) triggers.splice(index, 1);
      },
    },
    Utilities: { formatDate: formatDateMock },
    Logger: { log: (...args) => { state.loggerLines.push(args.join(" ")); } },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in state.props ? state.props[k] : null),
        setProperty: (k, v) => { state.props[k] = String(v); },
        deleteProperty: (k) => { delete state.props[k]; },
      }),
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(configSource, sandbox);
  vm.runInContext(codeSource, sandbox);
  return { ss, mail, triggers, menu, state, sandbox };
}

function submission(overrides = {}) {
  const fields = {
    Name: "Sample Customer",
    Email: "sample.customer@example.com",
    "Inquiry Type": "Custom Order",
    Subject: "Custom mug set for a birthday",
    Message: "Hi! I would like a set of four mugs in sage green for a birthday in March. What is the lead time?",
    ...overrides,
  };
  const namedValues = {};
  for (const [k, v] of Object.entries(fields)) namedValues[k] = [v];
  return { namedValues };
}

function sheetRows(ss, name) {
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(1, sheet.getLastColumn())).getValues();
}

function logEntries(ss) {
  return sheetRows(ss, "Log");
}

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS ${name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL ${name}: ${err.message}`);
  }
}

console.log("Inquiry Router — Apps Script local test harness");
console.log(`Loaded src/Config.gs (${configSource.length} bytes), src/Code.gs (${codeSource.length} bytes), appsscript.json (${Object.keys(manifest).length} keys)`);
console.log("");

test("manifest: V8 runtime with the three required OAuth scopes", () => {
  assert.equal(manifest.runtimeVersion, "V8");
  assert.ok(manifest.oauthScopes.includes("https://www.googleapis.com/auth/script.send_mail"));
  assert.ok(manifest.oauthScopes.includes("https://www.googleapis.com/auth/script.scriptapp"));
  assert.ok(manifest.oauthScopes.includes("https://www.googleapis.com/auth/spreadsheets.currentonly"));
});

test("setup(): creates all sheets, default config, routing and 3 triggers", () => {
  const w = createWorld();
  const result = w.sandbox.setup();
  assert.equal(result.ok, true);
  const names = w.ss.getSheets().map((s) => s.getName());
  for (const expected of ["Config", "Routing", "Inbox", "New Orders", "Wholesale", "Workshops", "Log", "Email Queue"]) {
    assert.ok(names.includes(expected), `missing sheet ${expected}`);
  }
  assert.equal(w.triggers.length, 3);
  assert.deepEqual(w.triggers.map((t) => t.handler).sort(), ["onFormSubmit", "processRetryQueue", "sendDailyDigest"]);
  assert.equal(w.triggers.find((t) => t.handler === "processRetryQueue").everyMinutes, 15);
  assert.equal(w.triggers.find((t) => t.handler === "sendDailyDigest").atHour, 8);
  assert.equal(w.triggers.find((t) => t.handler === "sendDailyDigest").everyDays, 1);
  assert.equal(sheetRows(w.ss, "Routing").length, 5);
  assert.equal(logEntries(w.ss).length, 1);
  assert.ok(w.ss.getSheetByName("New Orders").validations.length >= 1);
  // idempotent second run replaces triggers, does not duplicate config rows
  const before = sheetRows(w.ss, "Config").length;
  w.sandbox.setup();
  assert.equal(w.triggers.length, 3);
  assert.equal(sheetRows(w.ss, "Config").length, before);
});

test("onFormSubmit(): valid Custom Order routes to New Orders and sends both emails", () => {
  const w = createWorld();
  w.sandbox.setup();
  const r = w.sandbox.onFormSubmit(submission());
  assert.equal(r.ok, true);
  assert.equal(r.duplicate, false);
  assert.equal(r.tab, "New Orders");
  assert.equal(r.status, "New");
  assert.equal(r.ack, "Yes");
  assert.equal(r.notify, "Yes");
  assert.match(r.inquiryId, /^INQ-\d{8}-0001$/);
  const rows = sheetRows(w.ss, "New Orders");
  assert.equal(rows.length, 1);
  assert.equal(rows[0][1], r.inquiryId);
  assert.equal(rows[0][3], "sample.customer@example.com");
  assert.equal(rows[0][7], "New");
  assert.equal(rows[0][8], "orders@cedarandclay.example");
  assert.equal(rows[0][9], "Yes");
  assert.equal(w.mail.sent.length, 2);
  const ack = w.mail.sent.find((m) => m.to === "sample.customer@example.com");
  const notify = w.mail.sent.find((m) => m.to === "orders@cedarandclay.example");
  assert.ok(ack.subject.includes(r.inquiryId));
  assert.ok(ack.body.includes("two business days"));
  assert.ok(notify.subject.startsWith("[New inquiry] Custom Order"));
  assert.ok(notify.body.includes(r.inquiryId));
  const logs = logEntries(w.ss);
  assert.ok(logs.some((l) => l[1] === "INFO" && l[2] === "INQUIRY_ROUTED" && l[3] === r.inquiryId));
  console.log(`  id=${r.inquiryId} tab=${r.tab} ack=${r.ack} notify=${r.notify} emails=${w.mail.sent.length}`);
});

test("routing: each inquiry type goes to its tab, unknown type falls back to Inbox", () => {
  const w = createWorld();
  w.sandbox.setup();
  const wholesale = w.sandbox.onFormSubmit(submission({ "Inquiry Type": "Wholesale", Subject: "Wholesale catalog request" }));
  assert.equal(wholesale.tab, "Wholesale");
  const workshop = w.sandbox.onFormSubmit(submission({ "Inquiry Type": "Workshop", Subject: "Pottery class for two" }));
  assert.equal(workshop.tab, "Workshops");
  const other = w.sandbox.onFormSubmit(submission({ "Inquiry Type": "Something New", Subject: "Unlisted type question" }));
  assert.equal(other.tab, "Inbox");
  assert.equal(sheetRows(w.ss, "Wholesale").length, 1);
  assert.equal(sheetRows(w.ss, "Workshops").length, 1);
  assert.equal(sheetRows(w.ss, "Inbox").length, 1);
  assert.ok(w.mail.sent.some((m) => m.to === "wholesale@cedarandclay.example"));
  assert.ok(w.mail.sent.some((m) => m.to === "studio@cedarandclay.example"));
  assert.ok(w.mail.sent.some((m) => m.to === "hello@cedarandclay.example"));
});

test("duplicate protection: repeat email + subject inside the window is ignored", () => {
  const w = createWorld();
  w.sandbox.setup();
  const first = w.sandbox.onFormSubmit(submission());
  const sentAfterFirst = w.mail.sent.length;
  const second = w.sandbox.onFormSubmit(submission());
  assert.equal(second.duplicate, true);
  assert.equal(second.inquiryId, first.inquiryId);
  assert.equal(sheetRows(w.ss, "New Orders").length, 1);
  assert.equal(w.mail.sent.length, sentAfterFirst);
  assert.ok(logEntries(w.ss).some((l) => l[1] === "WARN" && l[2] === "DUPLICATE_IGNORED"));
});

test("invalid email: row saved as Needs Review, no acknowledgement, owner still notified", () => {
  const w = createWorld();
  w.sandbox.setup();
  const r = w.sandbox.onFormSubmit(submission({ Email: "not-an-email" }));
  assert.equal(r.status, "Needs Review");
  assert.equal(r.ack, "Skipped");
  assert.equal(r.notify, "Yes");
  const rows = sheetRows(w.ss, "New Orders");
  assert.equal(rows[0][7], "Needs Review");
  assert.ok(String(rows[0][10]).includes("invalid or missing email"));
  assert.equal(w.mail.sent.length, 1);
  assert.equal(w.mail.sent[0].to, "orders@cedarandclay.example");
  assert.ok(w.mail.sent[0].body.includes("Review notes"));
});

test("email failure: row is saved, failed email is queued, retry sends it", () => {
  const w = createWorld();
  w.sandbox.setup();
  w.mail.failRecipients.add("sample.customer@example.com");
  const r = w.sandbox.onFormSubmit(submission());
  assert.equal(r.ack, "Queued");
  assert.equal(r.notify, "Yes");
  const queue = sheetRows(w.ss, "Email Queue");
  assert.equal(queue.length, 1);
  assert.equal(queue[0][2], "ACK");
  assert.equal(queue[0][6], "Pending");
  assert.equal(Number(queue[0][7]), 1);
  assert.ok(String(queue[0][9]).includes("Simulated failure"));
  w.mail.failRecipients.delete("sample.customer@example.com");
  const retry = w.sandbox.processRetryQueue();
  assert.equal(retry.sent, 1);
  assert.equal(retry.pendingLeft, 0);
  const queueAfter = sheetRows(w.ss, "Email Queue");
  assert.equal(queueAfter[0][6], "Sent");
  assert.ok(w.mail.sent.some((m) => m.to === "sample.customer@example.com"));
  assert.ok(logEntries(w.ss).some((l) => l[2] === "RETRY_SENT"));
});

test("quota safety: low remaining quota queues emails instead of sending", () => {
  const w = createWorld();
  w.sandbox.setup();
  w.mail.quota = 10; // below minRemainingQuota (25)
  const r = w.sandbox.onFormSubmit(submission());
  assert.equal(r.ack, "Queued");
  assert.equal(r.notify, "Queued");
  assert.equal(w.mail.sent.length, 0);
  assert.equal(sheetRows(w.ss, "Email Queue").length, 2);
  const retry = w.sandbox.processRetryQueue();
  assert.equal(retry.sent, 0);
  assert.equal(retry.quotaStopped, true);
  assert.equal(retry.pendingLeft, 2);
  w.mail.quota = 1500;
  const retry2 = w.sandbox.processRetryQueue();
  assert.equal(retry2.sent, 2);
  assert.equal(retry2.pendingLeft, 0);
});

test("retry limits: repeated failures stop at maxAttempts and mark Failed", () => {
  const w = createWorld();
  w.sandbox.setup();
  w.mail.failRecipients.add("sample.customer@example.com");
  w.sandbox.onFormSubmit(submission());
  // set maxAttempts to 2 for a quick, explicit check
  const cfg = w.ss.getSheetByName("Config");
  const rows = sheetRows(w.ss, "Config");
  const idx = rows.findIndex((r) => r[0] === "maxAttempts");
  cfg.getRange(idx + 2, 2).setValue("2");
  const retry1 = w.sandbox.processRetryQueue(); // attempt 2 -> reaches maxAttempts -> Failed
  assert.equal(retry1.failed, 1);
  assert.equal(retry1.pendingLeft, 0);
  const q = sheetRows(w.ss, "Email Queue");
  assert.equal(q[0][6], "Failed");
  assert.equal(Number(q[0][7]), 2);
  assert.ok(logEntries(w.ss).some((l) => l[2] === "RETRY_FAILED" && l[4].includes("marked Failed")));
});

test("batch limit: 25 queued emails process 20 per run, then 5 on the next run", () => {
  const w = createWorld();
  w.sandbox.setup();
  const queueSheet = w.ss.getSheetByName("Email Queue");
  for (let i = 1; i <= 25; i++) {
    queueSheet.appendRow([new Date(), "INQ-TEST-" + i, "ACK", `person${i}@example.com`, "Subject " + i, "Body " + i, "Pending", 0, "", ""]);
  }
  const first = w.sandbox.processRetryQueue();
  assert.equal(first.processed, 20);
  assert.equal(first.sent, 20);
  assert.equal(first.pendingLeft, 5);
  assert.equal(w.mail.sent.length, 20);
  const second = w.sandbox.processRetryQueue();
  assert.equal(second.processed, 5);
  assert.equal(second.sent, 5);
  assert.equal(second.pendingLeft, 0);
  assert.equal(w.mail.sent.length, 25);
});

test("dry run: logs would-be emails without sending and marks Ack Sent as Dry run", () => {
  const w = createWorld();
  w.sandbox.setup();
  const cfg = w.ss.getSheetByName("Config");
  const rows = sheetRows(w.ss, "Config");
  const idx = rows.findIndex((r) => r[0] === "dryRun");
  cfg.getRange(idx + 2, 2).setValue("TRUE");
  const r = w.sandbox.onFormSubmit(submission());
  assert.equal(r.ack, "Dry run");
  assert.equal(r.notify, "Dry run");
  assert.equal(w.mail.sent.length, 0);
  const dest = sheetRows(w.ss, "New Orders");
  assert.equal(dest[0][9], "Dry run");
  assert.ok(logEntries(w.ss).some((l) => l[2] === "EMAIL_DRY_RUN"));
});

test("daily digest: sends open/stale counts and skips when nothing to report", () => {
  const w = createWorld();
  w.sandbox.setup();
  // empty spreadsheet: digest skipped
  const empty = w.sandbox.sendDailyDigest();
  assert.equal(empty.sent, false);
  assert.equal(empty.reason, "nothing to report");
  assert.equal(w.mail.sent.length, 0);
  // add two open inquiries and backdate one to be stale
  w.sandbox.onFormSubmit(submission({ Subject: "First open inquiry" }));
  w.sandbox.onFormSubmit(submission({ Subject: "Second open inquiry", "Inquiry Type": "Wholesale", Email: "second@example.com" }));
  const orders = w.ss.getSheetByName("New Orders");
  orders.getRange(2, 1).setValue(new Date(Date.now() - 72 * 3600 * 1000));
  w.mail.sent.length = 0;
  const digest = w.sandbox.sendDailyDigest();
  assert.equal(digest.sent, true);
  assert.equal(digest.open, 2);
  assert.equal(digest.stale, 1);
  assert.equal(w.mail.sent.length, 1);
  const msg = w.mail.sent[0];
  assert.equal(msg.to, "owner@cedarandclay.example");
  assert.ok(msg.subject.startsWith("Daily inquiry digest — "));
  assert.ok(msg.body.includes("Open inquiries: 2"));
  assert.ok(msg.body.includes("New Orders: New: 1"));
  assert.ok(msg.body.includes("Wholesale: New: 1"));
  assert.ok(msg.body.includes("needs follow-up") || msg.body.includes("Needs follow-up"));
  assert.ok(msg.body.includes("INQ-"));
  console.log(`  digest open=${digest.open} stale=${digest.stale} subject="${msg.subject}"`);
});

test("lock safety: busy script lock skips retry and digest cleanly", () => {
  const w = createWorld();
  w.sandbox.setup();
  w.state.lockBusy = true;
  const retry = w.sandbox.processRetryQueue();
  assert.equal(retry.skipped, "locked");
  const digest = w.sandbox.sendDailyDigest();
  assert.equal(digest.reason, "locked");
  const form = w.sandbox.onFormSubmit(submission());
  assert.equal(form.ok, false);
  assert.equal(form.reason, "locked");
  w.state.lockBusy = false;
  assert.ok(logEntries(w.ss).some((l) => l[2] === "FORM_SUBMIT" && l[1] === "ERROR"));
});

test("onOpen menu and runSampleTest sample submission", () => {
  const w = createWorld();
  w.sandbox.setup();
  w.sandbox.onOpen();
  assert.equal(w.menu.added, true);
  assert.equal(w.menu.title, "Inquiry Router");
  assert.equal(w.menu.items.length, 4);
  const sample = w.sandbox.runSampleTest();
  assert.equal(sample.ok, true);
  assert.equal(sample.tab, "Inbox");
  const rows = sheetRows(w.ss, "Inbox");
  assert.equal(rows[0][2], "Sample Test Submission");
  assert.ok(String(rows[0][5]).includes("SAMPLE TEST"));
});

console.log("");
console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
