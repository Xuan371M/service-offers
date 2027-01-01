# Sample deliverable — Market Sizing One-Pager (fictional client)

**This is a sample. The client is fictional and the penetration and fee assumptions are illustrative.** The underlying counts and receipts are real public figures from the U.S. Census Bureau and U.S. Bureau of Labor Statistics, retrieved and checked on **2026-12-31**; the assumptions are labelled as assumptions and stress-tested in the sensitivity table.

- **Fictional client:** Lime &amp; Ledger Bookkeeping (sample)
- **Question:** How large is the U.S. market for monthly bookkeeping sold to independent full-service restaurants, and is it worth building a restaurant-specific package?
- **Niche:** U.S. employer firms in NAICS 722511 (Full-Service Restaurants) with fewer than 20 employees
- **Result:** central estimate **~$190M/year** (triangulated core range **$130M–$270M**); top-down $128.5M–$257.1M (base $192.8M); bottom-up $71.7M–$401.3M (base $191.1M across 39,813 base-case client firms)

## What each section demonstrates

| Section | What the sample shows |
| --- | --- |
| 1. Market boundary | In-scope industry code and size proxy, out-of-scope neighbouring categories, buyer, what is being sized, geography and currency |
| 2. Top-down estimate with sources | Starts from official U.S. full-service restaurant receipts, narrows to the under-20-employee segment with a sourced share, applies a labelled 0.18% spend-rate assumption and shows the low/base/high band |
| 3. Bottom-up estimate with assumptions | Starts from 159,252 sourced employer firms, multiplies by labelled penetration (15% / 25% / 35%) and annual fee ($3,000 / $4,800 / $7,200) assumptions |
| 4. Range and sensitivity table | 3 × 3 matrix of penetration × fee with the base case highlighted, top-down band and triangulated range, plus a plain-language "what this means" note |
| 5. Caveats and confidence notes | Data vintage, excluded nonemployer firms, size-proxy limits, why confidence is medium-low, scope limits and the next validation step |
| Sources | Five official tables with dataset, release date, URL, checked date and raw excerpt rows |

## Files

| File | What it is |
| --- | --- |
| `market-sizing-sample.html` | Finished one-pager as self-contained HTML/CSS (print-ready US Letter) |
| `market-sizing-sample.pdf` | One-page US Letter PDF (612 × 792 pts, 1 page) rendered with headless Chrome |
| `market-sizing-sample.png` | 1020 × 1320 PNG preview rendered from the PDF, visually inspected |
| `model.csv` | Every source input, derived figure and assumption with low/base/high values, source/basis and formula notes |
| `sources.md` | Full source citations with URLs, release dates, checked date and raw excerpt rows |
| `render_sample.mjs` | Rebuilds the PDF and PNG from the HTML (Chrome + `pdftoppm`) |
| `verify_sample.mjs` | Automated verifier for sections, recomputed figures, sample labels, sources, PDF and PNG |
| `README.md` | This file |

## Build and verify

Requires Node 24, Google Chrome or Chromium (set `CHROME_PATH` to override), poppler-utils (`pdfinfo`, `pdftotext`, `pdftoppm`) and Python 3 with Pillow for the non-blank image check.

```bash
cd outputs/service-offers/market-sizing-onepager/sample-deliverable

# Rebuild market-sizing-sample.pdf and market-sizing-sample.png from the HTML
node render_sample.mjs

# Verify sections, recomputed numbers, sample labels, sources, PDF and PNG
node verify_sample.mjs
```

## Verification summary (actual output recorded on 2026-12-31)

`node verify_sample.mjs` exits 0 and prints **SAMPLE DELIVERABLE VERIFICATION PASSED** with 12 passing checks:

- all five required sections present in order;
- 23 raw source figures matched against the saved excerpts;
- derived figures recomputed from source inputs: share 28.06%, average revenue per establishment $671,014, top-down $128.5M / $192.8M / $257.1M, bottom-up $71.7M / $191.1M / $401.3M, client counts 23,888 / 39,813 / 55,738;
- all 9 sensitivity table cells recomputed and matched;
- cross-checks recomputed: Economic Census vs SUSB receipts difference 2.41%, NAICS 541219 benchmark $623,645 average receipts per establishment, 0.5% scenario 199 clients / $0.96M;
- sample/fictional labelling and disclaimers present; no placeholders, lorem, TODO or template tokens; no fabricated testimonials, case studies, client names or revenue claims;
- five official source items with URLs;
- PDF is exactly 1 page at 612 × 792 pts (Letter) and the text layer contains all five sections, the sample label, key figures and the disclaimer;
- PNG preview is 1020 × 1320 RGB and non-blank (stddev > 15) and was visually inspected for clipping, overlap and legibility;
- the delivery checklist covers every sample section.

The exact command output is recorded in `results/B112.json` in the `earnings-1000` repository.
