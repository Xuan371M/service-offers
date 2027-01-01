# Test report — Harborlight membership intake sample

**Sample status:** Fictional organization, fictional field answers. All names, addresses, phone numbers, email addresses and notes are sample data.

**Verified on:** 2026-12-31
**Tools:** Python 3.12, reportlab 5.2.0, pypdf 7.4.2, PyMuPDF 2.3 (MuPDF 1.28.7), numpy, poppler-utils (`pdfinfo`, `pdftoppm`).

## Commands run

```bash
cd sample-deliverable
python3 build_forms.py
python3 verify-sample.py
pdfinfo deliverable/harborlight-membership-intake-fillable.pdf
```

## Build output

```text
Built flat, fillable and test PDFs with 28 fields.
```

## Verification output

```text
P0500 sample verification — Harborlight Community Boathouse (fictional)

1. Files
  PASS  exists and non-empty: original/harborlight-membership-intake-flat.pdf
  PASS  exists and non-empty: deliverable/harborlight-membership-intake-fillable.pdf
  PASS  exists and non-empty: deliverable/field-map.csv
  PASS  exists and non-empty: test/filled-sample.pdf
  PASS  exists and non-empty: test/flattened-sample.pdf

2. Field map CSV
  PASS  field-map.csv has 28 rows (expected 28)
  PASS  tab_order is sequential 1..28
  PASS  field names are unique
  PASS  every field documents a validation rule
  PASS  every field has a tooltip

3. Flat original
  PASS  flat PDF has 2 pages (found 2)
  PASS  flat PDF has no form fields (found 0)
  PASS  flat PDF has no widgets (found 0)
  PASS  flat pages render non-blank

4. Fillable deliverable
  PASS  fillable PDF has 2 pages (found 2)
  PASS  fillable PDF has an AcroForm dictionary
  PASS  field names match the field map exactly (28 fields)
  PASS  both pages set /Tabs /A (annotation order)
  PASS  annotation order matches documented tab order 1..28
  PASS  every field has the expected PDF type (Tx / Ch / Btn checkbox / Btn radio)
  PASS  required flag (/Ff bit 2) matches field map on all 28 fields (18 required)
  PASS  read-only flag (/Ff bit 1) matches field map (office_member_id only)
  PASS  every text field carries the documented /MaxLen
  PASS  dropdown /Opt lists and radio option widgets match the field map
  PASS  validation JavaScript attached to all 8 validated fields
  PASS  blank fillable form has empty text and dropdown values
  PASS  fillable pages render non-blank

5. Test fill
  PASS  filled sample has 2 pages
  PASS  filled sample keeps all 28 fields editable
  PASS  all 28 field values in the test fill match the fictional sample data
  PASS  sample data covers every applicant field (office_member_id stays blank and read-only)
  PASS  office_member_id remains blank in the test fill (read-only staff field)
  PASS  PyMuPDF reads waiver_ack as checked
  PASS  PyMuPDF reads membership_type as Household
  PASS  all 17 filled text and dropdown values extract from the test fill
  PASS  filled pages render non-blank

6. Flatten check
  PASS  flattened sample has 2 pages
  PASS  flattened sample has 0 form widgets (found 0)
  PASS  flattened sample has 0 annotations (found 0)
  PASS  flattened sample has no AcroForm fields
  PASS  all 17 filled values extract from the flattened PDF
  PASS  flattened pages render identically to filled pages (mean abs pixel diff 0.000)
  PASS  flattened pages render non-blank

Result: 43 passed, 0 failed
```

## PDF metadata checks (`pdfinfo`)

| File | Pages | Page size | Form | Title |
| --- | --- | --- | --- | --- |
| `original/harborlight-membership-intake-flat.pdf` | 2 | 612 × 792 pts (letter) | none | Harborlight Community Boathouse — Membership & Equipment Access Intake Form (sample) |
| `deliverable/harborlight-membership-intake-fillable.pdf` | 2 | 612 × 792 pts (letter) | AcroForm | Harborlight Community Boathouse — Membership & Equipment Access Intake Form (sample, fillable) |
| `test/filled-sample.pdf` | 2 | 612 × 792 pts (letter) | AcroForm | Harborlight membership intake — test fill (fictional sample data) |
| `test/flattened-sample.pdf` | 2 | 612 × 792 pts (letter) | none | Harborlight membership intake — flattened test fill (fictional sample data) |

`pdfinfo` reports `JavaScript: no` because it checks document-level scripts; the eight field-level validation scripts live in each field's `/AA` action dictionary and are verified directly with pypdf in check 4 (8/8 validated fields).

## Visual inspection

Pages were rendered with `pdftoppm -r 80 -png` and viewed at 680 × 880 px:

- **Fillable deliverable, page 1:** header band, Section A applicant fields, Section B radio row and start date, newsletter checkbox, "How to complete this form" panel and footer are aligned with no overlap or clipping. Dropdown fields are empty on the blank form.
- **Fillable deliverable, page 2:** Section C dropdowns, radio row, equipment checkboxes, safety date, Section D waiver and signature, medical notes multiline box and the shaded office-use panel all fit on the page; no text crosses a field border.
- **Filled sample, pages 1–2:** all sample values render inside their fields, the Household radio is selected, the newsletter and waiver/photo/single-kayak/life-jacket checkboxes show check marks, the multiline medical note sits at the top of its box, and `office_member_id` stays blank.
- **Flattened sample:** renders pixel-identically to the filled sample (mean absolute pixel difference 0.000 at 80 dpi); no widgets or annotations remain, so it prints the same way and cannot be edited.
- **Flat original:** blank fields and lines align with the fillable layout, with zero widgets.

## Limitations recorded honestly

- JavaScript validation is viewer-dependent: Acrobat/Reader, Foxit and PDF.js run `/AA` actions; simpler viewers ignore them. Required flags, `/MaxLen` caps and fixed dropdown options still apply in viewers that ignore JavaScript.
- The sample validates formats (email pattern, 10–15 digit phone, 5-digit or ZIP+4, MM/DD/YYYY pattern), not deliverability of an email address or whether a date is in the future.
- The flattened copy is a static record of the test fill; the editable deliverable is `deliverable/harborlight-membership-intake-fillable.pdf`.
