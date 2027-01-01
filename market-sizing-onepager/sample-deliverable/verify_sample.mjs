#!/usr/bin/env node
// Verifies the worked market-sizing sample deliverable:
// - HTML contains all five required sections and a complete, internally consistent calculation
// - every derived figure is recomputed from the raw Census/BLS source inputs and matched
// - sample/fictional labelling and disclaimers are present; no placeholders or fake claims
// - PDF is exactly one US Letter page and its text layer contains the sections and disclaimer
// - PNG preview is 1020x1320 RGB and non-blank
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.join(HERE, "market-sizing-sample.html");
const PDF_PATH = path.join(HERE, "market-sizing-sample.pdf");
const PNG_PATH = path.join(HERE, "market-sizing-sample.png");

let passed = 0;
let failed = 0;
function check(name, fn) {
  try {
    const detail = fn();
    passed++;
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${name}: ${err.message}`);
  }
}
function assert(cond, message) {
  if (!cond) throw new Error(message);
}

const html = fs.readFileSync(HTML_PATH, "utf8");
const htmlText = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

// Raw source inputs (retrieved 2026-12-31)
const SRC = {
  susb722511: { firms: 224680, estab: 257282, emp: 5208895, payrollK: 140091983, receiptsK: 381804883 },
  susb722511Under20: { firms: 159252, estab: 159644, emp: 1087163, payrollK: 30466720, receiptsK: 107123367 },
  ec722511: { firms: 224403, estab: 254201, receiptsK: 372803601, payrollK: 128316838 },
  qcew722511_2023: { estab: 262155, emp: 5331268, wages: 158462581696, avgPay: 29723 },
  susb541219: { firms: 45390, estab: 46452, emp: 247793, payrollK: 13673541, receiptsK: 28969536 },
};
const share = (SRC.susb722511Under20.receiptsK / SRC.susb722511.receiptsK) * 100;
const avgRevPerEstab = (SRC.susb722511Under20.receiptsK * 1000) / SRC.susb722511Under20.estab;
const topDown = (rate) => (SRC.susb722511Under20.receiptsK * 1000 * rate) / 1e6;
const baseSpendRate = (0.25 * 4800) / avgRevPerEstab;
const bottomUp = (pen, fee) => (SRC.susb722511Under20.firms * pen * fee) / 1e6;
const ecDiff = ((SRC.susb722511.receiptsK - SRC.ec722511.receiptsK) / SRC.ec722511.receiptsK) * 100;
const accountingAvgRev = (SRC.susb541219.receiptsK * 1000) / SRC.susb541219.estab;

console.log("market-sizing-sample verification");
console.log(`Loaded ${path.relative(process.cwd(), HTML_PATH)} (${html.length} bytes)\n`);

check("all five required sections are present in order", () => {
  const headings = [
    "Market boundary",
    "Top-down estimate with sources",
    "Bottom-up estimate with assumptions",
    "Range and sensitivity table",
    "Caveats and confidence notes",
  ];
  let last = -1;
  headings.forEach((h) => {
    const idx = htmlText.indexOf(h);
    assert(idx > last, `section heading missing or out of order: ${h}`);
    last = idx;
  });
  return headings.length + " sections";
});

check("source figures match the raw Census/BLS values", () => {
  const required = [
    "224,680", "257,282", "$381,804,883", "$140,091,983",
    "159,252", "159,644", "1,087,163", "$30,466,720", "$107,123,367",
    "224,403", "254,201", "$372,803,601", "$128,316,838",
    "262,155", "5,331,268", "$158,462,581,696", "$29,723",
    "45,390", "46,452", "247,793", "$13,673,541", "$28,969,536",
  ];
  required.forEach((s) => assert(htmlText.includes(s), `missing source figure: ${s}`));
  return required.length + " raw source figures";
});

check("derived figures recompute from source inputs", () => {
  assert(Math.abs(share - 28.06) < 0.01, `share ${share}`);
  assert(htmlText.includes("28.06%"), "28.06% share missing");
  assert(Math.abs(avgRevPerEstab - 671014.05) < 0.5, `avg revenue ${avgRevPerEstab}`);
  assert(htmlText.includes("$671,014"), "average revenue per establishment missing");
  assert(Math.abs(topDown(0.0012) - 128.5) < 0.05 && htmlText.includes("$128.5M"), "top-down low");
  assert(Math.abs(topDown(0.0018) - 192.8) < 0.05 && htmlText.includes("$192.8M"), "top-down base");
  assert(Math.abs(topDown(0.0024) - 257.1) < 0.05 && htmlText.includes("$257.1M"), "top-down high");
  assert(Math.abs(baseSpendRate * 100 - 0.1788) < 0.001 && htmlText.includes("0.18%"), "spend rate assumption");
  assert(Math.abs(bottomUp(0.25, 4800) - 191.1) < 0.05 && htmlText.includes("$191.1M"), "bottom-up base");
  assert(Math.abs(bottomUp(0.15, 3000) - 71.7) < 0.05 && htmlText.includes("$71.7M"), "bottom-up low");
  assert(Math.abs(bottomUp(0.35, 7200) - 401.3) < 0.05 && htmlText.includes("$401.3M"), "bottom-up high");
  assert(htmlText.includes("23,888") && htmlText.includes("39,813") && htmlText.includes("55,738"), "client counts missing");
  return `share=${share.toFixed(2)}% avgRev=$${Math.round(avgRevPerEstab)} topDown=$${topDown(0.0012).toFixed(1)}M/$${topDown(0.0018).toFixed(1)}M/$${topDown(0.0024).toFixed(1)}M bottomUp=$${bottomUp(0.15, 3000).toFixed(1)}M/$${bottomUp(0.25, 4800).toFixed(1)}M/$${bottomUp(0.35, 7200).toFixed(1)}M`;
});

check("sensitivity table cells all recompute and appear in the HTML", () => {
  const cells = [
    [0.15, 3000, "$71.7M"], [0.15, 4800, "$114.7M"], [0.15, 7200, "$172.0M"],
    [0.25, 3000, "$119.4M"], [0.25, 4800, "$191.1M"], [0.25, 7200, "$286.7M"],
    [0.35, 3000, "$167.2M"], [0.35, 4800, "$267.5M"], [0.35, 7200, "$401.3M"],
  ];
  cells.forEach(([pen, fee, label]) => {
    const val = bottomUp(pen, fee);
    const expected = `$${val.toFixed(1)}M`;
    assert(expected === label, `recomputed ${expected} != expected ${label}`);
    assert(htmlText.includes(label), `sensitivity cell ${label} missing`);
  });
  return cells.length + " cells";
});

check("cross-checks and benchmarks recompute", () => {
  assert(Math.abs(ecDiff - 2.41) < 0.05 && htmlText.includes("2.4%"), `Economic Census diff ${ecDiff.toFixed(2)}%`);
  assert(Math.abs(accountingAvgRev - 623645) < 1 && htmlText.includes("$623,645"), `accounting avg revenue ${accountingAvgRev}`);
  assert(htmlText.includes("199") && htmlText.includes("$0.96M"), "0.5% segment scenario missing");
  return `EC diff=${ecDiff.toFixed(2)}% accountingAvgRev=$${Math.round(accountingAvgRev)}`;
});

check("sample/fictional labelling and disclaimers are present", () => {
  const phrases = [
    "SAMPLE DELIVERABLE",
    "FICTIONAL CLIENT",
    "ILLUSTRATIVE ASSUMPTIONS",
    "fictional sample client",
    "Illustrative assumption",
    "Assumption — not survey-measured",
    "Confidence: medium-low",
    "Not financial, legal or tax advice",
    "not a forecast or guarantee",
    "checked 2026-12-31",
  ];
  phrases.forEach((p) => assert(htmlText.includes(p), `missing phrase: ${p}`));
  return phrases.length + " phrases";
});

check("no placeholders, lorem, TODO or template tokens", () => {
  assert(!/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(html), "banned placeholder text found");
  assert(!/\{\{[^}]+\}\}/.test(html), "template token found");
  assert(!/coming soon/i.test(html), "coming soon found");
  return "clean";
});

check("no fabricated testimonials, case studies, client names or revenue claims", () => {
  assert(!/testimonial|★★★★★|trusted by|case study|clients say|our client/i.test(htmlText), "possible fake social proof found");
  assert(/fictional sample client/i.test(htmlText), "fictional client not labelled");
  return "no social proof claims";
});

check("sources list includes all five official tables with URLs", () => {
  const urls = [
    "us_state_naics_detailedsizes_2022.xlsx",
    "us_6digitnaics_rcptsize_2022.xlsx",
    "EC2200BASIC.zip",
    "data.bls.gov/cew/data/api/2023/a/industry/722511.csv",
  ];
  urls.forEach((u) => assert(html.includes(u), `missing source URL: ${u}`));
  const sourceItems = (html.match(/<li>/g) || []).length;
  assert(sourceItems >= 5, `expected 5+ source items, found ${sourceItems}`);
  return `${sourceItems} list items, ${urls.length} source URLs`;
});

check("PDF is exactly one US Letter page and text layer contains sections", () => {
  const info = spawnSync("pdfinfo", [PDF_PATH], { encoding: "utf8" });
  assert(info.status === 0, "pdfinfo failed: " + info.stderr);
  assert(/Pages:\s+1\b/.test(info.stdout), "PDF is not exactly 1 page");
  assert(/Page size:\s+612 x 792 pts \(letter\)/.test(info.stdout), "PDF is not US Letter 612x792");
  const text = spawnSync("pdftotext", [PDF_PATH, "-"], { encoding: "utf8" });
  assert(text.status === 0, "pdftotext failed: " + text.stderr);
  const flat = text.stdout.replace(/\s+/g, " ");
  [
    "Market boundary",
    "Top-down estimate with sources",
    "Bottom-up estimate with assumptions",
    "Range and sensitivity table",
    "Caveats and confidence notes",
    "SAMPLE DELIVERABLE",
    "159,252",
    "$192.8M",
    "$191.1M",
    "Not financial, legal or tax advice",
  ].forEach((s) => assert(flat.includes(s), `PDF text missing: ${s}`));
  return "1 page, 612x792 pts, all sections in text layer";
});

check("PNG preview is 1020x1320 RGB and non-blank", () => {
  const res = spawnSync(
    "python3",
    [
      "-c",
      `from PIL import Image, ImageStat; im=Image.open(${JSON.stringify(PNG_PATH)}); im.load(); s=ImageStat.Stat(im.convert("L")); print(f"{im.size[0]}x{im.size[1]} {im.mode} stddev={s.stddev[0]:.1f}")`,
    ],
    { encoding: "utf8" },
  );
  assert(res.status === 0, "PIL check failed: " + res.stderr);
  const out = res.stdout.trim();
  assert(out.startsWith("1020x1320 RGB"), `unexpected PNG: ${out}`);
  const stddev = parseFloat(out.match(/stddev=([\d.]+)/)[1]);
  assert(stddev > 15, `PNG looks blank (stddev ${stddev})`);
  return out;
});

check("delivery checklist scope matches the sample contents", () => {
  const checklistPath = path.join(HERE, "..", "delivery-checklist.md");
  const checklist = fs.readFileSync(checklistPath, "utf8");
  ["Market boundary", "Top-down", "Bottom-up", "sensitivity", "Caveats and confidence", "Sources", "one US Letter page"].forEach((item) => {
    assert(checklist.toLowerCase().includes(item.toLowerCase()), `delivery checklist missing: ${item}`);
  });
  return "checklist covers all sample sections";
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log("SAMPLE DELIVERABLE VERIFICATION FAILED");
  process.exit(1);
}
console.log("SAMPLE DELIVERABLE VERIFICATION PASSED");
