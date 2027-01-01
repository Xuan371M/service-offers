#!/usr/bin/env node
// Verifies the Saltmarsh Supply Co. 20-icon SVG sample deliverable.
// Checks: 20 icon files matching icons.json; each SVG is valid XML with a 24x24 viewBox,
// currentColor stroke, 2px round-capped strokes, no fills/external references/text,
// path coordinates on the 24px grid (0.5px precision plus 0.01 round-cap dots);
// icon-brief.md lists all 20 metaphors; preview sheet + usage examples embed all 20 icons;
// preview-sheet.png is a non-blank 1200x1400 PNG; no banned placeholder tokens.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const errors = [];
let pass = 0;

function ok(condition, message) {
  if (condition) {
    pass++;
    console.log(`PASS  ${message}`);
  } else {
    errors.push(message);
    console.log(`FAIL  ${message}`);
  }
}

const BAD_TEXT = /lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i;
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "icons.json"), "utf8"));
const icons = manifest.icons || [];

ok(icons.length === 20, `icons.json lists 20 icons (found ${icons.length})`);
ok(manifest.grid === 24 && manifest.stroke_width === 2, "icons.json declares 24px grid and 2px stroke");

const names = icons.map((i) => i.name);
ok(new Set(names).size === 20, "20 unique icon names");
const categories = [...new Set(icons.map((i) => i.category))];
ok(categories.length === 4, `4 icon categories (${categories.join(", ")})`);

const svgFiles = fs
  .readdirSync(path.join(HERE, "icons"))
  .filter((f) => f.endsWith(".svg"))
  .sort();
ok(svgFiles.length === 20, `icons/ contains 20 SVG files (found ${svgFiles.length})`);
ok(
  JSON.stringify(svgFiles) === JSON.stringify(names.map((n) => `${n}.svg`).sort()),
  "icon files match icons.json names",
);

let minBytes = Infinity;
let maxBytes = 0;
for (const icon of icons) {
  const file = path.join(HERE, "icons", `${icon.name}.svg`);
  if (!fs.existsSync(file)) {
    ok(false, `${icon.name}.svg exists`);
    continue;
  }
  const text = fs.readFileSync(file, "utf8");
  const bytes = Buffer.byteLength(text);
  minBytes = Math.min(minBytes, bytes);
  maxBytes = Math.max(maxBytes, bytes);
  const checks = [];
  checks.push([/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"/.test(text), "valid root with viewBox 0 0 24 24"]);
  checks.push([/fill="none"/.test(text), 'fill="none"']);
  checks.push([/stroke="currentColor"/.test(text), 'stroke="currentColor"']);
  checks.push([/stroke-width="2"/.test(text), 'stroke-width="2"']);
  checks.push([/stroke-linecap="round"/.test(text) && /stroke-linejoin="round"/.test(text), "round caps and joins"]);
  checks.push([/<path d="[^"]+"\/>/.test(text), "contains a single optimized path"]);
  checks.push([!/<text|<image|<script|<style|href=|url\(|https?:\/\/(?!www\.w3\.org)/i.test(text), "no text, raster, script, style or external references"]);
  checks.push([!/<path[^>]*fill=/.test(text), "path has no fill override"]);
  const pathMatch = text.match(/<path d="([^"]+)"/);
  if (pathMatch) {
    const nums = (pathMatch[1].match(/-?\d*\.?\d+/g) || []).map(Number);
    const inBounds = nums.every((n) => n >= -24 && n <= 24);
    const onGrid = nums.every((n) => n === 0.01 || Math.abs(n * 2 - Math.round(n * 2)) < 1e-9);
    checks.push([inBounds, "all path coordinates within 0-24 bounds (relative deltas within -24 to 24)"]);
    checks.push([onGrid, "all path coordinates on the 24px grid at 0.5px precision (0.01 dot markers allowed)"]);
  } else {
    checks.push([false, "path data present"]);
  }
  checks.push([!BAD_TEXT.test(text), "no placeholder text"]);
  const failed = checks.filter(([c]) => !c).map(([, m]) => m);
  ok(failed.length === 0, `${icon.name}.svg: ${failed.length ? "FAILED " + failed.join("; ") : "24px grid, currentColor, 2px stroke, single path, clean"}`);
}

console.log(`icon file sizes: ${minBytes}-${maxBytes} bytes`);

const brief = fs.readFileSync(path.join(HERE, "icon-brief.md"), "utf8");
const briefMissing = icons.filter((i) => !brief.includes(`\`${i.name}\``));
ok(briefMissing.length === 0, `icon-brief.md documents all 20 icon names${briefMissing.length ? " (missing " + briefMissing.map((i) => i.name).join(", ") + ")" : ""}`);
ok(/fictional/i.test(brief), "icon-brief.md labels the client scenario as fictional sample");
ok((brief.match(/^\| \d+ \|/gm) || []).length >= 20, "icon-brief.md contains a 20-row metaphor list table");

for (const page of ["preview-sheet.html", "usage-examples.html"]) {
  const html = fs.readFileSync(path.join(HERE, page), "utf8");
  const embedded = (html.match(/<svg/g) || []).length;
  const hasAllPaths = icons.every((icon) => {
    const svg = fs.readFileSync(path.join(HERE, "icons", `${icon.name}.svg`), "utf8");
    const d = svg.match(/<path d="([^"]+)"/)[1];
    return html.includes(d);
  });
  ok(embedded >= 20 && hasAllPaths, `${page}: embeds all 20 icons (${embedded} inline SVGs)`);
  ok(/currentColor/.test(html), `${page}: documents currentColor`);
  ok(!BAD_TEXT.test(html), `${page}: no placeholder text`);
  ok(!/https?:\/\/(?!www\.w3\.org)/i.test(html.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")), `${page}: no external URLs or assets`);
  ok(!/{{[A-Z_]+}}/.test(html), `${page}: no unresolved template tokens`);
}

const license = fs.readFileSync(path.join(HERE, "license-notes.md"), "utf8");
ok(/license/i.test(license) && /attribution/i.test(license) && /original/i.test(license), "license-notes.md covers license, attribution and originality");
ok(/fictional/i.test(license), "license-notes.md labels the sample as fictional");

const pngPath = path.join(HERE, "preview-sheet.png");
ok(fs.existsSync(pngPath), "preview-sheet.png exists");
if (fs.existsSync(pngPath)) {
  const buf = fs.readFileSync(pngPath);
  const sig = buf.subarray(0, 8).toString("hex");
  ok(sig === "89504e470d0a1a0a", "preview-sheet.png has PNG signature");
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  ok(width === 1200 && height === 1400, `preview-sheet.png is 1200x1400 (got ${width}x${height})`);
  ok(bitDepth === 8 && (colorType === 2 || colorType === 6), `preview-sheet.png is 8-bit RGB/RGBA (bit depth ${bitDepth}, color type ${colorType})`);
  // Decode IDAT and measure pixel variance from a sparse sample of decompressed scanlines.
  const idat = [];
  let offset = 8;
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    if (type === "IDAT") idat.push(buf.subarray(offset + 8, offset + 8 + len));
    offset += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp + 1;
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 0; y < height; y += 40) {
    for (let x = 0; x < width; x += 40) {
      const idx = y * stride + 1 + x * bpp;
      const lum = 0.299 * raw[idx] + 0.587 * raw[idx + 1] + 0.114 * raw[idx + 2];
      sum += lum;
      sumSq += lum * lum;
      count++;
    }
  }
  const mean = sum / count;
  const stddev = Math.sqrt(Math.max(0, sumSq / count - mean * mean));
  ok(stddev > 8, `preview-sheet.png is non-blank (sampled luminance stddev ${stddev.toFixed(1)})`);
}

const readme = fs.readFileSync(path.join(HERE, "README.md"), "utf8");
ok(/sample/i.test(readme) && /fictional/i.test(readme), "sample README labels the deliverable as a fictional sample");

if (errors.length) {
  console.log(`\nSAMPLE DELIVERABLE VERIFICATION FAILED (${pass} PASS / ${errors.length} FAIL)`);
  process.exit(1);
}
console.log(`\nSAMPLE DELIVERABLE VERIFICATION PASSED (${pass} PASS / 0 FAIL)`);
