# Address list cleanup report — Larkspur Community Chorale (fictional sample)

**Input:** `data/address-list-raw.csv` — 50 rows, 11 columns (`row_id`, `name`, `organization`, `address1`, `address2`, `city`, `state`, `zip`, `email`, `phone`, `notes`)
**Output:** `data/address-list-clean.csv` — 45 unique records, 18 columns (original fields plus `RecordID`, `RecordType`, `FirstName`, `LastName`, `GreetingName`, `CityStateZip`, `MailStatus`, `SourceRows`)
**Mailing-ready subset:** 42 records with `MailStatus = Mailable` (used for the test merge)
**Flagged, not mailed:** 3 records

> All names, addresses, emails and phone numbers are fictional sample data.

## 1. Summary

| Step | Result |
| --- | --- |
| Raw rows received | 50 |
| Duplicate rows merged | 5 (rows 46, 47, 48, 49, 50) |
| Unique records after dedupe | 45 |
| Mailable records | 42 |
| Non-mailable records flagged | 3 |
| Records with a second address line | 5 |
| Records with ZIP+4 | 1 (kept as `80215-1234`) |
| Organization records | 4 |

## 2. Duplicates merged

| Kept row | Merged row | Record | Match rule | Result |
| --- | --- | --- | --- | --- |
| 1 | 46 | Maya Chen (R001) | Same email after lowercasing; same street address | One record, `SourceRows = 1;46`; casing and `Apt 4B` taken from the cleanest variant |
| 2 | 47 | Daniel Okafor (R002) | Same email and address; `Willow Avenue` vs `willow avenue` | One record, `SourceRows = 2;47` |
| 24 | 48 | Joan Mercer (R024) | Same email and address; `Colorado` vs `CO` | One record, `SourceRows = 24;48` |
| 21 | 50 | Nathan Brooks (R021) | Same email and address; `N. Brooks` variant | One record, `SourceRows = 21;50`; fuller name kept |
| 14 | 49 | Raj & Anita Patel (R014) | Household rule: same street address, city, ZIP and surname (`Raj Patel` vs `Raj & Anita Patel`) | One record, `SourceRows = 14;49`; household note kept |

**Matching rules used (in order):**

1. Normalized email (lowercase, trimmed) when present.
2. Name + normalized street address when email is missing.
3. Household rule: identical `Address1` + `City` + `ZIP` with an overlapping surname or name token — flagged as a household merge so the client can review.

Every merge is reversible: `SourceRows` lists the original `row_id` values from the raw file, and the raw file is delivered unchanged alongside the clean file.

## 3. Standardization rules applied

### Names and organizations

- Trimmed leading, trailing and repeated internal spaces.
- ALL CAPS and all-lowercase names converted to title case (`MAYA CHEN` → Maya Chen, `daniel okafor` → Daniel Okafor, `andrew macleod` → Andrew MacLeod).
- Name prefixes and particles handled: `Mc` / `Mac` / `O'` / `Al-` capitalization (`Al-Hassan` stays `Al-Hassan`, `MacLeod` stays `MacLeod`, `Fitzgerald` corrected from `fitzgerald`).
- Organization names title-cased while keeping `St.` (`friends of the larkspur library` → Friends of the Larkspur Library, `RIVERSIDE GARDEN CLUB` → Riverside Garden Club, `st. aidan's episcopal church` → St. Aidan's Episcopal Church).
- Joint names kept intact (`Thomas & Ellen Whitfield`, `Raj & Anita Patel`, `Robert & Carol Jensen`); `GreetingName` is `Thomas & Ellen`, `Raj & Anita`, `Robert & Carol` so the letter salutation reads naturally.
- Organization records get `RecordType = Organization`, `MergeName` = organization name, and `GreetingName` = organization name (for example `Dear Friends of the Larkspur Library,`). `FirstName` / `LastName` are left blank for organizations rather than splitting "Friends of the Larkspur Library" into a fake person.

### Street addresses

- Suffixes expanded to USPS-style abbreviations: Street → St, Avenue → Ave, Road → Rd, Drive → Dr, Lane → Ln, Court → Ct, Boulevard → Blvd, Place → Pl, Circle → Cir, Parkway → Pkwy, Terrace → Ter, Trail → Trl. 47 raw rows contained a full suffix word.
- Directionals abbreviated when present (North → N, South → S, East → E, West → W).
- Street names title-cased (`willow avenue` → Willow Ave, `JUNIPER STREET` → Juniper St).
- Apartment/unit lines normalized to a consistent format in `Address2`:
  - `apt 4B` / `apt 4b` / `apt. 3` → `Apt 4B` / `Apt 3`
  - `Apartment 12` → `Apt 12`
  - `#2` → `Apt 2`
  - `Unit 5` → `Unit 5`

### City, state and ZIP

- City names title-cased (`boulder` → Boulder, `Fort Collins` unchanged); `Cañon City` kept with its ñ.
- State names and variants standardized to two-letter USPS codes: `Colorado`, `colorado`, `Co.`, `co` → `CO`. 4 raw rows used a non-standard state value.
- ZIP codes trimmed of spaces; 9-digit ZIPs formatted with a hyphen (`80215-1234` kept, `80211` unchanged, trailing space on `80302 ` removed).
- `CityStateZip` precomputed for templates (`Denver, CO 80211`, `Lakewood, CO 80215-1234`).
- **Spreadsheet tip:** in Excel, format the ZIP column as Text (or use a custom format `00000`) before saving so leading zeros are not dropped when the client edits the CSV.

### Email and phone

- Emails trimmed and lowercased (`MAYA.CHEN@EXAMPLE.ORG` → `maya.chen@example.org`).
- Phone numbers stripped to digits and formatted `303-555-0142`. The raw file contained three input patterns — `(303) 555-0142`, `303.555.0187` and `303-555-0198` — and all were normalized to `NNN-NNN-NNNN` (a leading country code `1` is stripped when present).

## 4. Records flagged as not mailable

| RecordID | Name | MailStatus | Evidence / note | Recommended action |
| --- | --- | --- | --- | --- |
| R043 | Derek Palmer | Email only — no postal address | `notes`: "Email only — no postal address on file"; street and ZIP blank | Keep on the email list; ask for a postal address before mailing |
| R044 | Iris Vandenberg | Do not mail — returned | `notes`: "Returned mail 09/2026 — do not mail until address verified" | Suppress from the mailing; confirm the address by email or phone first |
| R045 | Walter Quinn | Do not mail — requested | `notes`: "Requested no postal mail" | Suppress from all postal mailings; keep on the do-not-mail list |

The test merge uses only the 42 `Mailable` rows, so none of these three records produces a letter, label or envelope.

## 5. Records the client should confirm (not changed automatically)

- **R014 Raj & Anita Patel** — two source rows (14 and 49) were merged as a household. The household note "Same household as Raj & Anita Patel" was kept in `Notes`; confirm they want one mail piece rather than two.
- **R006 / R023 / R028 organization records** — `Notes` carry care-of or attention lines (`c/o Ruth Ellison`, `c/o Joan Mercer`, `Attn: Board`, `Attn: Office`). These are kept in the clean list for the client's reference; they are not printed on the letter, label or envelope in this sample. If the client wants an `Attn:` line printed, add a line to the template or add the attention name into the `Organization` field.
- **R024 Joan Mercer and R023 Riverside Garden Club** share a street address but are kept as separate records because they are different entities with different emails and mail preferences.

## 6. Field dictionary for `address-list-clean.csv`

| Column | Purpose |
| --- | --- |
| `RecordID` | Stable ID (R001–R045) used in the letter P.S. and in reports |
| `RecordType` | `Individual` or `Organization` |
| `MergeName` | First line of the address block (person or organization) |
| `FirstName`, `LastName` | Parsed name parts for sorting or personalization; blank for organizations |
| `GreetingName` | Word after "Dear " in the letter salutation |
| `Organization` | Reserved for an organization line when a person is mailed at a workplace; blank in this sample |
| `Address1` | Standardized street address |
| `Address2` | Standardized apartment/unit/suite line (blank when none) |
| `City`, `State`, `ZIP` | Standardized locality, two-letter state code, ZIP or ZIP+4 |
| `CityStateZip` | Precombined line for templates (`City, ST ZIP`) |
| `Email`, `Phone` | Normalized contact details |
| `MailStatus` | `Mailable`, `Email only — no postal address`, `Do not mail — returned`, `Do not mail — requested` |
| `SourceRows` | Semicolon-separated `row_id` values from the raw file |
| `Notes` | Flags, care-of lines and merge notes |
