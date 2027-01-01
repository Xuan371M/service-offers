# Test Run Evidence — Inquiry Router Sample

**Date:** 2026-12-31
**Command:** `node tests/run-tests.mjs` (run from `sample-deliverable/`)
**Environment:** Node.js v24.24.0, Linux x86_64
**Result:** 14 passed, 0 failed (exit code 0)
**Raw output file:** `tests/test-output.txt`

## What this test harness does

Google Apps Script runs inside Google's cloud and requires the client's Google account, which is an account rail. To verify the actual script logic without touching any account, `tests/run-tests.mjs` loads the real `src/Config.gs` and `src/Code.gs` files into a Node `vm` context and provides faithful in-memory mocks of the Apps Script services the workflow uses:

- `SpreadsheetApp` — spreadsheets, sheets, ranges, values, validation rules and the menu UI;
- `MailApp` — sent-mail capture, configurable remaining quota and simulated send failures;
- `LockService` — script lock busy/free behaviour;
- `ScriptApp` — trigger creation, listing and deletion;
- `Utilities.formatDate` — timezone-aware formatting via `Intl`;
- `Logger` and `PropertiesService` — log capture and script properties.

The harness runs the real entry points (`setup`, `onFormSubmit`, `processRetryQueue`, `sendDailyDigest`, `onOpen`, `runSampleTest`) against the mocked spreadsheet and asserts on the resulting sheet rows, emails, trigger list and log entries.

## Scenarios covered (all passing)

| # | Scenario | Assertions |
| --- | --- | --- |
| 1 | Manifest | V8 runtime and the three required OAuth scopes are present |
| 2 | `setup()` | Creates all eight sheets, default config rows, routing rows, status validation, three triggers (15-minute retry, daily 8am digest); a second run is idempotent and does not duplicate config rows or triggers |
| 3 | Valid form submission | `Custom Order` routes to `New Orders`, inquiry ID `INQ-20261231-0001`, `Status = New`, owner `orders@cedarandclay.example`, `Ack Sent = Yes`, two emails sent (ack with ID + two-business-day wording; owner notification with details), `INQUIRY_ROUTED` log row |
| 4 | Routing | `Wholesale` → Wholesale tab, `Workshop` → Workshops tab, unknown type → fallback Inbox tab, each with its routed owner email |
| 5 | Duplicate protection | Repeat email + subject inside the 10-minute window returns `duplicate: true`, creates no row and sends no additional email, logs `WARN DUPLICATE_IGNORED` |
| 6 | Invalid email | Row saved with `Status = Needs Review`, `Ack Sent = Skipped`, Notes explain the problem, owner still notified with review notes, no ack email |
| 7 | Email failure + retry | Simulated `MailApp` failure queues the ACK with `Attempts = 1` and the error; clearing the failure lets `processRetryQueue` send it, mark the row `Sent` and log `RETRY_SENT` |
| 8 | Quota safety | With remaining quota below `minRemainingQuota`, both emails are queued with zero sends; retry stops with `quotaStopped: true` and two pending left; after quota resets the retry sends both |
| 9 | Max attempts | With `maxAttempts = 2`, a second failed attempt marks the queued email `Failed` with `Attempts = 2` and logs a manual-review message |
| 10 | Batching | 25 queued emails: first run processes 20 and leaves 5 pending; second run sends the remaining 5 |
| 11 | Dry run | With `dryRun = TRUE`, no emails are sent, `Ack Sent = Dry run` is written and `EMAIL_DRY_RUN` is logged |
| 12 | Daily digest | Empty spreadsheet → skipped with `nothing to report`; two open inquiries (one backdated 72 hours) → digest sent to `owner@cedarandclay.example` with `Open inquiries: 2`, per-tab counts, one stale item and the inquiry ID |
| 13 | Lock safety | Busy lock → retry returns `skipped: locked`, digest returns `reason: locked`, form submit returns `ok: false, reason: locked` and logs `ERROR FORM_SUBMIT` |
| 14 | Menu + sample test | `onOpen` adds the four-item Inquiry Router menu; `runSampleTest` creates a clearly labelled `SAMPLE TEST` row in the Inbox tab |

## Captured output

```text
Inquiry Router — Apps Script local test harness
Loaded src/Config.gs (3557 bytes), src/Code.gs (25655 bytes), appsscript.json (5 keys)

PASS manifest: V8 runtime with the three required OAuth scopes
PASS setup(): creates all sheets, default config, routing and 3 triggers
  id=INQ-20261231-0001 tab=New Orders ack=Yes notify=Yes emails=2
PASS onFormSubmit(): valid Custom Order routes to New Orders and sends both emails
PASS routing: each inquiry type goes to its tab, unknown type falls back to Inbox
PASS duplicate protection: repeat email + subject inside the window is ignored
PASS invalid email: row saved as Needs Review, no acknowledgement, owner still notified
PASS email failure: row is saved, failed email is queued, retry sends it
PASS quota safety: low remaining quota queues emails instead of sending
PASS retry limits: repeated failures stop at maxAttempts and mark Failed
PASS batch limit: 25 queued emails process 20 per run, then 5 on the next run
PASS dry run: logs would-be emails without sending and marks Ack Sent as Dry run
  digest open=2 stale=1 subject="Daily inquiry digest — 2026-12-31"
PASS daily digest: sends open/stale counts and skips when nothing to report
PASS lock safety: busy script lock skips retry and digest cleanly
PASS onOpen menu and runSampleTest sample submission

14 passed, 0 failed
```

## What was NOT tested here (and how the client verifies it)

| Not tested locally | Why | Client verification step |
| --- | --- | --- |
| Real Google account authorization | Requires the client's Google account (account rail) | `setup-steps.md` Step 3 |
| Real form-submit trigger delivery | Requires a live Google Form linked to the spreadsheet | `setup-steps.md` Step 6, dry run then live test |
| Real Gmail delivery and sender reputation | Requires the client's Gmail/Workspace account | `setup-steps.md` Step 6, live test |
| Live `MailApp.getRemainingDailyQuota()` values | Quota depends on Google account type and usage | Check the Log tab after first sends; quota guard is unit-tested with mocked values |
| OAuth consent screen wording | Controlled by Google and the client's Workspace admin | Review the permission screen during Step 3 |

All sample names, email addresses, inquiry IDs and submissions are fictional sample data. The local harness never contacts Google or any external service.
