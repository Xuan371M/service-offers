# Inquiry Router — Workflow Spec and Trigger Design

**Sample deliverable for the Google Apps Script Automation service offer.**
The client scenario, names, email addresses, inquiry IDs and submissions in this sample are **fictional sample data** used to prove the service can be delivered. They are not real customers or real businesses.

## 1. Scenario (fictional sample client)

**Cedar & Clay Studio (fictional sample)** is a two-person ceramics studio that takes custom orders, wholesale requests and workshop bookings through one Google Form. Before this workflow, every submission landed in one long response sheet, someone had to copy it into the right tab by hand, customers waited for a reply, and nobody could see which inquiries had gone stale.

**Goal:** one Google Apps Script workflow, bound to the form's response spreadsheet, that routes each submission to the right tab, assigns an inquiry ID, sends a confirmation email and an owner notification, retries failed emails safely, and emails a daily digest of open and stale inquiries.

## 2. Success criteria

| # | Criterion | How the sample meets it |
| --- | --- | --- |
| 1 | New form submissions are routed automatically | `onFormSubmit(e)` matches the Inquiry Type against the Routing tab and appends one formatted row to the matching tab |
| 2 | Submitters get a prompt confirmation | Acknowledgement email with the inquiry ID, type, subject and a two-business-day reply expectation |
| 3 | The right owner is notified | Routing tab maps each type to an owner email; a `(Default)` row catches unknown types |
| 4 | Duplicate submissions are ignored | Same email + same subject inside the configurable window (default 10 minutes) is logged and skipped |
| 5 | Invalid submissions do not get lost | Missing/invalid fields still create a row with status `Needs Review`, skip the acknowledgement and notify the owner with review notes |
| 6 | Failed or quota-blocked emails are not lost | Failed sends go to the `Email Queue` tab and are retried by a 15-minute trigger, batched and capped |
| 7 | The owner gets a daily overview | Daily digest lists open counts by tab, stale inquiries past 48 hours and queue status; skipped when there is nothing to report |
| 8 | Runs are safe to repeat and never overlap | Script lock on every entry point, idempotent `setup()`, batched log writes, single batch write-back for the queue |

## 3. Data flow

```
Google Form submission
        │
        ▼
[onFormSubmit trigger] ──► validate + normalise fields
        │                   duplicate check (email + subject, 10 min window)
        ▼
Routing tab lookup (Inquiry Type → Destination Tab, Owner Email, Active)
        │
        ▼
Destination tab (Inbox / New Orders / Wholesale / Workshops)
  one row appended: Received At, Inquiry ID, Name, Email, Type, Subject,
  Message, Status, Owner, Ack Sent, Notes
        │
        ├──► ACK email to submitter (if valid email, status New, enabled)
        └──► NOTIFY email to routing owner (if enabled)
                 │ on failure or low MailApp quota
                 ▼
           Email Queue tab (Status = Pending, Attempts, Last Error)
                 │ every 15 minutes
                 ▼
[processRetryQueue trigger] ──► batches of 20, quota guard, max 5 attempts
                                 ├─ Sent → Status Sent
                                 ├─ failed < max → Pending (retry next run)
                                 └─ failed = max → Failed (manual review)

[every 15 min] processRetryQueue  ──► sends queued ACK / NOTIFY / DIGEST emails
[daily at 08:00] sendDailyDigest  ──► emails open + stale counts to digestRecipient
[onOpen] Inquiry Router menu      ──► setup, retry now, digest now, sample test
```

## 4. Spreadsheet schema

### 4.1 Config tab (Key | Value | Notes)

| Key | Default | Purpose |
| --- | --- | --- |
| `fieldName` | `Name` | Exact Google Form question title for the submitter's name |
| `fieldEmail` | `Email` | Exact question title for the email address |
| `fieldType` | `Inquiry Type` | Exact question title for the routing dropdown |
| `fieldSubject` | `Subject` | Exact question title for the subject |
| `fieldMessage` | `Message` | Exact question title for the message body |
| `responseSheetName` | `Form Responses 1` | Fallback mapping source if a trigger event lacks `namedValues` |
| `defaultOwner` | `hello@cedarandclay.example` | Owner when no routing row matches |
| `digestRecipient` | `owner@cedarandclay.example` | Daily digest recipient |
| `replyToEmail` | `hello@cedarandclay.example` | Reply-To on outgoing mail |
| `senderName` | `Cedar & Clay Studio (sample)` | Display name on outgoing mail |
| `sendAcknowledgement` | `TRUE` | Send the submitter confirmation |
| `sendOwnerNotification` | `TRUE` | Notify the routing owner |
| `dryRun` | `FALSE` | When `TRUE`, log emails instead of sending (safe setup test) |
| `duplicateWindowMinutes` | `10` | Duplicate detection window |
| `staleFollowUpHours` | `48` | Age at which an open inquiry counts as needing follow-up |
| `batchSize` | `20` | Max queued emails processed per retry run |
| `maxAttempts` | `5` | Attempts before a queued email is marked `Failed` |
| `minRemainingQuota` | `25` | Stop sending when MailApp remaining quota is below this |
| `digestHour` | `8` | Hour (0–23) for the daily digest trigger |
| `timezone` | `America/Los_Angeles` | Timezone for IDs, dates and the digest trigger |

### 4.2 Routing tab (Inquiry Type | Destination Tab | Owner Email | Active)

Sample rows:

| Inquiry Type | Destination Tab | Owner Email | Active |
| --- | --- | --- | --- |
| Custom Order | New Orders | orders@cedarandclay.example | TRUE |
| Wholesale | Wholesale | wholesale@cedarandclay.example | TRUE |
| Workshop | Workshops | studio@cedarandclay.example | TRUE |
| General Question | Inbox | hello@cedarandclay.example | TRUE |
| (Default) | Inbox | hello@cedarandclay.example | TRUE |

Matching is case-insensitive on the Inquiry Type. The first matching active row wins. The `(Default)` (or `Default`) row is the fallback; if it is missing or inactive, the workflow falls back to the `Inbox` tab and `defaultOwner`.

### 4.3 Destination tabs (Inbox, New Orders, Wholesale, Workshops)

Columns: `Received At`, `Inquiry ID`, `Name`, `Email`, `Inquiry Type`, `Subject`, `Message`, `Status`, `Owner`, `Ack Sent`, `Notes`.

- **Inquiry ID format:** `INQ-YYYYMMDD-NNNN`, where the date is in the configured timezone and `NNNN` is a zero-padded sequence based on the destination tab's last row.
- **Status dropdown:** `New`, `In Progress`, `Waiting on Client`, `Needs Review`, `Closed`.
- **Ack Sent values:** `Yes` (sent), `Queued` (in Email Queue), `Dry run` (logged only), `Skipped` (not sent because the submission needs review or the setting is off), `No` (initial value before sending).
- **Notes:** review reasons for `Needs Review` rows; otherwise blank for the owner to use.

### 4.4 Log tab (Timestamp | Level | Event | Inquiry ID | Message)

Every run writes one batched append of log rows. Levels: `INFO`, `WARN`, `ERROR`. Events include `SETUP`, `INQUIRY_ROUTED`, `DUPLICATE_IGNORED`, `EMAIL_SENT`, `EMAIL_DRY_RUN`, `EMAIL_FAILED`, `EMAIL_QUOTA`, `RETRY_SENT`, `RETRY_FAILED`, `RETRY_SUMMARY`, `RETRY_SKIP`, `DIGEST_SENT`, `DIGEST_SKIPPED`, `DIGEST_FAILED`, `FORM_SUBMIT` (error).

### 4.5 Email Queue tab (Created At | Inquiry ID | Kind | Recipient | Subject | Body | Status | Attempts | Last Attempt | Last Error)

- **Kind:** `ACK` (submitter confirmation), `NOTIFY` (owner notification), `DIGEST` (failed daily digest).
- **Status:** `Pending`, `Sent`, `Failed`.
- A failed first send is queued with `Attempts = 1`; a quota-blocked send is queued with `Attempts = 0`.

## 5. Trigger design

| Trigger | Handler | Type | Schedule / event | Purpose |
| --- | --- | --- | --- | --- |
| Form submit | `onFormSubmit` | Installable, spreadsheet, on form submit | Every form submission | Validate, route, log, send or queue emails |
| Retry queue | `processRetryQueue` | Time-driven, clock | Every 15 minutes | Retry `Pending` queue emails in batches |
| Daily digest | `sendDailyDigest` | Time-driven, clock | Daily at `digestHour` in `timezone` | Email open and stale inquiry summary |
| Menu | `onOpen` | Simple, on open | User opens the spreadsheet | Adds the Inquiry Router menu |

`setup()` removes any existing project triggers for the three handler names before creating new ones, so running setup twice does not duplicate triggers.

**Why an installable form-submit trigger?** Simple `onFormSubmit` triggers cannot send email with `MailApp` reliably and run under tighter restrictions. The installable spreadsheet trigger runs as the account that installed it (the client), with the OAuth scopes declared in `appsscript.json`.

## 6. Processing rules

1. **Locking.** `onFormSubmit` waits up to 30 seconds for `LockService.getScriptLock()`. `processRetryQueue` and `sendDailyDigest` use `tryLock(15000)` and log a skip if another run holds the lock.
2. **Validation.** Name, a valid email, inquiry type and message are required. A submission missing any of them is still saved, with status `Needs Review`, a `Notes` explanation, no acknowledgement email, and an owner notification that includes the review notes.
3. **Duplicates.** Before appending, the destination tab is scanned for a row with the same lower-cased email and subject within `duplicateWindowMinutes` of now. A duplicate is logged as `WARN DUPLICATE_IGNORED` and skipped; no row or email is created.
4. **Acknowledgement email.** Sent only when status is `New`, the email is valid and `sendAcknowledgement` is `TRUE`. Subject: `We received your inquiry — <ID>`. Body includes the reference, type, subject, a two-business-day reply expectation and a note that the message was sent automatically.
5. **Owner notification.** Sent when `sendOwnerNotification` is `TRUE` and the routing owner email is valid. Subject: `[New inquiry] <Type> — <Subject>`. Body includes the ID, status, tab, all fields, review notes when present and the spreadsheet URL.
6. **Email sending and quota guard.** Before each send the script checks `MailApp.getRemainingDailyQuota()`. If remaining quota is below `minRemainingQuota`, the email is queued instead of sent and a `WARN EMAIL_QUOTA` is logged. If `MailApp.sendEmail` throws, the email is queued with the error message and `Attempts = 1`.
7. **Retry batching.** `processRetryQueue` reads the queue once, processes at most `batchSize` pending rows, stops early if quota falls below `minRemainingQuota`, and writes the whole queue back in one `setValues` call. A failed retry increments `Attempts`; at `maxAttempts` the row becomes `Failed` for manual review; below that it stays `Pending` for the next run.
8. **Daily digest.** Counts statuses per destination tab, lists open inquiries older than `staleFollowUpHours`, reports queue pending/failed counts, and sends one plain-text email. If there are no open inquiries and no pending or failed queue items, it logs `DIGEST_SKIPPED` and sends nothing. A failed digest send is queued as a `DIGEST` email.
9. **Dry run.** When `dryRun` is `TRUE`, no email is sent; the script logs `EMAIL_DRY_RUN` and marks the row's `Ack Sent` as `Dry run`. Retry runs leave queued items pending. This is the recommended first test mode in a new client account.
10. **Logging.** Every run buffers log rows and appends them once in `flushLogs_`. Logging failures are caught and sent to `Logger.log` so they never break a submission.

## 7. Quotas, limits and performance notes

| Limit | Value used here | Notes |
| --- | --- | --- |
| Email quota | `MailApp.getRemainingDailyQuota()` | Google's daily recipient quota varies by account type; the script never sends when remaining quota is below `minRemainingQuota` |
| Retry batch size | 20 emails per 15-minute run | Up to 1,920 queued emails per day at 96 runs, subject to Google's email quota |
| Max attempts | 5 | After 5 failed attempts the row becomes `Failed` for manual review |
| Lock timeout | 30 s form submit; 15 s retry/digest | Prevents overlapping runs during slow executions |
| Spreadsheet reads/writes | One read and one write per sheet per run | Queue and log rows are batched to reduce quota use |
| Timezone | `America/Los_Angeles` default | Change `timezone` in Config (and `appsscript.json`) for other regions |

## 8. Error handling matrix

| Failure | Behaviour | Recovery |
| --- | --- | --- |
| Missing or invalid field | Row saved as `Needs Review`, owner notified, no ack | Owner corrects and updates status |
| Duplicate submission | Ignored, logged `WARN` | None needed |
| MailApp throws on send | Row saved; email queued with `Attempts = 1` | 15-minute retry trigger |
| Remaining email quota below threshold | Email queued; logged `WARN EMAIL_QUOTA` | Retry trigger sends when quota resets |
| Retry fails repeatedly | `Attempts` increments; `Failed` at `maxAttempts` | Owner checks `Last Error`, fixes recipient, sets `Pending` again |
| Script lock busy | Form submit logged `ERROR` and skipped; retry/digest skip cleanly | Next scheduled run picks up queue/digest |
| Digest send fails | Digest queued as `DIGEST` | Retry trigger |
| Setup re-run | Existing triggers replaced; config rows only added if missing | None needed |

## 9. Acceptance criteria for a client build

- [ ] `setup()` runs without error and creates all eight sheets with headers and status validation.
- [ ] Three triggers appear in the Apps Script Triggers page (`onFormSubmit`, `processRetryQueue`, `sendDailyDigest`).
- [ ] A test submission lands in the correct tab with an `INQ-…` ID, `Status = New`, `Ack Sent = Yes` and the right owner.
- [ ] The submitter receives the acknowledgement and the owner receives the notification.
- [ ] A duplicate submission inside the window creates no second row and no second email.
- [ ] An invalid-email submission is saved as `Needs Review` and notifies the owner without an ack.
- [ ] Simulated email failure (or `dryRun = TRUE`) produces a queue entry / dry-run log and no lost data.
- [ ] The daily digest email lists the open counts and stale items, and is skipped when nothing is open.
- [ ] The Log tab records every event with a level and inquiry ID.
