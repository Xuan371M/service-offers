#!/usr/bin/env node
// Verifies the SOP Documentation & Process Write-Up sample deliverable.
// Usage (from this folder): node verify_sample.mjs
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const requiredFiles = [
  "README.md",
  "process-interview-guide.md",
  "process-interview-notes.md",
  "sop-template.md",
  "sop-01-client-onboarding.md",
  "sop-02-bank-reconciliation.md",
  "sop-03-expense-categorization.md",
  "sop-04-invoicing-followup.md",
  "sop-05-month-end-close.md",
  "review-checklist.md",
  "version-table.md",
  "handoff-maintenance-guide.md",
  "verify_sample.mjs",
];
const sopFiles = requiredFiles.filter((f) => /^sop-0[1-5]-/.test(f));
const requiredSections = [
  "## 1. Purpose",
  "## 2. Scope",
  "## 3. Roles and responsibilities",
  "## 4. Prerequisites and inputs",
  "## 5. Step-by-step procedure",
  "## 6. Checkpoints and quality standards",
  "## 7. Exceptions and escalation",
  "## 8. Related documents and records",
  "## 9. Revision history",
];
const headerFields = ["SOP ID", "Title", "Version", "Status", "Effective date", "Process owner", "Approver", "Last reviewed", "Next review", "Related SOPs"];
const problems = [];
const stats = { files: 0, sops: 0, steps: 0, screenshots: 0, checkpoints: 0, exceptions: 0 };

for (const f of requiredFiles) {
  if (!existsSync(resolve(here, f))) problems.push(`missing file: ${f}`);
  else stats.files++;
}

const versionTable = existsSync(resolve(here, "version-table.md")) ? readFileSync(resolve(here, "version-table.md"), "utf8") : "";
const reviewChecklist = existsSync(resolve(here, "review-checklist.md")) ? readFileSync(resolve(here, "review-checklist.md"), "utf8") : "";
const interviewNotes = existsSync(resolve(here, "process-interview-notes.md")) ? readFileSync(resolve(here, "process-interview-notes.md"), "utf8") : "";
const template = existsSync(resolve(here, "sop-template.md")) ? readFileSync(resolve(here, "sop-template.md"), "utf8") : "";

for (const marker of ["[SCREENSHOT:", "Checkpoints and quality standards", "Exceptions and escalation", "Roles and responsibilities"]) {
  if (!template.includes(marker)) problems.push(`sop-template.md missing: ${marker}`);
}
if (!/fictional/i.test(template)) problems.push("sop-template.md missing fictional sample label");

for (const f of sopFiles) {
  if (!existsSync(resolve(here, f))) continue;
  stats.sops++;
  const text = readFileSync(resolve(here, f), "utf8");
  const idMatch = f.match(/^sop-(0[1-5])-/);
  const sopId = `SOP-${idMatch[1]}`;
  if (!text.includes(`# ${sopId} —`)) problems.push(`${f}: missing H1 with ${sopId}`);
  if (!text.includes("Fictional client") || !/fictional sample/i.test(text)) problems.push(`${f}: missing fictional sample label`);
  for (const field of headerFields) {
    if (!text.includes(`| ${field} |`)) problems.push(`${f}: header field missing: ${field}`);
  }
  for (const section of requiredSections) {
    if (!text.includes(section)) problems.push(`${f}: missing section ${section}`);
  }
  // Steps: rows in section 5 table starting with "| N |"
  const stepSection = text.split("## 5. Step-by-step procedure")[1]?.split("## 6.")[0] || "";
  const stepRows = [...stepSection.matchAll(/^\|\s*(\d+)\s*\|/gm)].map((m) => Number(m[1]));
  stats.steps += stepRows.length;
  if (stepRows.length < 8) problems.push(`${f}: only ${stepRows.length} steps (expected 8+)`);
  const expectedSeq = stepRows.every((n, i) => n === i + 1);
  if (!expectedSeq) problems.push(`${f}: step numbers not sequential: ${stepRows.join(",")}`);
  // Each step row has 5 columns and a checkpoint
  for (const line of stepSection.split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l))) {
    const cols = line.split("|").slice(1, -1).map((s) => s.trim());
    if (cols.length !== 5) problems.push(`${f}: step row has ${cols.length} columns: ${line.slice(0, 60)}`);
    if (!cols[4]) problems.push(`${f}: step row missing checkpoint: ${line.slice(0, 60)}`);
  }
  const shots = [...text.matchAll(/\[SCREENSHOT: [^\]]+\]/g)].map((m) => m[0]);
  stats.screenshots += shots.length;
  if (shots.length < 1) problems.push(`${f}: no [SCREENSHOT: ...] placeholder`);
  for (const s of shots) {
    if (!s.includes(" — ")) problems.push(`${f}: screenshot placeholder missing screen — description separator: ${s.slice(0, 80)}`);
    if (s.length < 40) problems.push(`${f}: screenshot placeholder too vague: ${s}`);
  }
  // Checkpoints: bullet lines under section 6
  const cpSection = text.split("## 6. Checkpoints and quality standards")[1]?.split("## 7.")[0] || "";
  const cpCount = [...cpSection.matchAll(/^- \[ \]/gm)].length;
  stats.checkpoints += cpCount;
  if (cpCount < 4) problems.push(`${f}: only ${cpCount} checkpoints (expected 4+)`);
  // Exceptions rows
  const exSection = text.split("## 7. Exceptions and escalation")[1]?.split("## 8.")[0] || "";
  const exRows = [...exSection.matchAll(/^\|\s*[^|]+\|\s*[^|]+\|\s*[^|]+\|\s*[^|]+\|$/gm)].filter((l) => !/Situation \| Action/.test(l[0]) && !/^\|\s*-+/.test(l[0]));
  stats.exceptions += exRows.length;
  if (exRows.length < 3) problems.push(`${f}: only ${exRows.length} exception rows (expected 3+)`);
  // Revision history row
  if (!/\|\s*1\.0\s*\|\s*2026-12-31\s*\|/.test(text)) problems.push(`${f}: revision history missing version 1.0 row`);
  // Version table reference
  if (!versionTable.includes(sopId)) problems.push(`${f}: ${sopId} not listed in version-table.md`);
  // Forbidden markers and stray bracketed placeholders
  if (/lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b/i.test(text)) problems.push(`${f}: forbidden placeholder marker`);
  const brackets = [...text.matchAll(/\[[^\]]*\]/g)].map((m) => m[0]).filter((b) => b !== "[ ]" && !b.startsWith("[SCREENSHOT:"));
  if (brackets.length) problems.push(`${f}: unexpected bracketed text: ${brackets.slice(0, 3).join(", ")}`);
  if (/\{\{[A-Z_]+\}\}/.test(text)) problems.push(`${f}: unresolved template token`);
}

for (const sopId of ["SOP-01", "SOP-02", "SOP-03", "SOP-04", "SOP-05"]) {
  if (!versionTable.includes(`| ${sopId} |`)) problems.push(`version-table.md missing ${sopId}`);
  if (!interviewNotes.includes(sopId)) problems.push(`process-interview-notes.md missing ${sopId}`);
}
if (!/Pass/.test(reviewChecklist)) problems.push("review-checklist.md has no completed Pass checks");
if (!/Blank reusable review checklist/i.test(reviewChecklist)) problems.push("review-checklist.md missing reusable blank checklist");
if (/guaranteed (income|revenue|sales)|testimonial from|case study of/i.test(reviewChecklist + interviewNotes)) problems.push("possible fabricated testimonial or revenue claim");
if (!/No fake|no real client|no unsupported claims/i.test(reviewChecklist)) problems.push("review-checklist.md missing honesty check");

console.log(JSON.stringify({
  result: problems.length ? "SAMPLE DELIVERABLE VERIFICATION FAILED" : "SAMPLE DELIVERABLE VERIFICATION PASSED",
  directory: "sample-deliverable",
  files: stats.files,
  sops: stats.sops,
  stepRows: stats.steps,
  screenshotPlaceholders: stats.screenshots,
  checkpoints: stats.checkpoints,
  exceptionRows: stats.exceptions,
  problems,
}, null, 2));
process.exit(problems.length ? 1 : 0);
