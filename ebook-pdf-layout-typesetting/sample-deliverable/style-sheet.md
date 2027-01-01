# Style sheet — Ebook PDF layout sample

A one-page reference for the typography, components and build rules used in *The Slow Morning Handbook* layout sample. Hand this to a client alongside the first proof so everyone reviews against the same spec.

## Page and grid

| Item | Value |
| --- | --- |
| Trim size | US Letter, 8.5 × 11 in, portrait |
| Margins | Top 0.58 in · Right 0.72 in · Bottom 0.46 in · Left 0.72 in |
| Page model | Fixed-height pages (`.page`) with header, body and footer flex regions; one section per page |
| Running header | Book title left · chapter/section name right · 6.9 pt uppercase · hairline rule below |
| Footer | Book title and "Layout sample" left · `Page X of 26` right · 7 pt |
| Page integrity | Browser layout check before PDF export; every page must report zero overflow |

## Colour palette

| Token | Hex | Use |
| --- | --- | --- |
| Ink | `#1F2937` | Body text, headings |
| Muted | `#6B7280` | Running headers, footers, captions |
| Paper | `#F7F4EF` | Cover background, worksheet label column |
| Teal | `#0F766E` | Rules, accents, TOC page numbers |
| Teal dark | `#0F3D3A` | Chapter titles, primary buttons |
| Teal soft | `#E8F3F1` | Note callout background |
| Tip green | `#DCFCE7` / `#15803D` | Tip callout background / rule |
| Caution amber | `#FEF3C7` / `#B45309` | Caution callout background / rule |
| Line | `#E4DFD5` | Header and footer rules, table borders |
| Table header | `#1F2937` (body) / `#0F3D3A` (worksheet) | Table header rows |

## Typography

| Element | Font | Size / leading | Weight | Notes |
| --- | --- | --- | --- | --- |
| Body | DejaVu Sans, Arial, sans-serif | 9.5 pt / 1.4 | 400 | Paragraph spacing 4.4 pt; no first-line indent |
| Chapter title (H1) | DejaVu Serif, Georgia, serif | 21 pt / 1.12 | 700 | Teal dark, 2 pt teal rule below |
| Section title (H2) | DejaVu Serif, Georgia, serif | 11.8 pt / 1.24 | 700 | Ink, 7 pt space above, 2.5 pt below |
| Cover title | DejaVu Serif, Georgia, serif | 46 pt / 1.04 | 700 | Ink on paper background |
| Cover subtitle | DejaVu Serif, Georgia, serif | 16 pt / 1.35 | 400 | Grey ink |
| Table text | DejaVu Sans, Arial, sans-serif | 7.8 pt / 1.28 | 400 | Header row bold white on dark |
| Worksheet table | DejaVu Sans, Arial, sans-serif | 7.9 pt / 1.28 | 400 | 17 pt minimum row height for hand filling |
| Callout text | DejaVu Sans, Arial, sans-serif | 8.7 pt / 1.38 | 400 | Left 3 pt rule, 4 pt radius |
| Running header | DejaVu Sans, Arial, sans-serif | 6.9 pt | 700 | Uppercase, 0.9 pt letter spacing |
| Footer | DejaVu Sans, Arial, sans-serif | 7 pt | 400 | 0.25 pt letter spacing |

## Heading and copy rules

- **Sentence case** for chapter titles, section headings, worksheet titles and callout labels, except proper nouns.
- **One H1 per opening page**, followed by H2 sections; no skipped heading levels. Step labels use bold inline text, not headings.
- **Numbers:** spell out one through ten in prose; numerals for clock times, table cells, worksheet fields and measurements.
- **Times:** `6:25 a.m.` — lowercase, periods, space before the time.
- **Punctuation:** serial comma; spaced em dashes (` — `); curly apostrophes in typeset text.
- **Checklists:** short imperative sentences ending with a period; square checkbox marker.
- **Tables:** header row always present; sentence-case column labels; empty worksheet cells keep the row height.

## Components

### Callouts

Three variants only:

- **Tip** — practical shortcut; green tint `#DCFCE7`, rule `#15803D`.
- **Note** — context or caveat; teal tint `#E8F3F1`, rule `#0F766E`.
- **Caution** — something that can go wrong; amber tint `#FEF3C7`, rule `#B45309`.

Each callout starts with its bold label (`**Tip:**`, `**Note:**`, `**Caution:**`), stays under two short paragraphs and never nests inside another callout. Copy-paste markup is in `templates/callout-templates.html`.

### Worksheets

Worksheet pages use the `.worksheet` class: dark teal table headers, tinted first column for field labels, 17 pt minimum row height, checkbox lists and section headings sized to fit one page. Worksheet 1 covers the evening reset; Worksheet 2 covers the morning menu and weekly test.

### Table of contents

Generated automatically from page headings that match the contents pattern (`How to use this sample`, `Chapter N`, `Callout and worksheet templates`, `Worksheet N`, `Resources and next steps`, `About this sample`). Each entry is an `<a href="#page-N">` with dotted leader and page number. The sample PDF contains 10 clickable TOC links.

## Build and source files

| File | Purpose |
| --- | --- |
| `source/manuscript.md` | Full manuscript with YAML front matter and `<!-- page -->` markers |
| `source/ebook.css` | Complete stylesheet for pages, type, tables, callouts, worksheets, cover, TOC and back cover |
| `source/build.mjs` | Node build script: renders Markdown to `source/ebook.html`, checks every page for overflow, prints `ebook-layout-sample.pdf` with headless Chrome |
| `source/ebook.html` | Generated, self-contained HTML used for the PDF export |
| `templates/callout-templates.html` | Copy-paste HTML/CSS template for callouts and worksheet components |
| `verify_sample.mjs` | Automated verification of PDF page count, text, links and rendered pages |

Rebuild from the `sample-deliverable/source` folder:

```bash
node build.mjs
```

Requires Node 24+ and Google Chrome or Chromium (`CHROME_PATH` overrides the binary). The build prints the page count, TOC entry count, layout overflow count and PDF byte size.
