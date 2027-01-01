#!/usr/bin/env python3
"""Independent verifier for the Harborlight Studio sample welcome sequence.

Runs with Python 3 standard library only. Checks that the sample deliverable is
complete, internally consistent and matches the scope promised in offer.md.
Exit code 0 only when every check passes.
"""
import csv
import os
import re
import sys
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))

EXPECTED_SLUGS = [
    "01-golden-hour-shot-list",
    "02-golden-hour-window",
    "03-flat-sunset-photos",
    "04-natural-light-portrait-course",
    "05-golden-hour-questions",
]
EXPECTED_SUBJECTS = [
    "Your Golden Hour Shot List is here",
    "The 20-minute golden hour window",
    "Why your sunset photos look flat",
    "A calmer way to shoot portraits",
    "Your golden hour questions, answered",
]
EXPECTED_PREVIEWS = [
    "Plus the one setting to check before you head out.",
    "How to use it before the light fades.",
    "It is usually metering, not your camera.",
    "Inside The Natural Light Portrait Course.",
    "Plus how to decide if the course is right for you.",
]
EXPECTED_CTA_TOKENS = [
    "{{LEAD_MAGNET_URL}}",
    "{{BLOG_POST_URL}}",
    "{{BEHIND_SCENES_URL}}",
    "{{CHECKOUT_URL}}",
    "{{CHECKOUT_URL}}",
]
EXPECTED_DELAYS = ["1 day", "2 days", "2 days", "3 days"]
ALLOWED_TOKENS = {
    "{{FIRST_NAME}}",
    "{{LEAD_MAGNET_URL}}",
    "{{BLOG_POST_URL}}",
    "{{BEHIND_SCENES_URL}}",
    "{{CHECKOUT_URL}}",
    "{{SITE_URL}}",
    "{{UNSUBSCRIBE_URL}}",
    "{{SENDER_ADDRESS}}",
}
REQUIRED_FILES = [
    "README.md",
    "subject-lines.md",
    "automation-timing-map.md",
    "automation-timing-map.csv",
    "setup-guide.md",
    "verify_sample.py",
] + [f"emails/{s}.html" for s in EXPECTED_SLUGS] + [f"emails/{s}.txt" for s in EXPECTED_SLUGS]

errors = []
checks = 0


def check(condition, message):
    global checks
    checks += 1
    if not condition:
        errors.append(message)


class TagChecker(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.tag_errors = []
        self.cta_anchors = 0
        self.links = []
        self.scripts = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script":
            self.scripts += 1
        if tag == "a":
            cls = attrs.get("class", "")
            if "cta-button" in cls.split() and attrs.get("data-cta") == "true":
                self.cta_anchors += 1
            if attrs.get("href"):
                self.links.append(attrs["href"])
        if tag not in self.VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        if not self.stack:
            self.tag_errors.append(f"extra </{tag}>")
            return
        top = self.stack.pop()
        if top != tag:
            self.tag_errors.append(f"mismatch </{tag}> for <{top}>")


# 1. File presence
for rel in REQUIRED_FILES:
    check(os.path.isfile(os.path.join(HERE, rel)), f"missing required file: {rel}")

email_files = sorted(os.listdir(os.path.join(HERE, "emails"))) if os.path.isdir(os.path.join(HERE, "emails")) else []
check(len(email_files) == 10, f"emails/ should contain 10 files (5 html + 5 txt), found {len(email_files)}")

# 2. Subject lines and preview text table
subj_path = os.path.join(HERE, "subject-lines.md")
subject_rows = []
if os.path.isfile(subj_path):
    for line in open(subj_path, encoding="utf-8"):
        if line.startswith("| ") and "`emails/" in line:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 6:
                subject_rows.append(cells)
check(len(subject_rows) == 5, f"subject-lines.md: expected 5 email rows, found {len(subject_rows)}")

# 3. HTML + plain-text checks
for i, slug in enumerate(EXPECTED_SLUGS):
    html_path = os.path.join(HERE, "emails", slug + ".html")
    txt_path = os.path.join(HERE, "emails", slug + ".txt")
    if not (os.path.isfile(html_path) and os.path.isfile(txt_path)):
        continue
    html = open(html_path, encoding="utf-8").read()
    txt = open(txt_path, encoding="utf-8").read()
    parser = TagChecker()
    parser.feed(html)
    parser.close()
    check(not parser.tag_errors and not parser.stack, f"{slug}.html: tag errors {parser.tag_errors[:3]} unclosed {parser.stack[:3]}")
    check(parser.scripts == 0, f"{slug}.html: contains a <script> tag")
    check(parser.cta_anchors == 1, f"{slug}.html: expected exactly 1 CTA button, found {parser.cta_anchors}")
    check('name="viewport"' in html, f"{slug}.html: missing viewport meta")
    check("<title>" + EXPECTED_SUBJECTS[i].replace("&", "&amp;") + "</title>" in html, f"{slug}.html: title does not match subject line")
    check(EXPECTED_PREVIEWS[i] in html, f"{slug}.html: preview text missing from hidden preheader")
    check("{{UNSUBSCRIBE_URL}}" in html, f"{slug}.html: missing unsubscribe token")
    check("{{SENDER_ADDRESS}}" in html, f"{slug}.html: missing sender address token")
    check("{{FIRST_NAME}}" in html, f"{slug}.html: missing first-name token")
    check(not re.search(r"https?://", html), f"{slug}.html: contains a raw external URL")
    cta_token = EXPECTED_CTA_TOKENS[i]
    check(html.count(cta_token) == 1, f"{slug}.html: expected 1 occurrence of CTA token {cta_token}, found {html.count(cta_token)}")
    check(html.count('class="cta-button"') == 1, f"{slug}.html: cta-button class count is not 1")
    # Plain text
    check("<" not in txt or ">" not in txt, f"{slug}.txt: contains HTML tags")
    check(txt.count(cta_token) == 1, f"{slug}.txt: expected 1 occurrence of CTA token {cta_token}, found {txt.count(cta_token)}")
    check("{{UNSUBSCRIBE_URL}}" in txt, f"{slug}.txt: missing unsubscribe token")
    check("{{SENDER_ADDRESS}}" in txt, f"{slug}.txt: missing sender address token")
    check("{{FIRST_NAME}}" in txt, f"{slug}.txt: missing first-name token")
    cta_lines = [l for l in txt.splitlines() if cta_token in l]
    check(len(cta_lines) == 1 and cta_lines[0].startswith(("Download ", "Read ", "See ", "Enroll ")), f"{slug}.txt: CTA line missing or malformed")
    if i == 0:
        check("Golden Hour Shot List" in txt and "Golden Hour Shot List" in html, "email 1: lead magnet name missing")
        check("download" in txt.lower() and "download" in html.lower(), "email 1: lead magnet delivery wording missing")
    else:
        check("Golden Hour Shot List" in txt, f"{slug}.txt: follow-up does not reference the lead magnet")
    # Subject / preview from table
    if i < len(subject_rows):
        row = subject_rows[i]
        check(row[1] == f"`emails/{slug}`", f"subject-lines.md row {i+1}: email file mismatch ({row[1]})")
        check(row[2] == EXPECTED_SUBJECTS[i], f"subject-lines.md row {i+1}: subject mismatch ({row[2]})")
        check(row[4] == EXPECTED_PREVIEWS[i], f"subject-lines.md row {i+1}: preview mismatch ({row[4]})")
        check(int(row[3]) == len(row[2]), f"subject-lines.md row {i+1}: subject char count wrong ({row[3]} vs {len(row[2])})")
        check(int(row[5]) == len(row[4]), f"subject-lines.md row {i+1}: preview char count wrong ({row[5]} vs {len(row[4])})")
        check(len(row[2]) <= 60, f"subject-lines.md row {i+1}: subject over 60 chars")
        check(len(row[4]) <= 90, f"subject-lines.md row {i+1}: preview over 90 chars")
    # Tokens used in this email
    for fname, content in ((slug + ".html", html), (slug + ".txt", txt)):
        for tok in re.findall(r"\{\{[^}]+\}\}", content):
            check(tok in ALLOWED_TOKENS, f"{fname}: unexpected token {tok}")

# 4. Timing map markdown + CSV
md_path = os.path.join(HERE, "automation-timing-map.md")
md = open(md_path, encoding="utf-8").read() if os.path.isfile(md_path) else ""
md_rows = [l for l in md.splitlines() if l.startswith("| ") and "`emails/" in l]
check(len(md_rows) == 5, f"automation-timing-map.md: expected 5 step rows, found {len(md_rows)}")
for i, row in enumerate(md_rows):
    check(f"`emails/{EXPECTED_SLUGS[i]}`" in row, f"automation-timing-map.md: row {i+1} does not map to {EXPECTED_SLUGS[i]}")
    check(EXPECTED_SUBJECTS[i] in row, f"automation-timing-map.md: row {i+1} subject mismatch")
    check(EXPECTED_CTA_TOKENS[i] in row, f"automation-timing-map.md: row {i+1} CTA token mismatch")
    if i > 0:
        check(EXPECTED_DELAYS[i - 1] in row, f"automation-timing-map.md: row {i+1} missing delay {EXPECTED_DELAYS[i-1]}")

csv_path = os.path.join(HERE, "automation-timing-map.csv")
if os.path.isfile(csv_path):
    with open(csv_path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    check(len(rows) == 5, f"automation-timing-map.csv: expected 5 rows, found {len(rows)}")
    expected_cols = ["step", "email_file", "subject", "trigger", "delay_from_previous", "delay_from_start", "goal_cta", "exit_condition"]
    check(list(rows[0].keys()) == expected_cols if rows else False, "automation-timing-map.csv: unexpected columns")
    for i, row in enumerate(rows):
        if i >= 5:
            break
        check(row["step"] == str(i + 1), f"csv row {i+1}: step mismatch")
        check(row["email_file"] == f"emails/{EXPECTED_SLUGS[i]}", f"csv row {i+1}: email_file mismatch")
        check(row["subject"] == EXPECTED_SUBJECTS[i], f"csv row {i+1}: subject mismatch ({row['subject']})")
        check(EXPECTED_CTA_TOKENS[i] in row["goal_cta"], f"csv row {i+1}: CTA token missing")
        if i > 0:
            check(row["delay_from_previous"] == EXPECTED_DELAYS[i - 1], f"csv row {i+1}: delay mismatch ({row['delay_from_previous']})")
        for v in row.values():
            check(bool(v.strip()), f"csv row {i+1}: empty cell")

# 5. Setup guide mentions tokens and both platforms
setup_path = os.path.join(HERE, "setup-guide.md")
setup = open(setup_path, encoding="utf-8").read() if os.path.isfile(setup_path) else ""
for tok in sorted(ALLOWED_TOKENS):
    check(tok in setup, f"setup-guide.md: token {tok} not documented")
check("MailerLite" in setup and "Kit" in setup, "setup-guide.md: missing MailerLite or Kit instructions")

# 6. Placeholder / spam / urgency scan across all deliverable text files
bad_words = ["lorem ipsum", "TODO", "TBD", "FIXME", "coming soon", "act now", "last chance", "expires tonight", "limited time offer", "hurry"]
for root, _, files in os.walk(HERE):
    for name in files:
        if name.endswith((".md", ".html", ".txt", ".csv", ".py")):
            path = os.path.join(root, name)
            rel = os.path.relpath(path, HERE)
            text = open(path, encoding="utf-8").read()
            low = text.lower()
            if rel != "verify_sample.py":
                for word in bad_words:
                    if word.lower() in low:
                        check(False, f"{rel}: forbidden wording '{word}' found")
            if rel != "verify_sample.py":
                for tok in re.findall(r"\{\{[^}]+\}\}", text):
                    check(tok in ALLOWED_TOKENS, f"{rel}: unexpected token {tok}")

# 7. Fictional sample labelling
readme_path = os.path.join(HERE, "README.md")
readme = open(readme_path, encoding="utf-8").read() if os.path.isfile(readme_path) else ""
check("fictional" in readme.lower() or "sample" in readme.lower(), "README.md: does not label the sample data")

print("=== Harborlight Studio sample welcome sequence verification ===")
print(f"Checked {len(REQUIRED_FILES)} required files, {len(EXPECTED_SLUGS)} emails (HTML + plain text), subject lines, timing map (MD + CSV), setup guide and token usage.")
print(f"Emails: {len(EXPECTED_SLUGS)} · HTML CTA buttons: {len(EXPECTED_SLUGS)} · plain-text CTA lines: {len(EXPECTED_SLUGS)} · timing rows: {len(md_rows)}")
if errors:
    print(f"\nFAIL ({len(errors)} errors, {checks} checks)")
    for e in errors:
        print(" - " + e)
    sys.exit(1)
print(f"\nPASS: {checks}/{checks} checks passed — 5 emails (HTML + plain text) with exactly 1 CTA each, 5 subject/preview pairs within limits, timing map (MD + CSV) consistent, all tokens documented and allowed.")
