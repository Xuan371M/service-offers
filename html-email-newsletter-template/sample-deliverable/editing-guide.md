# Editing Guide — Tidewater Roasters Sample Email Templates

**SAMPLE DATA — fictional client scenario.** Tidewater Coffee Roasters, *The Morning Pour*, Harbor Blend, the cupping event and every date, price and address in these files are invented for the sample. Replace them with your own content before sending.

This guide explains how to edit `newsletter-template.html` and `announcement-template.html` (plus their plain-text twins) without breaking the layout. Both templates are table-based, use inline CSS, contain no external assets (no images, web fonts, tracking pixels or remote stylesheets) and include a dark-mode-safe palette.

## Files in this sample

| File | What it is |
| --- | --- |
| `newsletter-template.html` | Table-based responsive newsletter template (7 editable blocks + preheader) |
| `newsletter-template.txt` | Plain-text version of the newsletter |
| `announcement-template.html` | Shorter announcement template sharing the same visual system (6 editable blocks + preheader) |
| `announcement-template.txt` | Plain-text version of the announcement |
| `editing-guide.md` | This file: block map, tokens, editing rules, colour palette |
| `email-client-test-checklist.md` | Per-client test matrix and pre-send checklist |
| `verify_sample.py` | Offline validator for structure, tokens, links and placeholders |
| `README.md` | Scenario overview and verification record |

## Editing rules (read first)

Every block in both templates is wrapped in an HTML comment that names the block and includes `EDIT:` notes describing exactly what to change and any character limit.

1. **Edit text between tags, not the tags.** Keep every `<table>`, `<tr>`, `<td>` and inline `style="..."` intact. If you paste copy from Word or Google Docs, paste as plain text first so it does not bring in fonts, colours or `<span>` clutter.
2. **Keep `role="presentation"` on every layout table.** It tells screen readers the table is layout, not data.
3. **Replace every `{{TOKEN}}` before sending.** The allowed tokens are listed below; a search for `{{` in the final HTML and plain text should find zero results.
4. **Keep one CTA button per template.** The button is a small nested table (`class="btn"`) with a background colour on both the `<td>` and the `<a>`, and `display:inline-block` with padding on the link. Do not replace it with a plain link or a styled `<button>`.
5. **Keep the hidden preheader div.** It controls the preview line shown next to the subject in the inbox. Edit only the visible text before the `&nbsp;&zwnj;` filler, and keep the filler so email clients do not pull body copy into the preview.
6. **Character limits that keep layouts clean:** subject line ≤ 60 characters (target under 45), preheader 40–90 characters, hero headline ≤ 60 characters, button text ≤ 28 characters, two-column line items ≤ 48 characters.
7. **Use `&amp;` for an ampersand and `&nbsp;` for a non-breaking space** in HTML. The plain-text versions use ordinary characters.
8. **Do not add external assets.** No `<img>`, web fonts, remote CSS, scripts or tracking pixels. If a client later needs a hosted logo or photo, add it as a separate change with `alt` text and explicit width/height so Outlook does not collapse it.
9. **Keep the plain-text file in sync.** Whenever you change copy, links or dates in the HTML, make the same change in the matching `.txt` file. The validator checks that both versions use the same token set.

## Block map — `newsletter-template.html`

| Block | Comment marker | What to edit | Limits / notes |
| --- | --- | --- | --- |
| Preheader | `PREHEADER` | Preview sentence inside the hidden div | 40–90 chars, no line breaks |
| 01 · Masthead | `BLOCK 01 · MASTHEAD` | Brand name, issue line, tagline | Keep the 4px teal accent bar row above |
| 02 · Hero / lead story | `BLOCK 02 · HERO / LEAD STORY` | Eyebrow, headline, greeting, 2 paragraphs, byline | Headline ≤ 60 chars; greeting uses `{{FIRST_NAME}}` |
| 03 · Two-column summary | `BLOCK 03 · TWO-COLUMN SUMMARY` | Column headings and 3 short lines each | Keep `class="stack-column stack-gap"` and `class="stack-column"` on the two cells so they stack at ≤ 600px |
| 04 · Featured product / offer | `BLOCK 04 · FEATURED PRODUCT / OFFER + CTA BUTTON` | Label, product name, description, price line, button text | Exactly one CTA button; link uses `{{SHOP_URL}}` |
| 05 · Event callout | `BLOCK 05 · EVENT / DATE CALLOUT` | Day, month, event title, details, link text | Link uses `{{EVENT_URL}}`; keep the 84px date column |
| 06 · Editor's note | `BLOCK 06 · EDITOR'S NOTE / SIGN-OFF` | Heading, paragraph, signature | 2–3 sentences |
| 07 · Footer | `BLOCK 07 · FOOTER` | "Why you are receiving this" line | Keep address, preferences, unsubscribe and browser links |

To remove a block, delete the whole `<tr>...</tr>` that follows its comment. To add a block, copy an existing `<tr>...</tr>` (for example Block 06) and paste it above the footer row, then update its comment and copy.

## Block map — `announcement-template.html`

| Block | Comment marker | What to edit | Limits / notes |
| --- | --- | --- | --- |
| Preheader | `PREHEADER` | Preview sentence | 40–90 chars |
| 01 · Masthead | `BLOCK 01 · MASTHEAD` | Brand name and right-hand label | Keep the accent bar |
| 02 · Headline and intro | `BLOCK 02 · ANNOUNCEMENT HEADLINE AND INTRO` | Eyebrow, headline, greeting, one paragraph | Headline ≤ 60 chars |
| 03 · Key details table | `BLOCK 03 · KEY DETAILS TABLE` | Three label + value rows | Keep `class="stack-column detail-label dark-link"` on labels and `class="stack-column dark-text"` on values |
| 04 · Single CTA button | `BLOCK 04 · SINGLE CTA BUTTON` | Button text and optional note | Exactly one CTA button; link uses `{{SHOP_URL}}` |
| 05 · Sign-off | `BLOCK 05 · SIGN-OFF` | Closing line and signature | 1–2 sentences |
| 06 · Footer | `BLOCK 06 · FOOTER` | "Why you are receiving this" line | Keep address, preferences, unsubscribe and browser links |

## Token reference

All tokens use the `{{TOKEN}}` format and must be replaced before sending. No token is a live URL.

| Token | Where it appears | Replace with |
| --- | --- | --- |
| `{{FIRST_NAME}}` | Greeting in both HTML and plain-text templates | Your ESP's first-name merge tag, or the subscriber's first name for a one-off send |
| `{{SHOP_URL}}` | Newsletter Block 04 button; announcement Block 04 button and plain text | Product, collection or reservation page URL |
| `{{EVENT_URL}}` | Newsletter Block 05 link and plain text | Event or RSVP page URL |
| `{{WEB_VERSION_URL}}` | Footer "View in browser" link and plain-text header/footer | The ESP's web-version link, or a hosted copy of the email |
| `{{PREFERENCES_URL}}` | Footer "Email preferences" link | Subscription preferences page URL |
| `{{UNSUBSCRIBE_URL}}` | Footer "Unsubscribe" link | Unsubscribe link (ESP merge tag or list-unsubscribe URL) |
| `{{SENDER_ADDRESS}}` | Footer address line | Your business postal address (required in many jurisdictions) |

## Colour palette and dark mode

The templates use a dark outer background in both light and dark modes, so the email looks intentional in dark-mode inboxes even before overrides apply. The white card flips to a dark card via `@media (prefers-color-scheme: dark)` and `[data-ogsc]` rules in the `<style>` block.

| Role | Light mode | Dark mode override | Where |
| --- | --- | --- | --- |
| Outer background | `#0B1220` | `#070C16` | Body table (`email-bg`) |
| Card background | `#FFFFFF` | `#111827` | Container table (`email-card`) |
| Primary text | `#111827` | `#F3F4F6` | Headings, body copy (`dark-text`) |
| Secondary text | `#374151` / `#4B5563` | `#F3F4F6` / `#B6C0CE` | Body copy (`dark-text` / `dark-muted`) |
| Muted text | `#6B7280` | `#B6C0CE` | Captions, footer (`dark-muted`) |
| Accent / links | `#0F766E` | `#5EEAD4` | Brand, links, button fill (`dark-link`) |
| Soft panel | `#E6F4F1` | `#0F2A2A` | Product block and details table (`dark-soft`) |
| Borders | `#DDE3EA` | `#273244` | Card, rules, dividers (`dark-border`) |
| Warm eyebrow | `#B45309` | `#B45309` | Eyebrow labels and date badge |

To change the brand accent, replace `#0F766E` in the inline styles and the button cell, and update `#5EEAD4` in the dark-mode block to a lighter tint of the new accent. Keep at least a 4.5:1 contrast ratio for body text against its background in both modes. The validator checks that the dark-mode media query and the class hooks are present, but contrast should be confirmed visually when you change colours.

## Accessibility notes

- Body copy is 15–16px with 1.55–1.65 line height; links are underlined and descriptive ("See the cupping details", not "click here").
- The CTA button has generous padding (14px × 26px) for a comfortable mobile tap target.
- Headings use real `<h1>` tags; layout tables carry `role="presentation"`.
- Plain-text versions are provided for every template and are checked to contain no HTML tags.
- No text is conveyed by colour alone; the date badge and labels also use words.

## Loading into an email platform

1. In your ESP's template or campaign editor, choose the custom HTML / code block option and paste the full contents of the `.html` file.
2. Paste the matching `.txt` file into the plain-text version field if your ESP supports one (most do).
3. Replace every `{{TOKEN}}` with your ESP's merge tags or real URLs, then send a test to yourself and run through `email-client-test-checklist.md`.
4. If your ESP strips the `<style>` block, the inline styles still render the single-column 600px layout; you lose the mobile stacking and dark-mode overrides. Choose an ESP that allows a `<style>` block in the head for best results.
