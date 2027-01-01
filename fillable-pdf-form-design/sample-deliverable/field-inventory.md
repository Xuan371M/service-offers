# Field inventory and naming — Fernway Studio booking form sample

Fictional client sample for the **Fillable PDF Form Design** service offer (P0523).
Fernway Studio is a fictional business; every name, email, phone number and answer in
the test fill is fictional sample data.

## Naming convention

- Field names are lowercase `snake_case` with a section prefix: `client_*` for contact
  details, `session_*` for the session brief, `addon_*` for optional add-ons,
  `emergency_contact_*` for the day-of contact and `booking_id` / `received_by` for staff.
- Names contain only letters, digits and underscores, never spaces or punctuation, so they
  export cleanly to CSV, databases and form-fill scripts.
- The `_date` suffix always means an MM/DD/YYYY text field with date validation; `_phone`
  always means a 10 to 15 digit phone field; `_ack` means a required acknowledgment checkbox.
- Checkbox state names are the PDF defaults (`/Yes` and `/Off`). Dropdowns export the visible
  option text (for example `Family` or `Morning`).
- Field names are unique across the document and stay stable between revisions so existing
  exports and integrations keep working.

## Summary

- **Total fields:** 29 across 2 pages
- **Field types:** text 14, dropdown 7, checkbox 8
- **Required fields (12):** `client_full_name`, `client_email`, `client_phone`, `session_type`, `package`, `preferred_date`, `preferred_time`, `session_location`, `terms_ack`, `typed_signature`, `date_signed`, `accuracy_ack`
- **Optional fields (17):** `contact_method`, `client_city_area`, `referral_source`, `budget_range`, `session_for`, `session_notes`, `newsletter_optin`, `addon_extra_outfit`, `addon_second_location`, `addon_hair_makeup`, `addon_rush_gallery`, `addon_album_preorder`, `emergency_contact_name`, `emergency_contact_phone`, `access_notes`, `booking_id`, `received_by`
- **Read-only field:** `booking_id` (bit 1 of `/Ff`), pre-filled with `FS-2027-0148`.
- **Default value:** `contact_method` defaults to `Email`; all other dropdowns start blank.
- **Tab order:** 1 to 29 in reading order, page 1 then page 2. The page `/Annots` arrays are
  sorted to match and each page sets `/Tabs /A`, so Tab moves down the form in order.

## Validation and required-field behaviour

- **Required flags:** the PDF `/Ff` Required bit (bit 2) is set on every field marked `*`.
  Readers highlight required fields and can block printing or submission until they are filled.
- **Keystroke filters (`/AA /K`):** phone fields accept digits, spaces, parentheses, dashes and
  plus; date fields accept digits and slash.
- **Validate on blur (`/AA /V`):** email format, 10 to 15 digit phone, and MM/DD/YYYY dates.
  Invalid entries show a plain-language alert and keep focus in the field.
- **Dropdown limits:** contact method, session type, package, preferred time, location,
  referral source and budget range each use a fixed option list; users cannot type a value
  that is not listed.
- **Read-only:** `booking_id` has the ReadOnly flag set and cannot be changed by clients.
- **Field length caps:** `/MaxLen` is set on every text field (80 for names, 100 for email,
  600 for session notes, 400 for access notes, and so on).
- JavaScript validation runs in readers that support AcroForm JavaScript (Acrobat, Reader,
  Foxit, PDF.js). Readers that ignore JavaScript still get required flags, dropdown limits and
  maximum lengths, and the studio can review submitted values manually.

## Field table (tab order)

| # | Field name | Label | Page | Type | Required | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `client_full_name` | Full name * | 1 | text | yes | Required; maximum 80 characters. Max length 80. |
| 2 | `client_email` | Email address * | 1 | text | yes | Required; email format validated on blur (name@domain.tld); maximum 100 characters. Max length 100. |
| 3 | `client_phone` | Phone * | 1 | text | yes | Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10 to 15 digits validated on blur. Max length 18. |
| 4 | `contact_method` | Preferred contact method | 1 | dropdown | no | Optional; fixed dropdown list; defaults to Email. Options: Email, Phone call, Text message. Default: Email. |
| 5 | `client_city_area` | City or area (optional) | 1 | text | no | Optional; maximum 60 characters. Max length 60. |
| 6 | `session_type` | Session type * | 1 | dropdown | yes | Required; fixed dropdown list of six session types. Options: Portrait, Family, Couples, Headshots, Maternity, Brand or lifestyle. |
| 7 | `package` | Package * | 1 | dropdown | yes | Required; fixed dropdown list of four packages. Options: Mini session (30 minutes), Signature session (60 minutes), Extended session (90 minutes), Custom quote. |
| 8 | `preferred_date` | Preferred date (MM/DD/YYYY) * | 1 | text | yes | Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 9 | `preferred_time` | Preferred time * | 1 | dropdown | yes | Required; fixed dropdown list of four time slots. Options: Morning, Afternoon, Evening, Flexible. |
| 10 | `session_location` | Session location * | 1 | dropdown | yes | Required; fixed dropdown list of three location options. Options: Studio, Outdoor location, Client home or office. |
| 11 | `referral_source` | How did you hear about us? | 1 | dropdown | no | Optional; fixed dropdown list of six referral sources. Options: Referral, Web search, Social media, Local event, Returning client, Other. |
| 12 | `budget_range` | Budget range (optional) | 1 | dropdown | no | Optional; fixed dropdown list of four budget ranges. Options: Under $250, $250 to $500, $500 to $900, $900 and up. |
| 13 | `session_for` | Who is the session for? (optional) | 1 | text | no | Optional; maximum 120 characters. Max length 120. |
| 14 | `session_notes` | What would you like to capture? (optional) | 1 | text | no | Optional; multiline text, maximum 600 characters. Max length 600. |
| 15 | `terms_ack` | I agree to Fernway Studio's booking terms and cancellation policy. * | 1 | checkbox | yes | Required checkbox; must be checked (Yes) before submission. |
| 16 | `newsletter_optin` | Add me to the studio newsletter (about four emails a year). Optional. | 1 | checkbox | no | Optional checkbox (Yes/Off); can be left unchecked. |
| 17 | `addon_extra_outfit` | Extra outfit change (+$35) | 2 | checkbox | no | Optional checkbox (Yes/Off). |
| 18 | `addon_second_location` | Second location (+$60) | 2 | checkbox | no | Optional checkbox (Yes/Off). |
| 19 | `addon_hair_makeup` | Hair and makeup referral (+$80) | 2 | checkbox | no | Optional checkbox (Yes/Off). |
| 20 | `addon_rush_gallery` | Rush 48-hour gallery (+$75) | 2 | checkbox | no | Optional checkbox (Yes/Off). |
| 21 | `addon_album_preorder` | Printed album pre-order (+$45) | 2 | checkbox | no | Optional checkbox (Yes/Off). |
| 22 | `emergency_contact_name` | Day-of contact name (optional) | 2 | text | no | Optional; maximum 80 characters. Max length 80. |
| 23 | `emergency_contact_phone` | Day-of contact phone (optional) | 2 | text | no | Optional; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10 to 15 digits validated on blur. Max length 18. |
| 24 | `access_notes` | Accessibility, props, parking or timing notes (optional) | 2 | text | no | Optional; multiline text, maximum 400 characters. Max length 400. |
| 25 | `typed_signature` | Typed signature (full name) * | 2 | text | yes | Required; maximum 80 characters; acts as the electronic signature for the request. Max length 80. |
| 26 | `date_signed` | Date signed (MM/DD/YYYY) * | 2 | text | yes | Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash. Max length 10. |
| 27 | `accuracy_ack` | I confirm the details above are accurate and that I am 18 or older (or a parent or guardian completing this form for a minor). * | 2 | checkbox | yes | Required checkbox; must be checked (Yes) before submission. |
| 28 | `booking_id` | Booking ID | 2 | text | no | Read-only; pre-filled by the studio and cannot be edited by clients. Default: FS-2027-0148. Max length 20. |
| 29 | `received_by` | Received by (staff initials) | 2 | text | no | Optional; maximum 20 characters; staff use only. Max length 20. |

## How the field map is used

`deliverable/field-map.csv` is the machine-readable companion to this inventory. Each row
records the tab order, field name, label, section, page, type, required and read-only flags,
maximum length, default, options, validation rule, PDF coordinates and tooltip. It is the
hand-off document for the client's developer or form-fill script, and it is what
`verify-sample.py` checks against the actual PDF annotations.
