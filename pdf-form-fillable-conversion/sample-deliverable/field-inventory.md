# Field inventory & naming — Harborlight membership intake sample

Fictional client sample for the **PDF Form to Fillable PDF Conversion** service offer.
Harborlight Community Boathouse is a fictional organization; every name, address, phone
number and answer in the test fill is fictional sample data.

## Naming convention

- Field names are lowercase `snake_case` with a section prefix: `applicant_*` for Section A,
  `membership_*` for Section B, `equipment_*` for equipment checkboxes, `signature_*` for
  signature fields and `office_*` for staff-only fields.
- Names contain only letters, digits and underscores, never spaces or punctuation, so they
  survive export to CSV, databases and form-fill scripts.
- The `_date` suffix always means an MM/DD/YYYY text field with date validation; `_phone`
  always means a 10–15 digit phone field; `_ack` means a required acknowledgment checkbox.
- Checkbox state names are the PDF defaults (`/Yes` and `/Off`). Radio groups use the option
  label as the export value (for example `/Household`).
- Field names are unique across the document and stay stable between revisions so existing
  exports and mail-merge mappings keep working.

## Summary

- **Total fields:** 28 across 2 pages (28 fields, 33 widget annotations)
- **Field types:** text 15, dropdown 3, checkbox 8, radio 2
- **Required fields (18):** `applicant_full_name`, `applicant_email`, `applicant_phone`, `applicant_street`, `applicant_city`, `applicant_state`, `applicant_zip`, `applicant_dob`, `applicant_emergency_name`, `applicant_emergency_phone`, `membership_type`, `membership_start_date`, `primary_activity`, `experience_level`, `water_confidence`, `waiver_ack`, `signature_name`, `signature_date`
- **Optional fields (10):** `applicant_newsletter`, `equipment_single_kayak`, `equipment_tandem_kayak`, `equipment_paddleboard`, `equipment_canoe`, `equipment_life_jacket`, `safety_orientation_date`, `photo_consent`, `medical_notes`, `office_member_id`
- **Read-only fields:** `office_member_id` (office use only, bit 1 of `/Ff`).
- **Tab order:** 1–28 in reading order, page 1 then page 2. The page `/Annots` arrays are
  sorted to match and each page sets `/Tabs /A`, so Tab moves down the form in order.

## Validation and required-field behaviour

- **Required flags:** the PDF `/Ff` Required bit (bit 2) is set on every field marked `*`.
  Viewers flag required fields and can block printing/submission; the form itself does not
  silently discard data.
- **Keystroke filters (`/AA /K`):** phone fields accept digits, spaces, parentheses, dashes
  and plus; date fields accept digits and slash; ZIP accepts digits and dash.
- **Validate on blur (`/AA /V`):** email format, 10–15 digit phone, 5-digit or ZIP+4, and
  MM/DD/YYYY dates. Invalid entries show a plain-language alert and keep focus in the field.
- **Dropdown limits:** state is limited to the 50 US states plus DC; primary activity to six
  choices; experience level to four choices. Users cannot type an option that is not listed.
- **Read-only:** `office_member_id` has the ReadOnly flag set and is skipped by applicants.
- **Field length caps:** `/MaxLen` is set on every text field (for example 80 for names,
  100 for email, 500 for medical notes).
- JavaScript validation runs in readers that support AcroForm JavaScript (Acrobat, Reader,
  Foxit, PDF.js). Readers that ignore JavaScript still get required flags, dropdown limits
  and maximum lengths, and staff can review the submitted values manually.

## Field table (tab order)

| # | Field name | Label | Page | Type | Required | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `applicant_full_name` | Full name * | 1 | text | yes | Required; maximum 80 characters. Max length 80. |
| 2 | `applicant_email` | Email address * | 1 | text | yes | Required; email format validated on blur (name@domain.tld). Max length 100. |
| 3 | `applicant_phone` | Phone * | 1 | text | yes | Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10-15 digits validated on blur. Max length 14. |
| 4 | `applicant_street` | Street address * | 1 | text | yes | Required; maximum 100 characters. Max length 100. |
| 5 | `applicant_city` | City * | 1 | text | yes | Required; maximum 60 characters. Max length 60. |
| 6 | `applicant_state` | State (select) * | 1 | dropdown | yes | Required; combo box limited to the 50 US states plus DC. Options: 50 states + DC |
| 7 | `applicant_zip` | ZIP code * | 1 | text | yes | Required; 12345 or 12345-6789 validated on blur. Max length 10. |
| 8 | `applicant_dob` | Date of birth (MM/DD/YYYY) * | 1 | text | yes | Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 9 | `applicant_emergency_name` | Emergency contact name * | 1 | text | yes | Required; maximum 80 characters. Max length 80. |
| 10 | `applicant_emergency_phone` | Emergency contact phone * | 1 | text | yes | Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10-15 digits validated on blur. Max length 14. |
| 11 | `membership_type` | Membership type * | 1 | radio | yes | Required; one option only (radio group, no toggle to off). Options: Individual, Household, Student, Volunteer |
| 12 | `membership_start_date` | Preferred start date (MM/DD/YYYY) * | 1 | text | yes | Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 13 | `applicant_newsletter` | Yes — send the monthly boathouse newsletter (optional) | 1 | checkbox | no | Optional checkbox. |
| 14 | `primary_activity` | Primary activity (select) * | 2 | dropdown | yes | Required; combo box limited to six activity choices. Options: Kayaking, Stand-up paddleboarding, Canoeing, Rowing, Sailing, Multiple activities |
| 15 | `experience_level` | Experience level (select) * | 2 | dropdown | yes | Required; combo box limited to four experience levels. Options: First season, 1-2 seasons, 3+ seasons, Instructor or guide |
| 16 | `water_confidence` | Water confidence * | 2 | radio | yes | Required; one option only (radio group, no toggle to off). Options: Comfortable in deep water, Comfortable near shore, Still building confidence |
| 17 | `equipment_single_kayak` | Single kayak | 2 | checkbox | no | Optional checkbox. |
| 18 | `equipment_tandem_kayak` | Tandem kayak | 2 | checkbox | no | Optional checkbox. |
| 19 | `equipment_paddleboard` | Paddleboard | 2 | checkbox | no | Optional checkbox. |
| 20 | `equipment_canoe` | Canoe | 2 | checkbox | no | Optional checkbox. |
| 21 | `equipment_life_jacket` | Life jacket | 2 | checkbox | no | Optional checkbox. |
| 22 | `safety_orientation_date` | Safety orientation date (MM/DD/YYYY, optional) | 2 | text | no | Optional; if filled, MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 23 | `waiver_ack` | I have read and accept the boathouse liability waiver and participant agreement. * | 2 | checkbox | yes | Required checkbox. |
| 24 | `photo_consent` | I allow Harborlight to use photos from boathouse events in its newsletter and community slideshow. (Optional) | 2 | checkbox | no | Optional checkbox. |
| 25 | `medical_notes` | Medical notes or accessibility needs (optional) | 2 | text | no | Optional multiline text; maximum 500 characters. Max length 500. |
| 26 | `signature_name` | Signature (type your full name) * | 2 | text | yes | Required; maximum 80 characters. Max length 80. |
| 27 | `signature_date` | Date signed (MM/DD/YYYY) * | 2 | text | yes | Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 28 | `office_member_id` | Member ID | 2 | text | no | Read-only; completed by staff after approval. Max length 10. |

## How the field map is used

`deliverable/field-map.csv` is the machine-readable companion to this inventory. Each row
records the tab order, field name, label, page, type, required/read-only flags, maximum
length, options, validation rule, PDF coordinates and tooltip. It is the hand-off document
for the client's developer or form-fill script, and it is what `verify-sample.py` checks
against the actual PDF annotations.

## Mapping to the delivery checklist

- Field inventory and naming → this file and `deliverable/field-map.csv`.
- Fillable fields with correct types and tab order → `deliverable/harborlight-membership-intake-fillable.pdf`.
- Required fields and basic validation → `/Ff` Required bits, `/MaxLen`, dropdown `/Opt` lists and `/AA` scripts.
- Test fill and flatten check → `test/filled-sample.pdf`, `test/flattened-sample.pdf` and `test-report.md`.
- Deliverable PDF + field map → the fillable PDF and `field-map.csv` in `deliverable/`.
