# Markdown Batch Converter — Sample Deliverable

This folder is a **real, working sample** of the Markdown Batch Converter Setup service. It was built for a clearly fictional client, **Harbor & Pine Studio** (an interior styling studio), and converts four Markdown files into a styled, linked HTML guide plus a print-ready PDF with one command.

> **Sample data notice:** Harbor & Pine Studio is fictional. Every name, date, price, policy and contact detail in `content/` is illustrative sample content created to demonstrate the build, not a real client project.

---

## What is in this folder

| Path | What it is |
| --- | --- |
| `content/01-welcome.md` … `04-faq.md` | The client's Markdown source files with YAML frontmatter (`title`, `description`, `order`, `updated`, `author`). |
| `converter.config.json` | One config file for the guide: site title, tagline, content/output folders, template, stylesheet, print-cover text and PDF file name. |
| `templates/page.html` | The HTML page template with `{{TOKEN}}` placeholders for title, description, navigation, table of contents, content and footer. |
| `styles/styles.css` | The custom stylesheet template: brand palette in `:root`, typography, cards, tables, checklists, responsive rules and `@media print` page rules. |
| `build.mjs` | The one-command build: reads frontmatter, converts Markdown to HTML, writes individual pages, an index, a combined print HTML and (when Chrome/Chromium is available) a PDF, plus `output/build-manifest.json`. Zero npm dependencies. |
| `verify.mjs` | Verifies the built output: pages exist, template tokens were filled, relative links resolve, no unfinished markers, PDF is a valid file. |
| `output/` | The generated result — see below. |

### Generated output (`output/`)

| File | What it is |
| --- | --- |
| `index.html` | Cover/overview page with a card for each document and links to the PDF. |
| `welcome.html`, `working-together.html`, `project-timeline.html`, `faq.html` | One styled HTML page per Markdown file, each with navigation, a table of contents, tables, lists and print-friendly styles. |
| `combined.html` | All documents in one print-ready HTML file with a cover page and a page break before each section. |
| `harbor-and-pine-welcome-guide.pdf` | The 8-page US Letter PDF printed from `combined.html` by headless Chrome. |
| `assets/styles.css` | Copy of the custom stylesheet used by every page. |
| `build-manifest.json` | Build report: source → output mapping, word counts, heading counts, output list and PDF status. |

---

## Requirements

- **Node.js 18 or newer** (tested on Node 24). No `npm install` is needed — the converter has zero dependencies.
- **Google Chrome, Chromium or Microsoft Edge** for the PDF step (optional). If no browser is found, the build still writes every HTML file and notes in the manifest that the PDF was skipped. Set `CHROME_PATH` to point at a specific browser binary.
- Any text editor for the Markdown files and `converter.config.json`.

## Run the build

From this folder:

```bash
node build.mjs
```

Expected output:

```
Built 4 documents from content/ into output/
  01-welcome.md -> welcome.html (411 words)
  02-working-together.md -> working-together.html (463 words)
  03-project-timeline.md -> project-timeline.html (440 words)
  04-faq.md -> faq.html (270 words)
  index.html, combined.html, assets/styles.css, build-manifest.json
  PDF: harbor-and-pine-welcome-guide.pdf (115559 bytes via google-chrome)
```

Useful flags:

```bash
node build.mjs --no-pdf                 # build HTML only
node build.mjs --config=my.config.json  # use a different config file
node verify.mjs                         # verify the built output
```

Open `output/index.html` in a browser to review the guide. To reprint the PDF by hand, open `output/combined.html` in Chrome and choose Print → Save as PDF with background graphics enabled.

---

## Folder and frontmatter conventions

Every Markdown file in `content/` starts with a small YAML frontmatter block between `---` lines:

```markdown
---
title: Welcome to Harbor & Pine Studio
description: How this welcome guide works and what to expect in your first week.
order: 1
updated: 2026-11-18
author: Harbor & Pine Studio
---

# Welcome to Harbor & Pine Studio
...
```

| Field | Required | What it does |
| --- | --- | --- |
| `title` | Recommended | Page title, navigation label, index card heading and combined contents entry. Falls back to the file name. |
| `description` | Recommended | Meta description, page intro under the title, index card summary. |
| `order` | Optional | Sort order in navigation, index and PDF (lowest first; default 9999). |
| `updated` | Optional | Shown as "Updated …" on the page and index card. |
| `author` | Optional | Written into the page's meta author tag. |
| `slug` | Optional | Overrides the output file name. By default `01-welcome.md` becomes `welcome.html` (leading number and dash are stripped). |

### File naming

- Prefix files with two digits to keep the source folder tidy: `01-welcome.md`, `02-working-together.md`.
- The output file name is the slugified file name without the numeric prefix, so links stay short and stable even if you reorder files later.
- Supported Markdown: headings (`#`–`######`), paragraphs, bold, italic, strikethrough, inline code, fenced code blocks, links, images, bullet and numbered lists, task lists (`- [ ]` / `- [x]`), blockquotes, pipe tables, horizontal rules.

### Markdown gotchas

- Put a blank line before and after tables, lists, blockquotes and fenced code blocks.
- Task list items render as styled checkboxes; use `- [ ]` for open items and `- [x]` for done items.
- A `#` heading in the Markdown body is hidden on screen (the page template already prints the title from frontmatter) but stays in the HTML for structure and search engines.

---

## Customize the config (`converter.config.json`)

| Key | What it controls |
| --- | --- |
| `siteTitle` | Guide title shown in the header, index hero and PDF cover. |
| `tagline` | One-line description under the title on the index page and PDF cover. |
| `eyebrow` | Small label above the index title. |
| `author` | Default meta author when a document has no `author`. |
| `footer` | Footer text. |
| `sampleBadge` | Optional banner text shown above every HTML page (leave `""` to hide). |
| `contentDir` / `outputDir` | Source and output folders, relative to `build.mjs`. |
| `template` / `stylesheet` | Paths to the HTML template and stylesheet. |
| `printBrand` / `printNote` | Small brand line and footnote on the PDF cover. |
| `pdf.enabled` | Set `false` to skip PDF generation entirely. |
| `pdf.fileName` | File name for the generated PDF inside `output/`. |
| `pdf.subtitle` | Subtitle used in the combined HTML's document title. |

## Customize the stylesheet (`styles/styles.css`)

Change the palette in `:root` to match the client's brand:

```css
:root {
  --ink: #1f2937;      /* body text */
  --muted: #5b6472;    /* secondary text */
  --teal: #0f766e;     /* accent: links, eyebrows, buttons */
  --teal-dark: #115e59;
  --teal-soft: #e8f3f1; /* callouts, badges */
  --paper: #f7f4ef;    /* page background */
  --card: #ffffff;     /* content surface */
  --line: #e2dcd0;     /* borders and rules */
}
```

The stylesheet includes mobile rules at `640px` and a `@media print` block that hides navigation, removes card borders and starts each combined section on a new page. Adjust fonts by editing the `font-family` stacks in `body`, headings and `code`.

---

## How to adapt this sample for a real client

1. Copy this folder and rename it for the client.
2. Replace the files in `content/` with the client's Markdown. Keep the frontmatter fields; set `order` to control the reading sequence.
3. Update `converter.config.json`: `siteTitle`, `tagline`, `footer`, `pdf.fileName`, and remove `sampleBadge`.
4. Update the palette and fonts in `styles/styles.css`.
5. Run `node build.mjs`, open `output/index.html` and `output/<pdf>`, then run `node verify.mjs`.
6. Zip `output/` (plus `content/`, `build.mjs`, `converter.config.json`, `templates/` and `styles/` so the client can rebuild) and deliver.

## Troubleshooting

- **"No Chrome/Chromium found"** — HTML outputs were still built. Install Chrome or Edge, or set `CHROME_PATH=/path/to/chrome`, then run `node build.mjs` again.
- **Chrome fails with a profile error** — the build uses a fresh temporary profile each run. If a locked profile error still appears, check that `os.tmpdir()` is writable.
- **A page is missing from the output** — confirm the file ends in `.md` and lives directly inside `content/` (subfolders are not scanned in this version).
- **Tables overflow on mobile** — the converter wraps tables in a horizontal scroll container; long unbroken URLs inside cells wrap automatically.

## Verification

```bash
node build.mjs
node verify.mjs
```

`verify.mjs` exits non-zero if any page is missing, a relative link is broken, a banned placeholder marker appears or the PDF is missing/invalid. The delivered sample was verified with these two commands plus headless Chrome checks at 390px and 1280px (no console errors, no horizontal scroll) and a visual review of the rendered PDF pages.
