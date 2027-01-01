#!/usr/bin/env node
// Markdown Batch Converter — one-command build (zero npm dependencies, Node 18+).
// Usage:
//   node build.mjs               # build HTML pages, index, combined HTML and PDF (if Chrome/Chromium is available)
//   node build.mjs --no-pdf      # skip PDF generation
//   node build.mjs --config=converter.config.json
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const noPdf = args.includes("--no-pdf");
const configArg = args.find((a) => a.startsWith("--config="));
const configPath = path.resolve(HERE, configArg ? configArg.slice("--config=".length) : "converter.config.json");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const contentDir = path.resolve(HERE, config.contentDir || "content");
const outputDir = path.resolve(HERE, config.outputDir || "output");
const templatePath = path.resolve(HERE, config.template || "templates/page.html");
const stylesheetPath = path.resolve(HERE, config.stylesheet || "styles/styles.css");

// ---------- Frontmatter ----------
function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) return { meta: {}, body: text };
  const end = text.indexOf("\n---", 4);
  if (end < 0) return { meta: {}, body: text };
  const head = text.slice(4, end);
  const body = text.slice(end + 4).replace(/^\n+/, "");
  const meta = {};
  for (const line of head.split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    meta[m[1].trim()] = value;
  }
  return { meta, body };
}

// ---------- Helpers ----------
const escapeHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";

function inline(text) {
  let out = escapeHtml(text);
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000CODE${codes.length - 1}\u0000`;
  });
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
    const t = title ? ` title="${title}"` : "";
    return `<img src="${src}" alt="${alt}"${t}>`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, href, title) => {
    const t = title ? ` title="${title}"` : "";
    const external = /^https?:\/\//i.test(href);
    const rel = external ? ' rel="noopener"' : "";
    return `<a href="${href}"${t}${rel}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return out;
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

// ---------- Markdown -> HTML ----------
function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const headings = [];
  const usedIds = new Set();
  let i = 0;

  const uniqueId = (base) => {
    let id = base;
    let n = 2;
    while (usedIds.has(id)) id = `${base}-${n++}`;
    usedIds.add(id);
    return id;
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (/^```/.test(trimmed)) {
      const lang = trimmed.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : "";
      html.push(`<pre><code${cls}>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      html.push("<hr>");
      i++;
      continue;
    }

    // Heading
    const heading = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = uniqueId(slugify(text));
      headings.push({ level, text, id });
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (trimmed.includes("|") && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      const header = splitTableRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${header.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${header.map((_, idx) => `<td>${inline(r[idx] ?? "")}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      html.push(`<div class="table-scroll"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        buf.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      html.push(`<blockquote>${markdownToHtml(buf.join("\n")).html}</blockquote>`);
      continue;
    }

    // Unordered / ordered lists (single level, supports checkboxes)
    if (/^([-*+]|\d+[.)])\s+/.test(trimmed)) {
      const ordered = /^\d+[.)]\s+/.test(trimmed);
      const items = [];
      while (i < lines.length && /^([-*+]|\d+[.)])\s+/.test(lines[i].trim())) {
        let item = lines[i].trim().replace(/^([-*+]|\d+[.)])\s+/, "");
        i++;
        while (i < lines.length && lines[i].trim() && !/^([-*+]|\d+[.)])\s+/.test(lines[i].trim()) && !/^(#{1,6}\s|>|```)/.test(lines[i].trim())) {
          item += " " + lines[i].trim();
          i++;
        }
        items.push(item);
      }
      const tag = ordered ? "ol" : "ul";
      const listItems = items
        .map((item) => {
          const box = item.match(/^\[([ xX])\]\s+(.*)$/);
          if (box) {
            const checked = box[1].toLowerCase() === "x";
            return `<li class="task${checked ? " done" : ""}"><span class="task-box" aria-hidden="true">${checked ? "✓" : ""}</span>${inline(box[2])}</li>`;
          }
          return `<li>${inline(item)}</li>`;
        })
        .join("");
      html.push(`<${tag}${!ordered ? ' class="plain"' : ""}>${listItems}</${tag}>`);
      continue;
    }

    // Paragraph
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s+)/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].trim().includes("|") && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1]))
    ) {
      para.push(lines[i].trim());
      i++;
    }
    html.push(`<p>${inline(para.join(" "))}</p>`);
  }

  return { html: html.join("\n"), headings };
}

// ---------- Build ----------
const template = fs.readFileSync(templatePath, "utf8");
const stylesheet = fs.readFileSync(stylesheetPath, "utf8");

const sourceFiles = fs
  .readdirSync(contentDir)
  .filter((f) => f.toLowerCase().endsWith(".md"))
  .sort();

if (!sourceFiles.length) {
  console.error(`No Markdown files found in ${contentDir}`);
  process.exit(1);
}

const docs = sourceFiles.map((file) => {
  const raw = fs.readFileSync(path.join(contentDir, file), "utf8");
  const { meta, body } = parseFrontmatter(raw);
  const base = file.replace(/\.md$/i, "").replace(/^\d+[-_]/, "");
  const slug = slugify(meta.slug || base);
  const title = meta.title || base.replace(/[-_]+/g, " ");
  const description = meta.description || "";
  const order = Number.isFinite(Number(meta.order)) && meta.order !== "" && meta.order !== undefined ? Number(meta.order) : 9999;
  const { html, headings } = markdownToHtml(body);
  return { file, slug, output: `${slug}.html`, title, description, order, updated: meta.updated || "", author: meta.author || "", bodyHtml: html, headings, rawBody: body };
});

docs.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

const wordCount = (text) =>
  text
    .replace(/^---[\s\S]*?---/, "")
    .replace(/[#>*_`|\-\[\]()!]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

const navHtml = (currentSlug) =>
  `<nav class="doc-nav" aria-label="Guide contents"><a class="nav-home${currentSlug === null ? " active" : ""}" href="index.html">Overview</a>${docs
    .map((d) => `<a${d.slug === currentSlug ? ' class="active" aria-current="page"' : ""} href="${d.output}">${escapeHtml(d.title)}</a>`)
    .join("")}</nav>`;

const tocHtml = (headings) => {
  const items = headings.filter((h) => h.level === 2 || h.level === 3);
  if (!items.length) return "";
  return `<nav class="toc" aria-label="On this page"><div class="toc-label">On this page</div><ul>${items
    .map((h) => `<li class="lvl-${h.level}"><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`)
    .join("")}</ul></nav>`;
};

const renderTemplate = (vars) => {
  let out = template;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
};

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outputDir, "assets"), { recursive: true });
fs.writeFileSync(path.join(outputDir, "assets", "styles.css"), stylesheet, "utf8");

const buildDate = new Date().toISOString().slice(0, 10);
const written = ["assets/styles.css"];

// Individual pages
for (const doc of docs) {
  const html = renderTemplate({
    SITE_TITLE: escapeHtml(config.siteTitle),
    TAGLINE: escapeHtml(config.tagline || ""),
    PAGE_TITLE: escapeHtml(doc.title),
    PAGE_DESCRIPTION: escapeHtml(doc.description),
    UPDATED: escapeHtml(doc.updated || buildDate),
    AUTHOR: escapeHtml(doc.author || config.author || ""),
    NAV: navHtml(doc.slug),
    HEADER: `<div class="doc-header"><p class="doc-eyebrow">Updated ${escapeHtml(doc.updated || buildDate)}</p><h1>${escapeHtml(doc.title)}</h1><p class="doc-description">${escapeHtml(doc.description)}</p></div>`,
    TOC: tocHtml(doc.headings),
    CONTENT: `<div class="md-content">${doc.bodyHtml}</div>`,
    FOOTER: escapeHtml(config.footer || config.siteTitle),
    YEAR: String(new Date().getFullYear()),
    SAMPLE_BADGE: config.sampleBadge ? `<div class="sample-badge">${escapeHtml(config.sampleBadge)}</div>` : "",
  });
  fs.writeFileSync(path.join(outputDir, doc.output), html, "utf8");
  written.push(doc.output);
}

// Index page
const cards = docs
  .map(
    (d, idx) => `<a class="doc-card" href="${d.output}">
  <div class="doc-num">${String(idx + 1).padStart(2, "0")}</div>
  <div>
    <h2>${escapeHtml(d.title)}</h2>
    <p>${escapeHtml(d.description)}</p>
    <div class="doc-meta">${wordCount(d.rawBody)} words${d.updated ? ` · Updated ${escapeHtml(d.updated)}` : ""}</div>
  </div>
  <div class="doc-arrow" aria-hidden="true">→</div>
</a>`
  )
  .join("\n");

const indexContent = `<section class="index-hero">
  <div class="eyebrow">${escapeHtml(config.eyebrow || "Client guide")}</div>
  <h1>${escapeHtml(config.siteTitle)}</h1>
  <p class="lede">${escapeHtml(config.tagline || "")}</p>
  <div class="index-actions">
    <a class="btn" href="${docs[0].output}">Start reading</a>
    ${config.pdf?.enabled !== false ? `<a class="btn ghost" href="${escapeHtml(config.pdf?.fileName || "guide.pdf")}">Download PDF</a>` : ""}
  </div>
</section>
<section class="index-grid" aria-label="Documents in this guide">
${cards}
</section>`;

const indexHtml = renderTemplate({
  SITE_TITLE: escapeHtml(config.siteTitle),
  TAGLINE: escapeHtml(config.tagline || ""),
  PAGE_TITLE: escapeHtml(config.siteTitle),
  PAGE_DESCRIPTION: escapeHtml(config.tagline || ""),
  UPDATED: buildDate,
  AUTHOR: escapeHtml(config.author || ""),
  NAV: navHtml(null),
  HEADER: "",
  TOC: "",
  CONTENT: indexContent,
  FOOTER: escapeHtml(config.footer || config.siteTitle),
  YEAR: String(new Date().getFullYear()),
  SAMPLE_BADGE: config.sampleBadge ? `<div class="sample-badge">${escapeHtml(config.sampleBadge)}</div>` : "",
});
fs.writeFileSync(path.join(outputDir, "index.html"), indexHtml, "utf8");
written.push("index.html");

// Combined print HTML + PDF
const combinedSections = docs
  .map(
    (d) => `<section class="combined-section">
<div class="section-kicker">${escapeHtml(config.siteTitle)}</div>
${d.bodyHtml}
</section>`
  )
  .join("\n");

const combinedHtml = renderTemplate({
  SITE_TITLE: escapeHtml(config.siteTitle),
  TAGLINE: escapeHtml(config.tagline || ""),
  PAGE_TITLE: escapeHtml(`${config.siteTitle} — ${config.pdf?.subtitle || "Guide"}`),
  PAGE_DESCRIPTION: escapeHtml(config.tagline || ""),
  UPDATED: buildDate,
  AUTHOR: escapeHtml(config.author || ""),
  NAV: "",
  HEADER: "",
  TOC: "",
  CONTENT: `<section class="print-cover">
  <div class="print-brand">${escapeHtml(config.printBrand || config.siteTitle)}</div>
  <h1>${escapeHtml(config.siteTitle)}</h1>
  <p class="print-sub">${escapeHtml(config.tagline || "")}</p>
  <ul class="print-contents">${docs.map((d) => `<li>${escapeHtml(d.title)}</li>`).join("")}</ul>
  <p class="print-note">${escapeHtml(config.printNote || "")}</p>
</section>
${combinedSections}`,
  FOOTER: escapeHtml(config.footer || config.siteTitle),
  YEAR: String(new Date().getFullYear()),
  SAMPLE_BADGE: "",
});
fs.writeFileSync(path.join(outputDir, "combined.html"), combinedHtml, "utf8");
written.push("combined.html");

let pdfInfo = { generated: false, fileName: null, pages: null, engine: null, note: "skipped (--no-pdf)" };
if (!noPdf && config.pdf?.enabled !== false) {
  const fileName = config.pdf?.fileName || "guide.pdf";
  const outPdf = path.join(outputDir, fileName);
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  ].filter(Boolean);
  const browser = candidates.find((c) => fs.existsSync(c));
  if (!browser) {
    pdfInfo = { generated: false, fileName, pages: null, engine: null, note: "no Chrome/Chromium found; HTML outputs were built, PDF skipped" };
  } else {
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "markdown-batch-"));
    let res;
    try {
      res = spawnSync(
        browser,
        [
          "--headless=new",
          "--disable-gpu",
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-background-networking",
          "--hide-scrollbars",
          `--user-data-dir=${profileDir}`,
          "--no-pdf-header-footer",
          "--virtual-time-budget=3000",
          `--print-to-pdf=${outPdf}`,
          pathToFileURL(path.join(outputDir, "combined.html")).href,
        ],
        { encoding: "utf8", timeout: 60000 }
      );
    } finally {
      fs.rmSync(profileDir, { recursive: true, force: true });
    }
    if (res.status === 0 && fs.existsSync(outPdf) && fs.statSync(outPdf).size > 1000) {
      pdfInfo = { generated: true, fileName, bytes: fs.statSync(outPdf).size, engine: path.basename(browser), note: "" };
      written.push(fileName);
    } else {
      pdfInfo = { generated: false, fileName, pages: null, engine: path.basename(browser), note: `Chrome exited ${res.status}: ${(res.stderr || "").slice(0, 300)}` };
    }
  }
}

const manifest = {
  builtAt: new Date().toISOString(),
  generator: "markdown-batch-converter 1.0",
  config: { siteTitle: config.siteTitle, contentDir: config.contentDir, outputDir: config.outputDir },
  documents: docs.map((d) => ({
    source: `content/${d.file}`,
    output: d.output,
    title: d.title,
    description: d.description,
    order: d.order,
    updated: d.updated,
    words: wordCount(d.rawBody),
    headings: d.headings.length,
  })),
  outputs: written,
  pdf: pdfInfo,
};
fs.writeFileSync(path.join(outputDir, "build-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

console.log(`Built ${docs.length} documents from ${path.relative(HERE, contentDir)}/ into ${path.relative(HERE, outputDir)}/`);
for (const doc of docs) console.log(`  ${doc.file} -> ${doc.output} (${wordCount(doc.rawBody)} words)`);
console.log(`  index.html, combined.html, assets/styles.css, build-manifest.json`);
if (pdfInfo.generated) console.log(`  PDF: ${pdfInfo.fileName} (${pdfInfo.bytes} bytes via ${pdfInfo.engine})`);
else console.log(`  PDF: not generated (${pdfInfo.note})`);
