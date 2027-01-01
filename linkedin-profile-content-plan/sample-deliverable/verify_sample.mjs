#!/usr/bin/env node
// Zero-dependency validator for the fictional LinkedIn profile & content plan sample.
// Run from anywhere: node verify_sample.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;
let failed = 0;
const failures = [];
function check(cond, msg) {
  if (cond) { passed++; console.log('PASS  ' + msg); }
  else { failed++; failures.push(msg); console.log('FAIL  ' + msg); }
}
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');

// 1. Required files exist
const requiredFiles = [
  'README.md', 'profile-rewrite.md', 'content-calendar.md',
  'engagement-routine.md', 'before-after-checklist.md', 'verify_sample.mjs'
];
for (const f of requiredFiles) check(fs.existsSync(path.join(dir, f)), `file exists: ${f}`);

const readme = read('README.md');
const profile = read('profile-rewrite.md');
const calendar = read('content-calendar.md');
const engagement = read('engagement-routine.md');
const checklist = read('before-after-checklist.md');
const allMd = [readme, profile, calendar, engagement, checklist];

// 2. Fictional sample labeling in every markdown file
for (const [name, text] of [['README.md', readme], ['profile-rewrite.md', profile], ['content-calendar.md', calendar], ['engagement-routine.md', engagement], ['before-after-checklist.md', checklist]]) {
  check(/fictional/i.test(text) && /sample/i.test(text), `fictional sample label present in ${name}`);
}

// 3. Headline table: 3 options with accurate character counts
const headlineSection = profile.split('## 1. Headline options')[1].split('## 2.')[0];
const headlineRows = headlineSection.split('\n').filter(l => /^\|\s*(\*\*Primary\*\*|Alternate A|Alternate B)\s*\|/.test(l));
check(headlineRows.length === 3, `headline options: 3 (found ${headlineRows.length})`);
let headlineCountsOk = true;
for (const row of headlineRows) {
  const cells = row.split(/(?<!\\)\|/).map(c => c.trim());
  // cells: ['', Option, Headline, Characters, What it emphasizes, '']
  const option = cells[1].replace(/\*\*/g, '');
  const headline = cells[2].replace(/\\\|/g, '|');
  const claimed = parseInt(cells[3], 10);
  const actual = [...headline].length;
  const ok = claimed === actual;
  if (!ok) headlineCountsOk = false;
  check(ok, `headline "${option}" character count claimed ${claimed} = actual ${actual}`);
}

// 4. About section and alternate opening character counts
const aboutMatch = profile.match(/## 2\. About section rewrite[\s\S]*?\n---\n\n([\s\S]*?)\n\n---\n/);
check(!!aboutMatch, 'About section body found between delimiters');
const aboutText = aboutMatch ? aboutMatch[1].trim() : '';
const aboutClaim = profile.match(/Character count:\*\*\s*([\d,]+)\s*characters/);
const claimedAbout = aboutClaim ? parseInt(aboutClaim[1].replace(/,/g, ''), 10) : -1;
check(aboutText.length > 600, `About section substantive (${aboutText.length} chars > 600)`);
check(claimedAbout === [...aboutText].length, `About character count claimed ${claimedAbout} = actual ${[...aboutText].length}`);
const altMatch = profile.match(/### Alternate opening paragraph \(optional\)\s*\n\s*>\s*([^\n]+)/);
check(!!altMatch, 'alternate opening paragraph present');
const altText = altMatch ? altMatch[1].trim() : '';
const altClaim = profile.match(/alternate opening paragraph is ([\d,]+) characters/);
const claimedAlt = altClaim ? parseInt(altClaim[1].replace(/,/g, ''), 10) : -1;
check(claimedAlt === [...altText].length, `alternate opening character count claimed ${claimedAlt} = actual ${[...altText].length}`);
const aboutHasAudience = /creative studios/i.test(aboutText) && /bookkeeping/i.test(aboutText);
check(aboutHasAudience, 'About names audience (creative studios) and offer (bookkeeping)');
check(/https:\/\/cal\.example\/northline-fit-call/.test(aboutText), 'About includes a next step (sample booking link)');

// 5. Experience entries: 3
const expSection = profile.split('## 3. Experience rewrite')[1].split('## 4.')[0];
const expEntries = expSection.match(/^### 3\.\d+/gm) || [];
check(expEntries.length === 3, `Experience entries: 3 (found ${expEntries.length})`);

// 6. Featured section plan: 4 items
const featuredSection = profile.split('## 4. Featured section plan')[1].split('## 5.')[0];
const featuredRows = featuredSection.split('\n').filter(l => /^\|\s*\d+\s*\|/.test(l));
check(featuredRows.length === 4, `Featured items: 4 (found ${featuredRows.length})`);

// 7. Skills plan: 3 pinned + 15 supporting
const skillsSection = profile.split('## 5. Skills plan')[1];
const pinnedPart = skillsSection.split('### Pin these three first')[1].split('### Supporting skills')[0];
const pinned = pinnedPart.split('\n').filter(l => /^\d+\.\s+/.test(l));
check(pinned.length === 3, `pinned skills: 3 (found ${pinned.length})`);
const supportPart = skillsSection.split('### Supporting skills')[1];
const support = supportPart.split('\n').filter(l => /^- /.test(l));
check(support.length === 15, `supporting skills: 15 (found ${support.length})`);

// 8. Content calendar: 12 post outlines on 12 distinct days in 1-30
const postMatches = [...calendar.matchAll(/^## Day (\d+) — Post (\d+)$/gm)];
const days = postMatches.map(m => parseInt(m[1], 10));
const posts = postMatches.map(m => parseInt(m[2], 10));
check(postMatches.length === 12, `post outlines: 12 (found ${postMatches.length})`);
check(new Set(days).size === 12 && days.every(d => d >= 1 && d <= 30), `days: 12 distinct within 1-30 (${days.join(', ')})`);
check(posts.every((p, i) => p === i + 1), 'posts numbered sequentially 1-12');
const blocks = calendar.split(/^## Day \d+ — Post \d+$/m).slice(1);
let fieldsOk = true, outlineCountsOk = true;
for (let i = 0; i < blocks.length; i++) {
  const b = blocks[i];
  const has = ['Pillar:', 'Format:', 'Hook:', 'Outline:', 'CTA:', 'Repurposing note:'].every(f => b.includes(`- **${f}**`) || b.includes(`**${f}**`));
  if (!has) { fieldsOk = false; console.log(`  post ${i + 1} missing required field`); }
  const outlinePart = b.split('**Outline:**')[1]?.split('**CTA:**')[0] || '';
  const bullets = outlinePart.split('\n').filter(l => /^\s+- /.test(l));
  if (bullets.length < 4) { outlineCountsOk = false; console.log(`  post ${i + 1} outline bullets: ${bullets.length}`); }
}
check(fieldsOk, 'every post has pillar, format, hook, outline, CTA and repurposing note');
check(outlineCountsOk, 'every post outline has at least 4 bullets');

// 9. Engagement routine: daily, weekly, monthly, guardrails, checkboxes, manual
check(/Daily routine/.test(engagement) && /Weekly review/.test(engagement) && /Monthly review/.test(engagement), 'engagement routine has daily, weekly and monthly sections');
check(/Guardrails/.test(engagement), 'engagement routine has guardrails section');
const engagementChecks = (engagement.match(/^- \[ \]/gm) || []).length;
check(engagementChecks >= 15, `engagement routine checkboxes >= 15 (found ${engagementChecks})`);
check(/no bots|No automation|not use automation/i.test(engagement), 'engagement routine states no automation/bots');

// 10. Before/after checklist: 12 numbered rows with Done column
const baRows = checklist.split('\n').filter(l => /^\|\s*\d+\s*\|/.test(l));
check(baRows.length === 12, `before/after checklist rows: 12 (found ${baRows.length})`);
check(/\|\s*Done\s*\|/.test(checklist), 'before/after checklist has Done column');
const doneBoxes = (checklist.match(/\[ \]/g) || []).length;
check(doneBoxes >= 20, `before/after checklist checkboxes >= 20 (found ${doneBoxes})`);

// 11. Forbidden markers across sample markdown
const forbidden = ['{{', 'TODO', 'TBD', 'FIXME', 'lorem ipsum'];
for (const f of forbidden) {
  const hit = allMd.some(t => t.toLowerCase().includes(f.toLowerCase()));
  check(!hit, `no forbidden marker "${f}" in sample markdown`);
}

// 12. No fabricated testimonial/revenue markers in the sample copy
const fakePatterns = [/\b5[- ]star\b/i, /\b\d+% (increase|growth|more leads|revenue)\b/i, /testimonial:/i, /clients say/i];
let noFake = true;
for (const re of fakePatterns) {
  if (allMd.some(t => re.test(t))) { noFake = false; console.log('  matched fake-claim pattern: ' + re); }
}
check(noFake, 'no testimonial/revenue-claim patterns in sample markdown');

// 13. README maps every offer deliverable to a sample file
for (const piece of ['profile-rewrite.md', 'content-calendar.md', 'engagement-routine.md', 'before-after-checklist.md']) {
  check(readme.includes(piece), `README indexes ${piece}`);
}

console.log(`\n${passed} checks passed, ${failed} failed`);
if (failed > 0) {
  console.log('Failures:');
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
console.log('Verification OK: fictional sample deliverable is complete and internally consistent.');
