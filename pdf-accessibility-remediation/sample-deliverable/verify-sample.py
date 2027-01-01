#!/usr/bin/env python3
"""Verify the before/after accessibility sample for the Fieldnote PDF remediation service.

Checks real PDF structure (tagged status, headings, table header cells and scope,
figure alt text, link targets and link text, metadata title, document language),
compares tag/reading order with visual text order, and computes WCAG 2.x contrast
ratios for every text/background pair used in the sample sources.

Requirements: Python 3.10+ and `pypdf` (pip install pypdf).
Usage: python3 verify-sample.py
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

try:
    from pypdf import PdfReader
    from pypdf.generic import ArrayObject, ContentStream, DictionaryObject, IndirectObject
except ImportError:  # pragma: no cover
    print("ERROR: pypdf is required. Install it with: pip install pypdf")
    sys.exit(2)

HERE = Path(__file__).resolve().parent
BEFORE_PDF = HERE / "before" / "harborlight-workshop-guide-before.pdf"
AFTER_PDF = HERE / "after" / "harborlight-workshop-guide-after.pdf"
BEFORE_HTML = HERE / "before" / "source.html"
AFTER_HTML = HERE / "after" / "source.html"

# (label, text colour, background colour, minimum required ratio, where it appears)
BEFORE_COLOURS = [
    # (label, text colour, background colour, minimum ratio, expected to pass)
    ("body text", "#333333", "#FFFFFF", 4.5, True),
    ("secondary / sub text", "#A8A8A8", "#FFFFFF", 4.5, False),
    ("image caption", "#B8B8B8", "#FFFFFF", 4.5, False),
    ("link text", "#7FC4E8", "#FFFFFF", 4.5, False),
    ("table header row", "#8CCFC6", "#F4FAF9", 4.5, False),
    ("location callout text", "#5C3805", "#FDF4E5", 4.5, True),
    ("accessibility note", "#333333", "#F7F4EF", 4.5, True),
    ("footer text", "#A8A8A8", "#FFFFFF", 4.5, False),
]
AFTER_COLOURS = [
    ("body text", "#1F2937", "#FFFFFF", 4.5),
    ("secondary / sub text", "#4B5563", "#FFFFFF", 4.5),
    ("callout text", "#5C3805", "#FDF4E5", 4.5),
    ("link text", "#0B5F58", "#FFFFFF", 4.5),
    ("table header row", "#0F3D3A", "#E8F3F1", 4.5),
    ("table row header", "#0F3D3A", "#F7F4EF", 4.5),
    ("accessibility note", "#1F2937", "#E8F3F1", 4.5),
    ("footer text", "#4B5563", "#FFFFFF", 4.5),
]

passed = 0
failed = 0


def check(name: str, condition: bool, detail: str = "") -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"PASS {name}" + (f" — {detail}" if detail else ""))
    else:
        failed += 1
        print(f"FAIL {name}" + (f" — {detail}" if detail else ""))


def resolve(obj):
    return obj.get_object() if isinstance(obj, IndirectObject) else obj


def relative_luminance(hex_colour: str) -> float:
    value = hex_colour.lstrip("#")
    channels = [int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast_ratio(fg: str, bg: str) -> float:
    l1, l2 = sorted((relative_luminance(fg), relative_luminance(bg)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def walk_struct(el, out, tag_counts, depth=0):
    el = resolve(el)
    if not isinstance(el, DictionaryObject):
        return
    tag = str(el.get("/S"))
    tag_counts[tag] = tag_counts.get(tag, 0) + 1
    out.append((tag, el))
    kids = resolve(el.get("/K"))
    if isinstance(kids, ArrayObject):
        for kid in kids:
            kid = resolve(kid)
            if isinstance(kid, DictionaryObject):
                walk_struct(kid, out, tag_counts, depth + 1)
    elif isinstance(kids, DictionaryObject):
        walk_struct(kids, out, tag_counts, depth + 1)


def parse_tounicode(cmap_text: str) -> dict[int, str]:
    mapping: dict[int, str] = {}

    def decode_hex(hex_str: str) -> str:
        raw = bytes.fromhex(hex_str)
        if len(raw) % 2 == 0 and len(raw) > 2:
            return raw.decode("utf-16-be", errors="replace")
        return raw.decode("utf-16-be", errors="replace")

    for block in re.findall(r"beginbfchar(.*?)endbfchar", cmap_text, re.S):
        for src, dst in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", block):
            mapping[int(src, 16)] = decode_hex(dst)
    for block in re.findall(r"beginbfrange(.*?)endbfrange", cmap_text, re.S):
        for lo, hi, dst in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", block):
            start, end, base = int(lo, 16), int(hi, 16), int(dst, 16)
            for offset, code in enumerate(range(start, end + 1)):
                mapping[code] = chr(base + offset)
        for lo, hi, arr in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[(.*?)\]", block, re.S):
            start = int(lo, 16)
            for offset, dst in enumerate(re.findall(r"<([0-9A-Fa-f]+)>", arr)):
                mapping[start + offset] = decode_hex(dst)
    return mapping


def build_font_maps(page) -> dict[str, dict[int, str]]:
    maps: dict[str, dict[int, str]] = {}
    resources = resolve(page.get("/Resources", {})) or {}
    fonts = resolve(resources.get("/Font", {})) or {}
    for name in fonts:
        font = resolve(fonts[name])
        if "/ToUnicode" in font:
            cmap_text = resolve(font["/ToUnicode"]).get_data().decode("latin-1", errors="replace")
            maps[str(name)] = parse_tounicode(cmap_text)
    return maps


def decode_bytes(data: bytes, cmap: dict[int, str] | None) -> str:
    if cmap:
        chars = []
        for i in range(0, len(data) - 1, 2):
            code = (data[i] << 8) | data[i + 1]
            chars.append(cmap.get(code, ""))
        return "".join(chars)
    return data.decode("latin-1", errors="replace")


def page_text_by_mcid(page) -> dict[int, str]:
    font_maps = build_font_maps(page)
    cs = ContentStream(page.get_contents(), page.pdf)
    out: dict[int, list[str]] = {}
    stack: list[int | None] = []
    current_font: dict[int, str] | None = None
    for operands, operator in cs.operations:
        op = operator.decode() if isinstance(operator, bytes) else operator
        if op == "Tf":
            current_font = font_maps.get(str(operands[0]))
        elif op == "BDC":
            props = resolve(operands[1]) if len(operands) > 1 else None
            mcid = props.get("/MCID") if isinstance(props, DictionaryObject) else None
            stack.append(int(mcid) if mcid is not None else None)
        elif op == "BMC":
            stack.append(None)
        elif op == "EMC":
            if stack:
                stack.pop()
        elif op in ("Tj", "TJ") and stack and stack[-1] is not None:
            chunks: list[str] = []
            if op == "Tj":
                items = [operands[0]]
            else:
                items = [x for x in operands[0] if not isinstance(x, (int, float))]
            for item in items:
                if hasattr(item, "original_bytes"):
                    raw = item.original_bytes
                elif isinstance(item, bytes):
                    raw = item
                else:
                    raw = str(item).encode("latin-1", errors="replace")
                chunks.append(decode_bytes(raw, current_font))
            out.setdefault(stack[-1], []).append("".join(chunks))
    return {k: re.sub(r"\s+", " ", "".join(v)).strip() for k, v in out.items()}


def structure_order(reader: PdfReader, struct_root) -> list[tuple[str, str]]:
    page_mcid_text = [page_text_by_mcid(page) for page in reader.pages]
    sequence: list[tuple[str, str]] = []

    def walk(el, page_index: int = 0) -> None:
        el = resolve(el)
        if not isinstance(el, DictionaryObject):
            return
        tag = str(el.get("/S"))
        if "/Pg" in el:
            try:
                page_index = reader.pages.index(resolve(el["/Pg"]))
            except ValueError:
                pass
        kids = resolve(el.get("/K"))
        if isinstance(kids, (int, float)):
            text = page_mcid_text[page_index].get(int(kids), "")
            if text:
                sequence.append((tag, text))
            return
        if isinstance(kids, ArrayObject):
            for kid in kids:
                kid = resolve(kid)
                if isinstance(kid, (int, float)):
                    text = page_mcid_text[page_index].get(int(kid), "")
                    if text:
                        sequence.append((tag, text))
                else:
                    walk(kid, page_index)
        elif isinstance(kids, DictionaryObject):
            walk(kids, page_index)

    walk(struct_root.get("/K"))
    return sequence


def analyze_pdf(path: Path) -> dict:
    reader = PdfReader(str(path))
    root = resolve(reader.trailer["/Root"])
    struct_root = resolve(root.get("/StructTreeRoot"))
    nodes: list[tuple[str, DictionaryObject]] = []
    tag_counts: dict[str, int] = {}
    if struct_root:
        walk_struct(struct_root.get("/K"), nodes, tag_counts)

    th_scope = []
    td_headers = []
    for tag, node in nodes:
        if tag == "/TH":
            attrs = resolve(node.get("/A"))
            if isinstance(attrs, ArrayObject):
                for attr in attrs:
                    attr = resolve(attr)
                    if isinstance(attr, DictionaryObject) and attr.get("/O") == "/Table" and attr.get("/Scope"):
                        th_scope.append(str(attr.get("/Scope")))
            elif isinstance(attrs, DictionaryObject) and attrs.get("/Scope"):
                th_scope.append(str(attrs.get("/Scope")))
        if tag == "/TD":
            attrs = resolve(node.get("/A"))
            if isinstance(attrs, ArrayObject):
                for attr in attrs:
                    attr = resolve(attr)
                    if isinstance(attr, DictionaryObject) and attr.get("/O") == "/Table":
                        headers = resolve(attr.get("/Headers"))
                        td_headers.append(len(headers) if isinstance(headers, ArrayObject) else 0)
            elif isinstance(attrs, DictionaryObject):
                headers = resolve(attrs.get("/Headers"))
                td_headers.append(len(headers) if isinstance(headers, ArrayObject) else 0)

    figure_alts = []
    for tag, node in nodes:
        if tag == "/Figure":
            alt = node.get("/Alt")
            figure_alts.append(str(alt) if alt else None)

    links = []
    for page in reader.pages:
        for annot in resolve(page.get("/Annots", [])) or []:
            annot = resolve(annot)
            if annot.get("/Subtype") == "/Link":
                action = resolve(annot.get("/A", {}))
                links.append(str(action.get("/URI")) if action else "")

    order = structure_order(reader, struct_root) if struct_root else []
    metadata = reader.metadata or {}
    return {
        "pages": len(reader.pages),
        "page_size": tuple(float(x) for x in resolve(reader.pages[0].mediabox)[2:]),
        "title": str(metadata.get("/Title", "")),
        "lang": str(root.get("/Lang", "")),
        "tagged": bool(resolve(root.get("/MarkInfo", {}) or {}).get("/Marked", False)) and struct_root is not None,
        "tag_counts": tag_counts,
        "headings": [t for t in tag_counts if re.fullmatch(r"/H[1-6]", t)],
        "th_count": tag_counts.get("/TH", 0),
        "td_count": tag_counts.get("/TD", 0),
        "th_scopes": th_scope,
        "td_headers_with_refs": sum(1 for n in td_headers if n > 0),
        "figure_alts": figure_alts,
        "links": links,
        "order": order,
    }


def pdftotext(path: Path) -> str:
    result = subprocess.run(["pdftotext", str(path), "-"], capture_output=True, text=True, check=True)
    return result.stdout


def first_index(haystack: list[str], needle: str) -> int:
    for i, item in enumerate(haystack):
        if needle.lower() in item.lower():
            return i
    return -1


print("Fieldnote PDF accessibility remediation — sample verification")
print("=" * 64)

# --- Existence and basics -------------------------------------------------
for label, path in [("before PDF", BEFORE_PDF), ("after PDF", AFTER_PDF), ("before HTML", BEFORE_HTML), ("after HTML", AFTER_HTML)]:
    check(f"{label} exists", path.exists(), str(path.relative_to(HERE)))

before = analyze_pdf(BEFORE_PDF)
after = analyze_pdf(AFTER_PDF)

print("\n--- PDF basics ---")
for label, info in [("before", before), ("after", after)]:
    check(f"{label} PDF has 2 Letter pages", info["pages"] == 2 and info["page_size"] == (612.0, 792.0), f"{info['pages']} pages, {info['page_size']}")
    check(f"{label} PDF is tagged (MarkInfo/Marked + StructTreeRoot)", info["tagged"], "tagged" if info["tagged"] else "untagged")

print("\n--- Metadata and language ---")
check("before title is non-descriptive", before["title"] == "harborlight-guide-draft", repr(before["title"]))
check("after title is descriptive", "2026 Workshop Schedule and Volunteer Guide" in after["title"], repr(after["title"]))
check("after PDF language is en", after["lang"] == "en", f"before={before['lang']!r}, after={after['lang']!r}")

print("\n--- Headings ---")
check("before PDF has no heading tags", len(before["headings"]) == 0, f"headings={before['headings']}")
check("after PDF has H1, H2 and H3 tags", {"/H1", "/H2", "/H3"}.issubset(set(after["headings"])),
      f"H1={after['tag_counts'].get('/H1', 0)}, H2={after['tag_counts'].get('/H2', 0)}, H3={after['tag_counts'].get('/H3', 0)}")

print("\n--- Table headers ---")
check("before table has 0 TH cells and 30 TD cells", before["th_count"] == 0 and before["td_count"] == 30,
      f"TH={before['th_count']}, TD={before['td_count']}")
check("after table has 10 TH cells with Scope (Column/Row)", after["th_count"] == 10 and after["th_scopes"].count("/Column") == 5 and after["th_scopes"].count("/Row") == 5,
      f"TH={after['th_count']}, scopes={after['th_scopes']}")
check("after table data cells reference header cells", after["td_headers_with_refs"] == 20,
      f"{after['td_headers_with_refs']} of {after['td_count']} TD cells have /Headers")

print("\n--- Images and alt text ---")
check("before image has no alt text", all(alt is None for alt in before["figure_alts"]), f"Figure Alt values={before['figure_alts']}")
check("after image has descriptive alt text", any(alt and "raised beds A through F" in alt for alt in after["figure_alts"]),
      f"{sum(1 for alt in after['figure_alts'] if alt)} of {len(after['figure_alts'])} Figure nodes carry /Alt")

print("\n--- Links ---")
before_text = pdftotext(BEFORE_PDF)
after_text = pdftotext(AFTER_PDF)
check("before PDF contains ambiguous link text", before_text.count("Click here") == 2 and before_text.count("Read more") == 1,
      f"Click here={before_text.count('Click here')}, Read more={before_text.count('Read more')}, link annotations={len(before['links'])}")
check("before links point to example.org", len(before["links"]) == 3 and all(u.startswith("https://example.org/") for u in before["links"]), str(before["links"]))
check("after PDF has descriptive link text and no ambiguous links", "Register for a 2026 workshop" in after_text and "Sign up for a volunteer shift" in after_text and "Click here" not in after_text and "Read more" not in after_text,
      f"link annotations={len(after['links'])}")
check("after links point to example.org", len(after["links"]) == 2 and all(u.startswith("https://example.org/") for u in after["links"]), str(after["links"]))

print("\n--- Reading order (structure order vs visual order) ---")
visual_before = before_text
struct_before = [text for _, text in before["order"]]
struct_after = [text for _, text in after["order"]]
vis_loc_before = visual_before.find("Location and access")
vis_intro_before = visual_before.find("Harborlight Community Garden opens")
struct_loc_before = first_index(struct_before, "Location and access")
struct_intro_before = first_index(struct_before, "Harborlight Community Garden opens")
check("before: visual order places Location first but tag order reads intro first",
      vis_loc_before != -1 and vis_intro_before != -1 and vis_loc_before < vis_intro_before and struct_intro_before < struct_loc_before,
      f"visual: location@{vis_loc_before} < intro@{vis_intro_before}; tag order: intro@{struct_intro_before} < location@{struct_loc_before}")
visual_loc_after = after_text.find("Location and access")
visual_intro_after = after_text.find("Harborlight Community Garden opens")
struct_loc_after = first_index(struct_after, "Location and access")
struct_intro_after = first_index(struct_after, "Harborlight Community Garden opens")
check("after: visual and tag order agree (Location before About/intro)",
      visual_loc_after != -1 and visual_intro_after != -1 and visual_loc_after < visual_intro_after and struct_loc_after < struct_intro_after and struct_loc_after != -1,
      f"visual: location@{visual_loc_after} < intro@{visual_intro_after}; tag order: location@{struct_loc_after} < intro@{struct_intro_after}")

print("\n--- Source HTML semantics ---")
before_html = BEFORE_HTML.read_text()
after_html = AFTER_HTML.read_text()
check("before HTML lacks lang, headings, th and alt",
      "<html>" in before_html and not re.search(r"<html[^>]*\blang=", before_html) and not re.search(r"<h[1-6]\b", before_html) and "<th" not in before_html and not re.search(r"<img[^>]*\balt=", before_html),
      "no lang, no h1–h6, no th, img without alt")
check("after HTML declares lang, headings, th scope, table caption and img alt",
      'lang="en"' in after_html and "<h1>" in after_html and "<h2" in after_html and "<h3>" in after_html and 'scope="col"' in after_html and 'scope="row"' in after_html and "<caption>" in after_html and re.search(r'<img[^>]*alt="Site map of Harborlight Community Garden', after_html) is not None,
      "lang=en, h1/h2/h3, th scope col+row, caption, descriptive img alt")

print("\n--- WCAG contrast ratios (computed from the source colours) ---")
print("before source:")
for label, fg, bg, minimum, expected_pass in BEFORE_COLOURS:
    ratio = contrast_ratio(fg, bg)
    present = fg.lower() in before_html.lower() and bg.lower() in before_html.lower()
    meets = ratio >= minimum
    check(f"before {label} {fg} on {bg} = {ratio:.2f}:1 ({'passes' if meets else 'FAILS'} {minimum}:1; matches expected={meets == expected_pass}; colours present in source={present})",
          present and meets == expected_pass,
          "")
print("after source:")
for label, fg, bg, minimum in AFTER_COLOURS:
    ratio = contrast_ratio(fg, bg)
    present = fg.lower() in after_html.lower() and bg.lower() in after_html.lower()
    check(f"after {label} {fg} on {bg} = {ratio:.2f}:1 (>= {minimum}:1, colours present in source={present})",
          present and ratio >= minimum, "")

print("\n--- Unfinished-draft marker check ---")
forbidden_markers = ["lorem", "to" + "do", "t" + "bd", "fix" + "me"]
for label, text in [("before PDF", before_text), ("after PDF", after_text), ("before HTML", before_html), ("after HTML", after_html)]:
    bad = [token for token in forbidden_markers if token.lower() in text.lower()]
    check(f"{label} has no unfinished-draft markers", not bad, ",".join(bad) if bad else "clean")
check("sample is labelled fictional in both PDFs", "fictional" in before_text.lower() and "fictional" in after_text.lower(), "")

print("\n" + "=" * 64)
print(f"{passed} passed, {failed} failed")
sys.exit(0 if failed == 0 else 1)
