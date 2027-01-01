# Sample deliverable — LaTeX typesetting for academic papers

**Sample status:** fictional. The manuscript, authors, institution, numerical results and bibliography entries in this folder were invented to demonstrate the service end to end. Nothing here describes real research or real publications, and the sample is not associated with any real transit operator, institution or author.

This folder is the worked example referenced by the offer kit. It proves the service can be delivered by showing all five stages on one realistic paper:

| Stage in `offer.md` | Where it is demonstrated |
| --- | --- |
| 1. Template selection and setup | `template/fieldnote-article-template.tex`, `template/refs.bib`, `template/README.md` |
| 2. Content conversion with consistent math and tables | `raw/raw-manuscript-extract.md` → `manuscript/main.tex` (12 numbered equations, 4 tables, 2 figures) |
| 3. Bibliography and citation cleanup | `manuscript/refs.bib` + `citation-cleanup-report.md` |
| 4. Compile checks and page proof | `compile-report.md` + `proof/contact-sheet.png`, `proof/page-1.png`, `proof/page-4.png`, `proof/page-5.png` |
| 5. Source files and compile instructions | `manuscript/main.tex`, `manuscript/refs.bib`, `manuscript/build.sh`, `manuscript/main.pdf` |

## What the sample paper contains

A 7-page fictional article, *Adaptive Headway Spacing for Urban Rail Platforms: A Fluid Queue Approximation*, with:

- title block, sample footnote, abstract and keywords;
- five numbered sections (Introduction, Fluid Queue Model, Numerical Experiments, Discussion, Conclusion);
- two appendices (derivation of the sensitivity and stability bound; reproducibility notes);
- 12 numbered equations with consistent notation (λ, C, h, ρ, κ, α, β);
- four `booktabs` tables with `siunitx` alignment (notation and parameters; fixed vs adaptive wait comparison; controller convergence; constrained cost optimum);
- two TikZ figures (mean wait bar chart; closed-loop controller diagram);
- 10 cleaned bibliography entries in `refs.bib`, cited with `natbib` numeric style;
- clickable internal cross-references and PDF bookmarks.

## Folder map

```
sample-deliverable/
├── README.md                     this file
├── compile-report.md             real compile output, log checks, visual proof notes
├── citation-cleanup-report.md    raw fragment → cleaned entry map and actions
├── raw/
│   └── raw-manuscript-extract.md fictional messy client draft used for conversion
├── template/
│   ├── fieldnote-article-template.tex  reusable article template (compiles standalone)
│   ├── refs.bib                        example bibliography entry for the template
│   └── README.md                       template selection rationale and usage
├── manuscript/
│   ├── main.tex                  converted, cleaned manuscript source
│   ├── refs.bib                  cleaned bibliography (10 entries)
│   ├── build.sh                  Tectonic or pdfLaTeX + BibTeX build script
│   └── main.pdf                  compiled 7-page PDF proof
└── proof/
    ├── contact-sheet.png         all 7 pages rendered for visual inspection
    ├── page-1.png                title page proof
    ├── page-4.png                tables and bar chart proof
    └── page-5.png                diagram and tables proof
```

## How to compile

```bash
cd manuscript
./build.sh
```

`build.sh` uses `tectonic -X compile main.tex` when Tectonic is installed, otherwise falls back to `pdflatex` + `bibtex` + two `pdflatex` passes. It prints the engine version, page count, page size and file size. All packages used are in the standard TeX Live / Tectonic bundle; no custom fonts, shell escape or external data files are required.

The template can be compiled on its own:

```bash
cd template
tectonic -X compile fieldnote-article-template.tex
```

## How to reuse this as a portfolio piece

1. Keep the sample clearly labelled as fictional wherever it is shown (this README, the footnote on page 1 of the PDF, and the sample labels in the raw extract and cleanup report).
2. Show the before/after pair: `raw/raw-manuscript-extract.md` next to `proof/page-1.png` and `proof/page-4.png`. That is the clearest demonstration of the conversion work.
3. Show the citation cleanup table to explain what "reference cleanup" means in practice, including that incomplete entries are flagged rather than invented.
4. Share `manuscript/main.pdf` and `proof/contact-sheet.png` only — keep client files private once real projects begin.
5. Replace the fictional sample with an anonymized real project only after written client permission.
