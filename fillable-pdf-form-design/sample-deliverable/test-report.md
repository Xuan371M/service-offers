# Test report — Fernway Studio booking form sample

**Path:** P0523 · **Sample:** Fernway Studio (fictional business) · **Deliverable:** `deliverable/fernway-booking-form-fillable.pdf`
**Built with:** Python 3.12, reportlab 5.2.0, pypdf 7.4.2, PyMuPDF 2.3 (`build_forms.py`)
**Verified:** 2026-12-31 with `python3 verify-sample.py`

> Fernway Studio is a fictional business. All names, emails, phone numbers and answers in the test fill are fictional sample data.

## Summary

| Check | Result |
| --- | --- |
| Verification script | **73 passed, 0 failed** (`python3 verify-sample.py`, exit code 0) |
| Pages | 2 (US Letter, 612 × 792 pt) |
| Fields | 29 total — 14 text (2 multiline), 7 dropdowns, 8 checkboxes |
| Required fields | 12 |
| Read-only fields | 1 (`booking_id`, pre-filled `FS-2027-0148`) |
| Validation scripts | 5 fields — email (1), phone (2), date (2) |
| Field map rows | 29 (sequential tab order 1–29) |
| Annotation tab order | Matches the field map exactly (29 annotations, `/Tabs /A` on both pages) |
| Test fill | All 29 values read back exactly as documented; every required field filled |
| Flattened copy | 0 widgets, 0 annotations; pages render pixel-identical to the filled sample (mean absolute diff 0.0 on both pages) |
| Banned text scan | No lorem ipsum / TODO / TBD / FIXME / `{{` / `}}` in the PDF text or field map |

## Commands run

```text
$ python3 build_forms.py
Built flat, fillable and test PDFs with 29 fields.

$ python3 verify-sample.py
P0523 sample verification — Fernway Studio (fictional business)
...
Result: 73 passed, 0 failed
```

`verify-sample.py` checks:

1. **Files** — all six artifacts exist and are non-empty.
2. **Field map CSV** — 29 rows, sequential tab order 1–29, unique names, every field has a validation rule, tooltip, label and section; at least 5 required fields (found 12); max length, default and options columns match the field definitions.
3. **Field inventory** — lists every field name, states the 29-field total and labels the sample fictional.
4. **Flat original** — 2 pages, 0 form fields, 0 widgets, pages render non-blank.
5. **Fillable deliverable** — 2 pages, AcroForm dictionary, 29 fields matching the field map, correct required/read-only/multiline flags, `/MaxLen` on every text field, exact dropdown `/Opt` lists, defaults (`Email`; `booking_id` pre-filled; all other fields blank or `/Off`), tooltips on every field.
6. **Validation and tab order** — every documented `/AA` script present on the right field, email/phone/date scripts contain the expected checks and alerts, `/Tabs /A` on both pages, annotation order equals the documented tab order.
7. **Text content and notices** — all section headings, the instructions block, the "what happens next" box and the fictional-business notice appear in the PDF text; both pages marked SAMPLE FORM; no banned placeholder tokens.
8. **Test fill** — all 29 widget values match the documented fictional sample values; every required field is filled; email uses the `.example` domain and phone uses the 555 range; filled values render as text; the multiline session notes wrap inside the box.
9. **Flatten check** — 2 pages, 0 widgets, 0 annotations, pixel-identical render to the filled sample, non-blank pages.

## Visual inspection

Rendered with `pdftoppm -png -r 100` and inspected:

- **Flat original (2 pages):** header band, section headings A–F, aligned field boxes, dropdown arrows, default values in the contact method and booking ID boxes, instructions block and footer.
- **Fillable deliverable (2 pages):** same layout with interactive field boxes; no overlap, no clipped labels, no text running off the page.
- **Filled sample (2 pages):** all fields show the fictional values; checkboxes show checkmarks on `terms_ack`, `addon_extra_outfit`, `addon_rush_gallery` and `accuracy_ack`; the multiline session notes wrap onto two lines inside the box; read-only booking ID shows `FS-2027-0148`.
- **Flattened sample (2 pages):** visually identical to the filled sample with no interactive widgets.

## Known limitations (stated honestly)

- Email, phone and date validation uses AcroForm JavaScript, which runs in Acrobat, Reader, Foxit and PDF.js-based viewers. Some mobile viewers and browser previews ignore it; required flags, dropdown limits and maximum lengths still apply.
- The PDF is not tagged or PDF/UA certified; accessibility certification is outside this offer.
- The sample is a fictional form and is not legal, tax, medical or financial advice.
