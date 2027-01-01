# Sample deliverable — Brand Style Guide One-Pager

This folder is a **real, finished brand style guide one-pager** produced for a fictional brand, so a prospective client can see exactly what the paid service delivers before they book. It is the reference implementation for the workflow in `../delivery-checklist.md` and matches the Standard tier scope in `../offer.md`.

> **Fictional sample data.** Larkspur Coffee Roasters, Cedar Hollow, OR, its logo, palette, typography choices, voice examples and every line of copy are invented for portfolio demonstration. No real client, testimonial, case study or result is represented.

## What is inside

| File | What it is |
| --- | --- |
| `brand-style-guide-sample.html` | The finished one-pager as self-contained HTML/CSS with inline SVG logo artwork — print-ready at US Letter and readable on screen |
| `brand-style-guide-sample.pdf` | One-page US Letter PDF rendered from the HTML with headless Chrome (`612 × 792 pts`, 1 page) |
| `brand-style-guide-sample.png` | 1020 × 1320 PNG preview rendered from the PDF with `pdftoppm` (visually inspected) |
| `logo-sample.svg` | Primary horizontal logo lockup (Larkspur Indigo on light backgrounds) — original artwork, vector |
| `logo-reverse-sample.svg` | Reverse horizontal lockup (Steam Cream for Larkspur Indigo / Roast Espresso backgrounds) |
| `logo-mark-sample.svg` | Mark-only version for favicons and social avatars |
| `brand-tokens-sample.css` | Copy-ready CSS custom properties for the palette, type stacks, sizes and spacing |
| `render_sample.mjs` | Rebuilds the PDF and PNG from the HTML (needs Chrome/Chromium + `pdftoppm`) |
| `verify_sample.mjs` | Automated verifier: sections, HEX/RGB consistency, computed WCAG contrast, typography roles, voice do/don't table, do/don't tiles, sample labels, logo SVGs, PDF page count/size/text and PNG non-blank check |

## The five sections delivered on the one page

1. **Logo usage & clear space** — primary horizontal lockup shown inside its clear-space zone (x = wordmark cap height, 24 px digital), minimum sizes (120 px wide screen / 28 mm print; 16 px mark-only), approved lockups and approved color placements, plus the rule to never retype or redraw the wordmark.
2. **Color palette** — six colors with name, HEX, RGB and usage role: Larkspur Indigo `#2F3A8F` / RGB 47, 58, 143; Roast Espresso `#2B2118` / RGB 43, 33, 24; Oat Milk `#F6F0E6` / RGB 246, 240, 230; Steam Cream `#FFFBF4` / RGB 255, 251, 244; Honey Accent `#D89A3D` / RGB 216, 154, 61; Sage Leaf `#6F8F6A` / RGB 111, 143, 106. Includes the 60/30/10 balance rule and WCAG 2.1 contrast ratios computed from the values: Espresso on Oat Milk 13.89:1, Indigo on Oat Milk 8.73:1, Steam Cream on Indigo 9.59:1, Espresso on Honey 6.46:1, Espresso on Sage 4.36:1 (large text/UI only), Steam Cream on Honey 2.36:1 (do not use for text).
3. **Typography hierarchy & fallbacks** — six roles (Display/H1, Section/H2, Subhead/H3, Body, Label/eyebrow, Data/caption) with typeface, weight, size/leading and fallback stack. Primary faces are Fraunces (display) and Inter (body/UI), both open-source SIL OFL; the documented fallbacks are Georgia / Times New Roman for display and the system sans stack for body. The rendered sample intentionally demonstrates those fallbacks because neither font is installed in the build environment.
4. **Voice & tone** — four traits (Warm, Plain-spoken, Craft-proud, Calm), a four-context Do/Don't table (packaging, website, social, service reply) and a words-we-use / words-we-avoid list.
5. **Visual do & don't examples** — four visual tiles: clear space (do), stretched lockup (don't), approved reverse on Indigo (do), and recolored/rotated logo on a busy background (don't).

## Rebuild and verify

From this folder:

```bash
node render_sample.mjs    # writes brand-style-guide-sample.pdf and brand-style-guide-sample.png
node verify_sample.mjs    # runs the full artifact verification
```

`render_sample.mjs` needs Google Chrome/Chromium (or `CHROME_PATH`) and poppler-utils (`pdftoppm`). `verify_sample.mjs` also uses `pdfinfo`, `pdftotext` and Python Pillow for the non-blank PNG check.

## Verification result at delivery

`node verify_sample.mjs` → **SAMPLE DELIVERABLE VERIFICATION PASSED**:

- All five section headings present; clear-space rule and minimum sizes documented.
- 6 color swatches with name, HEX and RGB; all 6 HEX values match their RGB values; `brand-tokens-sample.css` defines the same six hex values.
- All six stated WCAG contrast ratios match recomputed values (to 2 decimals) and appear in the guide; accessibility caveats present.
- Typography mentions Fraunces, Inter and the full fallback stacks; all six hierarchy roles present.
- Voice traits Warm, Plain-spoken, Craft-proud, Calm present; 4-context Do/Don't table present.
- 2 DO tiles and 2 DON'T tiles present.
- Fictional sample labelling present; no fake testimonials, case studies or revenue claims; disclaimer states no real client, testimonial or result is represented.
- No TODO/TBD/FIXME/lorem/placeholder tokens in the sample HTML.
- Three logo SVG assets exist, parse as SVG and use the palette.
- PDF is exactly 1 page at 612 × 792 pts (Letter); extracted PDF text contains all five sections and the sample disclaimer.
- PNG preview is 1020 × 1320 RGB, non-blank (stddev 46.4) and was visually inspected for layout, legibility and clipping.

## How to reuse this as a portfolio piece

- Keep the sample labelled **Sample · Fictional brand**; never present it as a paid client project.
- Link or attach `brand-style-guide-sample.pdf` and `brand-style-guide-sample.png` in proposals and outreach, and mention that it was created for a fictional brand to show the format.
- When a real client project is delivered, ask for written permission before replacing the fictional sample in your portfolio. Until then, this sample is the default proof asset.
- To show a client how their own brand would look, duplicate the HTML, swap the logo SVGs, palette values, type choices and voice examples, and rerun `node render_sample.mjs` and `node verify_sample.mjs`.
