# Sample Deliverable — Inquiry Router (Google Apps Script)

This folder is the **worked sample** for the Google Apps Script Automation service offer in `../offer.md`. It is a real, complete one-workflow automation — not a description — built around a clearly labelled **fictional sample client, Cedar & Clay Studio**. Every name, email address, inquiry ID and submission is fictional sample data.

## What it does

One Google Form feeds one bound Google Sheet. An installable form-submit trigger validates and routes each response to the right tab, assigns an `INQ-YYYYMMDD-NNNN` ID, sends the submitter an acknowledgement and the routing owner a notification, queues any failed or quota-blocked email, retries the queue every 15 minutes in batches, and emails a daily digest of open and stale inquiries. Every step is logged to a `Log` tab in a single batched append per run.

## File map

| Path | Purpose |
| --- | --- |
| `workflow-spec.md` | Workflow spec and trigger design: scenario, criteria, data flow, sheet schema, triggers, processing rules, quotas, error matrix, acceptance criteria |
| `src/Code.gs` | Apps Script logic: `onFormSubmit`, `processRetryQueue`, `sendDailyDigest`, `setup`, `onOpen`, `runSampleTest`, helpers |
| `src/Config.gs` | Default settings, sheet names, headers, status list and sample routing table |
| `src/appsscript.json` | V8 manifest with `script.send_mail`, `script.scriptapp` and `spreadsheets.currentonly` scopes |
| `setup-steps.md` | Step-by-step setup for the client's own Google account, test plan and troubleshooting |
| `tests/run-tests.mjs` | Node test harness running the real `.gs` files against Apps Script service mocks |
| `tests/test-output.txt` | Captured output of the last test run: 14 passed, 0 failed |
| `test-run-evidence.md` | What was tested, the raw output, and what was not tested in Google's cloud |
| `handoff-notes.md` | Operations guide, settings reference, limitations, privacy notes and portfolio guidance |

## Run the local tests

```bash
cd sample-deliverable
node tests/run-tests.mjs
```

Expected: 14 lines starting with `PASS` and a final `14 passed, 0 failed` line (exit code 0). No dependencies are required beyond Node 18+.

## Deploy to a client's Google account

Follow `setup-steps.md`. In short:

1. Create the Google Form with the exact question titles (`Name`, `Email`, `Inquiry Type`, `Subject`, `Message`) and link responses to a new Google Sheet.
2. In the spreadsheet open **Extensions → Apps Script**, paste `src/Code.gs` and `src/Config.gs`, enable the manifest and paste `src/appsscript.json` (adjust timezone if needed).
3. Run `setup()` and have the client approve the three permissions themselves.
4. Replace the fictional `@cedarandclay.example` addresses on the `Config` and `Routing` tabs.
5. Test in dry-run mode (`dryRun = TRUE`), then turn `dryRun` off and run the live, duplicate, invalid-email and digest tests.

## Scope match

This sample covers the **Standard** tier in `../offer.md` ($450): one form, one spreadsheet, up to five inquiry types routed to tabs, acknowledgement + owner notification emails, duplicate protection, error queue with retry batching and quota guard, daily digest, logging, status dropdowns, setup guide, local test evidence and handoff notes. It uses no external services, API keys or credentials.

## Sample data notice

All email addresses (`@cedarandclay.example`, `@example.com`), the studio name, inquiry IDs and submission text are fictional and exist only to demonstrate the workflow. Replace them with the client's real settings before going live.
