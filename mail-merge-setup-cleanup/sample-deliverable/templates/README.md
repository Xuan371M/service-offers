# Templates — merge fields and layout notes

All three templates are real Microsoft Word `.docx` files with native `MERGEFIELD` codes. They open in Microsoft Word, LibreOffice Writer and Google Docs (upload as a Word file). The field codes can be inspected in Word with **Alt+F9** (Windows) or **Fn+Option+F9** (Mac) to toggle field code view.

> The sample copy and addresses are fictional. Replace the letterhead, body text, date and signature with the client's own before delivery.

## Merge fields

| Field | Used in | Example value (sample data) |
| --- | --- | --- |
| `MergeName` | Letter address block, labels, envelope | `Maya Chen` or `Larkspur Community Chorale` |
| `Organization` | Letter address block, labels, envelope | Blank in this sample; reserved for an organization line when mailing a person at work |
| `Address1` | Letter address block, labels, envelope | `1418 Juniper St` |
| `Address2` | Letter address block, labels, envelope | `Apt 4B` (blank when none — the line collapses in the merged output) |
| `CityStateZip` | Letter address block, labels, envelope | `Denver, CO 80211` |
| `GreetingName` | Letter salutation (`Dear «GreetingName»,`) | `Maya`, `Raj & Anita`, `Friends of the Larkspur Library` |
| `RecordID` | Letter P.S. mailing reference | `R001` |

`FirstName`, `LastName`, `Email`, `Phone`, `MailStatus` and `SourceRows` are also in `data/address-list-clean.csv` and can be added as extra merge fields if the client wants them in a letter or label.

## `letter-template.docx`

- US Letter, 1 in left/right margins, 0.9 in top/bottom, Calibri 11 pt body, Georgia letterhead wordmark in Fieldnote-style deep teal.
- Letterhead, static date line (`October 15, 2026` — update before each send), recipient address block, salutation, four body paragraphs, signature block and a P.S. carrying the `RecordID` reference.
- Address block paragraphs use `Organization` and `Address2` merge fields; when those values are blank the merge runner drops the empty paragraph so the address block has no gap. In Word's own mail merge, empty fields leave a blank line unless you use a rule (`{ IF { MERGEFIELD Address2 } = "" "" ... }`); for a clean native Word merge, either keep the blank line or add the rule — see `../REUSE-GUIDE.md`.

## `labels-avery-5160.docx`

- US Letter sheet, 3 columns × 10 rows = 30 labels, each label 2.625 × 1 in on a 0.995 in row pitch, top margin 0.5 in, left margin 0.1875 in, no borders.
- Every label cell contains the same five fields: `MergeName` (bold), `Organization`, `Address1`, `Address2`, `CityStateZip` at 9.5 pt.
- Designed to match Avery 5160 / 8160-style 30-up label stock. Print at **100% / Actual size** (not "Fit to page") and run one plain-paper test sheet against the label stock before printing the full run; printer margins vary by ±0.03 in. If your printer needs a nudge, adjust the table indent or page margins slightly in Word.

## `envelope-10.docx`

- #10 envelope page size: 9.5 × 4.125 in (684 × 297 pt).
- Static return address top-left (`Larkspur Community Chorale`, `P.O. Box 4821`, `Larkspur, CO 80118`), `FIRST-CLASS MAIL` note in the top-right header near the stamp area, recipient address block set below center with the five address merge fields.

## Checking the fields

Unzip a `.docx` and grep `word/document.xml` for `MERGEFIELD` to confirm the field codes are present:

```bash
unzip -p letter-template.docx word/document.xml | grep -o 'MERGEFIELD [A-Za-z0-9]*' | sort | uniq -c
```

Expected counts: letter — 7 field codes (`MergeName`, `Organization`, `Address1`, `Address2`, `CityStateZip`, `GreetingName`, `RecordID`); labels — 150 field codes (5 fields × 30 labels); envelope — 5 field codes.
