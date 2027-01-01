#!/usr/bin/env python3
"""Independent verifier for the e-commerce listing data cleanup sample.

Checks:
  1. The pipeline re-runs deterministically into a temp directory and reproduces every
     committed output byte-for-byte.
  2. clean-import.csv validates against import-schema.json (independent validator).
  3. Uniqueness, EAN-13 checksums, compare-at rule, row reconciliation and flag consistency.
  4. change-log.csv integrity (every source row accounted for, merge/fill/conflict/flag coverage).
  5. Taxonomy and schema agree; reports exist, carry the fictional-sample label and key counts.
  6. No placeholder markers in the shipped sample files.

Usage: python3 verify_sample.py
"""
import csv
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
EXPECTED_OUTPUT_COLUMNS = ["sku", "handle", "title", "category_id", "category_path", "tags", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "barcode", "status", "inventory_qty", "vendor", "image_url", "description", "source_rows", "duplicate_count", "review_status", "review_flags"]
GENERATED_FILES = ["clean-import.csv", "change-log.csv", "data-audit-and-missing-fields.md", "title-attribute-standardization.md", "category-mapping-and-duplicates.md", "validation-summary.md"]
BANNED_RE = re.compile("lorem " + "ipsum|" + r"\b" + "TO" + "DO" + r"\b|" + r"\b" + "TB" + "D" + r"\b|" + r"\b" + "FIX" + "ME" + r"\b", re.I)

checks = []
failures = []


def check(name, ok, detail=""):
    checks.append((name, ok, detail))
    if not ok:
        failures.append(f"{name}: {detail}")


def ean13_valid(code):
    if not re.fullmatch(r"[0-9]{13}", code or ""):
        return False
    digits = [int(c) for c in code]
    total = sum(d * (1 if i % 2 == 0 else 3) for i, d in enumerate(digits[:12]))
    return (10 - total % 10) % 10 == digits[12]


def main():
    # 1. Reproducibility
    with tempfile.TemporaryDirectory() as tmp:
        res = subprocess.run(
            [sys.executable, os.path.join(HERE, "clean_catalog.py"), "--input", os.path.join(HERE, "source-export.csv"), "--output-dir", tmp, "--taxonomy", os.path.join(HERE, "taxonomy.json"), "--schema", os.path.join(HERE, "import-schema.json")],
            capture_output=True, text=True,
        )
        check("pipeline exits 0", res.returncode == 0, res.stdout.strip().splitlines()[-1] if res.stdout else res.stderr.strip()[:200])
        for name in GENERATED_FILES:
            committed = open(os.path.join(HERE, name), "rb").read()
            fresh = open(os.path.join(tmp, name), "rb").read()
            check(f"byte-identical reproduction: {name}", committed == fresh, f"{len(committed)} bytes" if committed == fresh else "differs from fresh run")

    # Load inputs/outputs
    schema = json.load(open(os.path.join(HERE, "import-schema.json"), encoding="utf-8"))
    taxonomy = json.load(open(os.path.join(HERE, "taxonomy.json"), encoding="utf-8"))
    with open(os.path.join(HERE, "source-export.csv"), newline="", encoding="utf-8-sig") as f:
        source_rows = list(csv.DictReader(f))
    with open(os.path.join(HERE, "clean-import.csv"), newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        out_cols = reader.fieldnames
        rows = list(reader)
    with open(os.path.join(HERE, "change-log.csv"), newline="", encoding="utf-8") as f:
        log_rows = list(csv.DictReader(f))

    n_source = len(source_rows)
    check("output columns match schema order", out_cols == EXPECTED_OUTPUT_COLUMNS, f"{len(out_cols)} columns")
    check("source export has 18 expected columns", list(source_rows[0].keys()) == ["sku", "handle", "title", "category", "tags", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "barcode", "status", "inventory_qty", "vendor", "image_url", "description"], f"{len(source_rows[0])} columns")

    # 2. Independent schema validation
    props = schema["properties"]
    ready = [r for r in rows if r["review_status"] == "ready"]
    review = [r for r in rows if r["review_status"] == "needs_review"]
    check("review_status values valid", len(ready) + len(review) == len(rows), f"ready={len(ready)} needs_review={len(review)}")
    check("needs_review rows flagged", all(r["review_flags"] for r in review), f"{sum(1 for r in review if r['review_flags'])}/{len(review)}")
    check("ready rows have no flags", all(not r["review_flags"] for r in ready), f"{sum(1 for r in ready if not r['review_flags'])}/{len(ready)}")

    missing_ready = [(r["sku"] or r["source_rows"], f) for r in ready for f in schema["required"] if r.get(f, "") == ""]
    check("required fields present on ready rows", not missing_ready, f"{len(missing_ready)} gaps across {len(ready)} ready rows")

    strict_errors = []
    enum_errors = []
    for r in rows:
        label = r["sku"] or f"row {r['source_rows']}"
        for f, spec in props.items():
            val = r.get(f, "")
            if val == "":
                continue
            t = spec.get("type")
            if t == "string":
                if "enum" in spec and val not in spec["enum"]:
                    enum_errors.append(f"{label}.{f}={val}")
                if r["review_status"] == "ready":
                    if "pattern" in spec and not re.fullmatch(spec["pattern"], val):
                        strict_errors.append(f"{label}.{f}={val} pattern")
                    if "minLength" in spec and len(val) < spec["minLength"]:
                        strict_errors.append(f"{label}.{f} minLength")
                    if "maxLength" in spec and len(val) > spec["maxLength"]:
                        strict_errors.append(f"{label}.{f} maxLength")
            elif t == "number":
                try:
                    num = float(val)
                except ValueError:
                    strict_errors.append(f"{label}.{f}={val} not numeric")
                    continue
                if "exclusiveMinimum" in spec and not num > spec["exclusiveMinimum"]:
                    strict_errors.append(f"{label}.{f}={val} <= min")
            elif t == "integer":
                if not re.fullmatch(r"-?[0-9]+", val):
                    strict_errors.append(f"{label}.{f}={val} not integer")
                elif "minimum" in spec and int(val) < spec["minimum"]:
                    strict_errors.append(f"{label}.{f}={val} < min")
    check("ready rows satisfy schema types/patterns/lengths", not strict_errors, f"{len(strict_errors)} violations" + ("; " + "; ".join(strict_errors[:4]) if strict_errors else ""))
    check("all rows use schema enums where present", not enum_errors, f"{len(enum_errors)} violations" + ("; " + "; ".join(enum_errors[:4]) if enum_errors else ""))

    # 3. Uniqueness, barcodes, compare-at
    for field in schema["unique"]:
        seen = {}
        dups = []
        for r in rows:
            val = r.get(field, "")
            if val == "":
                continue
            if field == "barcode" and ("barcode-invalid" in r["review_flags"] or "barcode-duplicate" in r["review_flags"]):
                continue
            if field in ("sku", "handle") and r["review_status"] == "needs_review":
                continue
            if val in seen:
                dups.append(f"{field}={val}")
            seen[val] = r["sku"]
        check(f"unique {field} on importable values", not dups, ", ".join(dups) or "none")

    bad_bc = [r["sku"] for r in rows if r["barcode"] and not ean13_valid(r["barcode"]) and "barcode-invalid" not in r["review_flags"]]
    check("unflagged barcodes pass EAN-13 check digit", not bad_bc, ", ".join(bad_bc) or "none")
    flagged_bc = {r["sku"] for r in rows if "barcode-invalid" in r["review_flags"]}
    raw_invalid_skus = {r["sku"].strip().upper() for r in source_rows if r["barcode"].strip() and not ean13_valid(r["barcode"].strip())}
    check("invalid barcodes flagged on every affected product", flagged_bc == raw_invalid_skus, f"flagged={sorted(flagged_bc)} raw_invalid={sorted(raw_invalid_skus)}")

    bad_cmp = [r["sku"] for r in rows if r["price"] and r["compare_at_price"] and float(r["compare_at_price"]) < float(r["price"]) and "compare-at-below-price" not in r["review_flags"]]
    check("compare_at >= price on unflagged rows", not bad_cmp, ", ".join(bad_cmp) or "none")

    # 4. Reconciliation and change-log integrity
    src_entries = [int(x) for r in rows for x in r["source_rows"].split(";")]
    check("source rows 2..N+1 appear exactly once", sorted(src_entries) == list(range(2, n_source + 2)), f"{len(src_entries)} entries for {n_source} source rows")
    check("duplicate_count sums to source row count", sum(int(r["duplicate_count"]) for r in rows) == n_source, f"sum={sum(int(r['duplicate_count']) for r in rows)} source={n_source}")
    check("row reconciliation", len(rows) == n_source - sum(int(r["duplicate_count"]) - 1 for r in rows), f"{len(rows)} output = {n_source} input - {sum(int(r['duplicate_count']) - 1 for r in rows)} merged")

    allowed_actions = {"normalize", "merge-duplicate", "fill-from-duplicate", "conflict-kept-primary", "merge-tags", "flag-review"}
    bad_actions = [l for l in log_rows if l["action"] not in allowed_actions or not l["rule"]]
    check("change-log actions and rules valid", not bad_actions, f"{len(log_rows)} entries; {len(bad_actions)} invalid")
    logged_rows = {int(l["source_row"]) for l in log_rows}
    check("every source row appears in change log", logged_rows == set(range(2, n_source + 2)), f"{len(logged_rows)}/{n_source} source rows logged")

    merge_entries = [l for l in log_rows if l["action"] == "merge-duplicate"]
    expected_merges = sum(int(r["duplicate_count"]) - 1 for r in rows)
    check("one merge-duplicate entry per merged row", len(merge_entries) == expected_merges, f"{len(merge_entries)} entries, expected {expected_merges}")

    flag_entries = [l for l in log_rows if l["action"] == "flag-review"]
    flag_after = {l["after"] for l in flag_entries}
    all_flags = {f.strip() for r in rows for f in r["review_flags"].split(";") if f.strip()}
    check("every review flag has a flag-review entry", all_flags <= flag_after, f"{len(all_flags)} distinct flags, {len(flag_after)} logged")
    check("flag-review entries correspond to output flags", flag_after <= all_flags, f"{len(flag_after - all_flags)} orphan entries")

    conflict_entries = [l for l in log_rows if l["action"] == "conflict-kept-primary"]
    conflict_flags = sorted({f.strip() for r in rows for f in r["review_flags"].split(";") if f.strip().startswith("conflict-")})
    check("conflict flags backed by conflict-kept-primary entries", len(conflict_flags) <= len({f"conflict-{l['field']}" for l in conflict_entries}), f"{len(conflict_flags)} conflict flags, {len(conflict_entries)} conflict entries")

    # 5. Taxonomy/schema agreement and report content
    cat_ids = {c["id"] for c in taxonomy["categories"]}
    cat_paths = {c["path"] for c in taxonomy["categories"]}
    bad_cat = [r["sku"] for r in rows if r["category_id"] and (r["category_id"] not in cat_ids or r["category_path"] not in cat_paths)]
    check("output categories exist in taxonomy.json", not bad_cat, ", ".join(bad_cat) or "none")
    tax_attr = taxonomy["attributes"]
    check("schema enums match taxonomy canonical values", set(schema["properties"]["size"]["enum"]) == set(tax_attr["size"].keys()) and set(schema["properties"]["color"]["enum"]) == set(tax_attr["color"].keys()) and set(schema["properties"]["material"]["enum"]) == set(tax_attr["material"].keys()) and set(schema["properties"]["status"]["enum"]) == set(tax_attr["status"].keys()), "size/color/material/status enums align")

    reports = {
        "data-audit-and-missing-fields.md": ["FICTIONAL SAMPLE DATA", "Data audit and missing-field report", f"{n_source} data rows", "Missing required fields"],
        "title-attribute-standardization.md": ["FICTIONAL SAMPLE DATA", "Standardized titles and attribute values", "Title examples", "Attribute examples"],
        "category-mapping-and-duplicates.md": ["FICTIONAL SAMPLE DATA", "Category mapping and duplicate handling", "Duplicate groups merged", "unmapped"],
        "validation-summary.md": ["FICTIONAL SAMPLE DATA", "Validation summary", "**PASS**", f"Input data rows: **{n_source}**", f"Output rows: **{len(rows)}**"],
    }
    for name, needles in reports.items():
        text = open(os.path.join(HERE, name), encoding="utf-8").read()
        missing = [n for n in needles if n not in text]
        check(f"report content: {name}", not missing, "missing: " + "; ".join(missing) if missing else f"{len(text)} chars")
    check("source export carries fictional sample notice in reports", "FICTIONAL SAMPLE DATA" in open(os.path.join(HERE, "data-audit-and-missing-fields.md"), encoding="utf-8").read(), "label present")
    check("sample README explains fictional data", os.path.exists(os.path.join(HERE, "README.md")) and "fictional" in open(os.path.join(HERE, "README.md"), encoding="utf-8").read().lower(), "README present")

    banned = []
    for name in os.listdir(HERE):
        if os.path.isfile(os.path.join(HERE, name)):
            text = open(os.path.join(HERE, name), encoding="utf-8", errors="ignore").read()
            if BANNED_RE.search(text):
                banned.append(name)
    check("no placeholder markers in sample files", not banned, ", ".join(banned) or "none")

    # Report
    passed = sum(1 for _, ok, _ in checks if ok)
    for name, ok, detail in checks:
        print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f" — {detail}" if detail else ""))
    print(f"\n{passed}/{len(checks)} checks passed")
    if failures:
        print("FAILURES:")
        for f in failures:
            print(" -", f)
        print("RESULT: FAIL")
        sys.exit(1)
    print(f"RESULT: PASS — {n_source} source rows -> {len(rows)} clean rows ({len(ready)} ready, {len(review)} needs_review), {len(log_rows)} change-log entries")


if __name__ == "__main__":
    main()
