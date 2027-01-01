# Sample Deliverable — 20-Icon SVG Set for Saltmarsh Supply Co. (fictional)

This folder is the worked proof for the **Custom SVG Icon Set (20 Icons)** service offer. It shows a finished, verified set for a fictional coastal outdoor-goods shop, **Saltmarsh Supply Co.** — no real client, business or brand is involved.

## What is inside

| File | What it is |
| --- | --- |
| `icon-brief.md` | The client brief, design rules and the 20-row metaphor list (name, category, meaning, placement) |
| `icons/*.svg` | 20 original icons on a 24×24 px grid: single-path, 2 px stroke, round caps and joins, `stroke="currentColor"`, `fill="none"` |
| `icons.json` | Machine-readable manifest: order, name, file, category, metaphor and set license note |
| `preview-sheet.html` | Self-contained preview sheet showing all 20 icons with names, categories, brand palette and sample label |
| `preview-sheet.png` | 1200×1400 render of the preview sheet (headless Chrome), visually inspected |
| `usage-examples.html` | Real usage examples: navigation bar, buttons, 16–48 px size scale, product cards, status alerts, dark footer, inline code snippet and icon reference table |
| `license-notes.md` | License grant, originality/attribution notes, file conventions and handover notes |
| `render_sample.mjs` | Re-renders `preview-sheet.png` from `preview-sheet.html` with headless Chrome |
| `verify_sample.mjs` | Automated verifier for the whole sample (icon files, grid, currentColor, metaphor list, embeds, PNG, labels) |
| `README.md` | This file |

## Icon categories (20 icons, 4 categories)

- **Navigation (5):** `menu`, `search`, `home`, `account`, `bag`
- **Commerce (5):** `cart`, `tag`, `heart`, `star`, `gift`
- **Shipping & support (5):** `truck`, `package`, `calendar`, `clock`, `chat`
- **Outdoors & trust (5):** `map-pin`, `compass`, `leaf`, `shield-check`, `sun`

## Rebuild and verify

From this folder:

```bash
node render_sample.mjs   # renders preview-sheet.html → preview-sheet.png (1200×1400)
node verify_sample.mjs   # full sample verification
```

Requires Node 24 and Google Chrome or Chromium (set `CHROME_PATH` if Chrome is not on the default path).

## What the sample proves

- A complete 20-icon set can be drawn on one consistent 24 px grid with a single stroke system and delivered as clean, optimized SVGs.
- Every icon uses `currentColor`, so one file works on light, dark, teal, amber and alert backgrounds without edits.
- The preview sheet, usage examples, manifest and license notes are ready to hand to a client or paste into a proposal.
- The fictional sample can be reused as a portfolio piece, always labelled **Sample · Fictional client**, as described in the top-level `README.md`.
