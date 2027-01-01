# Sample deliverable — Fernway Studio booking form (fictional client)

This folder is the worked sample for the **Fillable PDF Form Design (5+ Fields)** offer (P0523). It proves the service can be delivered end to end: a flat original, a fillable PDF with 29 fields, a field map, a fictional test fill, a flattened copy, a test report and reproducible build/verify scripts.

**Fernway Studio is a fictional business.** Every name, email, phone number and answer in the test fill is fictional sample data (`avery.sinclair@example.com`, 555 phone numbers, invented addresses). Nothing here is a real client, a real booking or a real offer of services.

## What is in this folder

| Path | What it is |
| --- | --- |
| `original/fernway-booking-form-flat.pdf` | The flat original form (no form fields) — layout reference and "before" state. |
| `deliverable/fernway-booking-form-fillable.pdf` | The fillable deliverable: 2 pages, 29 fields (14 text incl. 2 multiline, 7 dropdowns, 8 checkboxes), 12 required, 1 read-only staff field, validation scripts, documented tab order. |
| `deliverable/field-map.csv` | Machine-readable field map: tab order, field name, label, section, page, type, required, read-only, max length, default, options, validation, coordinates, tooltip. |
| `field-inventory.md` | Human-readable field inventory: naming convention, summary, validation behaviour and the full field table. |
| `test/filled-sample.pdf` | Test fill of the fillable PDF using fictional sample data. |
| `test/flattened-sample.pdf` | Flattened copy of the test fill (0 widgets, 0 annotations, pixel-identical render). |
| `test-report.md` | Recorded verification output and visual inspection notes. |
| `build_forms.py` | Reproducible build script (reportlab + pypdf + PyMuPDF). |
| `verify-sample.py` | Independent verification script (73 checks). |

## Reproducing

```bash
python3 build_forms.py
python3 verify-sample.py
```

Requirements: Python 3 with `reportlab`, `pypdf` and `pymupdf` (installed with `pip install reportlab pypdf pymupdf` or `uv pip install reportlab pypdf pymupdf`). The scripts use only local tools and make no network calls.

## Sample field summary

- **Sections:** A — Your details; B — Session details; C — About the session; D — Add-ons and preferences; E — Signature and submission; F — Studio use only.
- **Required fields (12):** `client_full_name`, `client_email`, `client_phone`, `session_type`, `package`, `preferred_date`, `preferred_time`, `session_location`, `terms_ack`, `typed_signature`, `date_signed`, `accuracy_ack`.
- **Validation scripts (5 fields):** `client_email` (email format), `client_phone` and `emergency_contact_phone` (10–15 digits, keystroke filter), `preferred_date` and `date_signed` (MM/DD/YYYY, keystroke filter).
- **Defaults:** `contact_method` = `Email`; `booking_id` = `FS-2027-0148` (read-only, staff use).
- **Tab order:** 1–29, page 1 then page 2; `/Tabs /A` set and `/Annots` sorted to match.

## Using it as a portfolio piece

Host the fillable PDF, the field map and the test report together with a short "before → after" note (flat original → fillable PDF → test fill → flattened copy). Keep the SAMPLE FORM labels and the fictional-business notice intact. See the kit `README.md` for the full checklist.
