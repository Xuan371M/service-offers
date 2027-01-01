# Sample deliverable — The Slow Morning Handbook

A real, worked layout sample for the **Ebook PDF Layout & Typesetting** service. It is a complete 26-page fictional ebook typeset end to end: cover, copyright and sample notice, clickable table of contents, four chapters, callout and worksheet templates, two fillable worksheets, resources page, about page and back cover.

> **Fictional sample:** *The Slow Morning Handbook* by Jordan Avery is an invented manuscript created to demonstrate the layout service. Every name, example, time and routine is fictional. There are no real statistics, testimonials, client names or outcome claims.

## What is in this folder

| File | What it is |
| --- | --- |
| `ebook-layout-sample.pdf` | Print-ready PDF, 26 pages, US Letter (8.5 × 11 in), embedded fonts, clickable table of contents, running headers, page numbers, callout styles and two worksheets |
| `manuscript-style-cleanup-plan.md` | Worked style cleanup plan: audit findings, heading hierarchy, number/time rules, callouts, tables, before/after examples and sign-off checklist |
| `style-sheet.md` | One-page typography and component specification used for the layout |
| `templates/callout-templates.html` | Copy-paste HTML/CSS templates for the three callout styles, checklist, field tables, rating row and worksheet page wrapper |
| `source/manuscript.md` | Full manuscript with YAML front matter and page markers (6,943 words) |
| `source/ebook.css` | Complete stylesheet for pages, headings, body text, tables, callouts, worksheets, cover, TOC and back cover |
| `source/build.mjs` | Reproducible Node build script: renders `source/ebook.html`, checks every page for overflow and prints the PDF with headless Chrome |
| `source/ebook.html` | Generated self-contained HTML used for the PDF export |
| `verify_sample.mjs` | Automated verification: page count, required text, copyright line, TOC titles and page numbers, PDF link annotations, non-blank page renders and source checks |

## Proof points

- **26 pages** — within the 25–50 page scope of the service.
- **Clickable table of contents** — 10 entries; each title appears on the listed page; the PDF contains 10 internal link annotations.
- **Running headers and page numbers** — every interior page carries the book title on the left, the current chapter or section on the right and `Page X of 26` in the footer.
- **Three callout styles** — tip, note and caution boxes used 13 times across the chapters and template page.
- **Two worksheets** — *The evening reset* (2 pages) and *Your morning menu* (2 pages), with labelled fields, tables, checklists and weekly review prompts.
- **Reproducible build** — `node source/build.mjs` regenerates `source/ebook.html` and `ebook-layout-sample.pdf`; the build reports `26 rendered pages, 0 overflowing`.

## Rebuild and verify

From this folder:

```bash
node source/build.mjs
node verify_sample.mjs
```

The build needs Node 24+ and Google Chrome or Chromium (`CHROME_PATH` overrides the binary). Verification needs `pdfinfo`, `pdftotext`, `pdftoppm` (poppler-utils) and Python 3 with Pillow.

## How to reuse this sample as a portfolio piece

1. **Lead with the PDF.** Send `ebook-layout-sample.pdf` or a hosted link to the file; the first three pages (cover, copyright, clickable contents) show the finish quality immediately.
2. **Show the system, not just the result.** Share `style-sheet.md` and the before/after table in `manuscript-style-cleanup-plan.md` so a prospect can see how their own manuscript would be cleaned up and styled.
3. **Offer the source files as proof of reproducibility.** Mention that the PDF is built from Markdown and CSS with a script, so revisions are fast and consistent.
4. **Keep the sample label intact.** Never present the fictional manuscript as a real client book or add invented testimonials. The honest framing — "worked sample, fictional manuscript" — is the point.
5. **Swap in a real project when you have one.** The folder structure and build script can be duplicated for a paying client; replace `manuscript.md`, adjust `ebook.css` tokens for the client's brand and update the cover and copyright pages.
