# Sample deliverable — PDF accessibility remediation (worked example)

**Sample status:** Fictional document created for a portfolio demonstration. Harborlight Community Garden, its address, dates, contact and links are invented. Link destinations use the reserved `example.org` domain. No real client, organization or personal data is included.

This folder is a complete before/after remediation sample for the **PDF Accessibility Remediation (Small Document)** service. It shows the audit, the remediated document, the fixes made and the checks that prove the result.

## Files

| File | What it is |
| --- | --- |
| `before/source.html` | The original, deliberately inaccessible 2-page workshop guide source (fictional). |
| `before/harborlight-workshop-guide-before.pdf` | The original PDF exported from that source with headless Chrome (2 pages, US Letter). |
| `after/source.html` | The remediated, semantic HTML source with accessible structure, colours and link text. |
| `after/harborlight-workshop-guide-after.pdf` | The remediated PDF exported from the fixed source (2 pages, US Letter). |
| `assets/garden-map.png` | Original site-map diagram drawn for this sample (no third-party artwork). |
| `audit-report.md` | The worked audit: measured findings, reading order and tag fixes, alt text and table headers, contrast and link text cleanup, completed checklist and remaining caveats. |
| `verify-sample.py` | Repeatable verification script (Python 3 + `pypdf`) that checks the before/after PDFs and prints the real measurements. |

## Reproduce the PDFs

From this folder:

```bash
google-chrome --headless=new --no-pdf-header-footer \
  --print-to-pdf="before/harborlight-workshop-guide-before.pdf" \
  "file://$(pwd)/before/source.html"
google-chrome --headless=new --no-pdf-header-footer \
  --print-to-pdf="after/harborlight-workshop-guide-after.pdf" \
  "file://$(pwd)/after/source.html"
```

## Run the verification

```bash
pip install pypdf
python3 verify-sample.py
```

The script prints 47 checks covering page count and size, tagged status, metadata title, document language, heading tags, table header cells and scope, figure alt text, link annotations and link text, structure order versus visual reading order, source HTML semantics, and WCAG 2.x contrast ratios computed from the source colours. It exits 0 when every check passes.

## What this sample proves

- A real document with genuine accessibility defects was audited and rebuilt, not just described.
- The remediated PDF carries real structure: `H1`, `H2` and `H3` headings, a table with 10 `TH` header cells (column and row scope) and 20 data cells linked to their headers, a figure with descriptive alt text, descriptive links, a descriptive document title and `en` language.
- Reading order in the tag tree now matches the visual order of the page.
- Every text/background colour pair used in the remediated source meets the WCAG 2.x 4.5:1 minimum for normal text (range 7.52:1 to 14.68:1).
- The same before/after checks can be run on a client document and its report attached to the delivery.

## How to reuse it as a portfolio piece

1. Host the `after` PDF and `audit-report.md` (or a short case-study page) on Lawrence's portfolio/storefront once hosting is approved.
2. Share the before/after pair with prospective clients who ask what the service changes; keep the fictional label visible.
3. Never present the sample as a real client engagement, and never remove the "fictional" labels.
