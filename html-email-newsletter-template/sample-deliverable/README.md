# Sample Deliverable — Responsive HTML Email Templates (Tidewater Coffee Roasters)

**SAMPLE DATA — fictional client scenario.** Tidewater Coffee Roasters, *The Morning Pour*, Harbor Blend coffee, the cupping event, prices, dates and the address at 14 Harbor Lane are all invented for this sample. No real client, customer, product or company is represented. Replace every sample detail before using a template for a real send.

This folder is a real, complete worked artifact that shows exactly what the **HTML Email Newsletter Template Build** service delivers: two production-ready, table-based responsive email templates (a monthly newsletter and a short announcement), matching plain-text versions, an editing guide, a per-client test checklist and an offline validator.

## The fictional scenario

Tidewater Coffee Roasters is a small fictional roastery that sends a monthly newsletter called *The Morning Pour* to subscribers and occasional short announcements about orders and café hours. The sample build includes:

- **Monthly newsletter** (`newsletter-template.html`) — masthead, hero story, two-column "what's brewing" summary, featured product block with a single CTA button, event callout, editor's note and footer. Seven editable blocks plus a hidden preheader.
- **Announcement** (`announcement-template.html`) — masthead, announcement headline, three-row key-details table, single CTA button, sign-off and footer. Six editable blocks plus a hidden preheader.
- **Plain-text versions** (`newsletter-template.txt`, `announcement-template.txt`) — paste-ready text alternatives that mirror the HTML content and use the same tokens.

## Files

| File | What it is |
| --- | --- |
| `README.md` | This file: scenario, file index, verification record, how to adapt |
| `newsletter-template.html` | Table-based responsive newsletter template (7 blocks + preheader, one CTA) |
| `newsletter-template.txt` | Plain-text newsletter version |
| `announcement-template.html` | Table-based responsive announcement template (6 blocks + preheader, one CTA) |
| `announcement-template.txt` | Plain-text announcement version |
| `editing-guide.md` | Block maps, token table, editing rules, colour palette and dark-mode notes |
| `email-client-test-checklist.md` | Per-client test matrix and pre-send checklist (live inbox tests still to run) |
| `verify_sample.py` | Offline validator (standard library only) |

## What makes these templates production-ready

- **Table-based layout** with `role="presentation"` on every layout table; nested tables only where needed (button, two-column summary, details table).
- **Inline CSS on every styled element** so the design survives ESPs that strip or ignore `<style>` blocks. A small `<style>` block adds the responsive stacking rules and dark-mode overrides.
- **Responsive at ≤ 600px:** the outer card becomes fluid, padding tightens, the newsletter's two-column summary and the announcement's label/value rows stack into a single column, and the CTA button stretches to the full card width.
- **Dark-mode-safe colours:** the outer background is dark navy in both modes; the card flips from white to dark grey, text flips to light, links flip to a light teal and the soft panel flips to deep teal, using `@media (prefers-color-scheme: dark)` and `[data-ogsc]` / `[data-ogsb]` hooks.
- **No external assets:** no images, web fonts, remote stylesheets, scripts, iframes or tracking pixels. Nothing to host, nothing to break when images are blocked, and no external requests.
- **Editable content blocks and comments:** every block is preceded by an HTML comment naming the block, what to edit and any character limit. The block maps in `editing-guide.md` match the comments in the files.
- **Hidden preheader** in each template so the inbox preview line is controlled.
- **Bulletproof CTA button:** a nested table with background colour on the cell and the link, inline padding and `display:inline-block`, plus a mobile rule that makes it full-width. Exactly one CTA per template.
- **Plain-text alternatives** for both templates, checked to carry the same tokens and no HTML tags.
- **Documented tokens only:** `{{FIRST_NAME}}`, `{{SHOP_URL}}`, `{{EVENT_URL}}` (newsletter), `{{WEB_VERSION_URL}}`, `{{PREFERENCES_URL}}`, `{{UNSUBSCRIBE_URL}}`, `{{SENDER_ADDRESS}}`. All are listed in `editing-guide.md`; none is a live URL.
- **Accessibility basics:** real headings, 15–16px body text with generous line height, underlined descriptive links, 14px × 26px button padding and `role="presentation"` on layout tables.

## Verification record (run 2026-12-31)

| Check | Command / method | Result |
| --- | --- | --- |
| File completeness | `python3 verify_sample.py` presence check | All 8 required files present |
| Structure, inline CSS, no external assets | `python3 verify_sample.py` | PASS — table-based, inline styles present, zero `<img>`/`<script>`/`<link>`/`http(s)` references |
| Dark-mode and responsive hooks | `python3 verify_sample.py` | PASS — `color-scheme` meta, `prefers-color-scheme` and `[data-ogsc]` rules, `max-width: 600px` rule and `stack-column` usage found |
| CTA buttons | `python3 verify_sample.py` | PASS — exactly one `data-cta="true"` bulletproof button per template |
| Tokens and plain text | `python3 verify_sample.py` | PASS — only documented tokens used; HTML and plain-text token sets match; no HTML tags in plain text |
| Placeholder and urgency scan | `python3 verify_sample.py` | PASS — no lorem/TODO/TBD/FIXME and no false-urgency wording |
| HTML tag balance and duplicate attributes | `python3 verify_sample.py` | PASS — balanced tags, no duplicate attributes |
| Browser render | Headless Chromium at 1280px, 600px and 390px (local file and local HTTP) | PASS — zero console errors, no horizontal scroll, columns stack at ≤ 600px |
| File size vs Gmail clipping | `ls -l` / validator | PASS — newsletter ≈ 17.5 KB, announcement ≈ 13.5 KB (well under 102 KB) |
| Live inbox tests | Not performed — no email account created or used | Run `email-client-test-checklist.md` before any real send |

## Reproduce the checks

```bash
cd sample-deliverable
python3 verify_sample.py
```

The validator uses only the Python standard library and exits non-zero if any check fails.

## How to adapt this sample for a real client

1. Copy the folder into a new private client folder (do not edit the sample itself for client work).
2. Replace the sample copy block by block using `editing-guide.md`; keep the table structure, inline styles and block comments.
3. Replace the palette in the inline styles and the dark-mode overrides with the client's brand colours; check contrast in both modes.
4. Replace every `{{TOKEN}}` with the client's URLs or ESP merge tags, then update the matching plain-text files.
5. Run `python3 verify_sample.py` and fix anything it flags.
6. Send test emails through the client's own ESP and record the results in `email-client-test-checklist.md` before the client sends to their list.

## What is not included

- Sending email, uploading to an ESP, managing subscriber lists or accessing any email account.
- Hosting images, fonts or landing pages (none are needed for these templates).
- Copywriting beyond sample copy, deliverability consulting, list cleaning or tracking setup.
- Legal, privacy or compliance advice. The footer structure includes address, preferences and unsubscribe lines, but the client remains responsible for consent, sender-identification and privacy compliance in their jurisdiction.
