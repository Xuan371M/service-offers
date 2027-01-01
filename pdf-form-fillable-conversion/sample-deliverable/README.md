# Sample deliverable — PDF form to fillable PDF (worked example)

**Sample status:** Fictional client and fictional data created for a portfolio demonstration. Harborlight Community Boathouse, its address, phone numbers, email domain (`harborlight.example`), member names and every answer in the test fill are invented. No real client, organization or personal data is included.

This folder is a complete worked sample for the **PDF Form to Fillable PDF Conversion** service. It starts with a flat, non-fillable 2-page membership intake form and ends with a tested, tagged-style AcroForm PDF, a field map, a filled test copy and a flattened output — all produced with local, reproducible scripts.

## Files

| File | What it is |
| --- | --- |
| `original/harborlight-membership-intake-flat.pdf` | The flat original as a client would send it: 2 pages, US Letter, no form fields, no widgets. |
| `deliverable/harborlight-membership-intake-fillable.pdf` | The deliverable: 2-page fillable PDF with 28 fields (18 required), correct field types, tab order, dropdown limits, `/MaxLen` caps, read-only office field and field-level validation JavaScript. |
| `deliverable/field-map.csv` | Machine-readable field map: tab order, field name, label, page, type, required/read-only, max length, options, validation rule, PDF coordinates and tooltip. |
| `field-inventory.md` | Naming convention, field counts, required/optional lists, validation rules and the mapping to the delivery checklist. |
| `test/filled-sample.pdf` | The fillable PDF filled with fictional sample data using `pypdf` — every applicant field populated, `office_member_id` left blank. |
| `test/flattened-sample.pdf` | The filled test PDF after baking every widget appearance into page content (PyMuPDF `bake()`): 0 widgets, 0 annotations, 0 form fields, pixel-identical rendering to the filled copy. |
| `test-report.md` | The recorded commands and actual output from the verification run, plus visual inspection notes. |
| `build_forms.py` | Reproducible builder: one layout definition generates the flat original, fillable PDF, field map, field inventory, test fill and flattened copy. |
| `verify-sample.py` | Independent verification script (pypdf, PyMuPDF, numpy) with 43 checks covering files, field map, flat original, fillable metadata, test fill values and flatten output. |

## Reproduce everything

From this folder, with Python 3 and the packages `reportlab`, `pypdf`, `pymupdf` and `numpy`:

```bash
python3 build_forms.py
python3 verify-sample.py
```

`build_forms.py` rewrites the PDFs, field map, field inventory and test outputs from the single `FIELDS` layout list. `verify-sample.py` reads the generated files independently and exits 0 only when all 43 checks pass.

## What the sample proves

- **Real conversion, not a mock-up.** The flat original has zero form fields; the deliverable has 28 real AcroForm fields across 2 pages with 33 widget annotations (radio groups contribute one widget per option).
- **Field inventory and naming.** Every field follows the `section_name` snake_case convention; `field-map.csv` documents all 28 fields and `verify-sample.py` confirms the PDF annotations match it exactly.
- **Correct types and tab order.** 17 text fields (including one 500-character multiline field), 3 dropdowns, 7 checkboxes and 2 radio groups (4 and 3 options). The page `/Annots` arrays are sorted to the documented tab order and both pages set `/Tabs /A`.
- **Required fields and basic validation.** 18 required fields carry the PDF Required bit; every text field has `/MaxLen`; dropdowns carry fixed `/Opt` lists; 8 fields carry `/AA` keystroke and/or validate JavaScript for phone, email, ZIP and MM/DD/YYYY dates; `office_member_id` is read-only.
- **Test fill and flatten check.** The fictional test fill populates every applicant field, extracts all 17 text/dropdown values from the filled PDF, and the flattened copy removes all 33 widgets and annotations while rendering identically (mean absolute pixel difference 0.000 at 80 dpi).
- **Honest limitations.** Field-level JavaScript runs in readers that support AcroForm JavaScript (Acrobat/Reader, Foxit, PDF.js); readers that ignore it still enforce required flags, dropdown limits and maximum lengths. The sample does not claim accessibility certification or a digital-signature standard.

## How to reuse it as a portfolio piece

1. Host the fillable PDF, `field-map.csv` and `test-report.md` (or a short case-study page) on Lawrence's portfolio or storefront once hosting is approved.
2. Show the before/after pair to prospects who ask what "fillable" means: blank flat original → fillable deliverable → filled sample → flattened output.
3. Keep the fictional labels visible. Never present Harborlight Community Boathouse as a real client or reuse the sample as a real engagement.

## Files you may show a prospect

- `deliverable/harborlight-membership-intake-fillable.pdf` — the deliverable itself.
- `deliverable/field-map.csv` — the developer hand-off.
- `field-inventory.md` — naming and validation documentation.
- `test-report.md` — the verification record.
