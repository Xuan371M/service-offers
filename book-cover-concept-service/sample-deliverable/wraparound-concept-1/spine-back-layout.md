# Spine and Back Cover Layout — Concept 1 (Tide Line)

Full wraparound layout for the **Full Wrap** sample deliverable: back cover + spine + front cover in one print-ready canvas. Concept 1 (Tide Line) was chosen for the wrap because its navy sea field runs continuously from the lower front cover across the spine and becomes the back-cover field.

**Sample notice:** *The Salt Road*, *Maren Okafor*, the blurb, the bio, *Fieldnote Press* and all place names are fictional sample data.

## Dimensions

| Item | Calculation | Value |
| --- | --- | --- |
| Trim size | supplied | 6.0 × 9.0 in |
| Bleed | 0.125 in on all four sides | 0.125 in |
| Front cover panel | trim + bleed on top, bottom, right, and outer bleed on the wrap edge | 6.25 × 9.25 in (1875 × 2775 px) |
| Back cover panel | mirror of front | 6.25 × 9.25 in (1875 × 2775 px) |
| Spine width | 280 pages × 0.002252 in per page (white paper) | **0.631 in (189 px at 300 dpi)** |
| Full wrap canvas | 6.25 + 0.631 + 6.25 = 13.131 in | **13.13 in × 9.25 in = 3939 × 2775 px at 300 dpi** |
| Safe text margin | at least 0.25 in inside trim; spine text at least 0.25 in from spine top/bottom | text kept ≥ 0.35 in from trim edges |

If the final page count or paper changes, recompute the spine as `pages × 0.002252 in` (white paper) or `pages × 0.0025 in` (cream paper) and rebuild the wrap; do not scale the existing file non-uniformly.

## Panel layout

### Back cover (left 1875 px of the wrap)

| Element | Position (px from wrap left / top) | Treatment |
| --- | --- | --- |
| Background | full panel | Tide navy `#10263F` |
| Category `A NOVEL` | 160 / 206 | Lato Semibold 40 px, tracking +56%, `#E8937C` (6.49 : 1 on navy) |
| Title `THE SALT ROAD` | 158 / 272 | C059 Bold 86 px, `#F3EADB` |
| Accent rule | 160 / 404, 150 × 3 px | `#D9654A` |
| Blurb | 160 / 486, width 1430 px | C059 Regular 49 px, line-height 1.5, `#F3EADB`; 8 lines |
| Tagline | 160 / 1216 | C059 Italic 46 px, `#E8937C` |
| Divider | 160 / 1326, 520 × 2 px | `#F3EADB` at 28% |
| `ABOUT THE AUTHOR` | 160 / 1384 | Lato Bold 30 px, tracking +42%, cream at 82% (9.07 : 1) |
| Author note | 160 / 1448, width 1180 px | Carlito Regular 40 px, line-height 1.5, cream at 88% (10.19 : 1); explicitly labels the author as fictional sample data |
| Imprint `FIELDNOTE PRESS` | 160 / 2582 | Lato Bold 28 px, tracking +46%, cream at 78% (8.33 : 1) |
| Barcode zone | 1125 / 2265, 600 × 360 px (2.0 × 1.2 in) | White box with 2 px `#D1D5DB` border; caption "BARCODE ZONE · 2.0 × 1.2 in · ISBN / EAN supplied by publisher". No barcode or ISBN is fabricated |

### Spine (x 1875–2064, 189 px wide)

| Element | Treatment |
| --- | --- |
| Background | Tide navy `#10263F`, continuous with the back and front fields |
| Title | `THE SALT ROAD` — C059 Bold 62 px (14.9 pt), `#F3EADB`, rotated 90° reading top-to-bottom, centered on the spine (baseline at x = 1949 px), starting 660 px from the top |
| Author | `MAREN OKAFOR` — Lato Semibold 36 px (8.6 pt), tracking +10 px, `#F3EADB` at 90%, rotated 90°, baseline at x = 1956 px, starting 2040 px from the top |
| Safe area | spine text stays ≥ 0.25 in from the top and bottom trim edges; nothing else on the spine |

### Front cover (x 2064–3939)

The front panel repeats Concept 1 exactly as specified in [`../concepts/concept-1-tide-line/concept.md`](../concepts/concept-1-tide-line/concept.md), shifted 2064 px to the right: cream field `#F3EADB` down to the horizon at y = 1660 px, navy sea below, coral sun `#D9654A` centered on the horizon with a hairline ring, `THE` / `SALT ROAD` in C059 Bold 322 px, coral rule, `A NOVEL`, author `MAREN OKAFOR`, and the imprint.

## Print production notes

- **File:** `cover-wraparound-print.pdf` — single page, 13.13 × 9.25 in (945.36 × 666 pt), 300 dpi artwork drawn full-bleed, no crop marks, no transparency groups or spot colors. `cover-wraparound-print.png` is the same canvas at 3939 × 2775 px.
- **Spine fold positions:** fold at x = 1875 px (6.25 in from the left) and x = 2064 px (6.881 in from the left). Keep all text and important marks away from the folds by at least 0.125 in; the spine background is a flat color so minor fold drift is invisible.
- **Barcode:** the white 2.0 × 1.2 in box at the bottom right of the back cover is reserved for the publisher's ISBN/EAN barcode. The printer or publisher supplies the barcode artwork; nothing is invented here.
- **Color:** artwork is RGB; the print vendor converts to its own CMYK profile. Deep navy `#10263F` and coral `#D9654A` are within typical CMYK gamut; request a proof if exact color match matters.
- **Trim:** the PDF is supplied at trim + bleed (6.25 × 9.25 in panels, 13.13 in total). Confirm the vendor's template before upload; if the vendor requires a different bleed (for example 0.125 in vs 0.25 in), rebuild from the source layout rather than scaling.
- **Verification:** `python3 ../verify_sample.py` checks the wrap PNG dimensions (3939 × 2775), the PDF page size (13.13 × 9.25 in), embedded image resolution (300 dpi) and spine arithmetic against `sample-spec.json`.
