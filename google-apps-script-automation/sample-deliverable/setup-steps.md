# Setup Steps for the Client's Google Account

These are the exact steps the client (or the account owner) follows to install the Inquiry Router in their own Google account. The worker never logs in, never creates accounts and never enters credentials; the client performs these steps and clicks through Google's authorization screen themselves.

**Time needed:** about 15 minutes, plus a 5-minute test.
**Prerequisites:** a Google account (personal or Google Workspace) that owns the Google Form and the linked response spreadsheet, and permission to authorize Apps Script triggers and send email from that account.

## Step 1 — Create the Google Form and link it to a spreadsheet

1. Open [Google Forms](https://forms.google.com) and create a blank form (or open the existing inquiry form).
2. Add these questions with these **exact titles** (the script maps fields by title; if you prefer different titles, update the matching `field*` rows on the Config tab afterwards):
   - `Name` — Short answer, required
   - `Email` — Short answer, required, response validation = Text → Email address
   - `Inquiry Type` — Dropdown, required, options: `Custom Order`, `Wholesale`, `Workshop`, `General Question`
   - `Subject` — Short answer, required
   - `Message` — Paragraph, required
3. Open the **Responses** tab → click the Google Sheets icon → **Create a new spreadsheet** → name it, for example, `Inquiry Router — <Studio name>`.

## Step 2 — Add the Apps Script project files

1. In the linked spreadsheet, open **Extensions → Apps Script**. The script editor opens with a default `Code.gs` file.
2. Replace the contents of the default `Code.gs` with the contents of `src/Code.gs` from this sample.
3. Click the **+** next to **Files → Script** and create a new file named `Config` (Apps Script adds `.gs`), then paste the contents of `src/Config.gs`.
4. Open **Project Settings** (gear icon) and tick **Show "appsscript.json" manifest file in editor**.
5. Open the **Editor** tab, select `appsscript.json`, and replace its contents with `src/appsscript.json`. If the studio is not in the US Pacific timezone, change `"timeZone"` in that file and the `timezone` value on the Config tab to the studio's IANA timezone (for example `Europe/London` or `America/New_York`).
6. Press **Ctrl/Cmd + S** (or the Save icon) to save all files.

## Step 3 — Run `setup()` and authorize

1. In the Apps Script editor, choose the function `setup` from the function dropdown and click **Run**.
2. Google shows an authorization prompt the first time:
   - Choose the Google account that owns the spreadsheet.
   - Click **Advanced → Go to <project name> (unsafe)** if the standard warning appears for an unpublished personal script.
   - Review the permissions and click **Allow**. The script requests only three scopes:
     - `spreadsheets.currentonly` — read and write this spreadsheet only;
     - `script.send_mail` — send the acknowledgement, notification and digest emails;
     - `script.scriptapp` — create and manage the three triggers.
3. Wait for the execution to finish. The **Execution log** should show `INFO SETUP — Setup complete: sheets ensured, 0 old trigger(s) removed, 3 triggers installed`.
4. Back in the spreadsheet, confirm these tabs now exist:
   `Config`, `Routing`, `Inbox`, `New Orders`, `Wholesale`, `Workshops`, `Log`, `Email Queue`.
5. In the Apps Script editor, open **Triggers** (clock icon). Confirm three triggers are listed:
   - `onFormSubmit` — From spreadsheet — On form submit
   - `processRetryQueue` — Time-driven — Minutes timer — Every 15 minutes
   - `sendDailyDigest` — Time-driven — Day timer — 8am to 9am

## Step 4 — Replace the sample settings with the client's real details

On the **Config** tab, replace the fictional sample values with real ones:

| Key | What to enter |
| --- | --- |
| `defaultOwner` | The inbox that should receive unrouted inquiries |
| `digestRecipient` | Who receives the daily digest (can be the same inbox) |
| `replyToEmail` | The address customers should reply to |
| `senderName` | The studio's display name on outgoing emails |
| `dryRun` | Leave as `TRUE` for the first test (Step 6), then set `FALSE` |

On the **Routing** tab, set one row per inquiry type with the destination tab name and owner email. Keep the `(Default)` row as the fallback. Destination tabs are created automatically by `setup()` for every tab named on the Routing tab; if a new tab name is added later, re-run `setup()` to create it with headers and the status dropdown.

> The sample `@cedarandclay.example` addresses are fictional and will not receive mail. Replace every one of them before turning `dryRun` off.

## Step 5 — Create the menu (optional)

Close and reopen the spreadsheet. A new **Inquiry Router** menu appears in the menu bar with:

- **Run setup / install triggers** — re-runs the idempotent setup;
- **Process retry queue now** — runs the retry batch immediately;
- **Send daily digest now** — sends the digest without waiting for 8am;
- **Run sample test submission** — adds one clearly labelled sample inquiry so you can verify routing and logging safely.

## Step 6 — Test the workflow end to end

1. **Dry run test.** With `dryRun = TRUE`, submit a test response through the live Google Form (use your own email address). Check:
   - a new row in the correct destination tab with an `INQ-YYYYMMDD-NNNN` ID, `Status = New`, `Ack Sent = Dry run`;
   - `INFO EMAIL_DRY_RUN` rows in the `Log` tab;
   - no email received yet.
2. **Live test.** Set `dryRun = FALSE` on the Config tab. Submit another test response (use a different subject so it is not caught by the duplicate window). Check:
   - the row appears with `Ack Sent = Yes`;
   - the submitter receives the acknowledgement email;
   - the routing owner receives the `[New inquiry]` notification;
   - `Log` shows `EMAIL_SENT` and `INQUIRY_ROUTED`.
3. **Duplicate test.** Submit the same response again within 10 minutes. Confirm no new row appears and `Log` shows `WARN DUPLICATE_IGNORED`.
4. **Invalid email test.** Submit a response with an invalid email if the form validation allows it (or temporarily turn off validation). Confirm the row is saved with `Status = Needs Review`, `Ack Sent = Skipped`, and the owner is notified.
5. **Digest test.** Use **Inquiry Router → Send daily digest now**. Confirm the digest email lists the open counts, the stale list and the queue status. Delete or close the test rows when finished.

## Step 7 — Handover checklist

- [ ] All sample `@cedarandclay.example` addresses replaced on Config and Routing.
- [ ] `dryRun` is `FALSE` after testing.
- [ ] Test rows closed or deleted from the destination tabs, and test log rows noted.
- [ ] Client knows how to read the `Log` tab and the `Email Queue` tab.
- [ ] Client knows how to change routing rows, owner emails, digest hour and batch settings.
- [ ] Client knows the revision window and how to request a change (see `../offer.md`).

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Form submission creates no row | Trigger not installed, or the form is not linked to this spreadsheet | Re-run `setup()`, check the Triggers page, confirm the form's Responses tab points to this spreadsheet |
| Row appears but fields say `(missing)` | Form question titles do not match the `field*` values on Config | Copy the exact question titles into the Config tab |
| `Ack Sent = Skipped` | Submission marked `Needs Review`, invalid email, or `sendAcknowledgement` is not `TRUE` | Check the Notes column and Config |
| Emails stay `Pending` | Low remaining MailApp quota, or a persistent recipient error | Check `Last Error` on Email Queue; wait for quota reset or correct the address |
| Digest not received | No open inquiries or queue items (digest intentionally skipped), or digest went to the wrong recipient | Check `Log` for `DIGEST_SKIPPED` / `DIGEST_SENT`, and `digestRecipient` on Config |
| Authorization warning on first run | Normal for an unpublished script in a personal account | Use **Advanced → Go to project (unsafe)** only if you trust the project owner; for Workspace accounts an admin may need to allow the scopes |
