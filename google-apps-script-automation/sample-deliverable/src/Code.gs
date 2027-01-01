/**
 * Inquiry Router — a single-workflow Google Apps Script automation (sample deliverable).
 *
 * Flow:
 *   1. A Google Form submission triggers onFormSubmit().
 *   2. The submission is validated, de-duplicated, routed to the right tab by the
 *      Routing table, given an inquiry ID, and written as one formatted row.
 *   3. The submitter receives an acknowledgement email and the routing owner receives
 *      a notification. Emails that fail or hit a low quota are queued in "Email Queue".
 *   4. processRetryQueue() runs every 15 minutes, retries pending emails in batches and
 *      respects MailApp quota limits.
 *   5. sendDailyDigest() runs once a day and emails open / stale inquiry counts.
 *
 * Every step writes to the "Log" tab in a single batched append per run.
 * All names, email addresses and IDs in this sample are fictional sample data.
 */

var LOG_BUFFER = [];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Inquiry Router")
    .addItem("Run setup / install triggers", "setup")
    .addItem("Process retry queue now", "processRetryQueue")
    .addItem("Send daily digest now", "sendDailyDigest")
    .addItem("Run sample test submission", "runSampleTest")
    .addToUi();
}

/**
 * Idempotent setup: creates or repairs every sheet, writes default config and routing,
 * adds status dropdowns and installs the three triggers.
 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  LOG_BUFFER = [];
  var created = [];

  var configSheet = ensureSheet_(ss, SHEET_NAMES.config, HEADERS.Config);
  var existingConfig = readSheetObject_(configSheet);
  var rowsToAdd = [];
  Object.keys(DEFAULTS).forEach(function (key) {
    if (!Object.prototype.hasOwnProperty.call(existingConfig, key)) {
      rowsToAdd.push([key, DEFAULTS[key], CONFIG_NOTES[key] || ""]);
    }
  });
  if (rowsToAdd.length) {
    var startRow = Math.max(2, configSheet.getLastRow() + 1);
    configSheet.getRange(startRow, 1, rowsToAdd.length, 3).setValues(rowsToAdd);
  }
  configSheet.setColumnWidth(1, 190);
  configSheet.setColumnWidth(2, 220);
  configSheet.setColumnWidth(3, 360);

  var routingSheet = ensureSheet_(ss, SHEET_NAMES.routing, HEADERS.Routing);
  if (routingSheet.getLastRow() <= 1) {
    routingSheet.getRange(2, 1, DEFAULT_ROUTING.length, 4).setValues(DEFAULT_ROUTING);
  }
  routingSheet.setColumnWidth(1, 170);
  routingSheet.setColumnWidth(2, 150);
  routingSheet.setColumnWidth(3, 240);
  routingSheet.setColumnWidth(4, 80);

  var routingRows = readDataRows_(routingSheet, 4);
  var tabs = {};
  tabs[SHEET_NAMES.defaultInbox] = true;
  routingRows.forEach(function (row) {
    var tab = clean_(row[1]);
    if (tab) tabs[tab] = true;
  });
  Object.keys(tabs).forEach(function (tab) {
    var headers = HEADERS[tab] || INQUIRY_HEADERS;
    var sheet = ensureSheet_(ss, tab, headers);
    if (sheet.getLastRow() <= 1) {
      sheet.getRange(2, 1, 200, 1).setNumberFormat("yyyy-mm-dd hh:mm");
    }
    var statusRange = sheet.getRange(2, 8, 500, 1);
    statusRange.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_VALUES, true).build());
    sheet.setColumnWidth(1, 130);
    sheet.setColumnWidth(2, 150);
    sheet.setColumnWidth(5, 130);
    sheet.setColumnWidth(6, 220);
    sheet.setColumnWidth(7, 360);
    sheet.setColumnWidth(8, 140);
    sheet.setColumnWidth(9, 220);
    sheet.setColumnWidth(10, 90);
  });

  ensureSheet_(ss, SHEET_NAMES.log, HEADERS.Log);
  ensureSheet_(ss, SHEET_NAMES.queue, HEADERS["Email Queue"]);
  ss.getSheetByName(SHEET_NAMES.queue).setColumnWidth(5, 260);
  ss.getSheetByName(SHEET_NAMES.queue).setColumnWidth(6, 420);

  var cfg = readConfig_(ss);
  var handlers = ["onFormSubmit", "processRetryQueue", "sendDailyDigest"];
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (handlers.indexOf(trigger.getHandlerFunction()) >= 0) {
      ScriptApp.deleteTrigger(trigger);
      removed++;
    }
  });
  ScriptApp.newTrigger("onFormSubmit").forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger("processRetryQueue").timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger("sendDailyDigest").timeBased().atHour(Number(cfg.digestHour) || 8).everyDays(1).inTimezone(cfg.timezone).create();

  log_("INFO", "SETUP", "", "Setup complete: sheets ensured, " + removed + " old trigger(s) removed, 3 triggers installed");
  flushLogs_(ss);
  return { ok: true, sheets: ss.getSheets().map(function (s) { return s.getName(); }), triggersInstalled: 3, triggersRemoved: removed };
}

/**
 * Installable form-submit trigger handler.
 * Receives the Form submit event, validates and routes one submission.
 */
function onFormSubmit(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  LOG_BUFFER = [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    log_("ERROR", "FORM_SUBMIT", "", "Could not acquire script lock; submission not processed");
    flushLogs_(ss);
    return { ok: false, reason: "locked" };
  }
  try {
    var cfg = readConfig_(ss);
    var payload = extractSubmission_(e, cfg);
    var result = processSubmission_(ss, cfg, payload);
    flushLogs_(ss);
    return result;
  } catch (err) {
    log_("ERROR", "FORM_SUBMIT", "", "Unhandled error: " + (err && err.message ? err.message : String(err)));
    flushLogs_(ss);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menu / manual test helper: runs one clearly labelled sample submission.
 */
function runSampleTest() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  LOG_BUFFER = [];
  var cfg = readConfig_(ss);
  var result = processSubmission_(ss, cfg, {
    name: "Sample Test Submission",
    email: "sample.test@example.com",
    type: "General Question",
    subject: "SAMPLE TEST — safe to delete",
    message: "This is a fictional sample submission generated from the Inquiry Router menu to verify routing, emails and logging."
  });
  flushLogs_(ss);
  return result;
}

/**
 * Time-driven trigger handler (every 15 minutes): retries queued emails in batches,
 * respecting batchSize, maxAttempts and MailApp remaining quota.
 */
function processRetryQueue() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  LOG_BUFFER = [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    log_("INFO", "RETRY_SKIP", "", "Another run is in progress; retry queue skipped");
    flushLogs_(ss);
    return { ok: true, skipped: "locked" };
  }
  try {
    var cfg = readConfig_(ss);
    var queueSheet = ss.getSheetByName(SHEET_NAMES.queue);
    var summary = { ok: true, processed: 0, sent: 0, failed: 0, pendingLeft: 0, quotaStopped: false };
    if (!queueSheet || queueSheet.getLastRow() < 2) {
      log_("INFO", "RETRY_EMPTY", "", "Email queue is empty");
      flushLogs_(ss);
      return summary;
    }
    var rows = readDataRows_(queueSheet, 10);
    var batchSize = Number(cfg.batchSize) || 20;
    var maxAttempts = Number(cfg.maxAttempts) || 5;
    var minQuota = Number(cfg.minRemainingQuota) || 25;
    var isDryRun = isTrue_(cfg.dryRun);
    var pending = rows.filter(function (row) { return clean_(row[6]) === "Pending"; });
    summary.pendingLeft = pending.length;
    if (!pending.length) {
      log_("INFO", "RETRY_NONE", "", "No pending emails in the queue");
      flushLogs_(ss);
      return summary;
    }
    if (isDryRun) {
      log_("INFO", "EMAIL_DRY_RUN", "", "Dry run is ON; " + pending.length + " pending email(s) left in the queue");
      flushLogs_(ss);
      summary.pendingLeft = pending.length;
      return summary;
    }
    var processedCount = 0;
    for (var i = 0; i < rows.length && processedCount < batchSize; i++) {
      var row = rows[i];
      if (clean_(row[6]) !== "Pending") continue;
      if (MailApp.getRemainingDailyQuota() < minQuota) {
        summary.quotaStopped = true;
        log_("WARN", "RETRY_QUOTA", clean_(row[1]), "Remaining email quota below " + minQuota + "; stopping this run with " + (pending.length - processedCount) + " pending left");
        break;
      }
      processedCount++;
      var attempts = Number(row[7]) || 0;
      try {
        MailApp.sendEmail({
          to: clean_(row[3]),
          subject: clean_(row[4]),
          body: String(row[5] || ""),
          name: cfg.senderName,
          replyTo: cfg.replyToEmail
        });
        row[6] = "Sent";
        row[8] = new Date();
        row[9] = "";
        summary.sent++;
        log_("INFO", "RETRY_SENT", clean_(row[1]), "Queued " + clean_(row[2]) + " email sent to " + clean_(row[3]) + " (attempt " + (attempts + 1) + ")");
      } catch (err) {
        attempts++;
        row[7] = attempts;
        row[8] = new Date();
        row[9] = String(err && err.message ? err.message : err).slice(0, 250);
        if (attempts >= maxAttempts) {
          row[6] = "Failed";
          summary.failed++;
          log_("ERROR", "RETRY_FAILED", clean_(row[1]), "Queued " + clean_(row[2]) + " email failed after " + attempts + "/" + maxAttempts + " attempts — marked Failed for manual review: " + row[9]);
        } else {
          row[6] = "Pending";
          log_("ERROR", "RETRY_FAILED", clean_(row[1]), "Queued " + clean_(row[2]) + " email attempt " + attempts + "/" + maxAttempts + " failed — will retry: " + row[9]);
        }
      }
    }
    summary.processed = processedCount;
    queueSheet.getRange(2, 1, rows.length, 10).setValues(rows);
    summary.pendingLeft = rows.filter(function (row) { return clean_(row[6]) === "Pending"; }).length;
    log_("INFO", "RETRY_SUMMARY", "", "Processed " + summary.processed + ", sent " + summary.sent + ", failed " + summary.failed + ", pending left " + summary.pendingLeft);
    flushLogs_(ss);
    return summary;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Time-driven trigger handler (daily): emails a plain-text digest of open and stale
 * inquiries plus email-queue status. Skips sending when there is nothing to report.
 */
function sendDailyDigest() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  LOG_BUFFER = [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    log_("INFO", "DIGEST_SKIP", "", "Another run is in progress; digest skipped");
    flushLogs_(ss);
    return { ok: true, sent: false, reason: "locked" };
  }
  try {
    var cfg = readConfig_(ss);
    var now = new Date();
    var staleMs = (Number(cfg.staleFollowUpHours) || 48) * 3600000;
    var routingRows = readDataRows_(ss.getSheetByName(SHEET_NAMES.routing), 4);
    var tabs = {};
    tabs[SHEET_NAMES.defaultInbox] = true;
    routingRows.forEach(function (row) {
      var tab = clean_(row[1]);
      if (tab) tabs[tab] = true;
    });
    var lines = [];
    var totalOpen = 0;
    var totalStale = 0;
    var staleLines = [];
    Object.keys(tabs).forEach(function (tab) {
      var sheet = ss.getSheetByName(tab);
      if (!sheet || sheet.getLastRow() < 2) {
        lines.push(tab + ": no inquiries");
        return;
      }
      var rows = readDataRows_(sheet, 11);
      var counts = {};
      STATUS_VALUES.forEach(function (status) { counts[status] = 0; });
      rows.forEach(function (row) {
        var status = clean_(row[7]) || "New";
        counts[status] = (counts[status] || 0) + 1;
        var isOpen = status !== "Closed";
        if (isOpen) totalOpen++;
        var received = parseDate_(row[0]);
        if (isOpen && received && (now.getTime() - received.getTime()) > staleMs) {
          totalStale++;
          staleLines.push("  - " + clean_(row[1]) + " | " + clean_(row[2]) + " | " + clean_(row[4]) + " | " + status + " | received " + formatDate_(received, cfg.timezone, "yyyy-MM-dd HH:mm"));
        }
      });
      var parts = [];
      STATUS_VALUES.forEach(function (status) {
        if (counts[status] > 0) parts.push(status + ": " + counts[status]);
      });
      lines.push(tab + ": " + (parts.length ? parts.join(", ") : "no open items"));
    });
    var queueSheet = ss.getSheetByName(SHEET_NAMES.queue);
    var pendingQueue = 0;
    var failedQueue = 0;
    if (queueSheet && queueSheet.getLastRow() >= 2) {
      readDataRows_(queueSheet, 10).forEach(function (row) {
        var status = clean_(row[6]);
        if (status === "Pending") pendingQueue++;
        if (status === "Failed") failedQueue++;
      });
    }
    if (totalOpen === 0 && pendingQueue === 0 && failedQueue === 0) {
      log_("INFO", "DIGEST_SKIPPED", "", "No open inquiries or queued emails; digest not sent");
      flushLogs_(ss);
      return { ok: true, sent: false, reason: "nothing to report" };
    }
    var subject = "Daily inquiry digest — " + formatDate_(now, cfg.timezone, "yyyy-MM-dd");
    var body = [
      "Inquiry Router daily digest",
      "Date: " + formatDate_(now, cfg.timezone, "yyyy-MM-dd HH:mm") + " (" + cfg.timezone + ")",
      "",
      "Open inquiries: " + totalOpen + " (needing follow-up over " + (Number(cfg.staleFollowUpHours) || 48) + "h: " + totalStale + ")",
      "",
      "By tab:"
    ].concat(lines).concat([
      "",
      "Needs follow-up:",
      staleLines.length ? staleLines.join("\n") : "  - none",
      "",
      "Email queue: " + pendingQueue + " pending, " + failedQueue + " failed",
      "",
      "Open the spreadsheet: " + ss.getUrl()
    ]).join("\n");
    if (isTrue_(cfg.dryRun)) {
      log_("INFO", "EMAIL_DRY_RUN", "", "Dry run is ON; daily digest not sent to " + cfg.digestRecipient);
      flushLogs_(ss);
      return { ok: true, sent: false, dryRun: true, open: totalOpen, stale: totalStale };
    }
    try {
      MailApp.sendEmail({ to: cfg.digestRecipient, subject: subject, body: body, name: cfg.senderName, replyTo: cfg.replyToEmail });
      log_("INFO", "DIGEST_SENT", "", "Daily digest sent to " + cfg.digestRecipient + " (open " + totalOpen + ", stale " + totalStale + ", queue pending " + pendingQueue + ")");
      flushLogs_(ss);
      return { ok: true, sent: true, open: totalOpen, stale: totalStale };
    } catch (err) {
      var msg = String(err && err.message ? err.message : err).slice(0, 250);
      enqueueEmail_(ss, "DIGEST", "", cfg.digestRecipient, subject, body, "Digest send failed: " + msg, 1);
      log_("ERROR", "DIGEST_FAILED", "", "Daily digest failed and was queued: " + msg);
      flushLogs_(ss);
      return { ok: false, sent: false, queued: true, error: msg };
    }
  } finally {
    lock.releaseLock();
  }
}

/* ----------------------------------------------------------------------------
 * Core submission processing
 * ------------------------------------------------------------------------- */

function processSubmission_(ss, cfg, payload) {
  var now = new Date();
  var routing = resolveRoute_(ss, cfg, payload.type);
  var tabName = routing.tab;
  var owner = routing.owner || cfg.defaultOwner;
  var destSheet = ensureSheet_(ss, tabName, HEADERS[tabName] || INQUIRY_HEADERS);

  var problems = [];
  if (!payload.name) problems.push("missing name");
  if (!payload.email || !isValidEmail_(payload.email)) problems.push("invalid or missing email");
  if (!payload.type) problems.push("missing inquiry type");
  if (!payload.message) problems.push("missing message");
  var status = problems.length ? "Needs Review" : "New";
  var notes = problems.length ? "Needs review: " + problems.join("; ") : "";

  var existing = destSheet.getLastRow() >= 2 ? readDataRows_(destSheet, 11) : [];
  var windowMs = (Number(cfg.duplicateWindowMinutes) || 10) * 60000;
  if (payload.email && payload.subject) {
    for (var i = 0; i < existing.length; i++) {
      var row = existing[i];
      var rowEmail = clean_(row[3]).toLowerCase();
      var rowSubject = clean_(row[5]).toLowerCase();
      var rowDate = parseDate_(row[0]);
      if (rowEmail === payload.email.toLowerCase() && rowSubject === payload.subject.toLowerCase() && rowDate && Math.abs(now.getTime() - rowDate.getTime()) <= windowMs) {
        log_("WARN", "DUPLICATE_IGNORED", clean_(row[1]), "Duplicate submission from " + payload.email + " with subject \"" + payload.subject + "\" inside " + cfg.duplicateWindowMinutes + " minutes; ignored");
        return { ok: true, duplicate: true, inquiryId: clean_(row[1]), tab: tabName, summary: "Duplicate ignored; existing inquiry " + clean_(row[1]) };
      }
    }
  }

  var seq = Math.max(1, destSheet.getLastRow());
  var inquiryId = "INQ-" + formatDate_(now, cfg.timezone, "yyyyMMdd") + "-" + pad_(seq, 4);
  var newRow = destSheet.getLastRow() + 1;
  var record = [
    new Date(now.getTime()),
    inquiryId,
    payload.name || "(missing)",
    payload.email || "(missing)",
    payload.type || "(missing)",
    payload.subject || "(no subject)",
    payload.message || "(missing)",
    status,
    owner,
    "No",
    notes
  ];
  destSheet.getRange(newRow, 1, 1, 11).setValues([record]);

  var ackStatus = "Skipped";
  if (status !== "Needs Review" && isValidEmail_(payload.email) && isTrue_(cfg.sendAcknowledgement)) {
    var ackSubject = "We received your inquiry — " + inquiryId;
    var ackBody = [
      "Hi " + (payload.name || "there") + ",",
      "",
      "Thanks for contacting " + cfg.senderName + ". This is a confirmation that we received your inquiry.",
      "",
      "Reference: " + inquiryId,
      "Type: " + (payload.type || "General"),
      "Subject: " + (payload.subject || "(no subject)"),
      "",
      "A member of our team will reply within two business days. If you need to add anything, reply to this email and keep the reference above in the subject line.",
      "",
      "This message was sent automatically by the Inquiry Router sample workflow."
    ].join("\n");
    ackStatus = sendOrQueue_(ss, cfg, "ACK", inquiryId, payload.email, ackSubject, ackBody);
  }

  var notifyStatus = "Skipped";
  if (isTrue_(cfg.sendOwnerNotification) && isValidEmail_(owner)) {
    var notifySubject = "[New inquiry] " + (payload.type || "Unrouted") + " — " + (payload.subject || "(no subject)");
    var notifyBody = [
      "A new inquiry was routed by the Inquiry Router sample workflow.",
      "",
      "Inquiry ID: " + inquiryId,
      "Status: " + status,
      "Routed tab: " + tabName,
      "Name: " + (payload.name || "(missing)"),
      "Email: " + (payload.email || "(missing)"),
      "Inquiry Type: " + (payload.type || "(missing)"),
      "Subject: " + (payload.subject || "(no subject)"),
      "Message:",
      payload.message || "(missing)",
      "",
      notes ? "Review notes: " + notes : "",
      "Open the spreadsheet: " + ss.getUrl()
    ].join("\n");
    notifyStatus = sendOrQueue_(ss, cfg, "NOTIFY", inquiryId, owner, notifySubject, notifyBody);
  }

  destSheet.getRange(newRow, 10).setValue(ackStatus);
  var summary = "Routed to " + tabName + " (owner " + owner + "); status " + status + "; ack " + ackStatus + "; owner notify " + notifyStatus;
  log_("INFO", "INQUIRY_ROUTED", inquiryId, summary);
  return { ok: true, duplicate: false, inquiryId: inquiryId, tab: tabName, status: status, ack: ackStatus, notify: notifyStatus, summary: summary };
}

function sendOrQueue_(ss, cfg, kind, inquiryId, recipient, subject, body) {
  if (isTrue_(cfg.dryRun)) {
    log_("INFO", "EMAIL_DRY_RUN", inquiryId, "Dry run: would send " + kind + " email to " + recipient);
    return "Dry run";
  }
  var minQuota = Number(cfg.minRemainingQuota) || 25;
  if (MailApp.getRemainingDailyQuota() < minQuota) {
    enqueueEmail_(ss, kind, inquiryId, recipient, subject, body, "Low email quota (remaining below " + minQuota + ")", 0);
    log_("WARN", "EMAIL_QUOTA", inquiryId, kind + " email to " + recipient + " queued because remaining quota is below " + minQuota);
    return "Queued";
  }
  try {
    MailApp.sendEmail({ to: recipient, subject: subject, body: body, name: cfg.senderName, replyTo: cfg.replyToEmail });
    log_("INFO", "EMAIL_SENT", inquiryId, kind + " email sent to " + recipient);
    return "Yes";
  } catch (err) {
    var msg = String(err && err.message ? err.message : err).slice(0, 250);
    enqueueEmail_(ss, kind, inquiryId, recipient, subject, body, "First attempt failed: " + msg, 1);
    log_("ERROR", "EMAIL_FAILED", inquiryId, kind + " email to " + recipient + " failed and was queued: " + msg);
    return "Queued";
  }
}

function enqueueEmail_(ss, kind, inquiryId, recipient, subject, body, error, attempts) {
  var queueSheet = ensureSheet_(ss, SHEET_NAMES.queue, HEADERS["Email Queue"]);
  var row = [
    new Date(),
    inquiryId,
    kind,
    recipient,
    subject,
    body,
    "Pending",
    attempts || 0,
    attempts ? new Date() : "",
    error || ""
  ];
  queueSheet.appendRow(row);
}

/* ----------------------------------------------------------------------------
 * Configuration, routing and sheet helpers
 * ------------------------------------------------------------------------- */

function readConfig_(ss) {
  var cfg = {};
  Object.keys(DEFAULTS).forEach(function (key) { cfg[key] = DEFAULTS[key]; });
  var sheet = ss.getSheetByName(SHEET_NAMES.config);
  if (sheet && sheet.getLastRow() >= 2) {
    readDataRows_(sheet, 3).forEach(function (row) {
      var key = clean_(row[0]);
      if (key) cfg[key] = clean_(row[1]);
    });
  }
  return cfg;
}

function readSheetObject_(sheet) {
  var obj = {};
  if (sheet && sheet.getLastRow() >= 2) {
    readDataRows_(sheet, 2).forEach(function (row) {
      var key = clean_(row[0]);
      if (key) obj[key] = clean_(row[1]);
    });
  }
  return obj;
}

function resolveRoute_(ss, cfg, type) {
  var sheet = ss.getSheetByName(SHEET_NAMES.routing);
  var rows = sheet && sheet.getLastRow() >= 2 ? readDataRows_(sheet, 4) : DEFAULT_ROUTING;
  var wanted = clean_(type).toLowerCase();
  var fallback = null;
  for (var i = 0; i < rows.length; i++) {
    var rowType = clean_(rows[i][0]);
    var tab = clean_(rows[i][1]);
    var owner = clean_(rows[i][2]);
    var active = isTrue_(rows[i][3]);
    if (!active || !tab) continue;
    var lower = rowType.toLowerCase();
    if (lower === wanted) return { tab: tab, owner: owner || cfg.defaultOwner };
    if (lower === "(default)" || lower === "default") fallback = { tab: tab, owner: owner || cfg.defaultOwner };
  }
  return fallback || { tab: SHEET_NAMES.defaultInbox, owner: cfg.defaultOwner };
}

function extractSubmission_(e, cfg) {
  var raw = {};
  if (e && e.namedValues) {
    Object.keys(e.namedValues).forEach(function (key) {
      var value = e.namedValues[key];
      raw[key] = Array.isArray(value) ? value[0] : value;
    });
  } else if (e && e.values && Array.isArray(e.values)) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var responseSheet = ss.getSheetByName(cfg.responseSheetName);
    if (responseSheet) {
      var headers = responseSheet.getRange(1, 1, 1, e.values.length).getValues()[0];
      headers.forEach(function (header, index) { raw[String(header)] = e.values[index]; });
    }
  }
  function pick(name) {
    return clean_(raw[name]);
  }
  return {
    name: pick(cfg.fieldName),
    email: pick(cfg.fieldEmail).toLowerCase(),
    type: pick(cfg.fieldType),
    subject: pick(cfg.fieldSubject),
    message: pick(cfg.fieldMessage)
  };
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#1F2937");
    headerRange.setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readDataRows_(sheet, cols) {
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var width = Math.max(cols || 1, sheet.getLastColumn());
  var values = sheet.getRange(2, 1, lastRow - 1, width).getValues();
  return values.map(function (row) {
    var out = [];
    for (var i = 0; i < width; i++) out.push(i < row.length ? row[i] : "");
    return out;
  });
}

function log_(level, event, inquiryId, message) {
  var line = [new Date().toISOString(), level, event, inquiryId || "", message || ""];
  LOG_BUFFER.push(line);
  Logger.log(level + " " + event + " " + (inquiryId || "") + " — " + (message || ""));
}

function flushLogs_(ss) {
  if (!LOG_BUFFER.length) return;
  try {
    var sheet = ensureSheet_(ss, SHEET_NAMES.log, HEADERS.Log);
    var start = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(start, 1, LOG_BUFFER.length, 5).setValues(LOG_BUFFER);
  } catch (err) {
    Logger.log("Could not write log rows: " + (err && err.message ? err.message : String(err)));
  }
  LOG_BUFFER = [];
}

/* ----------------------------------------------------------------------------
 * Small utilities
 * ------------------------------------------------------------------------- */

function clean_(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\s+/g, " ").trim();
}

function isTrue_(value) {
  var text = clean_(value).toLowerCase();
  return text === "true" || text === "yes" || text === "1";
}

function isValidEmail_(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean_(value));
}

function pad_(value, width) {
  var text = String(value);
  while (text.length < width) text = "0" + text;
  return text;
}

function parseDate_(value) {
  if (value && typeof value.getTime === "function") return isNaN(value.getTime()) ? null : value;
  var text = clean_(value);
  if (!text) return null;
  var parsed = new Date(text);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function formatDate_(date, timezone, pattern) {
  return Utilities.formatDate(date, timezone, pattern);
}
