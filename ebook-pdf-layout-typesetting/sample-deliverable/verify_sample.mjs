#!/usr/bin/env node
// Verifies the Ebook PDF Layout & Typesetting sample deliverable.
// Run from sample-deliverable/: node verify_sample.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pdfPath = path.join(here, "ebook-layout-sample.pdf");
const sourceDir = path.join(here, "source");
let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) failures++; };

// 1. Files exist
for (const rel of ["ebook-layout-sample.pdf", "manuscript-style-cleanup-plan.md", "style-sheet.md", "README.md", "templates/callout-templates.html", "source/manuscript.md", "source/ebook.css", "source/build.mjs", "source/ebook.html"]) {
  check(existsSync(path.join(here, rel)), `file present: ${rel} (${existsSync(path.join(here, rel)) ? statSync(path.join(here, rel)).size : 0} bytes)`);
}

// 2. PDF info
const pdfinfo = execFileSync("pdfinfo", [pdfPath], { encoding: "utf8" });
const pages = Number((pdfinfo.match(/^Pages:\s+(\d+)/m) || [])[1]);
const pageSize = (pdfinfo.match(/^Page size:\s+(.+)$/m) || [])[1] || "";
check(pages >= 25 && pages <= 50, `pdfinfo page count = ${pages} (service range 25–50)`);
check(/612 x 792 pts \(letter\)/.test(pageSize), `pdfinfo page size = ${pageSize.trim()}`);

// 3. PDF text per page
const text = execFileSync("pdftotext", ["-layout", pdfPath, "-"], { encoding: "utf8" });
const pageTexts = text.split("\f").map((t) => t.trim());
const joined = text.replace(/\s+/g, " ");
const requiredHeadings = [
  "The Slow Morning Handbook",
  "Copyright and sample notice",
  "Contents",
  "How to use this sample",
  "Chapter 1 — Start with last night",
  "Chapter 2 — A morning you can repeat",
  "Chapter 3 — When the plan meets a bad night",
  "Chapter 4 — Building your own morning menu",
  "Callout and worksheet templates",
  "Worksheet 1 — The evening reset",
  "Worksheet 2 — Your morning menu",
  "Resources and next steps",
  "About this sample",
];
for (const h of requiredHeadings) check(joined.includes(h), `PDF text contains: ${h}`);
check(/© 2026 Jordan Avery/.test(joined), "PDF text contains copyright line");
check(/Sample notice:/.test(joined), "PDF text contains sample notice");
check(/Tip:/.test(joined) && /Note:/.test(joined) && /Caution:/.test(joined), "PDF text contains Tip, Note and Caution callouts");
let footerOk = true;
for (let i = 2; i <= pages - 1; i++) {
  const pText = (pageTexts[i - 1] || "").replace(/\s+/g, " ");
  if (!pText.includes(`Page ${i} of ${pages}`)) { footerOk = false; console.log(`  missing footer "Page ${i} of ${pages}" on page ${i}`); }
}
check(footerOk, `every interior page 2–${pages - 1} carries "Page X of ${pages}" in the footer`);
check(!/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(joined), "PDF text has no lorem/TODO/TBD/FIXME tokens");

// 4. TOC entries match actual chapter titles and page numbers
const tocPage = pageTexts[2] || "";
const tocLines = tocPage.split("\n").map((l) => l.trim()).filter((l) => /\s\d+$/.test(l) && !/Layout sample/.test(l) && !/Page \d+ of/.test(l));
const tocPairs = [];
for (const line of tocLines) {
  const m = line.match(/^(.*?)\s+(\d+)$/);
  if (m && m[1].length > 4) tocPairs.push({ title: m[1].replace(/\s+/g, " ").trim(), page: Number(m[2]) });
}
check(tocPairs.length === 10, `TOC parsed ${tocPairs.length} entries from page 3`);
let tocOk = true;
for (const e of tocPairs) {
  const pText = (pageTexts[e.page - 1] || "").replace(/\s+/g, " ");
  if (!pText.includes(e.title.replace(/\s+/g, " "))) { tocOk = false; console.log(`  TOC mismatch: "${e.title}" not found on page ${e.page}`); }
}
check(tocOk, "every TOC title appears on its listed page");

// 5. PDF link annotations
const pdfRaw = readFileSync(pdfPath).toString("latin1");
const linkCount = (pdfRaw.match(/\/Subtype\s*\/Link/g) || []).length;
check(linkCount >= 10, `PDF internal link annotations = ${linkCount} (>= 10 TOC entries)`);

// 6. Render every page and check non-blank
const tmp = mkdtempSync(path.join(tmpdir(), "ebook-verify-"));
try {
  execFileSync("pdftoppm", ["-r", "30", "-png", pdfPath, path.join(tmp, "p")], { stdio: "ignore" });
  const py = execFileSync("python3", ["-c", `
import glob, sys
from PIL import Image, ImageStat
files = sorted(glob.glob(sys.argv[1] + "/p-*.png"))
low = []
for i, f in enumerate(files, 1):
    im = Image.open(f).convert("RGB")
    sd = sum(ImageStat.Stat(im).stddev) / 3
    if sd < 2.0:
        low.append((i, round(sd, 2)))
print(len(files), len(low), low[:5])
`, tmp], { encoding: "utf8" }).trim();
  const [rendered, lowCount] = py.split(" ").map(Number);
  check(rendered === pages, `pdftoppm rendered ${rendered} pages (expected ${pages})`);
  check(lowCount === 0, `non-blank page check: ${lowCount} low-variance pages out of ${rendered}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 7. Source and HTML checks
const manuscript = readFileSync(path.join(sourceDir, "manuscript.md"), "utf8");
const html = readFileSync(path.join(sourceDir, "ebook.html"), "utf8");
check(!/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(manuscript), "manuscript source has no lorem/TODO/TBD/FIXME tokens");
check((html.match(/<section class="page/g) || []).length === pages, `generated HTML has ${pages} page sections`);
check((html.match(/class="toc-row"/g) || []).length === 10, `generated HTML has ${(html.match(/class="toc-row"/g) || []).length} clickable TOC rows`);
check(/class="callout callout-tip"/.test(html) && /class="callout callout-note"/.test(html) && /class="callout callout-caution"/.test(html), "generated HTML uses tip, note and caution callout classes");
check(/class="page worksheet"/.test(html), "generated HTML marks worksheet pages with .worksheet");
check(/<style>[\s\S]*@page \{ size: 8\.5in 11in; margin: 0; \}/.test(html), "generated HTML inlines the ebook stylesheet with US Letter @page rule");

console.log(failures ? `\n${failures} SAMPLE CHECK(S) FAILED` : `\nALL SAMPLE CHECKS PASSED (${pages} pages, ${tocPairs.length} TOC links, ${linkCount} link annotations)`);
process.exit(failures ? 1 : 0);
