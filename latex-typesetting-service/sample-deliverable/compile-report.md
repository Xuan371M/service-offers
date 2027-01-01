# Compile report — sample manuscript

**Deliverable:** `manuscript/main.pdf` (7 pages, US Letter)
**Source:** `manuscript/main.tex` + `manuscript/refs.bib`
**Engine used:** Tectonic 0.17.0 (XeTeX, built-in BibTeX with `plainnat.bst`)
**Build command:** `PATH="…/tectonic:$PATH" ./build.sh` from `manuscript/`
**Final PDF SHA-256:** `d75e4477334f544be080419f47598167bd4b39126cbe3780a5053430420d75b2`
**PDF file size:** 90,126 bytes

## 1. Compile output (actual)

```text
Engine: tectonic (Tectonic 0.17.0)
note: "version 2" Tectonic command-line interface activated
note: Running TeX ...
note: Running BibTeX on main.aux ...
note: Rerunning TeX because bibtex was run ...
note: Rerunning TeX because "main.aux" changed ...
note: Running xdvipdfmx ...
note: Writing `main.pdf` (88.013671875 KiB)
Pages:           7
Page size:       612 x 792 pts (letter)
File size:       90126 bytes
Built main.pdf
```

## 2. BibTeX and LaTeX log checks (actual)

- `main.blg`: `This is BibTeX, Version 0.99d`, style `plainnat.bst`, database `refs.bib`, **0 warnings and 0 errors**.
- `main.log`: **0 Overfull boxes, 0 Underfull boxes, 0 LaTeX warnings** (`grep -c 'Overfull\|Underfull' main.log` → `0`; `grep -n 'Warning' main.log` → no matches).
- Unresolved citations or references in the PDF text: `grep -c '\[?\]'` → `0`.
- Bibliography entries rendered: 10 (`[1]` through `[10]`), all cited in the text.
- Numbered display equations rendered: 12 (`(1)` through `(12)`).
- Cross-references: 75 internal link annotations in the PDF (citations, section, equation, table, figure and appendix references).

## 3. PDF structure checks (actual)

| Check | Command | Result |
| --- | --- | --- |
| Page count and size | `pdfinfo main.pdf` | 7 pages, 612 × 792 pts (US Letter), PDF 1.5 |
| Fonts | `pdffonts main.pdf` | All fonts embedded (LM Roman family, subset) |
| Section headings | `pdftotext main.pdf -` | Introduction, Fluid Queue Model, Numerical Experiments, Discussion, Conclusion, Appendix A, Appendix B and References all present |
| Tables | `pdftotext main.pdf -` | Table 1 (notation), Table 2 (policy comparison), Table 3 (convergence), Table 4 (cost optimum) all present |
| Figures | `pdftotext main.pdf -` | Figure 1 (mean wait bar chart), Figure 2 (closed-loop diagram) all present |
| Sample labelling | `pdftotext main.pdf -` | "Sample deliverable" footnote on page 1; "fictional" appears 3 times |
| Hyperlinks | `pdftohtml -xml -stdout main.pdf` | 75 `<a href>` internal links |

## 4. Visual page proof

Rendered with `pdftoppm -png -r 100 main.pdf` and inspected:

- `proof/contact-sheet.png` — all 7 pages in a grid, no blank pages, consistent margins, running page numbers 1–7.
- `proof/page-1.png` — title, author block, sample footnote, abstract and keywords fit cleanly; footnote does not collide with body text.
- `proof/page-4.png` — Table 2 aligned with two-decimal values; Figure 1 bar chart labels and legend sit clear of bars and axis ticks.
- `proof/page-5.png` — Figure 2 closed-loop diagram boxes and arrows do not overlap; Table 3 and Table 4 fit inside the text block.

Issues found and fixed during proofing:

1. Table 4's rightmost column initially extended past the right margin and Table 3's integer column was rounded by a global `siunitx` setting. Fixed by removing global rounding, setting per-column `table-format` values and using `\small` with tighter column spacing. Re-checked: 0 overfull boxes, page 5 clean.
2. The Figure 1 legend initially overlapped the tallest bar and its value label. Moved the legend below the x-axis labels. Re-checked: no overlap on page 4.
3. The Figure 2 controller arrow label overlapped the controller box. Redrew the feedback and control arrows with a clear right-side loop and a separate label. Re-checked: clean on page 5.

## 5. Delivery checklist status for this sample

| Delivery step | Status | Evidence |
| --- | --- | --- |
| Template selection and setup | Done | `template/fieldnote-article-template.tex` + `template/README.md`; template compiles standalone (2 pages, 0 warnings) |
| Content conversion with consistent math and tables | Done | `raw/raw-manuscript-extract.md` → `manuscript/main.tex`; 12 numbered equations, 4 booktabs/siunitx tables, 2 TikZ figures |
| Bibliography and citation cleanup | Done | `refs.bib` (10 cleaned entries) + `citation-cleanup-report.md`; 14 raw fragments reconciled |
| Compile checks and page proof | Done | This report + `proof/` images |
| Source files and compile instructions | Done | `main.tex`, `refs.bib`, `build.sh`, `README.md` |
