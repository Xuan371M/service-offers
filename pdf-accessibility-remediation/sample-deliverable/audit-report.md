# Accessibility audit and remediation report — worked sample

**Document:** Harborlight Community Garden — 2026 Workshop Schedule and Volunteer Guide (2 pages, US Letter)
**Sample status:** Fictional document and fictional organization, created for the Fieldnote PDF accessibility remediation portfolio. Link destinations use reserved `example.org` URLs.
**Audit date:** 2026-12-31
**Tools used:** `pdfinfo`, `pdftotext`, `pdftoppm` (Poppler), Python 3 + `pypdf` 7.4.2 (`verify-sample.py`), WCAG 2.x contrast formula, headless Chrome 159 for PDF export and visual inspection.
**Scope:** This is a practical WCAG 2.x-oriented remediation of a short document, not a formal PDF/UA certification or legal compliance statement.

---

## 1. Document accessibility audit

### 1.1 Document facts (measured)

| Check | Before PDF | After PDF |
| --- | --- | --- |
| Page count / size | 2 pages, 612 × 792 pt (Letter) | 2 pages, 612 × 792 pt (Letter) |
| Tagged (`pdfinfo`, `/MarkInfo /Marked`, `/StructTreeRoot`) | Yes — but semantically weak structure | Yes — structured headings, table headers, figure alt, links |
| Document title (`/Title` metadata) | `harborlight-guide-draft` (non-descriptive) | `Harborlight Community Garden — 2026 Workshop Schedule and Volunteer Guide` |
| Document language (`/Lang`) | `en-US` (renderer default; source HTML had no `lang`) | `en` (declared in source as `lang="en"`) |
| Heading tags (`H1`–`H6`) in structure tree | 0 | 1 `H1`, 6 `H2`, 1 `H3` |
| Table cells | 0 `TH`, 30 `TD` | 10 `TH` (5 `/Scope /Column`, 5 `/Scope /Row`), 20 `TD`, all 20 with `/Headers` |
| Image alt text | 1 `Figure`, `/Alt` missing | Image `Figure` carries a descriptive `/Alt` |
| Link annotations | 3 links: "Read more" ×1, "Click here" ×2 | 2 links: "Register for a 2026 workshop", "Sign up for a volunteer shift" |
| Visual order vs tag order | Visual order puts the Location box first; tag order reads the intro paragraphs first | Tag order matches visual top-to-bottom order |

### 1.2 Findings register

| # | Finding | Where | WCAG 2.x reference | Severity | Status after remediation |
| --- | --- | --- | --- | --- | --- |
| F1 | Non-descriptive document title (`harborlight-guide-draft`) | PDF metadata / `<title>` | 2.4.2 Page Titled | High | Fixed — descriptive title set in source and PDF metadata |
| F2 | No heading structure: section titles are styled `div` elements, so the tag tree contains only paragraphs and non-structure wrappers | Entire document | 1.3.1 Info and Relationships, 2.4.6 Headings and Labels | High | Fixed — `h1`, `h2` and `h3` headings in source and tag tree |
| F3 | Table has no header cells: first row is styled bold `td`, no `th` and no scope | Workshop schedule table | 1.3.1 Info and Relationships | High | Fixed — `thead` with 5 `th scope="col"`, row headers with `th scope="row"`, caption added; PDF has 10 `TH` with `/Scope` and `/Headers` references |
| F4 | Informative site-map image has no alt text (`<img>` without `alt`; PDF `Figure` has no `/Alt`) | Garden site map | 1.1.1 Non-text Content | High | Fixed — descriptive alt text on the image and `/Alt` on the PDF `Figure` node |
| F5 | Reading order mismatch: two-column visual layout places "Location and access" top-left, but DOM/tag order reads the right-hand intro column first | Page 1 | 1.3.2 Meaningful Sequence | Medium | Fixed — single-column order matches tag order (Location → About → Map → Schedule) |
| F6 | Low-contrast secondary and caption text: `#A8A8A8` on `#FFFFFF` = **2.38:1**, `#B8B8B8` on `#FFFFFF` = **1.98:1** | Subtitle, intro small text, captions, footer | 1.4.3 Contrast (Minimum) | High | Fixed — `#4B5563` on `#FFFFFF` = **7.56:1** |
| F7 | Low-contrast link text: `#7FC4E8` on `#FFFFFF` = **1.92:1** | Contact and registration links | 1.4.3 Contrast (Minimum), 1.4.1 Use of Color | High | Fixed — `#0B5F58` on `#FFFFFF` = **7.52:1** with underline retained |
| F8 | Low-contrast table header row: `#8CCFC6` on `#F4FAF9` = **1.68:1** | Workshop schedule header row | 1.4.3 Contrast (Minimum) | High | Fixed — `#0F3D3A` on `#E8F3F1` = **10.59:1** |
| F9 | Ambiguous link text: "Read more" and "Click here" (×2) do not describe their destination out of context | Volunteer and contact sections | 2.4.4 Link Purpose (In Context), 2.4.9 Link Purpose (Link Only) | Medium | Fixed — descriptive link text ("Register for a 2026 workshop", "Sign up for a volunteer shift") |
| F10 | Source HTML did not declare a document language (renderer defaulted to `en-US`) | `<html>` element | 3.1.1 Language of Page | Low | Fixed — `<html lang="en">`, PDF `/Lang` = `en` |

### 1.3 Measurements that passed in the original

- Main body text `#333333` on `#FFFFFF` = **12.63:1** (passes 4.5:1).
- Location callout text `#5C3805` on `#FDF4E5` = **9.52:1** (passes 4.5:1).
- Text remained real selectable text in both PDFs (no text baked into images).
- Both PDFs were exported at 2 pages, US Letter, with no clipped content after layout checks.

### 1.4 Audit commands actually run

```bash
pdfinfo before/harborlight-workshop-guide-before.pdf
pdfinfo after/harborlight-workshop-guide-after.pdf
pdftotext before/harborlight-workshop-guide-before.pdf -
pdftotext after/harborlight-workshop-guide-after.pdf -
python3 verify-sample.py
```

`verify-sample.py` result: **47 passed, 0 failed** (full output summarized in section 5).

---

## 2. Reading order and tag fixes

### 2.1 What was wrong

The original page 1 used a two-column CSS grid. The "Location and access" callout was placed visually in the top-left column, while the intro paragraphs sat to its right. In the HTML source the intro came first, so the PDF tag tree and screen-reader order read:

1. Intro paragraphs (3 paragraphs)
2. "Location and access" heading and callout

A sighted reader sees the Location box first; a screen-reader user hears the intro first. The measured offsets from `verify-sample.py` show the mismatch:

- Visual text order (`pdftotext`): `Location and access` at character offset 228, `Harborlight Community Garden opens` at 508.
- Tag-tree order: intro at position 4, `Location and access` at position 7.

In addition, section headings were `<div class="section-title">` elements, so every heading was tagged as a generic paragraph or non-structure wrapper rather than a heading.

### 2.2 What changed

- Rebuilt page 1 as a single logical column: **Location and access → About the 2026 season → Garden site map → Workshop schedule**. Visual order, DOM order and tag order now agree.
- Replaced styled `div` headings with semantic structure: one `<h1>` for the document title, `<h2>` for each section, and `<h3>` for "What to bring". The remediated PDF tag tree contains `H1=1`, `H2=6`, `H3=1`.
- Wrapped content in semantic landmarks (`header`, `main`, `section` with `aria-labelledby`, `footer`), added a table `<caption>`, and kept lists as real lists (`<ul>` → `L`/`LI` tags in the PDF).
- After remediation, visual and tag order agree: `Location and access` precedes the intro in both (`visual: location@221 < intro@527`; `tag order: location@4 < intro@7`).

### 2.3 Verification

- `verify-sample.py` checks structure order against visual order for both PDFs and asserts the before mismatch and the after match.
- Page images rendered with `pdftoppm -png -r 80` were inspected visually to confirm the reading sequence and that no content is clipped.

---

## 3. Alt text for images and table headers

### 3.1 Image alt text

**Before:** the site-map image was `<img class="map" src="../assets/garden-map.png">` with no `alt` attribute. The PDF structure tree contained one `Figure` node with no `/Alt` value, so assistive technology had no description of the map.

**After:**

```html
<img class="map" src="../assets/garden-map.png"
     alt="Site map of Harborlight Community Garden showing raised beds A through F along the top, the tool shed with the sign-in board and first aid kit, the compost area, the water tap, the north gate, and a paved accessible path running from the north gate to the tool shed and beds.">
```

The alt text describes the informative content of the diagram (what is where, and the accessible path) rather than repeating the caption. The remediated PDF's image `Figure` node carries that `/Alt` string; `verify-sample.py` confirms 1 of 2 `Figure` nodes carries `/Alt` (Chrome wraps the `<figure>` element in an outer container node; the image node itself carries the description). The visible `<figcaption>` remains for sighted readers.

**Note for client work:** alt text must be confirmed with the document author. Decorative images should be marked as artifacts or given empty alt text; informative images need a description of their purpose in context.

### 3.2 Table headers

**Before:** the schedule table used a header-looking first row made of `<td>` cells with bold styling. The PDF contained 30 `/TD` cells and 0 `/TH` cells, with no scope and no header-to-data associations.

**After:**

- Added `<caption>2026 workshop dates, times and meeting points</caption>`.
- Wrapped the header row in `<thead>` with five `<th scope="col">` cells: Date, Workshop, Time, Meet at, Details.
- Made each date cell a `<th scope="row">` so the row is identifiable when navigating cell by cell.

Measured PDF result: **10 `TH` cells** — 5 with `/Scope /Column` and 5 with `/Scope /Row` — plus **20 `TD` cells**, all 20 carrying `/Headers` references to the relevant column and row header IDs.

---

## 4. Contrast and link text cleanup

### 4.1 Contrast

WCAG 2.x contrast ratios were computed with the standard relative-luminance formula from the actual colour values in the HTML sources (the script verifies each hex value appears in the corresponding source file).

| Text / element | Before (text on background) | Before ratio | After (text on background) | After ratio |
| --- | --- | --- | --- | --- |
| Body text | `#333333` on `#FFFFFF` | 12.63:1 | `#1F2937` on `#FFFFFF` | 14.68:1 |
| Secondary / sub text | `#A8A8A8` on `#FFFFFF` | **2.38:1 (fail)** | `#4B5563` on `#FFFFFF` | 7.56:1 |
| Image caption | `#B8B8B8` on `#FFFFFF` | **1.98:1 (fail)** | `#4B5563` on `#FFFFFF` | 7.56:1 |
| Link text | `#7FC4E8` on `#FFFFFF` | **1.92:1 (fail)** | `#0B5F58` on `#FFFFFF` | 7.52:1 |
| Table header row | `#8CCFC6` on `#F4FAF9` | **1.68:1 (fail)** | `#0F3D3A` on `#E8F3F1` | 10.59:1 |
| Table row headers | (not header cells) | n/a | `#0F3D3A` on `#F7F4EF` | 10.94:1 |
| Location callout | `#5C3805` on `#FDF4E5` | 9.52:1 | `#5C3805` on `#FDF4E5` | 9.52:1 |
| Accessibility note | `#333333` on `#F7F4EF` | 11.52:1 | `#1F2937` on `#E8F3F1` | 12.95:1 |
| Footer text | `#A8A8A8` on `#FFFFFF` | **2.38:1 (fail)** | `#4B5563` on `#FFFFFF` | 7.56:1 |

Every text/background pair in the remediated source now meets the WCAG 2.x 4.5:1 minimum for normal text (the lowest is 7.52:1). Links also remain underlined, so colour is not the only way to identify them.

### 4.2 Link text

| Before link text | Destination | After link text | Destination |
| --- | --- | --- | --- |
| "Read more" | `https://example.org/harborlight/volunteer-signup` (fictional) | "Sign up for a volunteer shift" | `https://example.org/harborlight/volunteer-signup` (fictional) |
| "Click here" | `https://example.org/harborlight/workshop-schedule` (fictional) | "Register for a 2026 workshop" | `https://example.org/harborlight/workshop-schedule` (fictional) |
| "Click here" | `https://example.org/harborlight/volunteer-signup` (fictional) | (merged with the volunteer sign-up link above) | — |

The remediated PDF has 2 link annotations with descriptive text and no occurrences of "Click here" or "Read more". `verify-sample.py` checks the link annotations and the visible link text in both PDFs.

---

## 5. Remediation checklist and remaining caveats

### 5.1 Completed remediation checklist (sample)

- [x] Document title set to a descriptive name in the source and verified in PDF metadata (`/Title`).
- [x] Document language declared in source (`lang="en"`) and verified in the PDF catalog (`/Lang`).
- [x] Heading hierarchy uses real `h1`/`h2`/`h3` elements; PDF tag tree contains `H1`, `H2`, `H3`.
- [x] Visual reading order and tag-tree reading order match; verified by script and visual inspection.
- [x] Informative image has descriptive alt text in the source and `/Alt` on the PDF `Figure` node; caption remains visible.
- [x] Table has a caption, `th` column headers with `scope="col"`, `th` row headers with `scope="row"`, and data cells associated with headers; verified 10 `TH`, 20 `TD`, all 20 `TD` with `/Headers`.
- [x] All text/background colour pairs meet 4.5:1 (verified 7.52:1–14.68:1 across 8 pairs); links underlined.
- [x] Link text describes each destination; no "Click here" or "Read more" remains.
- [x] Lists use real list markup (`L`/`LI` in the PDF tag tree).
- [x] Both PDFs export cleanly at 2 Letter pages with no clipped content; page images inspected.
- [x] No unfinished-draft or placeholder markers in source or PDFs; sample is labelled fictional in both PDFs.
- [x] Repeatable verification script (`verify-sample.py`) passes 47/47 checks.

### 5.2 Verification output summary

```text
$ python3 verify-sample.py
Fieldnote PDF accessibility remediation — sample verification
================================================================
PASS before PDF has 2 Letter pages — 2 pages, (612.0, 792.0)
PASS before PDF is tagged (MarkInfo/Marked + StructTreeRoot) — tagged
PASS after PDF has 2 Letter pages — 2 pages, (612.0, 792.0)
PASS after PDF is tagged (MarkInfo/Marked + StructTreeRoot) — tagged
PASS before title is non-descriptive — 'harborlight-guide-draft'
PASS after title is descriptive — 'Harborlight Community Garden — 2026 Workshop Schedule and Volunteer Guide'
PASS after PDF language is en — before='en-US', after='en'
PASS before PDF has no heading tags — headings=[]
PASS after PDF has H1, H2 and H3 tags — H1=1, H2=6, H3=1
PASS before table has 0 TH cells and 30 TD cells — TH=0, TD=30
PASS after table has 10 TH cells with Scope (Column/Row) — TH=10, scopes=['/Column' ×5, '/Row' ×5]
PASS after table data cells reference header cells — 20 of 20 TD cells have /Headers
PASS before image has no alt text — Figure Alt values=[None]
PASS after image has descriptive alt text — 1 of 2 Figure nodes carry /Alt
PASS before PDF contains ambiguous link text — Click here=2, Read more=1, link annotations=3
PASS after PDF has descriptive link text and no ambiguous links — link annotations=2
PASS before: visual order places Location first but tag order reads intro first
PASS after: visual and tag order agree (Location before About/intro)
PASS before HTML lacks lang, headings, th and alt
PASS after HTML declares lang, headings, th scope, table caption and img alt
... 8 before colour pairs and 8 after colour pairs checked ...
47 passed, 0 failed
```

### 5.3 Remaining caveats and what a client engagement would add

- **Not a formal conformance audit.** This sample uses practical WCAG 2.x checks (structure tags, reading order, contrast, alt text, link purpose) and does not claim PDF/UA or WCAG 2.2 AA certification. A formal accessibility conformance report (ACR/VPAT) is out of scope and would need validation with dedicated PDF/UA tools such as PAC or veraPDF, which were not available in this environment.
- **Renderer dependency.** Both PDFs were exported from HTML with headless Chrome 159. Chrome emits the observed `H1`/`H2`/`H3`, `TH` with `/Scope`, `/Headers`, `Figure /Alt` and `/Lang` values, but other exporters may tag the same HTML differently. For a client PDF created in Word, InDesign, Acrobat or a scan, remediation would be done in that source tool or with PDF editing tools, then verified with the same script logic.
- **No screen-reader testing.** Tag structure and reading order were verified programmatically and by page inspection, not with NVDA, JAWS or VoiceOver.
- **Alt text needs author confirmation.** The descriptive alt text is based on the fictional diagram; in client work, the author must confirm accuracy and whether any image is decorative.
- **Colour contrast scope.** Ratios were computed for defined text/background pairs in the source; they do not cover anti-aliasing, image content, focus indicators or non-text UI states, which would be checked separately if interactive elements exist.
- **Links are fictional.** Destinations use `example.org` so the sample does not point at real sites; link text and annotations were still verified in the PDF.
- **Simple document only.** This sample has no forms, footnotes, multi-page repeating headers, charts or complex nested tables. Those would need additional checks in a client project and may change the quote.
- **Not legal advice.** Accessibility requirements vary by jurisdiction and by the standards a client is contractually or legally bound to; the client should confirm which standard applies.
