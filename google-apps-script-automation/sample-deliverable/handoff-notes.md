# Handoff Notes — Inquiry Router Sample

**Deliverable:** one-workflow Google Apps Script automation, built as a real, complete sample for the "Google Apps Script Automation (One Workflow)" service offer.
**Sample client:** Cedar & Clay Studio — a fictional sample studio. Every name, email address, inquiry ID and submission in this folder is fictional sample data.

## What the client receives

| File / folder | What it is |
| --- | --- |
| `workflow-spec.md` | Workflow spec and trigger design: scenario, success criteria, data flow, sheet schema, trigger table, processing rules, quotas, error matrix, acceptance criteria |
| `src/Code.gs` | The tested Apps Script logic: `onFormSubmit`, `processRetryQueue`, `sendDailyDigest`, `setup`, `onOpen`, `runSampleTest` and helpers |
| `src/Config.gs` | Default settings, sheet names, headers, status list, config notes and sample routing table |
| `src/appsscript.json` | V8 manifest with the three required OAuth scopes and timezone |
| `setup-steps.md` | Click-by-click setup for the client's own Google account, including authorization, testing and troubleshooting |
| `tests/run-tests.mjs` | Node test harness with mocks of the Apps Script services used, exercising 14 scenarios |
| `tests/test-output.txt` | Raw output of the last local test run (14 passed, 0 failed) |
| `test-run-evidence.md` | What was tested, how, the captured output, and what could not be tested in Google's cloud |
| `handoff-notes.md` | This file |

## How the workflow runs day to day

1. A customer submits the Google Form.
2. The installable form-submit trigger runs `onFormSubmit`, which validates the fields, checks for duplicates, routes the row to the tab named on the Routing tab, assigns an inquiry ID, and sends (or queues) the acknowledgement and owner notification emails.
3. Every event is written to the `Log` tab in one batched append per run.
4. Every 15 minutes, `processRetryQueue` retries pending queued emails in batches of 20, stops before MailApp quota runs low and marks an email `Failed` after 5 attempts.
5. At the configured hour each day, `sendDailyDigest` emails the open counts by tab, stale inquiries past 48 hours and the queue status. When there is nothing open or queued, it skips the email and logs `DIGEST_SKIPPED`.
6. The owner works from the destination tabs, changing the `Status` dropdown as inquiries progress (`New → In Progress → Waiting on Client → Closed`, or `Needs Review` for incomplete submissions).

## How to change common settings

| To change… | Edit this |
| --- | --- |
| Who owns a type of inquiry, or which tab it routes to | Add or edit a row on the **Routing** tab (keep one `(Default)` row) |
| Who gets the daily digest | `digestRecipient` on the **Config** tab |
| Reply-to address or sender name | `replyToEmail` / `senderName` on the **Config** tab |
| Turn emails off during testing | Set `dryRun` to `TRUE` on the **Config** tab |
| Duplicate window | `duplicateWindowMinutes` on the **Config** tab |
| Stale follow-up threshold | `staleFollowUpHours` on the **Config** tab |
| Retry batch size, attempts or quota guard | `batchSize`, `maxAttempts`, `minRemainingQuota` on the **Config** tab |
| Digest hour or timezone | `digestHour`, `timezone` on the **Config** tab, and `timeZone` in `appsscript.json`; re-run `setup()` after changing `digestHour` or `timezone` so the trigger is recreated |
| Form question titles | The matching `field*` rows on the **Config** tab |
| Add a new destination tab | Add it to the Routing tab, then run **Inquiry Router → Run setup / install triggers** to create the tab with headers and status dropdown |

## What was verified — and what was not

**Verified locally (real command output in `tests/test-output.txt`):**
- The real `Config.gs` and `Code.gs` files run in Node with faithful mocks of SpreadsheetApp, MailApp, LockService, ScriptApp, Utilities, Logger and the menu UI.
- 14 test scenarios passed: manifest scopes, idempotent setup and triggers, valid routing and both emails, routing to every tab plus unknown-type fallback, duplicate protection, invalid-email handling, failure queueing and retry, low-quota queueing, max-attempt failure marking, 20-email batching across two runs, dry-run mode, daily digest counts and skip-when-empty, script-lock skip behaviour, and the menu / sample test helper.

**Not verified in Google's cloud (account rail):**
- No Apps Script project was created and no OAuth authorization was completed, because that requires the client's Google account and is an account rail under the queue rules.
- Real trigger execution, real Gmail delivery, Google's live MailApp quota values and the OAuth consent screen text were not exercised here. The client verifies these in `setup-steps.md` Step 6 (dry run first, then live test, duplicate test, invalid-email test, digest test).
- The sample's local harness uses the same entry-point functions and sheet layout that the client's spreadsheet will use, so the first live test should behave the same way; any environment-specific difference (for example a Workspace admin blocking the `script.send_mail` scope) shows up at authorization or first send and is covered in the troubleshooting table.

## Known limitations and scope boundaries

- **One workflow, one form.** This build handles a single Google Form linked to one spreadsheet. Additional forms or multi-step workflows are a separate scope quoted per workflow.
- **Email only.** No SMS, Slack, CRM or third-party API calls; the script makes no external network requests beyond Gmail via `MailApp`.
- **Attachments are not downloaded.** File-upload questions appear as links in the response; the script does not copy or archive attachments.
- **Duplicate detection** is based on the same email address and subject inside the window; two different customers with the same generic subject are only duplicates if the email also matches, and a repeat from the same email with a new subject is treated as a new inquiry.
- **Google quotas apply.** MailApp daily recipient quotas depend on the Google account type; the script stops before the configured reserve and queues the rest for later.
- **No data migration.** Existing rows in the old response sheet are not moved into the destination tabs; the client decides whether to import them.
- **Not professional advice.** This is a spreadsheet and email automation, not legal, tax, financial or data-protection advice. The client is responsible for how they store and process customer data in their Google account.
- **Support window:** per the service offer, the build includes the revision rounds stated in the accepted proposal. Changes beyond the agreed scope are quoted separately.

## Data, privacy and security notes

- All data stays inside the client's own Google account and spreadsheet. The script uses `spreadsheets.currentonly` (this spreadsheet only), `script.send_mail` (send email as the authorizing user) and `script.scriptapp` (manage its own triggers).
- No API keys, tokens, passwords or external endpoints are used or stored.
- The sample files contain only fictional `@example.com` / `@cedarandclay.example` addresses. No real customer data is included.

## Reusing this sample as a portfolio piece

- The sample is self-contained: `workflow-spec.md`, `src/`, `setup-steps.md` and the captured test output can be shown to a prospective client as proof of the exact deliverable.
- Keep the fictional-client label on anything you show publicly ("Cedar & Clay Studio — fictional sample"), and do not imply it is a paying client or claim revenue results from it.
- To adapt it for a new client, change the routing rows, email templates in `processSubmission_`, field names in Config and the sheet names in `Config.gs`; re-run `node tests/run-tests.mjs` after any logic change before deploying.
