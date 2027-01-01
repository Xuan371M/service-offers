# ESP Setup Guide — Harborlight Studio Welcome Sequence

**SAMPLE DATA — fictional client scenario.** Harborlight Studio is invented for this sample. The platform steps below describe the general workflow for loading the five emails into an email service provider (ESP); interfaces change, so confirm labels in your own account.

## Before you start

1. Open the `emails/` folder. You have five plain-text files (`.txt`) and five matching HTML files (`.html`), numbered 01–05 in send order.
2. Read `subject-lines.md` for the subject line and preview text of each email.
3. Read `automation-timing-map.md` for the trigger, delays and exit condition.
4. Decide how you will replace the tokens below. You can do a find-and-replace in a copy of the files, or paste the tokens into your ESP's custom-field / link fields and map them there.

### Token replacement table

| Token | Where it appears | Replace with |
| --- | --- | --- |
| `{{FIRST_NAME}}` | Greeting in all five emails | Your ESP's subscriber first-name merge tag (for example MailerLite's `{$name}` merge field or Kit's subscriber first-name merge tag). If your ESP uses different syntax, replace the token with its merge tag. |
| `{{LEAD_MAGNET_URL}}` | Email 1 CTA button and link | The direct URL to The Golden Hour Shot List PDF (or the delivery page that hosts it). |
| `{{BLOG_POST_URL}}` | Email 2 CTA button and link | The URL of the field-notes article about metering for golden hour. |
| `{{BEHIND_SCENES_URL}}` | Email 3 CTA button and link | The URL of the behind-the-scenes settings walkthrough. |
| `{{CHECKOUT_URL}}` | Emails 4 and 5 CTA buttons and links | The checkout or sales page URL for The Natural Light Portrait Course ($149 in this sample). |
| `{{SITE_URL}}` | Used in the setup notes and sample links | Your website's base URL (for example `https://harborlight.example`). |
| `{{UNSUBSCRIBE_URL}}` | Footer link in every email | Your ESP's unsubscribe-link merge tag or the ESP's built-in unsubscribe field. Do not leave this as a literal token in a sent email. |
| `{{SENDER_ADDRESS}}` | Footer in every email | The business mailing address required in your jurisdiction (for example a street address or PO box). |

> **Important:** these are documented placeholder tokens for the sample. Before the sequence is loaded and sent to real subscribers, every token must be replaced with a real value or the ESP's own merge tag. Never send an email containing an unreplaced placeholder token.

## Option A — MailerLite

MailerLite's automation builder lets you create an automation with a "joins group" trigger and a sequence of emails and delays. Check your plan's automation limits before you start (MailerLite's pricing page lists automation allowances by plan, checked December 2026).

1. **Create a group.** In MailerLite, go to **Subscribers → Groups** and create a group named `golden-hour-welcome`. Add it to the signup form or lead-magnet delivery form so new subscribers join it automatically.
2. **Create the automation.** Go to **Automations → Create automation**. Choose the trigger **Joins group** and select `golden-hour-welcome`.
3. **Add Email 1.** Add an **Email** step right after the trigger (no delay). Name it `01 — Your Golden Hour Shot List is here`.
   - Open the email editor and switch to the **Custom HTML** editor. Paste the contents of `emails/01-golden-hour-shot-list.html`, replacing the tokens first.
   - Set the subject to **Your Golden Hour Shot List is here** and the preview text to **Plus the one setting to check before you head out.**
   - In the **Plain text** tab, paste `emails/01-golden-hour-shot-list.txt` with the tokens replaced.
4. **Add the delay and Email 2.** Add a **Delay** step set to **1 day**, then an Email step named `02 — The 20-minute golden hour window`. Paste `emails/02-golden-hour-window.html` and `.txt`, set the subject and preview text from `subject-lines.md`.
5. **Add the delay and Email 3.** Add a **Delay** step set to **2 days**, then an Email step named `03 — Why your sunset photos look flat`. Paste `emails/03-flat-sunset-photos.html` and `.txt`.
6. **Add the delay and Email 4.** Add a **Delay** step set to **2 days**, then an Email step named `04 — A calmer way to shoot portraits`. Paste `emails/04-natural-light-portrait-course.html` and `.txt`.
7. **Add the delay and Email 5.** Add a **Delay** step set to **3 days**, then an Email step named `05 — Your golden hour questions, answered`. Paste `emails/05-golden-hour-questions.html` and `.txt`.
8. **Add the exit rule.** In the automation settings, add an exit rule for subscribers who join the group `customer-portrait-course` (or the tag you use for course buyers), so buyers stop receiving the remaining welcome emails.
9. **Test.** Send each email to yourself or a test group using MailerLite's test-send feature. Check that the CTA button links resolve, the footer address and unsubscribe link render, and the email looks right on a phone. Then activate the automation.

## Option B — Kit (formerly ConvertKit)

Kit's Visual Automations let you trigger a sequence from a form or tag, add emails and add delays. Kit's pricing feature comparison (checked December 2026) lists the Visual Automation builder and automated email sequences as unavailable on the Free plan, so you need a paid Kit plan (Creator or Pro) to run this automation.

1. **Create a tag or form trigger.** In Kit, create a tag named `golden-hour-welcome` and connect it to your lead-magnet form (or use the form itself as the trigger). Confirm new subscribers receive the tag when they sign up.
2. **Create a Visual Automation.** Go to **Automations → Visual Automations → New automation**. Set the trigger to **Joins a form** or **Gets a tag** for `golden-hour-welcome`.
3. **Add Email 1.** Add an email step immediately after the trigger. Name it `01 — Your Golden Hour Shot List is here`. Paste the HTML from `emails/01-golden-hour-shot-list.html` into the custom HTML editor (or paste the text into the editor and add the CTA button with the link), replace tokens, and set the subject and preview text from `subject-lines.md`. Paste the matching `.txt` body into the plain-text field if your editor has one.
4. **Add delays and Emails 2–5.** Add a **Delay** step of **1 day** before Email 2, **2 days** before Email 3, **2 days** before Email 4, and **3 days** before Email 5. Paste the matching HTML and plain-text files and set each subject and preview text.
5. **Add the exit rule.** Add a rule so subscribers who get the tag `customer-portrait-course` (or purchase the course) exit the automation.
6. **Test.** Send test emails to yourself, check the CTA buttons, footer, unsubscribe link and mobile layout, then set the automation live.

## Option C — Other ESPs

The sequence is platform-neutral. In any ESP that supports HTML and plain-text emails and an automation with delays:

1. Create a group, tag or form trigger named `golden-hour-welcome`.
2. Create an automation triggered when a subscriber joins that group/tag.
3. Add Email 1 immediately, then delays of 1 day, 2 days, 2 days and 3 days before Emails 2, 3, 4 and 5.
4. For each email: paste the HTML file into the HTML/custom-code editor, paste the plain-text file into the plain-text editor, and enter the subject line and preview text from `subject-lines.md`.
5. Replace every token in the table above using your ESP's merge tags and the client's real URLs.
6. Add an exit condition for course buyers (tag or segment), test-send each email, and check the unsubscribe and sender-address fields.

## Test-send checklist

- [ ] All five emails received in the test inbox in the right order (Email 1 arrives immediately; delays are configured as 1, 2, 2 and 3 days).
- [ ] Each subject line and preview text matches `subject-lines.md`.
- [ ] Each email has exactly one CTA button in the HTML version and one CTA link in the plain-text version, and the link resolves to the correct page.
- [ ] Email 1's download link opens The Golden Hour Shot List.
- [ ] `{{FIRST_NAME}}`, `{{LEAD_MAGNET_URL}}`, `{{BLOG_POST_URL}}`, `{{BEHIND_SCENES_URL}}`, `{{CHECKOUT_URL}}`, `{{SITE_URL}}`, `{{UNSUBSCRIBE_URL}}` and `{{SENDER_ADDRESS}}` are all replaced (search the sent test email for double braces).
- [ ] Unsubscribe link works and the sender mailing address appears in the footer.
- [ ] Layout is readable on a phone-width preview (buttons not cut off, text not overflowing).
- [ ] Exit rule removes a test buyer from the sequence.

*Platform interfaces and plan limits change. The MailerLite and Kit notes above reflect the general workflow and plan feature lists checked in December 2026; confirm current fields and plan limits in your own account before launch.*
