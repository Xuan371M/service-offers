#!/usr/bin/env node
// Reproducible build for the Ebook PDF Layout & Typesetting sample deliverable.
// Usage (from the sample-deliverable/source directory or anywhere):
//   node build.mjs
// Requires Node 24+ (built-in WebSocket/fetch) and Google Chrome or Chromium (CHROME_PATH to override).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "manuscript.md");
const cssPath = join(here, "ebook.css");
const htmlPath = join(here, "ebook.html");
const pdfPath = resolve(here, "../ebook-layout-sample.pdf");

// ---------- parse manuscript ----------
const raw = readFileSync(sourcePath, "utf8").replace(/\r\n/g, "\n");
const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n/);
if (!fmMatch) throw new Error("manuscript.md is missing YAML front matter");
const front = {};
for (const line of fmMatch[1].split("\n")) {
  const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
  if (m) front[m[1]] = m[2].trim();
}
const body = raw.slice(fmMatch[0].length);
const pageSplit = body.split(/<!--\s*page(?:\s+type="([^"]+)")?\s*-->/);
const pages = [];
for (let i = 1; i < pageSplit.length; i += 2) {
  pages.push({ type: pageSplit[i] || "content", text: (pageSplit[i + 1] || "").trim() });
}
const totalPages = pages.length;

// ---------- inline & block markdown rendering ----------
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function inline(text) {
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let out = "";
  let last = 0;
  let m;
  const format = (s) => {
    let t = esc(s);
    t = t.replace(/([A-Za-z])'([A-Za-z])/g, "$1’$2");
    t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    return t;
  };
  while ((m = linkRe.exec(text))) {
    out += format(text.slice(last, m.index));
    out += `<a href="${esc(m[2])}">${format(m[1])}</a>`;
    last = m.index + m[0].length;
  }
  out += format(text.slice(last));
  return out;
}
function isTableRow(line) { return /^\|.*\|\s*$/.test(line); }
function splitRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}
function renderBlocks(text) {
  const lines = text.split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trim().startsWith("```")) {
      i++;
      const code = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) { code.push(lines[i]); i++; }
      i++;
      out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
      continue;
    }
    let hm = line.match(/^(#{1,3})\s+(.+)$/);
    if (hm) {
      const level = hm[1].length;
      out.push(`<h${level}>${inline(hm[2].trim())}</h${level}>`);
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^>\s?/, "")); i++; }
      const paras = [];
      let cur = [];
      for (const q of quote) {
        if (!q.trim()) { if (cur.length) { paras.push(cur.join(" ")); cur = []; } }
        else cur.push(q.trim());
      }
      if (cur.length) paras.push(cur.join(" "));
      const first = paras[0] || "";
      let variant = "callout";
      if (/^\*\*Tip:\*\*/.test(first)) variant = "callout callout-tip";
      else if (/^\*\*Note:\*\*/.test(first)) variant = "callout callout-note";
      else if (/^\*\*Caution:\*\*/.test(first)) variant = "callout callout-caution";
      out.push(`<div class="${variant}">${paras.map((p) => `<p>${inline(p)}</p>`).join("")}</div>`);
      continue;
    }
    if (isTableRow(line) && i + 1 < lines.length && /^\|\s*:?-{2,}/.test(lines[i + 1].trim())) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      const thead = `<thead><tr>${header.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }
    if (/^- \[ \]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^- \[ \]\s+/.test(lines[i])) { items.push(lines[i].replace(/^- \[ \]\s+/, "")); i++; }
      out.push(`<ul class="checklist">${items.map((it) => `<li><span class="checkbox"></span><span>${inline(it)}</span></li>`).join("")}</ul>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i]) && !/^- \[ \]/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s+/, "")); i++; }
      out.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</ul>`);
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+[.)]\s+/, "")); i++; }
      out.push(`<ol>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</ol>`);
      continue;
    }
    if (/^(\*\*\*|---)$/.test(line.trim())) { out.push("<hr>"); i++; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>\s?|[-*]\s|\d+[.)]\s|```|\|)/.test(lines[i]) && !/^(\*\*\*|---)$/.test(lines[i].trim())) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    else i++;
  }
  return out.join("\n");
}

// ---------- headings & TOC ----------
for (let idx = 0; idx < pages.length; idx++) {
  const p = pages[idx];
  p.number = idx + 1;
  const h1 = p.text.match(/^#\s+(.+)$/m);
  p.heading = h1 ? h1[1].trim() : "";
}
const TOC_RE = /^(How to use this sample|Chapter \d+|Callout and worksheet templates|Worksheet \d+|Resources and next steps|About this sample)/;
const tocEntries = pages.filter((p) => p.type === "content" && TOC_RE.test(p.heading));
const title = front.title || "Ebook Layout Sample";
const author = front.author || "Fieldnote";
const bookFooter = `${title} · Layout sample`;

const css = readFileSync(cssPath, "utf8");

function renderCover() {
  const bars = [1, 2, 3, 4, 5, 6, 7, 8].map(() => "<span></span>").join("");
  const points = ["26 pages", "4 chapters", "2 worksheets", "Clickable TOC", "Running headers", "Source files"];
  return `<section class="page cover-page" id="page-1">
  <div class="cover-inner">
    <div class="cover-brand">FIELDNOTE PRESS</div>
    <div class="cover-rule"></div>
    <div class="cover-kicker">Layout &amp; typesetting sample</div>
    <h1 class="cover-title">${esc(title)}</h1>
    <div class="cover-sub">${esc(front.subtitle || "")}</div>
    <div class="cover-tag">A worked sample for the Fieldnote Ebook PDF Layout &amp; Typesetting service. Fictional manuscript, typeset end to end.</div>
    <div class="cover-points">${points.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
    <div class="cover-art">
      <div class="cover-bars">${bars}</div>
      <div class="cover-meta"><strong>${esc(author)}</strong><br>${esc(front.edition || "Layout sample")} · ${esc(front.publisher || "Fieldnote Press")} · ${esc(front.year || "2026")}</div>
    </div>
  </div>
</section>`;
}

function renderToc(page) {
  const intro = page.text.replace(/^#.*$/m, "").trim();
  const rows = tocEntries.map((p) => `<a class="toc-row" href="#page-${p.number}"><span class="toc-title">${esc(p.heading)}</span><span class="toc-dots"></span><span class="toc-num">${p.number}</span></a>`).join("\n");
  return `<section class="page toc-page" id="page-${page.number}">
  <div class="page-inner">
    <div class="page-header"><span>${esc(title)}</span><span>Contents</span></div>
    <div class="page-body">
      <h1>Contents</h1>
      ${intro ? `<p class="toc-intro">${inline(intro)}</p>` : ""}
      <div class="toc-list">${rows}</div>
      <p class="toc-sub">Page numbers match the running footers. Chapter, worksheet and template titles are clickable in the PDF.</p>
    </div>
    <div class="page-footer"><span>${esc(bookFooter)}</span><span>Page ${page.number} of ${totalPages}</span></div>
  </div>
</section>`;
}

function renderContent(page, runningSection) {
  const isOpening = /^(Chapter \d+|Worksheet \d+|Resources and next steps|About this sample|How to use this sample|Callout and worksheet templates)/.test(page.heading);
  const isWorksheet = /^Worksheet \d+/.test(runningSection) || /^Worksheet \d+/.test(page.heading);
  const cls = ["page", page.type === "copyright" ? "copyright-page" : "", runningSection === "Resources and next steps" ? "resources-page" : "", isOpening ? "chapter-open" : "", isWorksheet ? "worksheet" : ""].filter(Boolean).join(" ");
  const header = `<div class="page-header"><span>${esc(title)}</span><span>${esc(runningSection || "Front matter")}</span></div>`;
  const footer = `<div class="page-footer"><span>${esc(bookFooter)}</span><span>Page ${page.number} of ${totalPages}</span></div>`;
  return `<section class="${cls}" id="page-${page.number}">
  <div class="page-inner">
    ${header}
    <div class="page-body">
${renderBlocks(page.text)}
    </div>
    ${footer}
  </div>
</section>`;
}

function renderBackCover(page) {
  const h1 = page.text.match(/^#\s+(.+)$/m);
  const rest = page.text.replace(/^#.*$/m, "").trim();
  return `<section class="page backcover-page" id="page-${page.number}">
  <div class="backcover-inner">
    <div>
      <div class="backcover-brand">FIELDNOTE PRESS</div>
      <div class="backcover-rule"></div>
      <h1 class="backcover-title">${esc(h1 ? h1[1].trim() : title)}</h1>
      <div class="backcover-sub">${esc(front.subtitle || "")}</div>
    </div>
    <div class="backcover-meta">${renderBlocks(rest)}</div>
  </div>
</section>`;
}

let runningSection = "";
const sections = pages.map((p) => {
  if (p.type === "cover") return renderCover();
  if (p.type === "toc") return renderToc(p);
  if (p.type === "backcover") return renderBackCover(p);
  if (p.type === "content" && p.heading && TOC_RE.test(p.heading)) runningSection = p.heading;
  if (p.type === "copyright") runningSection = "Copyright and sample notice";
  return renderContent(p, p.type === "copyright" ? "Copyright and sample notice" : runningSection);
});

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)} — Layout Sample</title>
<meta name="author" content="${esc(author)}">
<style>${css}</style>
</head>
<body>
${sections.join("\n")}
</body>
</html>
`;
writeFileSync(htmlPath, html, "utf8");
console.log(`Generated HTML: ${htmlPath} (${pages.length} pages, ${tocEntries.length} TOC entries)`);

// ---------- print to PDF with headless Chrome via CDP ----------
const CHROME = process.env.CHROME_PATH || "google-chrome";
const profile = mkdtempSync(join(tmpdir(), "ebook-sample-"));
const port = 9700 + Math.floor(Math.random() * 200);
const proc = spawn(CHROME, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "pipe", "pipe"] });
let stderr = "";
proc.stderr.on("data", (d) => { stderr += d.toString(); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForVersion() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch {}
    await sleep(100);
  }
  throw new Error("Chrome did not start: " + stderr.slice(0, 300));
}
async function connect() {
  let target = null;
  for (let i = 0; i < 60; i++) {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    target = list.find((t) => t.type === "page");
    if (target) break;
    await sleep(100);
  }
  if (!target) throw new Error("No page target");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) for (const l of listeners) l(msg);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (fn) => listeners.push(fn);
  return { send, on, close: () => { try { ws.close(); } catch {} } };
}
async function evalJs(page, expression) {
  const r = await page.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error("JS exception: " + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

let exitCode = 0;
try {
  await waitForVersion();
  const page = await connect();
  const errors = [];
  page.on((m) => {
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(m.params.entry.text);
  });
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Log.enable");
  const loaded = new Promise((resolve) => {
    page.on((m) => { if (m.method === "Page.loadEventFired") resolve(); });
  });
  await page.send("Page.navigate", { url: pathToFileURL(htmlPath).href });
  await Promise.race([loaded, sleep(10000)]);
  await evalJs(page, "document.fonts ? document.fonts.ready.then(() => true) : true");
  await sleep(300);

  const layout = await evalJs(page, `(() => {
    const pages = [...document.querySelectorAll(".page")];
    return pages.map((p) => {
      const body = p.querySelector(".page-body");
      const inner = p.querySelector(".page-inner");
      return {
        id: p.id,
        title: (p.querySelector("h1") ? p.querySelector("h1").textContent.trim() : "").slice(0, 60),
        bodyScroll: body ? body.scrollHeight : 0,
        bodyClient: body ? body.clientHeight : 0,
        innerScroll: inner ? inner.scrollHeight : 0,
        innerClient: inner ? inner.clientHeight : 0,
      };
    });
  })()`);
  const overflow = layout.filter((p) => p.bodyScroll > p.bodyClient + 1 || p.innerScroll > p.innerClient + 1);
  console.log(`Layout check: ${layout.length} rendered pages, ${overflow.length} overflowing`);
  for (const p of overflow) console.log(`  OVERFLOW ${p.id} (${p.title}): body ${p.bodyScroll}/${p.bodyClient}, inner ${p.innerScroll}/${p.innerClient}`);
  if (errors.length) console.log("Console/page errors:", errors.join(" | "));

  const pdfRes = await page.send("Page.printToPDF", {
    landscape: false,
    displayHeaderFooter: false,
    printBackground: true,
    scale: 1,
    paperWidth: 8.5,
    paperHeight: 11,
    margin: { top: 0, bottom: 0, left: 0, right: 0 },
    preferCSSPageSize: true,
  });
  const pdfBuf = Buffer.from(pdfRes.data, "base64");
  writeFileSync(pdfPath, pdfBuf);
  console.log(`Wrote PDF: ${pdfPath} (${pdfBuf.length} bytes)`);
  page.close();
  if (overflow.length) exitCode = 2;
} finally {
  try { proc.kill("SIGKILL"); } catch {}
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.exit(exitCode);
