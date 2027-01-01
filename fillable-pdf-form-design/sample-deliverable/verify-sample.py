#!/usr/bin/env python3
"""Independent verification for the P0523 Fernway Studio fillable-PDF sample.

Checks the flat original, the fillable deliverable, the field map, the test
fill, the flattened output and the fictional-sample notices.
Requires: pypdf, pymupdf.

Usage:
    python3 verify-sample.py
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

import pymupdf
import pypdf

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_forms import FIELDS, SAMPLE_VALUES, VALIDATION_SCRIPTS  # noqa: E402

FLAT = HERE / "original" / "fernway-booking-form-flat.pdf"
FILLABLE = HERE / "deliverable" / "fernway-booking-form-fillable.pdf"
FIELD_MAP = HERE / "deliverable" / "field-map.csv"
INVENTORY = HERE / "field-inventory.md"
FILLED = HERE / "test" / "filled-sample.pdf"
FLATTENED = HERE / "test" / "flattened-sample.pdf"

BANNED = ("lorem ipsum", "todo", "tbd", "fixme", "{{", "}}")

passed = 0
failed = 0


def check(condition: bool, message: str) -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"  PASS  {message}")
    else:
        failed += 1
        print(f"  FAIL  {message}")


def raw_fields(pdf_path: Path) -> dict[str, dict]:
    reader = pypdf.PdfReader(str(pdf_path))
    acro = reader.trailer["/Root"]["/AcroForm"].get_object()
    out: dict[str, dict] = {}
    for ref in acro["/Fields"]:
        obj = ref.get_object()
        name = obj.get("/T")
        if name is not None:
            out[str(name)] = obj
    return out


def widget_values(pdf_path: Path) -> dict[str, list[str]]:
    doc = pymupdf.open(str(pdf_path))
    out: dict[str, list[str]] = {}
    for page in doc:
        for widget in page.widgets() or []:
            name = widget.field_name or ""
            value = widget.field_value
            if value is None:
                value = ""
            out.setdefault(name, []).append(str(value))
    doc.close()
    return out


def page_stddev(pdf_path: Path, page_index: int) -> float:
    doc = pymupdf.open(str(pdf_path))
    pix = doc[page_index].get_pixmap(dpi=80, colorspace=pymupdf.csGRAY)
    samples = pix.samples
    mean = sum(samples) / len(samples)
    variance = sum((s - mean) ** 2 for s in samples) / len(samples)
    doc.close()
    return variance ** 0.5


def annotation_tab_order(reader: pypdf.PdfReader) -> list[str]:
    order: list[str] = []
    for page in reader.pages:
        for ref in page.get("/Annots", []):
            obj = ref.get_object()
            name = obj.get("/T")
            if name is None and "/Parent" in obj:
                name = obj["/Parent"].get_object().get("/T")
            name = str(name)
            if not order or order[-1] != name:
                order.append(name)
    return order


def page_text(pdf_path: Path) -> list[str]:
    doc = pymupdf.open(str(pdf_path))
    texts = [page.get_text() for page in doc]
    doc.close()
    return texts


def main() -> int:
    print("P0523 sample verification — Fernway Studio (fictional business)")

    print("\n1. Files")
    for path in [FLAT, FILLABLE, FIELD_MAP, INVENTORY, FILLED, FLATTENED]:
        check(path.is_file() and path.stat().st_size > 0, f"exists and non-empty: {path.relative_to(HERE)}")

    print("\n2. Field map CSV")
    with open(FIELD_MAP, newline="", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    check(len(rows) == len(FIELDS) == 29, f"field-map.csv has {len(rows)} rows (expected {len(FIELDS)})")
    check([int(r["tab_order"]) for r in rows] == list(range(1, len(FIELDS) + 1)), "tab_order is sequential 1..29")
    check(len({r["field_name"] for r in rows}) == len(rows), "field names are unique")
    check(all(r["validation"].strip() for r in rows), "every field documents a validation rule")
    check(all(r["tooltip"].strip() for r in rows), "every field has a tooltip")
    check(all(r["label"].strip() and r["section"].strip() for r in rows), "every field has a label and section")
    required_rows = [r for r in rows if r["required"] == "yes"]
    check(len(required_rows) >= 5, f"at least 5 required fields documented (found {len(required_rows)})")
    check(
        all(r["max_length"] == str(f.get("maxlen", "")) for r, f in zip(rows, FIELDS)),
        "max_length column matches field definitions",
    )
    check(
        all(r["default"] == f.get("default", "") for r, f in zip(rows, FIELDS)),
        "default column matches field definitions",
    )
    check(
        all(r["options"] == " | ".join(f.get("options", [])) for r, f in zip(rows, FIELDS)),
        "options column matches field definitions",
    )

    print("\n3. Field inventory")
    inventory = INVENTORY.read_text(encoding="utf-8")
    check(all(f["name"] in inventory for f in FIELDS), "field-inventory.md lists every field name")
    check("29 fields" in inventory or "Total fields:** 29" in inventory, "field-inventory.md states the 29-field total")
    check("fictional" in inventory.lower(), "field-inventory.md labels the sample as fictional")

    print("\n4. Flat original")
    flat_reader = pypdf.PdfReader(str(FLAT))
    check(len(flat_reader.pages) == 2, f"flat PDF has 2 pages (found {len(flat_reader.pages)})")
    check(len(flat_reader.get_fields() or {}) == 0, "flat PDF has no form fields")
    flat_doc = pymupdf.open(str(FLAT))
    flat_widgets = sum(len(list(page.widgets() or [])) for page in flat_doc)
    check(flat_widgets == 0, f"flat PDF has no widgets (found {flat_widgets})")
    check(all(page_stddev(FLAT, i) > 10 for i in range(2)), "flat pages render non-blank")

    print("\n5. Fillable deliverable")
    reader = pypdf.PdfReader(str(FILLABLE))
    check(len(reader.pages) == 2, f"fillable PDF has 2 pages (found {len(reader.pages)})")
    check("/AcroForm" in reader.trailer["/Root"], "fillable PDF has an AcroForm dictionary")
    fields = raw_fields(FILLABLE)
    expected_names = [f["name"] for f in FIELDS]
    check(set(fields) == set(expected_names), f"field names match the field map exactly ({len(fields)} fields)")
    check(len(fields) == 29, f"field count is 29 (found {len(fields)})")
    check(len(required_rows) == sum(1 for f in fields.values() if int(f.get("/Ff", 0)) & 2), "required-field flags match the field map")

    type_ok = True
    ff_ok = True
    maxlen_ok = True
    options_ok = True
    defaults_ok = True
    for f in FIELDS:
        obj = fields[f["name"]]
        ft = str(obj.get("/FT"))
        ff = int(obj.get("/Ff", 0))
        if f["type"] == "checkbox":
            type_ok = type_ok and ft == "/Btn"
            if not f.get("required"):
                ff_ok = ff_ok and not (ff & 2)
        elif f["type"] == "dropdown":
            type_ok = type_ok and ft == "/Ch" and bool(ff & 131072)
            opts = [str(o) for o in obj.get("/Opt", [])]
            options_ok = options_ok and opts == f["options"]
            expected_default = f.get("default", "")
            defaults_ok = defaults_ok and str(obj.get("/V", "")) == expected_default
        else:
            type_ok = type_ok and ft == "/Tx"
            if f["widget"] == "multiline":
                ff_ok = ff_ok and bool(ff & 4096)
            maxlen_ok = maxlen_ok and int(obj.get("/MaxLen", -1)) == f["maxlen"]
        if f.get("required"):
            ff_ok = ff_ok and bool(ff & 2)
        else:
            ff_ok = ff_ok and not (ff & 2)
        if f.get("readonly"):
            ff_ok = ff_ok and bool(ff & 1)
        else:
            ff_ok = ff_ok and not (ff & 1)
    check(type_ok, "every field has the documented PDF type (/Tx, /Ch combo, /Btn)")
    check(ff_ok, "required, read-only and multiline flags match the field map")
    check(maxlen_ok, "every text field carries the documented /MaxLen")
    check(options_ok, "every dropdown carries the exact documented /Opt list")
    check(defaults_ok, "dropdown defaults match the field map (Email default; others blank)")
    check(str(fields["booking_id"].get("/V")) == "FS-2027-0148", "read-only booking_id is pre-filled with FS-2027-0148")
    blank_ok = True
    for n in expected_names:
        if n in ("booking_id", "contact_method"):
            continue
        value = str(fields[n].get("/V", ""))
        if fields[n].get("/FT") == "/Btn":
            blank_ok = blank_ok and value == "/Off"
        else:
            blank_ok = blank_ok and value == ""
    check(blank_ok, "all other fields start blank (unchecked checkboxes are /Off) in the fillable deliverable")
    check(all(fields[f["name"]].get("/TU") == f["tooltip"] for f in FIELDS), "every field carries its documented tooltip")

    print("\n6. Validation and tab order")
    for name, actions in VALIDATION_SCRIPTS.items():
        aa = fields[name].get("/AA")
        aa_ok = aa is not None and all(str(aa.get_object().get("/" + ev, "")) == script for ev, script in actions.items())
        check(aa_ok, f"{name} carries its /AA validation script(s): {', '.join(sorted(actions))}")
    email_script = str(fields["client_email"]["/AA"].get_object()["/V"])
    check("@" in email_script and "app.alert" in email_script, "email validation script checks format and alerts on error")
    phone_script = str(fields["client_phone"]["/AA"].get_object()["/V"])
    check("10" in phone_script and "15" in phone_script, "phone validation script enforces 10 to 15 digits")
    date_script = str(fields["preferred_date"]["/AA"].get_object()["/V"])
    check("MM/DD/YYYY" in date_script, "date validation script explains the MM/DD/YYYY format")
    tabs_ok = all(page.get("/Tabs") == "/A" for page in reader.pages)
    check(tabs_ok, "both pages set /Tabs /A (annotation tab order)")
    order = annotation_tab_order(reader)
    check(order == expected_names, f"annotation order matches documented tab order 1..29 (found {len(order)} annotations)")

    print("\n7. Text content and fictional-sample notices")
    texts = page_text(FILLABLE)
    all_text = "\n".join(texts)
    for heading in [
        "SECTION A — YOUR DETAILS", "SECTION B — SESSION DETAILS", "SECTION C — ABOUT THE SESSION",
        "SECTION D — ADD-ONS AND PREFERENCES", "SECTION E — SIGNATURE AND SUBMISSION",
        "SECTION F — STUDIO USE ONLY", "How to complete this form", "What happens next",
    ]:
        check(heading in all_text, f"page text contains heading: {heading}")
    check("Fernway Studio is a fictional business" in all_text, "sample notice states Fernway Studio is fictional")
    check("SAMPLE FORM" in all_text, "both pages are marked SAMPLE FORM")
    check("Fields marked * are required" in all_text, "instructions block explains required fields")
    check("Tab moves through fields in reading order" in all_text, "instructions block explains tab order")
    lowered = all_text.lower()
    check(not any(token in lowered for token in BANNED), "no lorem/TODO/TBD/FIXME/placeholder tokens in the PDF text")

    print("\n8. Test fill")
    filled_reader = pypdf.PdfReader(str(FILLED))
    check(len(filled_reader.pages) == 2, "filled sample has 2 pages")
    values = widget_values(FILLED)
    check(set(values) == set(expected_names), "filled sample has a widget for every field")
    mismatches = []
    for f in FIELDS:
        name = f["name"]
        expected = SAMPLE_VALUES[name]
        if f["type"] == "checkbox":
            expected = "Yes" if expected == "/Yes" else "Off"
        actual = values.get(name, [""])[0]
        if actual != expected:
            mismatches.append(f"{name}: expected {expected!r}, got {actual!r}")
    check(not mismatches, "every test-fill value reads back exactly as documented" + (": " + "; ".join(mismatches) if mismatches else ""))
    check(all(values[n][0] != "" for n in [f["name"] for f in FIELDS if f.get("required")]),
          "every required field is filled in the test fill")
    check(values["client_email"][0].endswith("@example.com"), "test-fill email uses the reserved .example domain")
    check(values["client_phone"][0].startswith("(555)"), "test-fill phone uses the fictional 555 range")
    filled_text = "\n".join(page_text(FILLED))
    check("Avery Sinclair" in filled_text and "FS-2027-0148" in filled_text, "filled sample renders filled values as text")
    check("camera-shy" in filled_text, "multiline session notes render wrapped inside the box")
    check(not any(token in filled_text.lower() for token in BANNED), "no banned placeholder tokens in the filled sample")

    print("\n9. Flatten check")
    flat_filled = pymupdf.open(str(FILLED))
    flat_out = pymupdf.open(str(FLATTENED))
    check(len(flat_out) == 2, "flattened sample has 2 pages")
    check(sum(len(list(page.widgets() or [])) for page in flat_out) == 0, "flattened sample has 0 widgets")
    check(all(page.first_annot is None for page in flat_out), "flattened sample has 0 annotations")
    diffs = []
    for i in range(len(flat_filled)):
        pa = flat_filled[i].get_pixmap(dpi=100)
        pb = flat_out[i].get_pixmap(dpi=100)
        diffs.append(sum(abs(x - y) for x, y in zip(pa.samples, pb.samples)) / len(pa.samples))
    check(all(d == 0 for d in diffs), f"flattened pages render pixel-identical to the filled sample (diffs {diffs})")
    check(all(page_stddev(FLATTENED, i) > 10 for i in range(2)), "flattened pages render non-blank")
    flat_filled.close()
    flat_out.close()

    print(f"\nResult: {passed} passed, {failed} failed")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
