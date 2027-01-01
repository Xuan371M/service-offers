# Email Client Test Checklist — Tidewater Roasters Sample Templates

**SAMPLE DATA — fictional client scenario.** Use this checklist for the sample templates or any client build.

## What was verified locally (and what was not)

Local checks were run on **2026-12-31**:

- Both HTML templates rendered in headless Chromium at 1280px, 600px and 390px widths: no console errors, no horizontal scroll, single-column stack at ≤ 600px, dark-mode CSS rules present.
- `python3 verify_sample.py` passed every structural, token, link and placeholder check.
- File sizes measured: `newsletter-template.html` ≈ 17.5 KB and `announcement-template.html` ≈ 13.5 KB — both far below Gmail's 102 KB clipping threshold.
- Plain-text versions checked for matching tokens and no HTML tags.

**Not performed:** live inbox tests in real email clients. No email account was created, no email was sent, and no ESP login was used. Before any real send, the client (or Lawrence) must run the tests below from their own email account and ESP. Record the date and result for each row; do not mark a row as passed unless you actually checked it.

## Client test matrix

Send one test of each template to an inbox on each client below. Tick each cell only after checking it in that client.

| Client | Layout at desktop width | Stacks at ≤ 600px | Dark mode readable | CTA button visible and tappable | Links open correctly after token replacement | Preheader shows correctly | Result / date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Gmail — web | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Gmail — iOS app | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Gmail — Android app | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Apple Mail — macOS | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Apple Mail — iOS | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Outlook for Microsoft 365 — Windows | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Outlook.com — web | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Outlook — Mac | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Yahoo Mail — web | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Samsung Email — Android | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Your ESP's preview / inbox test (name: ______) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |

## Pre-send checklist

### Content and tokens

- [ ] Every `{{TOKEN}}` in both `.html` files and both `.txt` files has been replaced. Search for `{{` and confirm zero matches.
- [ ] Subject line is ≤ 60 characters (target under 45) and does not use false urgency or misleading claims.
- [ ] Preheader is 40–90 characters and reads as a continuation of the subject line.
- [ ] Every link opens the intended page in a private browser window and the destination matches the link text.
- [ ] The sender name, reply-to address and `{{SENDER_ADDRESS}}` postal address are correct and belong to the sender.
- [ ] The unsubscribe and preferences links work and are honoured by the ESP.
- [ ] Plain-text versions contain the same dates, prices, links and sign-off as the HTML versions.
- [ ] No leftover sample data (Tidewater Roasters, Harbor Blend, Harbor Lane, sample prices or dates) remains in a client build.

### Rendering and layout

- [ ] Desktop clients show the 600px card centred on the dark background with no horizontal scrollbar.
- [ ] At ≤ 600px the two-column summary (newsletter) and the label/value details rows (announcement) stack into a single column.
- [ ] Headline wraps cleanly at 320px width without clipping or overflow.
- [ ] The CTA button is visible, high-contrast and at least ~44px tall on mobile; the whole button is tappable.
- [ ] Outlook desktop shows square button corners and no rounded card corners — acceptable degradation, layout still aligned.
- [ ] Toggle dark mode in every client that supports it (or set the device/OS to dark): body text, muted text, links and the soft panel stay readable; nothing becomes dark text on a dark background.
- [ ] Images-off mode: no content is lost because the templates use no images. If a logo image is added later, check its `alt` text and dimensions with images blocked.
- [ ] In Gmail web, the "Message clipped" notice does not appear (file size is far below the 102 KB limit).
- [ ] Forward the test email and confirm the layout survives forwarding in at least Gmail and Apple Mail.

### Deliverability and compliance basics

- [ ] The ESP's spam/quality check (if any) shows no blocking issues from the template HTML.
- [ ] Only one clear CTA per template; no shortened links unless the ESP's own domain is used.
- [ ] The email includes a plain-text alternative and a working one-click or link unsubscribe.
- [ ] Recipients have consented to receive the email; the "why you are receiving this" footer line is accurate.
- [ ] No claims, prices, dates or guarantees appear that the client cannot stand behind.

## Known limitations to record

- Some email clients ignore `@media` rules and show the fixed 600px layout on mobile (it scales down but does not stack).
- Outlook desktop ignores `border-radius`; corners render square.
- Dark-mode handling varies by client: the `@media (prefers-color-scheme: dark)` and `[data-ogsc]` rules cover the major dark-mode clients, but Gmail's app may apply its own colour inversion — check visually and adjust the palette if needed.
- No tracking pixel, open tracking or click tracking is embedded; add those through the ESP if the client wants them.

## Sign-off

- **Tested by:** ____________________  **Date:** __________
- **ESP and sending domain:** ____________________
- **Newsletter template:** ☐ Passed  ☐ Passed with notes: ____________________
- **Announcement template:** ☐ Passed  ☐ Passed with notes: ____________________
