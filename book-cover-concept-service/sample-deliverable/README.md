# Sample Deliverable — The Salt Road (Full Wrap tier)

This folder is a real, finished sample of what a client receives from the **Book Cover Design Concept (3 Concepts)** service. It matches the **Full Wrap — $600** tier in [`../offer.md`](../offer.md): three distinct cover concepts, title and author typography treatments, a spine and back cover layout for one concept, a thumbnail readability test, and print-ready PDF and PNG exports.

**Everything here is a fictional sample.** The book title *The Salt Road*, the author *Maren Okafor*, the blurb, the place names (Saltmere, The Narrows, Orra Bank, Cape Orra), the character Ilse Varga and the imprint *Fieldnote Press* were invented for this sample. No real author, book, publisher, testimonial, sales figure or review is depicted.

## Fictional client scenario

| Field | Sample value |
| --- | --- |
| Client | Maren Okafor (fictional author) |
| Book | *The Salt Road* — literary fiction, a cartographer's daughter retracing a vanished coastal route |
| Trim size | 6 × 9 in paperback |
| Page count | 280 pages, white paper |
| Print vendor spec | 0.125 in bleed on all sides; spine width = pages × 0.002252 in = 0.631 in |
| Tier purchased | Full Wrap — $600 |
| Requested directions | One restrained literary look, one illustrated cartographic look, one bold contemporary look |

The full fictional brief is in [`client-brief-sample.md`](client-brief-sample.md).

## What is in this folder

| Path | What it is |
| --- | --- |
| `README.md` | This file: sample scenario, file map, print specs and how the sample was built |
| `client-brief-sample.md` | The fictional client brief the sample answers |
| `sample-spec.json` | Machine-readable spec: trim/bleed/print pixel sizes, spine calculation, per-concept fonts, sizes, palettes, contrast ratios and thumbnail measurements |
| `concepts/concept-1-tide-line/` | Concept 1 — **Tide Line** (minimal literary): `cover-front-print.png` (1875 × 2775 px, 300 dpi, 6.25 × 9.25 in with bleed), `cover-front-trim.png` (1800 × 2700 px, 6 × 9 in), `cover-front-print.pdf` (6.25 × 9.25 in, 300 dpi), `concept.md` |
| `concepts/concept-2-chart-and-compass/` | Concept 2 — **Chart & Compass** (illustrated cartographic): same four files |
| `concepts/concept-3-paper-cut/` | Concept 3 — **Paper Cut** (bold contemporary): same four files |
| `wraparound-concept-1/` | Full wraparound for Concept 1 (back + spine + front): `cover-wraparound-print.png` (3939 × 2775 px), `cover-wraparound-print.pdf` (13.13 × 9.25 in, 300 dpi), `spine-back-layout.md` |
| `typography/` | `typography-treatments.md` — title and author type specs for all three concepts; `typography-sheet.png` (1800 × 2400 px) — visual lockups with palettes and measured contrast |
| `thumbnail-test/` | `thumbnail-test.md` — method, measurements and verdict; `thumbnail-test.png` — all three covers at 160 px and 80 px wide on light and dark backgrounds |
| `verify_sample.py` | Offline validator (standard library only): checks every file, image dimension, DPI metadata, PDF page size, embedded image resolution, spec consistency and fictional-sample labels |

## Print specifications used

| Spec | Value |
| --- | --- |
| Trim size | 6.0 × 9.0 in (1800 × 2700 px at 300 dpi) |
| Bleed | 0.125 in (38 px) on all sides |
| Front print canvas | 6.25 × 9.25 in = 1875 × 2775 px at 300 dpi |
| Spine | 280 pages × 0.002252 in = 0.631 in = 189 px at 300 dpi |
| Full wrap canvas | 6.25 + 0.631 + 6.25 = 13.131 in (13.13 in rounded) × 9.25 in = 3939 × 2775 px at 300 dpi |
| Safe margin for text | at least 0.25 in inside trim on all sides |
| Color | RGB PNG and raster PDF at 300 dpi; the printer converts to its own CMYK profile. No spot colors or transparency-dependent effects |
| PDFs | single page at exact trim + bleed size, 300 dpi image embedded full-bleed, no crop marks (upload-ready for KDP-style print specs; confirm your printer's template before uploading) |

## How the sample was built

- Covers are original HTML/CSS/SVG layouts rendered locally with headless Chromium at 1875 × 2775 px (300 dpi at trim + bleed). No stock photos, no third-party artwork, no AI image generators, no copyrighted characters or logos.
- All typography uses open-licensed fonts already available in the build environment: **C059** (Century Schoolbook, URW base35, AGPL/GPL font exception), **P052** (Palatino, URW base35), **Lato** (SIL OFL), **Carlito** (SIL OFL). Print-ready exports embed the artwork as a 300 dpi raster so fonts cannot substitute at the printer.
- Trim-size PNGs are cropped from the bleed render at 38 px on each side.
- PDFs are generated with ReportLab at the exact page size with the 300 dpi image drawn full-bleed.
- Contrast ratios are computed from the documented hex values with the WCAG relative-luminance formula; title cap heights are measured from the actual font files and scaled to a 160 px-wide thumbnail.

## How Lawrence reuses this as a portfolio piece

1. Share `thumbnail-test/thumbnail-test.png` and `typography/typography-sheet.png` in proposals and on a portfolio page — they show the process at a glance.
2. Link `concepts/` and `wraparound-concept-1/` as the full-resolution proof. Keep the fictional-sample note (author and imprint are invented) visible next to any public gallery so the sample is never mistaken for a real client's book.
3. Replace the fictional title, author and blurb with a real client's details to produce a paid deliverable with the same structure; run `python3 verify_sample.py` after replacing files only if you keep the same dimensions, otherwise adapt the expected values in `sample-spec.json`.
4. Do not add invented client names, reviews or "published bestseller" claims when reusing the sample.
