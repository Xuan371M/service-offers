# Template selection and setup

## Why this template

For the sample paper we selected a clean single-column academic article built on the standard LaTeX `article` class with these choices:

- **`article` class, 11pt, US Letter, 1-inch margins (`geometry`)** — accepted by most journals and thesis committees as a starting point, and easy for the client to adapt to a specific journal class later.
- **`lmodern` with microtype** — Type 1 Latin Modern fonts are embedded in the PDF, look consistent on screen and in print, and avoid missing-glyph problems under both XeTeX and pdfLaTeX.
- **`amsmath` + `amssymb`** — aligned equations, `\eqref` numbering and consistent math symbols.
- **`booktabs` + `siunitx`** — publication-quality rules and decimal-aligned numeric columns. Per-column `table-format` values keep units and precision consistent instead of rounding every number globally.
- **`tikz`** — vector diagrams that stay crisp at any zoom and need no external image files.
- **`natbib` (numbers, sort & compress) + `plainnat.bst`** — a common numeric citation style with grouped citations such as `[4, 7]`.
- **`hyperref` with colored links and numbered bookmarks** — clickable cross-references, citations, tables and figures in the PDF, and a navigable bookmark tree.

## Files

- `fieldnote-article-template.tex` — the reusable template with instructional comments and a short style preview. It compiles standalone to a 2-page preview PDF.
- `refs.bib` — one example bibliography entry so the template compiles without edits.

## Setup steps for a new client project

1. Copy `fieldnote-article-template.tex` to the client's project folder as `main.tex` and copy `refs.bib` alongside it.
2. If the journal or university provides a class file (`.cls`) or official template, swap the `article` class line for that class and keep the package set where it remains compatible. Ask the client for the official template file before starting.
3. Fill in title, authors, affiliations, funding footnote, abstract and keywords.
4. Convert the client's sections, equations and tables, keeping every numbered item labelled so cross-references stay automatic.
5. Put cleaned references in `refs.bib` and cite them with `\citep{key}` or `\citet{key}`.
6. Compile with `tectonic -X compile main.tex` or `pdflatex` + `bibtex` + `pdflatex` twice; check the log for overfull boxes and warnings before delivery.

## Template preview check

Compiled in this environment with Tectonic 0.17.0:

```text
$ tectonic -X compile fieldnote-article-template.tex
Pages:           2
Page size:       612 x 792 pts (letter)
warnings: 0 (Overfull/Underfull)
```

## Customising the look

- **Fonts:** replace `\usepackage{lmodern}` with the client's required font package; keep `microtype`.
- **Line spacing:** add `\usepackage{setspace}` and `\onehalfspacing` if the journal or thesis requires it.
- **Two-column layout:** replace the class option with `\documentclass[11pt,twocolumn,letterpaper]{article}` and review figure widths (`\columnwidth`) before delivery.
- **Line numbers for review:** add `\usepackage{lineno}` and `\linenumbers` after `\begin{document}`; remove for the final version unless requested.
- **Color:** the `teal` link color is defined in the preamble; change `\definecolor{teal}` or set `hidelinks` for print-only submissions.
