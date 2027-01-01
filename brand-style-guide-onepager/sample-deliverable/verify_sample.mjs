#!/usr/bin/env node
// Verifier for the fictional brand style guide one-pager sample deliverable.
// Checks required sections, hex/RGB consistency, computed WCAG contrast ratios,
// PDF page count/size/text, PNG non-blank render, logo SVGs, tokens CSS and sample labels.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, "brand-style-guide-sample.html");
const pdfPath = path.join(here, "brand-style-guide-sample.pdf");
const pngPath = path.join(here, "brand-style-guide-sample.png");
const html = fs.readFileSync(htmlPath, "utf8");
let failures = 0;
const check = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!cond) failures++; };

// 1. Required sections
for (const heading of ["Logo usage &amp; clear space", "Color palette", "Typography hierarchy &amp; fallbacks", "Voice &amp; tone", "Visual do &amp; don't examples"]) {
  check(`section heading present: ${heading.replace(/&amp;/g, "&")}`, html.includes(heading));
}
check("clear space rule + minimum size documented", /Clear space:/.test(html) && /Minimum size:/.test(html) && /120 px wide/.test(html) && /28 mm/.test(html), "clear space x, 120 px / 28 mm minimums");

// 2. Palette hex <-> RGB consistency
const swatches = [...html.matchAll(/<div class="name">([^<]+)<\/div><div class="hex">HEX #([0-9A-Fa-f]{6})<\/div><div class="rgb">RGB (\d+), (\d+), (\d+)<\/div>/g)];
const palette = swatches.map((m) => ({ name: m[1], hex: m[2].toUpperCase(), r: Number(m[3]), g: Number(m[4]), b: Number(m[5]) }));
check("6 color swatches with name, HEX and RGB", palette.length === 6, palette.map((p) => `${p.name} #${p.hex}`).join(", "));
const rgbMatches = palette.every((p) => parseInt(p.hex.slice(0, 2), 16) === p.r && parseInt(p.hex.slice(2, 4), 16) === p.g && parseInt(p.hex.slice(4, 6), 16) === p.b);
check("every HEX value matches its RGB values", rgbMatches, rgbMatches ? "all 6 consistent" : "mismatch");
const tokens = fs.readFileSync(path.join(here, "brand-tokens-sample.css"), "utf8");
check("tokens CSS defines the same six palette colors", palette.every((p) => tokens.toUpperCase().includes(`#${p.hex}`)), palette.map((p) => `#${p.hex}`).join(", "));

// 3. WCAG contrast ratios recomputed and present in HTML
const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (p) => 0.2126 * lin(p.r) + 0.7152 * lin(p.g) + 0.0722 * lin(p.b);
const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
const byName = Object.fromEntries(palette.map((p) => [p.name, p]));
const pairs = [
  ["Roast Espresso", "Oat Milk", 13.89],
  ["Larkspur Indigo", "Oat Milk", 8.73],
  ["Steam Cream", "Larkspur Indigo", 9.59],
  ["Roast Espresso", "Honey Accent", 6.46],
  ["Roast Espresso", "Sage Leaf", 4.36],
  ["Steam Cream", "Honey Accent", 2.36],
];
let contrastOk = true;
const contrastDetails = [];
for (const [fg, bg, expected] of pairs) {
  const actual = ratio(byName[fg], byName[bg]);
  const rounded = Math.round(actual * 100) / 100;
  const inHtml = html.includes(`${expected.toFixed(2)}:1`);
  if (Math.abs(rounded - expected) > 0.011 || !inHtml) contrastOk = false;
  contrastDetails.push(`${fg} on ${bg}: computed ${rounded.toFixed(2)}:1, stated ${expected.toFixed(2)}:1${inHtml ? "" : " (MISSING IN HTML)"}`);
}
check("stated WCAG contrast ratios match computed values and appear in the guide", contrastOk, contrastDetails.join("; "));
check("accessibility caveats included (large-text-only / do-not-use-for-text)", /large text \/ UI only/.test(html) && /do not use for text/.test(html), "Sage 4.36:1 and Cream-on-Honey 2.36:1 caveats present");

// 4. Typography hierarchy & fallbacks
for (const token of ["Fraunces", "Inter", "Georgia", "Times New Roman", "-apple-system", "Segoe UI", "Roboto", "Arial"]) {
  check(`typography mentions ${token}`, html.includes(token));
}
for (const role of ["Display / H1", "Section / H2", "Subhead / H3", "Body", "Label / eyebrow", "Data / caption"]) {
  check(`typography role present: ${role}`, html.includes(`>${role}<`));
}

// 5. Voice & tone
for (const trait of ["Warm", "Plain-spoken", "Craft-proud", "Calm"]) check(`voice trait present: ${trait}`, html.includes(`<div class="t">${trait}</div>`));
check("voice do/don't examples table has 4 contexts with do and don't columns", (html.match(/<td class="ctx">/g) || []).length === 4 && html.includes('class="do">Do say') && html.includes('class="dont">Don\'t say'), "4 contexts × Do/Don't");

// 6. Visual do/don't examples
const doTiles = (html.match(/<div class="tile do">/g) || []).length;
const dontTiles = (html.match(/<div class="tile dont">/g) || []).length;
check("visual do and don't example tiles present", doTiles >= 2 && dontTiles >= 2, `${doTiles} DO tiles, ${dontTiles} DON'T tiles`);

// 7. Sample labelling and clean text
check("fictional sample labelling present", /Sample · Fictional brand for portfolio use/.test(html) && /fictional sample brand/.test(html) && /fictional brand created for portfolio demonstration/.test(html), "sample flag, client subtitle and footer disclaimer");
check("no fake testimonials, case studies or revenue claims (disclaimer states none are represented)", !/case study|clients served|trusted by|revenue|\$\d|5-star|★★★★★/i.test(html) && /no real client, testimonial or result is represented/i.test(html), "0 fake claims; 'no real client, testimonial or result is represented' disclaimer present");
const stripped = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
check("no TODO/TBD/FIXME/lorem/placeholder tokens in sample HTML", !/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|\{\{|\}\}/i.test(stripped), "0 hits");

// 8. Logo SVG assets
for (const file of ["logo-sample.svg", "logo-reverse-sample.svg", "logo-mark-sample.svg"]) {
  const p = path.join(here, file);
  const exists = fs.existsSync(p);
  const ok = exists && /<svg[\s>]/.test(fs.readFileSync(p, "utf8")) && /#2F3A8F/i.test(fs.readFileSync(p, "utf8"));
  check(`logo asset ${file} exists and is valid SVG using the palette`, ok, exists ? `${fs.statSync(p).size} bytes` : "missing");
}

// 9. PDF checks
check("sample PDF exists", fs.existsSync(pdfPath), fs.existsSync(pdfPath) ? `${fs.statSync(pdfPath).size} bytes` : "missing");
const pdfInfo = execFileSync("pdfinfo", [pdfPath], { encoding: "utf8" });
const pages = (pdfInfo.match(/Pages:\s+(\d+)/) || [])[1];
const size = (pdfInfo.match(/Page size:\s+([^\n]+)/) || [])[1] || "";
check("PDF is exactly 1 page at Letter size", pages === "1" && /612 x 792 pts/.test(size), `Pages: ${pages}; Page size: ${size.trim()}`);
const pdfText = execFileSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" }).replace(/\s+/g, " ");
const pdfNeedles = ["Brand Style Guide", "Larkspur Coffee Roasters", "Logo usage", "Color palette", "Typography hierarchy", "Voice & tone", "Visual do", "Sample deliverable"];
const missingPdf = pdfNeedles.filter((n) => !pdfText.includes(n));
check("PDF text contains all five sections and the sample disclaimer", missingPdf.length === 0, missingPdf.length ? `missing: ${missingPdf.join(", ")}` : `all ${pdfNeedles.length} strings found in extracted PDF text`);

// 10. PNG preview checks (valid, non-blank via Pillow)
const pngCheck = execFileSync("python3", ["-c", `from PIL import Image, ImageStat; im=Image.open(${JSON.stringify(pngPath)}); s=ImageStat.Stat(im); print(f"{im.size[0]}x{im.size[1]} {im.mode} {round(max(s.stddev),1)}")`], { encoding: "utf8" }).trim();
const [dims, mode, stddev] = pngCheck.split(" ");
check("PNG preview is valid, non-blank and Letter-proportioned", dims === "1020x1320" && mode === "RGB" && Number(stddev) > 20, `size=${dims}, mode=${mode}, stddev=${stddev}`);

console.log(failures === 0 ? "\nSAMPLE DELIVERABLE VERIFICATION PASSED" : `\nSAMPLE DELIVERABLE VERIFICATION FAILED (${failures})`);
process.exit(failures === 0 ? 0 : 1);
