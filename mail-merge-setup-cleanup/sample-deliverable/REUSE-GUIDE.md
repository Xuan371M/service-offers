# Step-by-step reuse guide — Mail Merge Setup & Address List Cleanup

This guide is written for the client (and for whoever delivers the project). It walks through what was delivered, how to reuse the templates with a new list, how to run the merge in Microsoft Word or LibreOffice, and how to run the one-command test merge with the bundled runner.

## What you received

| File | What to do with it |
| --- | --- |
| `data/address-list-clean.csv` | Your standardized, deduped mailing list. 45 records, 42 marked `Mailable`. Keep the `MailStatus` column — only rows marked `Mailable` should be mailed. |
| `data/address-list-raw.csv` | Your original list, untouched, so you can always trace a change back. |
| `cleanup-report.md` | Every change made to your list: duplicates merged, casing fixed, states and street suffixes standardized, records flagged. |
| `templates/letter-template.docx` | The letter. Edit the date, letterhead, body copy and signature once; keep the `MERGEFIELD` fields in the address block and salutation. |
| `templates/labels-avery-5160.docx` | The 30-up label sheet (3 × 10, 2.625 × 1 in labels). |
| `templates/envelope-10.docx` | The #10 envelope layout with return address and recipient block. |
| `tools/merge_runner.py` | Optional one-command merge: CSV + templates → merged DOCX and PDF. Needs Python 3 and LibreOffice. |
| `test-merge/` | Proof that the templates work: 42 letters, 2 label sheets, 42 envelopes and preview images. |

## Step 1 — Review the cleanup report and confirm flagged rows

1. Open `cleanup-report.md` and check section 2 (duplicates merged) and section 4 (records flagged as not mailable).
2. If any merge or flag is wrong, correct it in `data/address-list-clean.csv`. Set `MailStatus` to `Mailable` only for records that are cleared to receive mail.
3. Confirm the three suppressed records stay out: email-only, returned mail and "no postal mail requested" rows must not be mailed.
4. Open the CSV in Excel or Google Sheets and format the `ZIP` column as **Text** before editing, so a leading zero is never dropped.

## Step 2 — Update the letter copy

1. Open `templates/letter-template.docx` in Microsoft Word or LibreOffice Writer.
2. Edit the date (`October 15, 2026` in the sample), the letterhead lines, the four body paragraphs and the signature block. Do not delete the merge fields in the address block (`MergeName`, `Organization`, `Address1`, `Address2`, `CityStateZip`) or the salutation (`GreetingName`).
3. To add a field: place the cursor where it belongs, go to **Insert → Quick Parts → Field → MergeField** (Word) or **Insert → Field → Mail Merge fields** (LibreOffice), and choose the field name from `address-list-clean.csv`.
4. Save the edited template as `.docx`. Keep the original as a backup.
5. Update `templates/envelope-10.docx` the same way if your return address changed.

## Step 3 — Run the merge

### Option A — one command with the bundled runner (recommended for repeatable results)

Requirements: Python 3.9+ and LibreOffice (`soffice`) on your PATH.

1. Open a terminal in the `sample-deliverable/` folder.
2. Run:

```bash
python3 tools/merge_runner.py --list data/address-list-clean.csv --templates templates --out output
```

3. The runner writes `output/merged-letters.docx`, `output/labels-sheet.docx`, `output/envelopes.docx` and converts each to PDF with LibreOffice. It merges only rows whose `MailStatus` is `Mailable`; blank `Organization` and `Address2` lines collapse so the address block has no gaps.
4. Open the PDFs and proofread the first page, the middle page and the last page of each file.

### Option B — native mail merge in Microsoft Word

1. Open `templates/letter-template.docx`.
2. Go to **Mailings → Start Mail Merge → Letters**.
3. **Select Recipients → Use an Existing List** and choose `data/address-list-clean.csv`. Confirm the header row contains `MergeName`, `Organization`, `Address1`, `Address2`, `CityStateZip`, `GreetingName`, `RecordID`.
4. Filter out suppressed rows: **Edit Recipient List → Filter** → `MailStatus` equals `Mailable`.
5. **Preview Results** to check the first records. If a blank `Organization` or `Address2` line leaves an unwanted gap, either accept the extra space or add a conditional field: press **Alt+F9** and wrap the line as `{ IF { MERGEFIELD Address2 } = "" "" "{ MERGEFIELD Address2 }" }` (same pattern for `Organization`), then press **Alt+F9** again.
6. **Finish & Merge → Edit Individual Documents → All** to create the merged letters, then save or print the result.
7. For labels: open `templates/labels-avery-5160.docx`, **Mailings → Start Mail Merge → Labels**, connect the same CSV, click **Update Labels** so every cell gets the fields, filter `MailStatus = Mailable`, then **Finish & Merge**. For envelopes: open `templates/envelope-10.docx`, choose **Start Mail Merge → Envelopes** with a #10 envelope, connect the CSV and finish the merge.

### Option C — native mail merge in LibreOffice Writer

1. Open the template in Writer and choose **Tools → Mail Merge Wizard**.
2. Select **Letter** (or **Envelope** / **Labels** for the other templates) and click Next.
3. Choose **Select Address List → Add** and pick `data/address-list-clean.csv`; assign the columns to the matching fields (`MergeName` → Address line 1, `Address1` → Street, etc.) and click OK.
4. The merge fields in the document are already inserted; use **Insert → Field → More Fields → Mail Merge** to add more if needed.
5. Filter to `MailStatus = Mailable` in the address list if your version supports the filter; otherwise merge all and discard the three suppressed records.
6. Finish the merge to a new document or directly to PDF.

## Step 4 — Print labels and envelopes

1. Print labels on plain paper first at **100% / Actual size** (not "Fit to page"). Hold the sheet against a real label sheet against a window or light to confirm the rows line up.
2. If labels drift, nudge the table indent or page margins by 0.02–0.05 in in Word and print another plain-paper test. Printers vary slightly; this is normal.
3. Print envelopes with the flap side down or up according to your printer's manual feed instructions. Run one test envelope first.
4. For the letters, print single-sided on letterhead stock or plain paper.

## Step 5 — Keep the list current

- Add new people as new rows in `data/address-list-clean.csv` with the next `RecordID` and `MailStatus = Mailable`.
- When mail comes back, change that row's `MailStatus` to `Do not mail — returned` and add a note. Never delete the row — the record is your suppression history.
- Re-run the merge whenever the list changes. Keep the raw file and each clean version so you can trace any correction.
- Before a big mailing, do a quick duplicate check: sort by email and by last name + address, and spot-check the top of each list.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `LibreOffice (soffice) not found` | Install LibreOffice or pass `--soffice /path/to/soffice` to the runner. |
| A field prints as `«MergeName»` | The column name in the CSV does not match the merge field exactly (case-sensitive). Check the header row. |
| Labels are slightly off on the sheet | Print at 100% and adjust table indent/margins by 0.02–0.05 in; see Step 4. |
| A blank line appears in the address block in Word | Word keeps empty merge field lines; the runner collapses them. Use the conditional field from Step 3B or accept the blank line. |
| ZIP codes lose a leading zero | Format the ZIP column as Text in Excel before editing and re-save as CSV. |
| A suppressed record still appears | Confirm its `MailStatus` is not `Mailable` and that you ran the merge after saving the CSV. |
