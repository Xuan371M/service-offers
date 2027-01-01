#!/usr/bin/env python3
"""Independent verification for the P0500 Harborlight fillable-PDF sample.

Checks the flat original, the fillable deliverable, the field map, the test
fill and the flattened output. Requires: pypdf, pymupdf, numpy.

Usage:
    python3 verify-sample.py
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

import numpy as np
import pymupdf
import pypdf

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_forms import FIELDS, SAMPLE_VALUES, VALIDATION_SCRIPTS  # noqa: E402

FLAT = HERE / "original" / "harborlight-membership-intake-flat.pdf"
FILLABLE = HERE / "deliverable" / "harborlight-membership-intake-fillable.pdf"
FIELD_MAP = HERE / "deliverable" / "field-map.csv"
FILLED = HERE / "test" / "filled-sample.pdf"
FLATTENED = HERE / "test" / "flattened-sample.pdf"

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
    arr = np.frombuffer(pix.samples, dtype=np.uint8).astype(float)
    doc.close()
    return float(arr.std())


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


def main() -> int:
    print("P0500 sample verification — Harborlight Community Boathouse (fictional)")

    print("\n1. Files")
    for path in [FLAT, FILLABLE, FIELD_MAP, FILLED, FLATTENED]:
        check(path.is_file() and path.stat().st_size > 0, f"exists and non-empty: {path.relative_to(HERE)}")

    print("\n2. Field map CSV")
    with open(FIELD_MAP, newline="", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    check(len(rows) == len(FIELDS) == 28, f"field-map.csv has {len(rows)} rows (expected {len(FIELDS)})")
    check([int(r["tab_order"]) for r in rows] == list(range(1, len(FIELDS) + 1)),
          "tab_order is sequential 1..28")
    check(len({r["field_name"] for r in rows}) == len(rows), "field names are unique")
    check(all(r["validation"].strip() for r in rows), "every field documents a validation rule")
    check(all(r["tooltip"].strip() for r in rows), "every field has a tooltip")

    print("\n3. Flat original")
    flat_reader = pypdf.PdfReader(str(FLAT))
    check(len(flat_reader.pages) == 2, f"flat PDF has 2 pages (found {len(flat_reader.pages)})")
    flat_fields = flat_reader.get_fields() or {}
    check(len(flat_fields) == 0, f"flat PDF has no form fields (found {len(flat_fields)})")
    flat_doc = pymupdf.open(str(FLAT))
    flat_widgets = sum(len(list(page.widgets() or [])) for page in flat_doc)
    check(flat_widgets == 0, f"flat PDF has no widgets (found {flat_widgets})")
    check(all(page_stddev(FLAT, i) > 10 for i in range(2)), "flat pages render non-blank")

    print("\n4. Fillable deliverable")
    reader = pypdf.PdfReader(str(FILLABLE))
    check(len(reader.pages) == 2, f"fillable PDF has 2 pages (found {len(reader.pages)})")
    check("/AcroForm" in reader.trailer["/Root"], "fillable PDF has an AcroForm dictionary")
    fields = reader.get_fields() or {}
    acro = reader.trailer["/Root"]["/AcroForm"].get_object()
    raw_fields = {}
    for ref in acro["/Fields"]:
        obj = ref.get_object()
        if obj.get("/T") is not None:
            raw_fields[str(obj["/T"])] = obj
    expected_names = [f["name"] for f in FIELDS]
    check(set(fields) == set(expected_names), f"field names match the field map exactly ({len(fields)} fields)")
    check([p.get("/Tabs") for p in reader.pages] == ["/A", "/A"], "both pages set /Tabs /A (annotation order)")
    check(annotation_tab_order(reader) == expected_names, "annotation order matches documented tab order 1..28")

    type_map = {"text": "/Tx", "dropdown": "/Ch", "checkbox": "/Btn", "radio": "/Btn"}
    type_ok = True
    required_ok = True
    readonly_ok = True
    maxlen_ok = True
    options_ok = True
    for f in FIELDS:
        info = raw_fields[f["name"]]
        if info.get("/FT") != type_map[f["type"]]:
            type_ok = False
            print(f"      type mismatch: {f['name']} {info.get('/FT')} != {type_map[f['type']]}")
        ff = int(info.get("/Ff", 0))
        if bool(ff & 2) != bool(f.get("required")):
            required_ok = False
            print(f"      required mismatch: {f['name']} Ff={ff}")
        if bool(ff & 1) != bool(f.get("readonly")):
            readonly_ok = False
            print(f"      readonly mismatch: {f['name']} Ff={ff}")
        if f.get("maxlen") and int(info.get("/MaxLen", 0)) != int(f["maxlen"]):
            maxlen_ok = False
            print(f"      maxlen mismatch: {f['name']} {info.get('/MaxLen')} != {f['maxlen']}")
        if f.get("options"):
            states = [str(x).lstrip("/") for x in fields[f["name"]].get("/_States_", [])]
            opts = [str(x) for x in f["options"]]
            if not all(o in states for o in opts):
                options_ok = False
                print(f"      options mismatch: {f['name']} {states[:4]} vs {opts[:4]}")
        if f["type"] == "radio":
            kids = info.get("/Kids", [])
            if len(kids) != len(f["options"]):
                options_ok = False
                print(f"      radio widget count mismatch: {f['name']} {len(kids)} != {len(f['options'])}")
    check(type_ok, "every field has the expected PDF type (Tx / Ch / Btn checkbox / Btn radio)")
    check(required_ok, f"required flag (/Ff bit 2) matches field map on all {len(FIELDS)} fields "
                       f"({sum(1 for f in FIELDS if f.get('required'))} required)")
    check(readonly_ok, "read-only flag (/Ff bit 1) matches field map (office_member_id only)")
    check(maxlen_ok, "every text field carries the documented /MaxLen")
    check(options_ok, "dropdown /Opt lists and radio option widgets match the field map")

    js_ok = True
    for name, actions in VALIDATION_SCRIPTS.items():
        aa = raw_fields[name].get("/AA")
        if not aa:
            js_ok = False
            print(f"      missing /AA on {name}")
            continue
        for event in actions:
            if "/" + event not in aa:
                js_ok = False
                print(f"      missing /AA /{event} on {name}")
    check(js_ok, f"validation JavaScript attached to all {len(VALIDATION_SCRIPTS)} validated fields")
    check(all(str(raw_fields[f["name"]].get("/V", "")) in ("", "/Off", "None")
              for f in FIELDS if f["type"] in ("text", "dropdown")),
          "blank fillable form has empty text and dropdown values")
    check(all(page_stddev(FILLABLE, i) > 10 for i in range(2)), "fillable pages render non-blank")

    print("\n5. Test fill")
    filled_reader = pypdf.PdfReader(str(FILLED))
    filled_fields = filled_reader.get_fields() or {}
    check(len(filled_reader.pages) == 2, "filled sample has 2 pages")
    check(set(filled_fields) == set(expected_names), "filled sample keeps all 28 fields editable")
    values_ok = True
    for f in FIELDS:
        name = f["name"]
        expected = SAMPLE_VALUES[name]
        if f["type"] == "radio":
            actual = str(filled_fields[name].get("/V", ""))
            want = expected if expected.startswith("/") else "/" + expected
            if actual != want:
                values_ok = False
                print(f"      radio value mismatch: {name} {actual!r} != {want!r}")
        elif f["type"] == "checkbox":
            actual = str(filled_fields[name].get("/V", ""))
            want = expected if expected.startswith("/") else "/" + expected
            if actual != want:
                values_ok = False
                print(f"      checkbox value mismatch: {name} {actual!r} != {want!r}")
        else:
            actual = str(filled_fields[name].get("/V", ""))
            if actual != expected:
                values_ok = False
                print(f"      value mismatch: {name} {actual!r} != {expected!r}")
    check(values_ok, "all 28 field values in the test fill match the fictional sample data")

    pymupdf_filled = widget_values(FILLED)
    check(all(SAMPLE_VALUES[f["name"]] != "" or f["name"] == "office_member_id"
              for f in FIELDS if f["type"] != "radio"),
          "sample data covers every applicant field (office_member_id stays blank and read-only)")
    check(pymupdf_filled.get("office_member_id") in ([""], [""] * 1) or pymupdf_filled.get("office_member_id") == [""],
          "office_member_id remains blank in the test fill (read-only staff field)")
    check(any(v == "Yes" for v in pymupdf_filled.get("waiver_ack", [])),
          "PyMuPDF reads waiver_ack as checked")
    check(any(v == "Household" for v in pymupdf_filled.get("membership_type", [])),
          "PyMuPDF reads membership_type as Household")

    filled_doc = pymupdf.open(str(FILLED))
    filled_text = "\n".join(page.get_text() for page in filled_doc)
    filled_doc.close()
    text_values = [SAMPLE_VALUES[f["name"]] for f in FIELDS
                   if f["type"] in ("text", "dropdown") and SAMPLE_VALUES[f["name"]]]
    missing_text = [v for v in text_values if v not in filled_text]
    check(not missing_text, f"all {len(text_values)} filled text and dropdown values extract from the test fill")
    check(all(page_stddev(FILLED, i) > 10 for i in range(2)), "filled pages render non-blank")

    print("\n6. Flatten check")
    flat_doc = pymupdf.open(str(FLATTENED))
    check(len(flat_doc) == 2, "flattened sample has 2 pages")
    flat_widget_count = sum(len(list(page.widgets() or [])) for page in flat_doc)
    flat_annot_count = sum(len(list(page.annots() or [])) for page in flat_doc)
    flat_text = "\n".join(page.get_text() for page in flat_doc)
    flat_doc.close()
    check(flat_widget_count == 0, f"flattened sample has 0 form widgets (found {flat_widget_count})")
    check(flat_annot_count == 0, f"flattened sample has 0 annotations (found {flat_annot_count})")
    flat_reader = pypdf.PdfReader(str(FLATTENED))
    check(not (flat_reader.get_fields() or {}), "flattened sample has no AcroForm fields")
    missing_flat = [v for v in text_values if v not in flat_text]
    check(not missing_flat, f"all {len(text_values)} filled values extract from the flattened PDF")

    # Pixel comparison: the flattened PDF must render identically to the filled form.
    filled_doc = pymupdf.open(str(FILLED))
    flat_doc = pymupdf.open(str(FLATTENED))
    diffs = []
    for i in range(2):
        p1 = filled_doc[i].get_pixmap(dpi=80)
        p2 = flat_doc[i].get_pixmap(dpi=80)
        a = np.frombuffer(p1.samples, dtype=np.uint8).astype(int)
        b = np.frombuffer(p2.samples, dtype=np.uint8).astype(int)
        diffs.append(float(np.abs(a - b).mean()))
    filled_doc.close()
    flat_doc.close()
    check(max(diffs) < 0.5, f"flattened pages render identically to filled pages (mean abs pixel diff {max(diffs):.3f})")
    check(all(page_stddev(FLATTENED, i) > 10 for i in range(2)), "flattened pages render non-blank")

    print(f"\nResult: {passed} passed, {failed} failed")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
