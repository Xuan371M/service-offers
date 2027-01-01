# Thumbnail Readability Test — The Salt Road (Sample)

**Sample notice:** *The Salt Road* and *Maren Okafor* are fictional sample data created for this deliverable.

## Why this test matters

Most books are first seen as a thumbnail: a 160 px-wide tile in an online store grid, a 80 px-wide row in a search or library list, or a 160 px tile on a dark-mode screen. A cover that only works at full size loses readers before they ever click. Each concept was rendered at 300 dpi, then shown at 160 px and 80 px wide on a light background (`#F7F4EF`) and at 160 px wide on a dark background (`#1F2937`) in [`thumbnail-test.png`](thumbnail-test.png).

## Method

1. Each cover was rendered at 1875 × 2775 px (6.25 × 9.25 in at 300 dpi with bleed), cropped to the 6 × 9 in trim (1800 × 2700 px), and displayed in the test sheet at 160 px and 80 px wide using the same browser rendering engine.
2. **Title cap height at 160 px** = cap-height ratio × title font size in px × (160 ÷ 1875). Cap-height ratios were measured from the actual font files as the bounding box height of `H` at 1,000 px: C059 Bold 0.722, P052 Bold 0.684, Lato Black 0.729.
3. **Contrast** was computed from the documented hex values using the WCAG 2.x relative-luminance formula.
4. The rendered test sheet was inspected visually at full size: the title, author and overall composition were checked for legibility at both sizes on both backgrounds.

## Results

| Concept | Title face & size at trim | Title cap height at 160 px | Title cap height at 80 px | Title contrast | Visual verdict |
| --- | --- | --- | --- | --- | --- |
| 1 — Tide Line | C059 Bold · 77.3 pt | **19.8 px** | 9.9 px | 12.84 : 1 | `SALT ROAD` is fully readable at 160 px and still recognizable at 80 px; the coral sun and two-tone split read as a clear silhouette |
| 2 — Chart & Compass | P052 Bold · 59.5 pt | **14.5 px** | 7.2 px | 11.58 : 1 | `THE SALT ROAD` is readable at 160 px; at 80 px the title is still readable but the map detail and place labels become texture rather than information |
| 3 — Paper Cut | Lato Black · 73.4 pt | **19.0 px** | 9.5 px | 14.16 : 1 | `SALT ROAD` is unmistakable at 160 px and 80 px; the stacked heavy sans and the coral sun / layered waves read instantly at both sizes |

## Notes and limitations

- A 14–20 px cap height at 160 px wide is comfortably above the point where letterforms blur; all three concepts pass the 160 px test.
- At 80 px, concept 2's title (7.2 px cap height) is the smallest of the three and its author line is no longer legible. If the book will be sold mainly in compact list views, Concept 1 or Concept 3 is the safer pick.
- The dark-background test shows that all three covers keep a clean edge on `#1F2937` because each has a light or mid-tone field with a clear border; Concept 1's navy lower half blends toward the dark background at the bottom, but the cream upper half and coral sun keep the tile distinct.
- This test measures legibility of the sample designs, not sales performance; no conversion, click or ranking claim is made.
- The test sheet and these measurements are reproducible from `sample-spec.json` (which records every font size, cap-height ratio, contrast ratio and thumbnail measurement used above).
