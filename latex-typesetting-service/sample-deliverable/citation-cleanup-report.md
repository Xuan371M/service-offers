# Citation cleanup report — sample manuscript

**Raw input:** `raw/raw-manuscript-extract.md` (14 pasted citation fragments in mixed styles, with duplicates and one incomplete entry)
**Cleaned output:** `manuscript/refs.bib` (10 BibTeX entries, all cited from `main.tex`)
**Citation style:** numeric, `natbib` with `plainnat.bst` (`\citep` / `\citet`)

> **Sample note:** all works listed below are fictional entries invented for this sample deliverable. No real publications, DOIs or authors are represented. In a client project, each cleaned entry would be verified against the client's source list and the publisher or DOI record before delivery.

## Raw fragment → cleaned entry map

| Raw fragment | Raw content summary | Action | Cleaned key |
| --- | --- | --- | --- |
| 1 | Alvarez & Chen, headway regularization review, Journal of Transit Modelling 14(2), 101–124, 2019 | Standardized author initials, title case, journal, volume, issue, pages | `alvarez2019` |
| 2 | "Alvarez & Chen (2019) — same paper as above, cited again as alvarez-chen 19" | Duplicate merged into entry 1 | `alvarez2019` |
| 3 | Chen & Okafor, fluid approximations for platform queues, Transportation Queueing Letters 9(1), 33–58, 2021 | Standardized fields; converted to BibTeX `@article` | `chen2021` |
| 4 | Dahl, passenger waiting time and perceived service quality, Urban Mobility Review 6(4), 210–229, 2020 | Standardized fields | `dahl2020` |
| 5 | Fernandez & Ito, feedback control of transit headways, Control in Transportation Systems 51(9), 77–92, 2018 | Standardized fields | `fernandez2018` |
| 6 | Grant & Silva, capacity constraints and crowding in metro systems, Journal of Public Transport Research 25(3), 145–168, 2022 | Standardized fields | `grant2022` |
| 7 | Hassan, adaptive timetabling with rolling-horizon updates, Operations Research in Mobility 18, 100–127, 2023 | Standardized fields; article without issue number kept as `volume` + `pages` | `hassan2023` |
| 8 | Ito & Weber, stability conditions for discrete-time headway controllers, Transit Control Letters 12(2), 55–71, 2017 | Standardized fields | `ito2017` |
| 9 | Jensen & Patel, data requirements for real-time headway management, Journal of Urban Rail Analytics 4(1), 1–19, 2024 | Standardized fields | `jensen2024` |
| 10 | Kowalski & Nguyen, passenger arrival regularity at busy platforms, Modelling Transit Demand 11(3), 88–110, 2020 | Standardized fields | `kowalski2020` |
| 11 | Lopez & Rahman, practical guide to fluid queue bounds, Applied Queueing Notes 7(2), 40–66, 2025 | Standardized fields | `lopez2025` |
| 12 | "Smith et al. (2023) — platform crowding metrics, working paper" (no journal, volume or pages) | **Excluded pending client confirmation.** Incomplete fragment with no publication details; not cited in the text and not added to `refs.bib`. Flagged in the handoff notes so the client can supply the full reference if they want it included. | — |
| 13 | Alvarez & Chen 2019 again | Duplicate merged into entry 1 | `alvarez2019` |
| 14 | chen & okafor, fluid approximations | Duplicate merged into entry 3 | `chen2021` |

## Cleanup actions performed

1. **Duplicate detection and merge.** Fragments 2 and 13 merged into `alvarez2019`; fragment 14 merged into `chen2021`. Raw 14 fragments → 11 unique works.
2. **Incomplete reference excluded.** Fragment 12 lacked journal, volume and pages. It was not silently completed or invented; it is listed here as excluded pending client confirmation.
3. **Field standardization.** Every entry converted to an `@article` record with `author` in `Last, First` form, sentence-case `title`, `journal`, `year`, `volume`, `number` where supplied, and `pages` with en dashes.
4. **Citation style conversion.** In-text mentions in the raw draft were replaced with `natbib` commands: `\citep{...}` for parenthetical citations and grouped citations such as `\citep{fernandez2018,ito2017}`, with `plainnat.bst` producing numbered references.
5. **Citation check.** All 10 cleaned entries are cited at least once in `main.tex`; BibTeX reported no warnings; the PDF contains references `[1]`–`[10]` and zero unresolved `[?]` markers.
6. **Consistency check.** Author names and years in the text match the cleaned entries; no uncited entries remain in `refs.bib`.
