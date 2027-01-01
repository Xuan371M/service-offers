# Sample deliverable — Larkspur Community Chorale mailing list cleanup & mail merge

**This is a fictional worked sample.** "Larkspur Community Chorale", every person, organization, street address, email address and phone number in this folder are invented for demonstration. Emails use the reserved `example.org` domain and phone numbers use the 555-01xx range. Do not treat any record as a real contact.

The sample shows exactly what a client receives from the **Mail Merge Setup & Address List Cleanup** service described in `../offer.md`:

| Brief item | Where it lives in this sample |
| --- | --- |
| Address list standardization and dedupe | `data/address-list-raw.csv` → `data/address-list-clean.csv`, explained line by line in `cleanup-report.md` |
| Mail merge template with merge fields | `templates/letter-template.docx` — a real Word/LibreOffice letter with `MERGEFIELD` codes, letterhead, date, address block, salutation, body and signature |
| Label/envelope layout setup | `templates/labels-avery-5160.docx` (3 × 10 Avery 5160-compatible label sheet) and `templates/envelope-10.docx` (#10 envelope, 9.5 × 4.125 in) |
| Test merge with sample data | `tools/merge_runner.py` run against `data/address-list-clean.csv` → `test-merge/merged-letters.pdf`, `test-merge/labels-sheet.pdf`, `test-merge/envelopes.pdf`, with results in `test-merge/merge-report.md` |
| Step-by-step reuse guide | `REUSE-GUIDE.md` — how the client swaps in a new list, edits the copy, runs the merge in Word/LibreOffice or with the runner, and checks the output |

## What the worked example proves

- **Raw list:** 50 rows with mixed casing, full state names, full street suffixes, three ZIP formats, three phone formats, one uppercase email, `#2` / `Apartment 12` / `apt. 4B` / `Unit 5` address lines, five duplicates and three records that should not be mailed.
- **Clean list:** 45 unique records — 42 marked `Mailable`, 3 flagged with a reason (email only, returned mail, requested no postal mail). Every row keeps `SourceRows` so the client can trace it back to the original spreadsheet.
- **Templates:** real `.docx` files with Word `MERGEFIELD` fields (not plain-text placeholders), correct page sizes and label grid, and readable in Microsoft Word, LibreOffice Writer and Google Docs (uploaded as Word file).
- **Test merge:** 42 letters (42 pages), 2 label sheets (30 + 12 labels), 42 envelopes — generated from the cleaned CSV and the templates, then converted to PDF with LibreOffice and checked with `pdfinfo`, `pdftotext` and page renders (`test-merge/preview-*.png`).

## Folder map

```text
sample-deliverable/
├── README.md                  ← this file
├── REUSE-GUIDE.md             ← step-by-step reuse guide for the client
├── cleanup-report.md          ← standardization and dedupe report
├── data/
│   ├── address-list-raw.csv   ← fictional messy input (50 rows)
│   └── address-list-clean.csv ← standardized, deduped output (45 records, 42 mailable)
├── templates/
│   ├── README.md              ← merge field list and template notes
│   ├── letter-template.docx   ← letter with MERGEFIELD codes
│   ├── labels-avery-5160.docx ← 30-label sheet (3 × 10) with MERGEFIELD codes
│   └── envelope-10.docx       ← #10 envelope with MERGEFIELD codes
├── tools/
│   └── merge_runner.py        ← standard-library Python runner: CSV + templates → merged DOCX/PDF
└── test-merge/
    ├── merge-report.md        ← real test-merge results and verification output
    ├── merged-letters.docx / .pdf
    ├── labels-sheet.docx / .pdf
    ├── envelopes.docx / .pdf
    └── preview-letter.png, preview-labels.png, preview-envelope.png
```

## Running the test merge again

From this folder, with Python 3.9+ and LibreOffice installed:

```bash
python3 tools/merge_runner.py --list data/address-list-clean.csv --templates templates --out test-merge
```

The runner fills only rows whose `MailStatus` is `Mailable`. Add `--include-non-mailable` to merge every row (useful for proofing the list before it is finalized).

## Merge fields used

`MergeName`, `Organization`, `Address1`, `Address2`, `CityStateZip`, `GreetingName`, `RecordID`. Empty fields collapse cleanly in the letter and envelope address blocks, and blank label cells stay blank on the last label sheet.
