#!/usr/bin/env bash
# Build the sample manuscript with Tectonic when available, otherwise pdfLaTeX + BibTeX.
set -euo pipefail
cd "$(dirname "$0")"

cleanup() {
  rm -f main.aux main.bbl main.blg main.out main.toc main.lof main.lot
}
trap cleanup EXIT

if command -v tectonic >/dev/null 2>&1; then
  echo "Engine: tectonic ($(tectonic --version | head -n 1))"
  tectonic -X compile main.tex
elif command -v pdflatex >/dev/null 2>&1; then
  echo "Engine: pdflatex ($(pdflatex --version | head -n 1))"
  pdflatex -interaction=nonstopmode -halt-on-error main.tex >/dev/null
  bibtex main >/dev/null
  pdflatex -interaction=nonstopmode -halt-on-error main.tex >/dev/null
  pdflatex -interaction=nonstopmode -halt-on-error main.tex >/dev/null
else
  echo "No LaTeX engine found. Install Tectonic (https://tectonic-typesetting.github.io) or TeX Live." >&2
  exit 1
fi

if command -v pdfinfo >/dev/null 2>&1; then
  pdfinfo main.pdf | grep -E "^(Pages|Page size|File size):"
fi
echo "Built main.pdf"
