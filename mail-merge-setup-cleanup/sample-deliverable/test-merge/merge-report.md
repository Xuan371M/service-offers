# Test merge report — Larkspur Community Chorale (fictional sample)

**Input list:** `../data/address-list-clean.csv` — 45 records, of which 42 have `MailStatus = Mailable`
**Templates:** `../templates/letter-template.docx`, `../templates/labels-avery-5160.docx`, `../templates/envelope-10.docx`
**Runner:** `../tools/merge_runner.py` (Python 3 standard library + LibreOffice `soffice` for DOCX → PDF)
**Command run:**

```bash
python3 tools/merge_runner.py --list data/address-list-clean.csv --templates templates --out test-merge
```

**Runner output (actual):**

```text
Recipients to merge: 42 (from data/address-list-clean.csv)
letter-template.docx -> merged-letters.docx (294 fields filled) -> merged-letters.pdf (230043 bytes)
labels-avery-5160.docx -> labels-sheet.docx (300 fields filled) -> labels-sheet.pdf (59857 bytes)
envelope-10.docx -> envelopes.docx (210 fields filled) -> envelopes.pdf (101333 bytes)
Done.
```

## Output files and checks

| Output | Command | Actual result |
| --- | --- | --- |
| `merged-letters.pdf` | `pdfinfo merged-letters.pdf` | `Pages: 42`, `Page size: 612 x 792 pts (letter)` — one letter per mailable record |
| `labels-sheet.pdf` | `pdfinfo labels-sheet.pdf` | `Pages: 2`, `Page size: 612 x 792 pts (letter)` — sheet 1 holds 30 labels, sheet 2 holds 12 labels and 18 blank cells |
| `envelopes.pdf` | `pdfinfo envelopes.pdf` | `Pages: 42`, `Page size: 684 x 297.014 pts` — #10 envelope (9.5 × 4.125 in), one per mailable record |
| Merge field count | Unzip `word/document.xml`, count `MERGEFIELD` codes | Letter template: 7 (`MergeName`, `Organization`, `Address1`, `Address2`, `CityStateZip`, `GreetingName`, `RecordID`); labels template: 150 (5 fields × 30 labels); envelope template: 5 |
| Fields filled | Runner output | 294 letter fields (42 × 7), 300 label fields (30 cells × 5 fields × 2 sheets, including blank cells), 210 envelope fields (42 × 5) |
| No unresolved fields | Search merged `word/document.xml` and PDF text for `«` | 0 occurrences in `merged-letters.docx`, `labels-sheet.docx`, `envelopes.docx`, and in all three PDF text extracts |
| Recipient coverage | `pdftotext` each PDF, check all 42 mailable `MergeName` values appear | 0 missing in letters, 0 missing in labels, 0 missing in envelopes |
| Suppression respected | `pdftotext` search for the 3 non-mailable names | Derek Palmer, Iris Vandenberg and Walter Quinn do not appear in any merged output |
| Address block collapse | `pdftotext merged-letters.pdf -` | Blank `Organization` / `Address2` lines are dropped; e.g. page 1 reads `Maya Chen / 1418 Juniper St / Apt 4B / Denver, CO 80211` and page 3 reads `Priya Raman / 905 Aspen Ct / Fort Collins, CO 80521` with no gaps |
| Salutation logic | `pdftotext` | `Dear Maya,` (page 1), `Dear Raj & Anita,` (R014 joint name), `Dear Friends of the Larkspur Library,` (R016 organization) |
| Organization address block | `pdftotext` page 6 | `Larkspur Community Chorale / 4821 Larkspur Way / Larkspur, CO 80118` — no duplicated organization line |
| Visual proof | `pdftoppm -png -r 100` page 1 of each PDF, inspected | `preview-letter.png` (850 × 1100, stddev 27.36), `preview-labels.png` (850 × 1100, stddev 28.59), `preview-envelope.png` (1140 × 496, stddev 11.83); letter, 3 × 10 label grid and #10 envelope layout inspected — no clipped text or overflow |

## What was visually inspected

- **Letter (page 1, Maya Chen):** letterhead rule, date, four-line address block, salutation, four body paragraphs, signature block and P.S. reference `R001` all fit on one page with generous margins.
- **Labels sheet (page 1):** 30 labels in a 3 × 10 grid with consistent spacing; the first row starts at the top margin and each column lines up; long names such as `Friends of the Larkspur Library` and `St. Aidan's Episcopal Church` fit inside the label width at 9.5 pt.
- **Envelope (page 1, Maya Chen):** return address top-left, `FIRST-CLASS MAIL` in the top-right stamp area, recipient block set in the lower-middle of the 9.5 × 4.125 in envelope.

## Notes for a real client job

- The sample letter copy and date (`October 15, 2026`) are placeholders for the client's own content; the reuse guide explains what to edit.
- The runner filters on `MailStatus = Mailable`. Use `--include-non-mailable` only for proofing a list before the client confirms suppressions.
- For native Word mail merge instead of the runner, use the same templates and connect `data/address-list-clean.csv` as the recipient source — see `../REUSE-GUIDE.md`.
