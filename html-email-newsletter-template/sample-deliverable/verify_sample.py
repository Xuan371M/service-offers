#!/usr/bin/env python3
"""Offline validator for the Tidewater Roasters HTML email template sample.

Standard library only. Run from this folder: python3 verify_sample.py
Exits 0 when every check passes, 1 otherwise.
"""
from html.parser import HTMLParser
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ALLOWED_TOKENS = {
    "{{FIRST_NAME}}",
    "{{SHOP_URL}}",
    "{{EVENT_URL}}",
    "{{WEB_VERSION_URL}}",
    "{{PREFERENCES_URL}}",
    "{{UNSUBSCRIBE_URL}}",
    "{{SENDER_ADDRESS}}",
}
REQUIRED_FILES = [
    "README.md",
    "newsletter-template.html",
    "newsletter-template.txt",
    "announcement-template.html",
    "announcement-template.txt",
    "editing-guide.md",
    "email-client-test-checklist.md",
    "verify_sample.py",
]
TEMPLATES = {
    "newsletter-template.html": {
        "txt": "newsletter-template.txt",
        "tokens": {"{{FIRST_NAME}}", "{{SHOP_URL}}", "{{EVENT_URL}}", "{{WEB_VERSION_URL}}", "{{PREFERENCES_URL}}", "{{UNSUBSCRIBE_URL}}", "{{SENDER_ADDRESS}}"},
        "min_blocks": 7,
        "min_style_attrs": 40,
        "stack_column_min": 2,
    },
    "announcement-template.html": {
        "txt": "announcement-template.txt",
        "tokens": {"{{FIRST_NAME}}", "{{SHOP_URL}}", "{{WEB_VERSION_URL}}", "{{PREFERENCES_URL}}", "{{UNSUBSCRIBE_URL}}", "{{SENDER_ADDRESS}}"},
        "min_blocks": 6,
        "min_style_attrs": 30,
        "stack_column_min": 4,
    },
}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
FORBIDDEN_WORDING = re.compile(r"\b(lorem|ipsum|TODO|TBD|FIXME|act now|last chance|limited time offer|hurry|buy now before)\b", re.I)


class Validator(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.style_attrs = 0
        self.tables = 0
        self.presentation_tables = 0
        self.cta_buttons = 0
        self.comments = []
        self.classes = []

    def handle_starttag(self, tag, attrs):
        names = [a[0] for a in attrs]
        if len(names) != len(set(names)):
            dup = sorted({n for n in names if names.count(n) > 1})
            self.errors.append(f"duplicate attribute(s) {dup} on <{tag}> at {self.getpos()}")
        ad = dict(attrs)
        if "style" in ad:
            self.style_attrs += 1
        if "class" in ad:
            self.classes.extend(ad["class"].split())
        if ad.get("data-cta") == "true":
            self.cta_buttons += 1
        if tag == "table":
            self.tables += 1
            if ad.get("role") == "presentation":
                self.presentation_tables += 1
        if tag not in VOID:
            self.stack.append((tag, self.getpos()))

    def handle_startendtag(self, tag, attrs):
        names = [a[0] for a in attrs]
        if len(names) != len(set(names)):
            self.errors.append(f"duplicate attribute on self-closing <{tag}> at {self.getpos()}")
        ad = dict(attrs)
        if "style" in ad:
            self.style_attrs += 1
        if ad.get("data-cta") == "true":
            self.cta_buttons += 1

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"stray </{tag}> at {self.getpos()}")
            return
        if self.stack[-1][0] == tag:
            self.stack.pop()
            return
        self.errors.append(f"mismatched </{tag}> at {self.getpos()}; open <{self.stack[-1][0]}> from {self.stack[-1][1]}")
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_comment(self, data):
        self.comments.append(data)


passed = 0
failed = []


def check(condition, label):
    global passed
    if condition:
        passed += 1
    else:
        failed.append(label)


# 1. Required files
for name in REQUIRED_FILES:
    path = os.path.join(HERE, name)
    check(os.path.isfile(path) and os.path.getsize(path) > 0, f"required file present and non-empty: {name}")

# 2. HTML templates
for html_name, spec in TEMPLATES.items():
    path = os.path.join(HERE, html_name)
    html = open(path, encoding="utf-8").read()
    low = html.lower()

    check(html.lstrip().lower().startswith("<!doctype html>"), f"{html_name}: starts with <!DOCTYPE html>")
    check('<html lang="en"' in html, f"{html_name}: html lang attribute")
    check('<meta charset="utf-8">' in low, f"{html_name}: meta charset")
    check('name="viewport"' in low and "width=device-width" in low, f"{html_name}: viewport meta")
    check('name="x-apple-disable-message-reformatting"' in low, f"{html_name}: Apple message reformatting meta")
    check('name="color-scheme" content="light dark"' in low, f"{html_name}: color-scheme meta light dark")
    check('name="supported-color-schemes" content="light dark"' in low, f"{html_name}: supported-color-schemes meta")
    check("officedocumentsettings" in low and "o:pixelsperinch" in low, f"{html_name}: MSO OfficeDocumentSettings conditional")
    check("<title>" in low and "</title>" in low, f"{html_name}: title present")

    # No external assets or scripts
    check("<script" not in low, f"{html_name}: no <script>")
    check("<img" not in low, f"{html_name}: no <img> (no external assets)")
    check("<link" not in low, f"{html_name}: no <link> stylesheet")
    check("<iframe" not in low, f"{html_name}: no <iframe>")
    check("<form" not in low, f"{html_name}: no <form>")
    check("<object" not in low and "<embed" not in low, f"{html_name}: no object/embed")
    check("@import" not in low, f"{html_name}: no CSS @import")
    check("url(" not in low, f"{html_name}: no CSS url() references")
    check("src=" not in low, f"{html_name}: no src= attributes")
    check("http://" not in low and "https://" not in low, f"{html_name}: no external http(s) URLs")
    check("javascript:" not in low, f"{html_name}: no javascript: URLs")

    # Parse structure
    v = Validator()
    v.feed(html)
    v.close()
    check(not v.errors, f"{html_name}: balanced HTML tags and no duplicate attributes ({v.errors[:3]})")
    check(not v.stack, f"{html_name}: no unclosed tags ({v.stack[:3]})")
    check(v.tables >= 4, f"{html_name}: table-based layout ({v.tables} tables)")
    check(v.tables == v.presentation_tables, f"{html_name}: every <table> has role=presentation ({v.presentation_tables}/{v.tables})")
    check(v.style_attrs >= spec["min_style_attrs"], f"{html_name}: inline CSS present ({v.style_attrs} style attributes, need {spec['min_style_attrs']})")
    check(v.cta_buttons == 1, f"{html_name}: exactly one CTA button ({v.cta_buttons})")
    check(html.count('class="btn"') == 1, f"{html_name}: exactly one bulletproof button table")
    check(re.search(r'<td[^>]*bgcolor="#0F766E"[^>]*>\s*<a data-cta="true"', html) is not None, f"{html_name}: CTA cell has bgcolor and data-cta link")
    check(re.search(r'data-cta="true"[^>]*display:inline-block[^>]*padding:', html) is not None, f"{html_name}: CTA link has inline-block and padding")

    # Responsive + dark mode hooks
    check("@media screen and (max-width: 600px)" in html, f"{html_name}: mobile media query")
    check(".email-container" in html and ".px" in html, f"{html_name}: responsive container and padding classes")
    check(".stack-column" in html and v.classes.count("stack-column") >= spec["stack_column_min"], f"{html_name}: stack-column rule and usage ({v.classes.count('stack-column')} cells)")
    check("@media (prefers-color-scheme: dark)" in html, f"{html_name}: prefers-color-scheme dark block")
    check("[data-ogsc]" in html and "[data-ogsb]" in html, f"{html_name}: Outlook.com dark-mode hooks")
    for cls in ["email-bg", "email-card", "dark-text", "dark-muted", "dark-link"]:
        check(cls in v.classes, f"{html_name}: uses class {cls} for dark-mode overrides")

    # Preheader
    check("mso-hide:all" in low and "display:none" in low and "preheader" in low, f"{html_name}: hidden preheader present")

    # Editable block comments
    block_comments = [c for c in v.comments if re.search(r"BLOCK \d+", c)]
    check(len(block_comments) >= spec["min_blocks"], f"{html_name}: editable block comments ({len(block_comments)} blocks, need {spec['min_blocks']})")
    check(all("EDIT:" in c for c in block_comments), f"{html_name}: every block comment includes EDIT guidance")
    check(any("PREHEADER" in c for c in v.comments), f"{html_name}: preheader edit comment")

    # Tokens
    tokens = set(re.findall(r"\{\{[A-Z0-9_]+\}\}", html))
    check(tokens == spec["tokens"], f"{html_name}: exact documented token set ({sorted(tokens)})")
    check(tokens <= ALLOWED_TOKENS, f"{html_name}: no undocumented tokens")
    check("{{UNSUBSCRIBE_URL}}" in html and "{{SENDER_ADDRESS}}" in html, f"{html_name}: unsubscribe and sender address tokens in footer")
    check("{{FIRST_NAME}}" in html, f"{html_name}: first-name token present")

    # Placeholder / wording scan
    check(not FORBIDDEN_WORDING.search(html), f"{html_name}: no placeholder or false-urgency wording")
    check("SAMPLE DATA" in html and "fictional" in low, f"{html_name}: sample data notice in HTML comments/footer")

    # Size
    size = os.path.getsize(path)
    check(size < 102 * 1024, f"{html_name}: under Gmail 102 KB clipping limit ({size} bytes)")

    # Plain-text twin
    txt_path = os.path.join(HERE, spec["txt"])
    txt = open(txt_path, encoding="utf-8").read()
    check(not re.search(r"<[a-zA-Z/!][^>]*>", txt), f"{spec['txt']}: no HTML tags")
    check("&nbsp;" not in txt and "&amp;" not in txt and "&zwnj;" not in txt, f"{spec['txt']}: no HTML entities")
    txt_tokens = set(re.findall(r"\{\{[A-Z0-9_]+\}\}", txt))
    check(txt_tokens == spec["tokens"], f"{spec['txt']}: same documented token set as HTML ({sorted(txt_tokens)})")
    check("Unsubscribe: {{UNSUBSCRIBE_URL}}" in txt, f"{spec['txt']}: unsubscribe line present")
    check("{{SENDER_ADDRESS}}" in txt, f"{spec['txt']}: sender address line present")
    check("View in browser" in txt or "View this email in your browser" in txt, f"{spec['txt']}: web version line present")
    check(not FORBIDDEN_WORDING.search(txt), f"{spec['txt']}: no placeholder or false-urgency wording")
    check("fictional" in txt.lower() and "sample" in txt.lower(), f"{spec['txt']}: sample data notice present")
    # Key shared content between HTML and text
    if html_name == "newsletter-template.html":
        for phrase in ["A shorter roast for a sweeter cup", "Harbor Blend", "Public cupping: Ethiopia Guji"]:
            check(phrase.lower() in low and phrase.lower() in txt.lower(), f"{html_name}/{spec['txt']}: shared content phrase present: {phrase}")
    else:
        for phrase in ["Holiday pickup window", "18 December, 17:00", "20–23 December", "Closed 25 December"]:
            check(phrase.lower() in low and phrase.lower() in txt.lower(), f"{html_name}/{spec['txt']}: shared content phrase present: {phrase}")

# 3. Documentation checks
guide = open(os.path.join(HERE, "editing-guide.md"), encoding="utf-8").read()
for tok in sorted(ALLOWED_TOKENS):
    check(tok in guide, f"editing-guide.md documents token {tok}")
for word in ["EDIT:", "preheader", "dark mode", "stack"]:
    check(word.lower() in guide.lower(), f"editing-guide.md covers {word}")
check("SAMPLE DATA" in guide, "editing-guide.md labels sample data")

checklist = open(os.path.join(HERE, "email-client-test-checklist.md"), encoding="utf-8").read()
for client in ["Gmail", "Apple Mail", "Outlook", "Yahoo Mail"]:
    check(client in checklist, f"email-client-test-checklist.md covers {client}")
check("Not performed" in checklist and "no email account" in checklist.lower(), "email-client-test-checklist.md is honest about live inbox tests not being run")
check("☐" in checklist, "email-client-test-checklist.md has checkboxes to record results")

readme = open(os.path.join(HERE, "README.md"), encoding="utf-8").read()
check("SAMPLE DATA — fictional client scenario" in readme, "README.md labels sample data")
check("verify_sample.py" in readme, "README.md documents the validator")
check("Not performed" in readme, "README.md is honest about live inbox tests")

total = passed + len(failed)
if failed:
    print(f"FAIL: {passed}/{total} checks passed")
    for item in failed:
        print(" - " + item)
    sys.exit(1)
print(
    f"PASS: {passed}/{total} checks passed — 2 table-based responsive HTML templates (7 + 6 editable blocks, 1 CTA each), "
    "inline CSS with dark-mode hooks, no external assets, plain-text twins with matching documented tokens, no placeholder or false-urgency wording."
)
