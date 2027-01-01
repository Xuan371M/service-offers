# License & Attribution Notes — Saltmarsh Supply Co. Icon Set (Sample)

**Sample deliverable · fictional client.** Saltmarsh Supply Co. does not exist; the icons were drawn from scratch by Fieldnote as a worked sample of the Custom SVG Icon Set service.

## License granted to the client

For a paid project, the client receives a **perpetual, worldwide, non-exclusive, royalty-free license** to use, modify, reproduce and distribute the delivered icon files in the client's own websites, apps, emails, printed materials and products, including commercial use, with no attribution required. The client may not resell, sublicense or redistribute the icon files as an icon set or as part of a competing icon library or template.

For this **sample**, the same terms apply to the fictional Saltmarsh Supply Co. scenario for portfolio and evaluation use, with one exception: the sample may not be sold or redistributed as a stock icon set.

## Originality and attribution

- **Original artwork.** All 20 icons in `icons/` were authored by Fieldnote for this sample. They are not copied, traced or exported from Font Awesome, Heroicons, Lucide, Feather, Material Symbols, Noun Project, or any other icon library or third-party artwork.
- **No third-party licenses required.** The SVGs contain only standard SVG path data and attributes; there are no embedded fonts, images, scripts, trademarks or logos.
- **No trademark rights.** The icons are generic UI symbols. Nothing in this set grants rights to the Saltmarsh Supply Co. name, wordmark or brand (all fictional in this sample) or to any third-party trademark.
- **Attribution.** No attribution is required in the client's product. If the client wants to credit the designer, a line such as "Icons: Fieldnote" in the site footer or colophon is appreciated but optional.
- **Portfolio use.** Fieldnote may show the finished set in its portfolio and on its offer page. The client's confidential brief details stay private; the fictional Saltmarsh Supply Co. sample is the public proof asset.
- **Third-party fonts in preview pages.** The preview and usage-example HTML pages use system font stacks (`Georgia`, `Segoe UI`, `Arial`, generic sans-serif/serif) only, so no font license is bundled or required.

## File conventions

| Item | Convention |
| --- | --- |
| Artboard | `viewBox="0 0 24 24"`, `width="24"`, `height="24"` |
| Stroke | `stroke="currentColor"`, `stroke-width="2"`, round caps and joins, `fill="none"` |
| Structure | One `<path>` per icon, `aria-hidden="true"`, no `id` or `class` attributes |
| Naming | Lowercase kebab-case file names matching the icon name in `icons.json` |
| Manifest | `icons.json` lists order, name, file, category and metaphor for all 20 icons |

## Handover notes

- Use the files in `icons/` directly as inline SVG (recommended, so `currentColor` works), as `<img>` sources (fixed color), or as CSS masks.
- When recoloring with `currentColor`, set `color` on the parent element; the stroke follows it.
- Keep the 2 px stroke when scaling: at 16 px the stroke remains legible; below 16 px, redraw on a 16 px grid rather than downscaling.
- Do not edit the artboard or stroke width without re-running `node verify_sample.mjs` to confirm the set stays on grid.

## Revision and warranty

- The delivered set matches the 20 icons and categories in `icon-brief.md` and the scope in `offer.md`.
- Included revisions cover small adjustments to metaphor, proportion, stroke alignment or naming within the agreed revision rounds; new icons or a different style are quoted separately.
- No guarantee of trademark clearance or legal fitness is made; confirm that icon use in your jurisdiction and industry meets your own requirements.
