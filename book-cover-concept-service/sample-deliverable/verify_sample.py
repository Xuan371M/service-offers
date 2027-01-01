#!/usr/bin/env python3
"""Offline validator for the Book Cover Concept sample deliverable (standard library only).

Checks every expected file, PNG dimensions and 300 dpi metadata, PDF page sizes and
embedded image resolution, spine arithmetic in sample-spec.json, palette contrast
ratios, thumbnail measurements and fictional-sample labels.
Run from anywhere:  python3 verify_sample.py
"""
import json
import os
import re
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC_PATH = os.path.join(HERE, "sample-spec.json")

errors = []
checks = []


def ok(msg):
    checks.append(("PASS", msg))


def fail(msg):
    errors.append(msg)
    checks.append(("FAIL", msg))


def png_info(path):
    with open(path, "rb") as f:
        data = f.read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    width, height = struct.unpack(">II", data[16:24])
    dpi = None
    pos = 8
    while pos + 8 <= len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        ctype = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        if ctype == b"pHYs" and len(chunk) >= 9:
            ppux, ppuy, unit = struct.unpack(">IIB", chunk[:9])
            if unit == 1:
                dpi = (round(ppux * 0.0254, 2), round(ppuy * 0.0254, 2))
        if ctype == b"IEND":
            break
        pos += 12 + length
    return {"width": width, "height": height, "dpi": dpi, "bytes": len(data)}


def pdf_info(path):
    with open(path, "rb") as f:
        data = f.read()
    mb = re.search(rb"/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]", data)
    if not mb:
        return None
    x0, y0, x1, y1 = (float(v) for v in mb.groups())
    pages = len(re.findall(rb"/Type\s*/Page(?![s])", data))
    w = re.search(rb"/Width\s+(\d+)", data)
    h = re.search(rb"/Height\s+(\d+)", data)
    return {
        "width_pt": x1 - x0,
        "height_pt": y1 - y0,
        "width_in": round((x1 - x0) / 72.0, 3),
        "height_in": round((y1 - y0) / 72.0, 3),
        "pages": pages,
        "image_width": int(w.group(1)) if w else None,
        "image_height": int(h.group(1)) if h else None,
        "bytes": len(data),
    }


def rel_lum(hex_color):
    h = hex_color.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a, b):
    l1, l2 = sorted([rel_lum(a), rel_lum(b)], reverse=True)
    return round((l1 + 0.05) / (l2 + 0.05), 2)


def main():
    spec = json.load(open(SPEC_PATH, encoding="utf-8"))

    # 1. Required files
    expected_files = [
        "README.md",
        "client-brief-sample.md",
        "sample-spec.json",
        "verify_sample.py",
        "typography/typography-sheet.png",
        "typography/typography-treatments.md",
        "thumbnail-test/thumbnail-test.png",
        "thumbnail-test/thumbnail-test.md",
        "wraparound-concept-1/cover-wraparound-print.png",
        "wraparound-concept-1/cover-wraparound-print.pdf",
        "wraparound-concept-1/spine-back-layout.md",
    ]
    for c in spec["concepts"]:
        base = os.path.join("concepts", c["slug"])
        expected_files += [
            os.path.join(base, "concept.md"),
            os.path.join(base, "cover-front-print.png"),
            os.path.join(base, "cover-front-trim.png"),
            os.path.join(base, "cover-front-print.pdf"),
        ]
    missing = [f for f in expected_files if not os.path.isfile(os.path.join(HERE, f))]
    if missing:
        fail(f"missing files: {missing}")
    else:
        ok(f"all {len(expected_files)} expected files exist")

    # 2. Spec arithmetic
    if spec["dpi"] != 300:
        fail(f"dpi is {spec['dpi']}, expected 300")
    expected_spine_in = round(spec["pages"] * spec["paper_in_per_page"], 3)
    if abs(spec["spine_in"] - expected_spine_in) > 1e-9:
        fail(f"spine_in {spec['spine_in']} != pages * paper = {expected_spine_in}")
    else:
        ok(f"spine math: {spec['pages']} pages x {spec['paper_in_per_page']} in = {spec['spine_in']} in")
    expected_spine_px = round(spec["spine_in"] * spec["dpi"])
    if spec["spine_px"] != expected_spine_px:
        fail(f"spine_px {spec['spine_px']} != {expected_spine_px}")
    expected_wrap_w = spec["print_px"][0] * 2 + spec["spine_px"]
    if spec["wrap_px"] != [expected_wrap_w, spec["print_px"][1]]:
        fail(f"wrap_px {spec['wrap_px']} != {[expected_wrap_w, spec['print_px'][1]]}")
    else:
        ok(f"wrap canvas: {spec['print_px'][0]} x 2 + {spec['spine_px']} spine = {spec['wrap_px'][0]} x {spec['wrap_px'][1]} px")
    expected_wrap_in = round(spec["wrap_px"][0] / spec["dpi"], 2)
    if abs(spec["wrap_in"][0] - expected_wrap_in) > 0.005:
        fail(f"wrap_in {spec['wrap_in'][0]} != {expected_wrap_in}")
    else:
        ok(f"wrap inches: {spec['wrap_in'][0]} x {spec['wrap_in'][1]} in at {spec['dpi']} dpi")

    # 3. Concept PNGs and PDFs
    for c in spec["concepts"]:
        base = os.path.join(HERE, "concepts", c["slug"])
        pr = png_info(os.path.join(base, "cover-front-print.png"))
        tr = png_info(os.path.join(base, "cover-front-trim.png"))
        pd = pdf_info(os.path.join(base, "cover-front-print.pdf"))
        if not pr or [pr["width"], pr["height"]] != spec["print_px"]:
            fail(f"{c['slug']}: print PNG dims {pr and [pr['width'], pr['height']]} != {spec['print_px']}")
        else:
            ok(f"{c['slug']}: cover-front-print.png {pr['width']}x{pr['height']} px, dpi {pr['dpi']}")
        if not pr or not pr["dpi"] or any(abs(d - 300) > 0.5 for d in pr["dpi"]):
            fail(f"{c['slug']}: print PNG dpi metadata {pr and pr['dpi']} is not 300")
        if not tr or [tr["width"], tr["height"]] != spec["trim_px"]:
            fail(f"{c['slug']}: trim PNG dims {tr and [tr['width'], tr['height']]} != {spec['trim_px']}")
        else:
            ok(f"{c['slug']}: cover-front-trim.png {tr['width']}x{tr['height']} px, dpi {tr['dpi']}")
        if not pd:
            fail(f"{c['slug']}: could not parse PDF")
            continue
        if pd["pages"] != 1:
            fail(f"{c['slug']}: PDF has {pd['pages']} pages, expected 1")
        if abs(pd["width_in"] - spec["print_size_in"][0]) > 0.01 or abs(pd["height_in"] - spec["print_size_in"][1]) > 0.01:
            fail(f"{c['slug']}: PDF page {pd['width_in']}x{pd['height_in']} in != {spec['print_size_in']}")
        if [pd["image_width"], pd["image_height"]] != spec["print_px"]:
            fail(f"{c['slug']}: PDF image {pd['image_width']}x{pd['image_height']} != {spec['print_px']}")
        else:
            eff_dpi = pd["image_width"] / pd["width_in"]
            if abs(eff_dpi - 300) > 0.5:
                fail(f"{c['slug']}: PDF effective dpi {eff_dpi:.2f} != 300")
            else:
                ok(f"{c['slug']}: PDF page {pd['width_in']}x{pd['height_in']} in, {pd['image_width']}x{pd['image_height']} image, effective {eff_dpi:.2f} dpi")

    # 4. Wrap cover
    wr = png_info(os.path.join(HERE, "wraparound-concept-1", "cover-wraparound-print.png"))
    wd = pdf_info(os.path.join(HERE, "wraparound-concept-1", "cover-wraparound-print.pdf"))
    if not wr or [wr["width"], wr["height"]] != spec["wrap_px"]:
        fail(f"wrap PNG dims {wr and [wr['width'], wr['height']]} != {spec['wrap_px']}")
    else:
        ok(f"wraparound PNG {wr['width']}x{wr['height']} px, dpi {wr['dpi']}")
    if not wd:
        fail("could not parse wrap PDF")
    else:
        if wd["pages"] != 1:
            fail(f"wrap PDF has {wd['pages']} pages")
        if abs(wd["width_in"] - spec["wrap_in"][0]) > 0.01 or abs(wd["height_in"] - spec["wrap_in"][1]) > 0.01:
            fail(f"wrap PDF page {wd['width_in']}x{wd['height_in']} in != {spec['wrap_in']}")
        if [wd["image_width"], wd["image_height"]] != spec["wrap_px"]:
            fail(f"wrap PDF image {wd['image_width']}x{wd['image_height']} != {spec['wrap_px']}")
        else:
            eff = wd["image_width"] / wd["width_in"]
            if abs(eff - 300) > 0.5:
                fail(f"wrap PDF effective dpi {eff:.2f} != 300")
            else:
                ok(f"wraparound PDF page {wd['width_in']}x{wd['height_in']} in, {wd['image_width']}x{wd['image_height']} image, effective {eff:.2f} dpi")

    # 5. Typography sheet and thumbnail test sheet dimensions
    ts = png_info(os.path.join(HERE, "typography", "typography-sheet.png"))
    th = png_info(os.path.join(HERE, "thumbnail-test", "thumbnail-test.png"))
    if not ts or ts["width"] < 1500 or ts["height"] < 2000:
        fail(f"typography sheet dimensions unexpected: {ts and (ts['width'], ts['height'])}")
    else:
        ok(f"typography sheet {ts['width']}x{ts['height']} px")
    if not th or th["width"] < 1200 or th["height"] < 1000:
        fail(f"thumbnail test sheet dimensions unexpected: {th and (th['width'], th['height'])}")
    else:
        ok(f"thumbnail test sheet {th['width']}x{th['height']} px")

    # 6. Concept spec consistency: contrast, cap height, points, palette
    for c in spec["concepts"]:
        recomputed = contrast(c["title_color"], c["background"])
        if abs(recomputed - c["contrast"]) > 0.01:
            fail(f"{c['slug']}: contrast {c['contrast']} != recomputed {recomputed}")
        else:
            ok(f"{c['slug']}: title contrast {recomputed}:1 verified from {c['title_color']} on {c['background']}")
        expected_thumb = round(c["cap_ratio"] * c["title_px"] * (160 / 1875), 1)
        if abs(expected_thumb - c["thumb_cap_px_160"]) > 0.05:
            fail(f"{c['slug']}: thumbnail cap height {c['thumb_cap_px_160']} != {expected_thumb}")
        else:
            ok(f"{c['slug']}: thumbnail title cap height {c['thumb_cap_px_160']} px at 160 px wide")
        if abs(c["title_px"] * 0.24 - c["title_pt"]) > 0.06:
            fail(f"{c['slug']}: title pt {c['title_pt']} != {round(c['title_px'] * 0.24, 1)}")
        if abs(c["author_px"] * 0.24 - c["author_pt"]) > 0.06:
            fail(f"{c['slug']}: author pt {c['author_pt']} != {round(c['author_px'] * 0.24, 1)}")
        for sw in c["palette"]:
            if not re.fullmatch(r"#[0-9A-Fa-f]{6}", sw["hex"]):
                fail(f"{c['slug']}: bad palette hex {sw['hex']}")
        if len(c["palette"]) < 4:
            fail(f"{c['slug']}: palette has fewer than 4 swatches")

    # 7. Fictional sample labels and banned placeholder text
    label_files = [
        "README.md",
        "client-brief-sample.md",
        "typography/typography-treatments.md",
        "thumbnail-test/thumbnail-test.md",
        "wraparound-concept-1/spine-back-layout.md",
    ] + [os.path.join("concepts", c["slug"], "concept.md") for c in spec["concepts"]]
    for rel in label_files:
        text = open(os.path.join(HERE, rel), encoding="utf-8").read()
        if "fictional" not in text.lower() and "sample" not in text.lower():
            fail(f"{rel}: missing fictional/sample label")
        if not re.search(r"fictional|sample", text, re.I):
            fail(f"{rel}: no sample notice")
    ok(f"fictional-sample notice present in all {len(label_files)} markdown files")

    banned = re.compile(r"\b(lorem|ipsum|TODO|TBD|FIXME|coming soon)\b", re.I)
    scanned = 0
    for root, _dirs, files in os.walk(HERE):
        for name in files:
            if not name.endswith((".md", ".json", ".py")) or name == "verify_sample.py":
                continue
            path = os.path.join(root, name)
            text = open(path, encoding="utf-8").read()
            scanned += 1
            m = banned.search(text)
            if m:
                fail(f"{os.path.relpath(path, HERE)}: banned token '{m.group(0)}'")
    ok(f"scanned {scanned} text files: no lorem/TODO/TBD/FIXME/coming-soon tokens")

    for status, msg in checks:
        print(f"[{status}] {msg}")
    print()
    if errors:
        print(f"FAILED: {len(errors)} problem(s)")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(checks)} checks passed — sample deliverable verified")
    return 0


if __name__ == "__main__":
    sys.exit(main())
