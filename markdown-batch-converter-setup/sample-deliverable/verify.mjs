#!/usr/bin/env node
// Verifies the built sample output in output/ against converter.config.json.
// Usage: node verify.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(HERE, "converter.config.json"), "utf8"));
const outDir = path.join(HERE, config.outputDir || "output");
const failures = [];
const notes = [];
const check = (cond, msg) => {
  if (cond) notes.push(`ok: ${msg}`);
  else failures.push(msg);
};

const manifestPath = path.join(outDir, "build-manifest.json");
check(fs.existsSync(manifestPath), "build-manifest.json exists");
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : { documents: [], outputs: [] };

const contentFiles = fs.readdirSync(path.join(HERE, config.contentDir || "content")).filter((f) => f.endsWith(".md"));
check(contentFiles.length === manifest.documents.length && contentFiles.length >= 3, `all ${contentFiles.length} content files are in the manifest`);

for (const doc of manifest.documents) {
  const p = path.join(outDir, doc.output);
  check(fs.existsSync(p), `output page exists: ${doc.output}`);
  if (!fs.existsSync(p)) continue;
  const html = fs.readFileSync(p, "utf8");
  check(/<title>[^<]+<\/title>/.test(html), `${doc.output} has a <title>`);
  check(/<h1[^>]*>[^<]+<\/h1>/.test(html), `${doc.output} has an <h1>`);
  check(html.includes('rel="stylesheet" href="assets/styles.css"'), `${doc.output} links assets/styles.css`);
  check(html.includes('name="viewport"'), `${doc.output} has a viewport meta tag`);
}

for (const name of ["index.html", "combined.html", "assets/styles.css"]) {
  check(fs.existsSync(path.join(outDir, name)), `output exists: ${name}`);
}

// Every relative href/src in the generated HTML resolves inside output/
const htmlFiles = fs.readdirSync(outDir).filter((f) => f.endsWith(".html"));
const banned = [/lorem ipsum/i, /\bTODO\b/, /\bTBD\b/, /\bFIXME\b/, /\{\{/, /coming soon/i];
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(outDir, file), "utf8");
  for (const re of banned) check(!re.test(html), `${file} has no banned text (${re.source})`);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(https?:|mailto:|#|data:)/.test(ref)) continue;
    const clean = ref.split("#")[0].split("?")[0];
    if (!clean) continue;
    check(fs.existsSync(path.join(outDir, clean)), `${file} -> ${clean} resolves`);
  }
}

if (config.pdf?.enabled !== false && manifest.pdf?.generated) {
  const pdfPath = path.join(outDir, manifest.pdf.fileName);
  check(fs.existsSync(pdfPath), `PDF exists: ${manifest.pdf.fileName}`);
  if (fs.existsSync(pdfPath)) {
    const buf = fs.readFileSync(pdfPath);
    check(buf.length > 10000 && buf.subarray(0, 5).toString() === "%PDF-", `PDF is a valid PDF file (${buf.length} bytes)`);
  }
} else if (config.pdf?.enabled !== false) {
  notes.push(`note: PDF not generated in this run (${manifest.pdf?.note || "unknown reason"})`);
}

console.log(`Checked ${manifest.documents.length} documents, ${htmlFiles.length} HTML files, ${notes.filter((n) => n.startsWith("ok:")).length} assertions.`);
for (const n of notes) console.log(`  ${n}`);
if (failures.length) {
  console.error(`FAIL (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("PASS");
