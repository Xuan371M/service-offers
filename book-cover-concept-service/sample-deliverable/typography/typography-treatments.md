# Typography Treatments — The Salt Road (Sample)

Title and author typography specifications for the three cover concepts. All sizes are given in pixels on the 1875 × 2775 px bleed canvas and converted to points at 6 × 9 in trim (1 px = 0.24 pt at 300 dpi). Cap-height ratios and thumbnail measurements are taken from the actual font files used in the renders. See [`typography-sheet.png`](typography-sheet.png) for the visual lockups.

**Sample notice:** *The Salt Road* and *Maren Okafor* are fictional sample data created for this deliverable.

## Fonts used

| Role | Family | Source / license |
| --- | --- | --- |
| Literary serif (display) | C059 (Century Schoolbook clone) — Bold, Italic | URW base35 fonts, distributed with Ghostscript under AGPL with font exception |
| Cartographic serif (display) | P052 (Palatino clone) — Bold | URW base35 fonts |
| Heavy sans (display) | Lato — Black, Medium, Semibold | Łukasz Dziedzic, SIL Open Font License 1.1 |
| Supporting sans | Carlito — Bold, Regular | Google / crosextra, SIL Open Font License 1.1 |

No commercial or subscription fonts are required, so the client can reproduce or edit the lockups without a font license.

## Concept 1 — Tide Line (minimal literary)

| Element | Face | Weight / style | Size | Casing | Tracking | Color on background | Contrast |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Title `SALT ROAD` | C059 | Bold | 322 px · 77.3 pt | All caps, 2 lines, line-height 0.94 | −1% | `#10263F` on `#F3EADB` | 12.84 : 1 |
| Article `THE` | Lato | Medium | 46 px · 11.0 pt | Caps | +62% | `#A8422C` on `#F3EADB` | 5.06 : 1 |
| Category `A NOVEL` | Lato | Medium | 40 px · 9.6 pt | Caps | +52% | `#10263F` at 72% on `#F3EADB` | 5.64 : 1 (composited) |
| Author `MAREN OKAFOR` | Lato | Medium | 58 px · 13.9 pt | All caps | +38% | `#F3EADB` on `#10263F` | 12.84 : 1 |
| Imprint `FIELDNOTE PRESS` | Lato | Semibold | 26 px · 6.2 pt | All caps | +48% | `#F3EADB` at 72% on `#10263F` | 7.28 : 1 (composited) |

**Hierarchy:** title → author → `THE` / `A NOVEL` → imprint. The title is roughly 5.5× the author size, so the eye lands on the title first at every size.

## Concept 2 — Chart & Compass (illustrated cartographic)

| Element | Face | Weight / style | Size | Casing | Tracking | Color on background | Contrast |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Title `THE SALT ROAD` | P052 | Bold | 248 px · 59.5 pt | All caps, 2 lines, line-height 0.98 | 0% | `#2A2825` on `#EFE3CE` | 11.58 : 1 |
| Category `A NOVEL` | Carlito | Bold | 40 px · 9.6 pt | Caps | +56% | `#9E4522` on `#EFE3CE` | 4.97 : 1 |
| Author `MAREN OKAFOR` | Carlito | Bold | 60 px · 14.4 pt | All caps | +30% | `#2A2825` on `#EFE3CE` | 11.58 : 1 |
| Tagline | C059 | Italic | 46 px · 11.0 pt | Sentence case | 0% | `#5A4E3C` on `#EFE3CE` | 6.39 : 1 |
| Blurb | Carlito | Regular | 40 px · 9.6 pt | Sentence case, 1.42 line-height | 0% | `#3A3327` on `#EFE3CE` | 9.83 : 1 |
| Imprint `FIELDNOTE PRESS` | Carlito | Bold | 27 px · 6.5 pt | All caps | +46% | `#2A2825` at 80% on `#EFE3CE` | 6.61 : 1 (composited) |

**Hierarchy:** the display serif title anchors the top third, the map carries the middle, and the author sits directly under the illustration as a quiet second anchor. The P052 title is set tight (0.98 line-height) so `THE SALT` and `ROAD` read as one block.

## Concept 3 — Paper Cut (bold contemporary)

| Element | Face | Weight / style | Size | Casing | Tracking | Color on background | Contrast |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Article `THE` | Lato | Black | 112 px · 26.9 pt | All caps | +16% | `#0B2530` on `#FBF1DC` | 14.16 : 1 |
| Title `SALT ROAD` | Lato | Black | 306 px · 73.4 pt | All caps, 2 lines, line-height 0.85 | −1.2% | `#0B2530` on `#FBF1DC` | 14.16 : 1 |
| Category badge `A NOVEL` | Lato | Black | 34 px · 8.2 pt | Caps on a pill | +42% | `#FBF1DC` on `#C43A15` | 4.72 : 1 |
| Author `Maren Okafor` | C059 | Italic | 78 px · 18.7 pt | Title case | 0% | `#0B2530` on `#FBF1DC` | 14.16 : 1 |
| Tagline | C059 | Regular | 44 px · 10.6 pt | Sentence case, 1.35 line-height | 0% | `#4A3F2E` on `#FBF1DC` | 9.17 : 1 |
| Imprint `FIELDNOTE PRESS` | Lato | Bold | 27 px · 6.5 pt | All caps | +46% | `#FBF1DC` at 75% on `#0B2530` | 8.49 : 1 (composited) |

**Hierarchy:** the stacked heavy sans title is the loudest element on any shelf or thumbnail; the serif italic author provides a deliberate contrast in voice (modern block + literary italic) without competing for attention.

## Measurement notes

- **Points at trim:** 1 px on the 300 dpi canvas = 0.24 pt (300 px per inch ÷ 72 pt per inch). Sizes are rounded to one decimal.
- **Cap-height ratio:** measured from the font file as the bounding box height of `H` at 1,000 px: C059 Bold 0.722, P052 Bold 0.684, Lato Black 0.729.
- **Contrast:** WCAG 2.x relative-luminance formula on the documented hex values; composited values for translucent text are approximate and noted as such.
- **Thumbnail cap height:** cap-height ratio × title px × (160 ÷ 1875). See [`../thumbnail-test/thumbnail-test.md`](../thumbnail-test/thumbnail-test.md).
