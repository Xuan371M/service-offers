#!/usr/bin/env python3
"""E-commerce product listing data cleanup pipeline (deterministic, standard library only).

Reads a store export CSV, applies the documented normalization, category-mapping and
duplicate-handling rules from taxonomy.json, validates the result against
import-schema.json and writes:

  clean-import.csv                       cleaned rows ready for import or review
  change-log.csv                         every normalization, merge, fill, conflict and flag
  data-audit-and-missing-fields.md       source audit + missing-field report
  title-attribute-standardization.md     standardized titles and attribute values
  category-mapping-and-duplicates.md     category mapping table + duplicate handling
  validation-summary.md                  validation results against import-schema.json

All sample data is fictional. Usage:
  python3 clean_catalog.py --input source-export.csv --output-dir .
"""
import argparse
import csv
import json
import os
import re
import sys
from collections import Counter, OrderedDict, defaultdict
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

SAMPLE_DATE = "2026-12-31"
SAMPLE_LABEL = "FICTIONAL SAMPLE DATA — Fern & Field Home Goods (synthetic catalog; not real products, prices or people)"

EXPECTED_COLUMNS = ["sku", "handle", "title", "category", "tags", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "barcode", "status", "inventory_qty", "vendor", "image_url", "description"]

OUTPUT_COLUMNS = ["sku", "handle", "title", "category_id", "category_path", "tags", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "barcode", "status", "inventory_qty", "vendor", "image_url", "description", "source_rows", "duplicate_count", "review_status", "review_flags"]

VALUE_FIELDS = ["sku", "handle", "title", "category_id", "category_path", "tags", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "barcode", "status", "inventory_qty", "vendor", "image_url", "description"]

REQUIRED_FIELDS = ["sku", "title", "category_id", "price", "currency", "status"]

TITLE_SMALL_WORDS = {"and", "with", "for", "of", "in", "the", "a", "an", "to", "on", "at", "by", "or"}
TITLE_UNIT_WORDS = {"oz", "in", "cm", "mm", "ml", "qt", "pk", "l"}
LEADING_NOISE = ["best seller", "bestseller", "hot item", "new", "sale"]
TRAILING_NOISE = ["free shipping", "best seller", "bestseller", "sale", "new"]

FIELD_RULES = {
    "sku": "sku-normalize",
    "handle": "handle-slug",
    "title": "title-standardize",
    "category": "category-map",
    "tags": "tags-normalize",
    "price": "price-parse",
    "compare_at_price": "price-parse",
    "currency": "currency-alias",
    "size": "size-alias",
    "color": "color-alias",
    "material": "material-alias",
    "weight_g": "weight-to-grams",
    "barcode": "barcode-trim",
    "status": "status-lower",
    "inventory_qty": "qty-parse",
    "vendor": "vendor-case",
    "image_url": "whitespace",
    "description": "whitespace",
}


def collapse_ws(value):
    return re.sub(r"\s+", " ", (value or "").strip())


def norm_sku(raw):
    s = collapse_ws(raw)
    return re.sub(r"\s+", "", s).upper()


def norm_handle(raw):
    s = collapse_ws(raw).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return re.sub(r"-+", "-", s)


def norm_title(raw):
    s = collapse_ws(raw)
    rules = []
    if not s:
        return "", rules
    s2 = re.sub(r"\s+w/\s+", " with ", s, flags=re.I)
    if s2 != s:
        rules.append("title-abbreviation")
        s = s2
    changed = True
    while changed:
        changed = False
        low = s.lower()
        for noise in LEADING_NOISE:
            if low == noise or low.startswith(noise + " ") or low.startswith(noise + ":") or low.startswith(noise + " - "):
                s = s[len(noise):].lstrip(" :-").strip()
                rules.append("title-noise")
                changed = True
                break
        if changed:
            continue
        low = s.lower()
        for noise in TRAILING_NOISE:
            if low == noise or low.endswith(" " + noise) or low.endswith("-" + noise):
                s = s[: len(s) - len(noise)].rstrip(" -:").strip()
                rules.append("title-noise")
                changed = True
                break
    words = s.split()
    dedup = []
    for w in words:
        if dedup and dedup[-1].lower() == w.lower():
            rules.append("title-duplicate-word")
            continue
        dedup.append(w)
    s = " ".join(dedup)
    if s and (s.isupper() or s.islower()):
        new_words = []
        for i, w in enumerate(s.split()):
            parts = w.split("-")
            new_parts = []
            for p in parts:
                if re.search(r"\d", p):
                    new_parts.append(p)
                elif p.lower() in TITLE_UNIT_WORDS:
                    new_parts.append(p.lower())
                elif p.lower() in TITLE_SMALL_WORDS and not (i == 0 and len(parts) == 1):
                    new_parts.append(p.lower())
                else:
                    new_parts.append(p[:1].upper() + p[1:].lower())
            new_words.append("-".join(new_parts))
        t = " ".join(new_words)
        if t != s:
            rules.append("title-case")
            s = t
    s2 = re.sub(r"\s+([,.;:!?])", r"\1", s)
    if s2 != s:
        rules.append("title-punctuation")
        s = s2
    s = collapse_ws(s)
    return s, rules


def parse_money(raw):
    s = collapse_ws(raw)
    if not s:
        return None, "empty"
    t = s.replace("$", "").replace(",", "")
    t = re.sub(r"(?i)\busd\b", "", t).strip()
    if not t:
        return None, "invalid"
    try:
        d = Decimal(t)
    except InvalidOperation:
        return None, "invalid"
    if d < 0:
        return None, "invalid"
    return d.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP), "ok"


def parse_weight(raw):
    s = collapse_ws(raw).lower()
    if not s:
        return None, "empty"
    m = re.fullmatch(r"([0-9]+(?:\.[0-9]+)?)\s*(g|kg)?", s)
    if not m:
        return None, "invalid"
    val = Decimal(m.group(1))
    unit = m.group(2) or "g"
    if unit == "kg":
        val *= 1000
    return int(val.quantize(Decimal("1"), rounding=ROUND_HALF_UP)), "ok"


def parse_int(raw):
    s = collapse_ws(raw)
    if not s:
        return None, "empty"
    s2 = re.sub(r"(?i)\s*units?$", "", s).strip()
    if not re.fullmatch(r"[0-9]+", s2):
        return None, "invalid"
    return int(s2), "ok"


def ean13_valid(code):
    if not re.fullmatch(r"[0-9]{13}", code or ""):
        return False
    digits = [int(c) for c in code]
    total = sum(d * (1 if i % 2 == 0 else 3) for i, d in enumerate(digits[:12]))
    return (10 - total % 10) % 10 == digits[12]


def norm_barcode(raw):
    s = collapse_ws(raw)
    if not s:
        return None, "empty"
    if not re.fullmatch(r"[0-9]{13}", s):
        return s, "invalid"
    return s, "ok" if ean13_valid(s) else "invalid-checksum"


def norm_tags(raw):
    parts = re.split(r"[;,|]", raw or "")
    out = []
    for p in parts:
        t = collapse_ws(p).lower()
        t = re.sub(r"\s+", "-", t)
        if t and t not in out:
            out.append(t)
    return ", ".join(sorted(out))


def build_alias_lookup(entries):
    lookup = {}
    for canonical, aliases in entries.items():
        lookup[canonical.lower()] = canonical
        for a in aliases:
            lookup[collapse_ws(a).lower()] = canonical
    return lookup


def norm_alias(raw, lookup):
    s = collapse_ws(raw)
    if not s:
        return None, "empty"
    hit = lookup.get(s.lower())
    if hit is None:
        return s, "unmapped"
    return hit, "ok"


def fmt_money(value):
    if value is None:
        return ""
    return f"{value:.2f}"


class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.parent[rb] = ra


def load_taxonomy(path):
    with open(path, encoding="utf-8") as f:
        tax = json.load(f)
    cat_alias = {}
    cat_path_to_id = {}
    for c in tax["categories"]:
        cat_path_to_id[c["path"]] = c["id"]
        cat_alias[collapse_ws(c["path"]).lower()] = c
        cat_alias[c["id"].lower()] = c
        cat_alias[c["path"].split(">")[-1].strip().lower()] = c
        for a in c["aliases"]:
            cat_alias[collapse_ws(a).lower()] = c
    attrs = {k: build_alias_lookup(v) for k, v in tax["attributes"].items()}
    return tax, cat_alias, attrs


def map_category(raw, cat_alias):
    s = collapse_ws(raw)
    if not s:
        return None, None, "empty"
    norm = re.sub(r"\s*(?:->|>|/)\s*", " > ", s)
    hit = cat_alias.get(s.lower()) or cat_alias.get(norm.lower())
    if not hit:
        return None, None, "unmapped"
    return hit["id"], hit["path"], "ok"


def normalize_record(raw, source_row, cat_alias, attrs):
    values = {}
    display = {}
    rules = {}
    flags = set()
    changes = []

    def record_change(field, before, after, rule):
        if (before or "") != (after or ""):
            changes.append({"source_row": source_row, "field": field, "before": before or "", "after": after or "", "rule": rule, "action": "normalize"})

    sku = norm_sku(raw.get("sku", ""))
    values["sku"] = sku or None
    display["sku"] = sku
    record_change("sku", raw.get("sku", ""), sku, FIELD_RULES["sku"])
    if not sku:
        flags.add("missing-sku")

    handle = norm_handle(raw.get("handle", ""))
    values["handle"] = handle or None
    display["handle"] = handle
    record_change("handle", raw.get("handle", ""), handle, FIELD_RULES["handle"])
    if not handle:
        flags.add("missing-handle")

    title, title_rules = norm_title(raw.get("title", ""))
    values["title"] = title or None
    display["title"] = title
    record_change("title", raw.get("title", ""), title, "+".join(title_rules) if title_rules else FIELD_RULES["title"])
    if not title:
        flags.add("missing-title")
    elif len(title) < 10 or len(title) > 80:
        flags.add("title-length-review")

    cat_id, cat_path, cat_status = map_category(raw.get("category", ""), cat_alias)
    values["category_id"] = cat_id
    values["category_path"] = cat_path
    display["category_id"] = cat_id or ""
    display["category_path"] = cat_path or ""
    record_change("category", raw.get("category", ""), cat_path or collapse_ws(raw.get("category", "")), FIELD_RULES["category"] if cat_status == "ok" else "category-unmapped")
    if cat_status == "empty":
        flags.add("missing-category")
    elif cat_status == "unmapped":
        flags.add("unmapped-category")
        flags.add("missing-category")

    tags = norm_tags(raw.get("tags", ""))
    values["tags"] = tags or None
    display["tags"] = tags
    record_change("tags", raw.get("tags", ""), tags, FIELD_RULES["tags"])

    price, price_status = parse_money(raw.get("price", ""))
    values["price"] = price
    display["price"] = fmt_money(price)
    record_change("price", raw.get("price", ""), display["price"], FIELD_RULES["price"])
    if price_status == "empty":
        flags.add("missing-price")
    elif price_status == "invalid":
        flags.add("price-invalid")
        flags.add("missing-price")

    compare, compare_status = parse_money(raw.get("compare_at_price", ""))
    values["compare_at_price"] = compare
    display["compare_at_price"] = fmt_money(compare)
    record_change("compare_at_price", raw.get("compare_at_price", ""), display["compare_at_price"], FIELD_RULES["compare_at_price"])
    if compare_status == "invalid":
        flags.add("compare-at-invalid")
    if price is not None and compare is not None and compare < price:
        flags.add("compare-at-below-price")

    currency, currency_status = norm_alias(raw.get("currency", ""), attrs["currency"])
    values["currency"] = currency
    display["currency"] = currency or ""
    record_change("currency", raw.get("currency", ""), currency or "", FIELD_RULES["currency"])
    if currency_status == "empty":
        flags.add("missing-currency")
    elif currency_status == "unmapped":
        flags.add("unmapped-currency")

    for field in ("size", "color", "material"):
        val, status = norm_alias(raw.get(field, ""), attrs[field])
        values[field] = val
        display[field] = val or ""
        record_change(field, raw.get(field, ""), val or "", FIELD_RULES[field])
        if status == "unmapped":
            flags.add(f"unmapped-{field}")

    weight, weight_status = parse_weight(raw.get("weight_g", ""))
    values["weight_g"] = weight
    display["weight_g"] = "" if weight is None else str(weight)
    record_change("weight_g", raw.get("weight_g", ""), display["weight_g"], FIELD_RULES["weight_g"])
    if weight_status == "invalid":
        flags.add("weight-invalid")

    barcode, barcode_status = norm_barcode(raw.get("barcode", ""))
    values["barcode"] = barcode
    display["barcode"] = barcode or ""
    record_change("barcode", raw.get("barcode", ""), barcode or "", FIELD_RULES["barcode"])
    if barcode_status in ("invalid", "invalid-checksum"):
        flags.add("barcode-invalid")

    status, status_status = norm_alias(raw.get("status", ""), attrs["status"])
    values["status"] = status
    display["status"] = status or ""
    record_change("status", raw.get("status", ""), status or "", FIELD_RULES["status"])
    if status_status == "empty":
        flags.add("missing-status")
    elif status_status == "unmapped":
        flags.add("unmapped-status")

    qty, qty_status = parse_int(raw.get("inventory_qty", ""))
    values["inventory_qty"] = qty
    display["inventory_qty"] = "" if qty is None else str(qty)
    record_change("inventory_qty", raw.get("inventory_qty", ""), display["inventory_qty"], FIELD_RULES["inventory_qty"])
    if qty_status == "invalid":
        flags.add("inventory-invalid")

    vendor_raw = collapse_ws(raw.get("vendor", ""))
    vendor = "Fern & Field" if vendor_raw.lower() == "fern & field" else (vendor_raw or None)
    values["vendor"] = vendor
    display["vendor"] = vendor or ""
    record_change("vendor", raw.get("vendor", ""), vendor or "", FIELD_RULES["vendor"])

    for field in ("image_url", "description"):
        val = collapse_ws(raw.get(field, ""))
        values[field] = val or None
        display[field] = val
        record_change(field, raw.get(field, ""), val, FIELD_RULES[field])

    return {
        "source_row": source_row,
        "raw": raw,
        "values": values,
        "display": display,
        "rules": rules,
        "flags": flags,
        "changes": changes,
    }


def merge_groups(records):
    n = len(records)
    uf = UnionFind(n)
    key_owner = {}
    for idx, rec in enumerate(records):
        v = rec["values"]
        keys = []
        if v["sku"]:
            keys.append(("sku", v["sku"]))
        if v["handle"]:
            keys.append(("handle", v["handle"]))
        if v["title"] and v["size"] and v["color"] and v["material"]:
            keys.append(("title+variant", v["title"].lower(), v["size"], v["color"], v["material"]))
        for k in keys:
            if k in key_owner:
                uf.union(key_owner[k], idx)
            else:
                key_owner[k] = idx
    groups = defaultdict(list)
    for idx in range(n):
        groups[uf.find(idx)].append(records[idx])
    return list(groups.values())


def completeness(rec):
    return sum(1 for f in VALUE_FIELDS if rec["values"].get(f) not in (None, ""))


def build_output(records):
    groups = merge_groups(records)
    merged = []
    change_entries = [ch for rec in records for ch in rec["changes"]]
    group_reports = []

    for gi, members in enumerate(sorted(groups, key=lambda g: min(m["source_row"] for m in g))):
        members = sorted(members, key=lambda m: m["source_row"])
        primary = max(members, key=lambda m: (completeness(m), -m["source_row"]))
        others = [m for m in members if m is not primary]

        out = {}
        flags = set()
        for m in members:
            flags |= m["flags"]
        for f in VALUE_FIELDS:
            if f == "tags":
                tag_sets = []
                for m in members:
                    if m["values"]["tags"]:
                        tag_sets.append(set(x.strip() for x in m["values"]["tags"].split(",") if x.strip()))
                if tag_sets:
                    union = sorted(set().union(*tag_sets))
                    merged_tags = ", ".join(union)
                    if merged_tags != (primary["values"]["tags"] or ""):
                        change_entries.append({"source_row": primary["source_row"], "field": "tags", "before": primary["values"]["tags"] or "", "after": merged_tags, "rule": "merge-tags", "action": "merge-tags"})
                    out["tags"] = merged_tags
                else:
                    out["tags"] = None
                continue
            val = primary["values"].get(f)
            if val in (None, ""):
                for m in others:
                    cand = m["values"].get(f)
                    if cand not in (None, ""):
                        val = cand
                        change_entries.append({"source_row": m["source_row"], "field": f, "before": "", "after": str(cand), "rule": "fill-blank", "action": "fill-from-duplicate"})
                        break
            out[f] = val
            if primary["values"].get(f) not in (None, "") and val is not None:
                for m in others:
                    other_val = m["values"].get(f)
                    if other_val not in (None, "") and str(other_val) != str(primary["values"].get(f)):
                        flags.add(f"conflict-{f}")
                        change_entries.append({"source_row": m["source_row"], "field": f, "before": str(other_val), "after": str(primary["values"].get(f)), "rule": "conflict", "action": "conflict-kept-primary"})

        # determine match type
        def shared_key(members_list):
            if all(m["values"]["sku"] for m in members_list) and len({m["values"]["sku"] for m in members_list}) == 1:
                return "sku"
            if all(m["values"]["handle"] for m in members_list) and len({m["values"]["handle"] for m in members_list}) == 1:
                return "handle"
            return "title+variant"

        match_type = shared_key(members) if len(members) > 1 else "none"
        if len(members) > 1:
            for m in others:
                change_entries.append({
                    "source_row": m["source_row"],
                    "field": "*",
                    "before": f"source row {m['source_row']} (sku {m['values']['sku'] or 'blank'})",
                    "after": f"merged into {primary['values']['sku'] or 'row ' + str(primary['source_row'])}",
                    "rule": f"duplicate-{match_type}",
                    "action": "merge-duplicate",
                })

        source_rows = ";".join(str(m["source_row"]) for m in members)
        rec = {
            "values": out,
            "flags": flags,
            "source_rows": source_rows,
            "duplicate_count": len(members),
            "primary_row": primary["source_row"],
            "members": members,
            "match_type": match_type,
        }
        merged.append(rec)
        if len(members) > 1:
            group_reports.append(rec)

    # barcode uniqueness across output rows (valid barcodes only)
    barcode_rows = defaultdict(list)
    for rec in merged:
        bc = rec["values"]["barcode"]
        if bc and "barcode-invalid" not in rec["flags"]:
            barcode_rows[bc].append(rec)
    for bc, recs in barcode_rows.items():
        if len(recs) > 1:
            for rec in recs:
                rec["flags"].add("barcode-duplicate")

    # possible duplicates: same title + size + color, different material/sku, not already merged
    for i in range(len(merged)):
        for j in range(i + 1, len(merged)):
            a, b = merged[i]["values"], merged[j]["values"]
            if not (a["title"] and b["title"] and a["size"] and b["size"] and a["color"] and b["color"]):
                continue
            if a["title"].lower() != b["title"].lower() or a["size"] != b["size"] or a["color"] != b["color"]:
                continue
            if a["material"] == b["material"] and a["sku"] == b["sku"]:
                continue
            label_a = b["sku"] or f"source row {merged[j]['primary_row']}"
            label_b = a["sku"] or f"source row {merged[i]['primary_row']}"
            merged[i]["flags"].add(f"possible-duplicate:{label_a}")
            merged[j]["flags"].add(f"possible-duplicate:{label_b}")

    # finalize flags / review status, log flag-review entries
    for rec in merged:
        flag_list = sorted(rec["flags"])
        rec["review_status"] = "needs_review" if flag_list else "ready"
        rec["review_flags"] = "; ".join(flag_list)
        for flag in flag_list:
            field = "review_flags"
            if flag.startswith("missing-") or flag.startswith("unmapped-") or flag.endswith("-invalid") or flag == "compare-at-below-price" or flag.startswith("conflict-") or flag.startswith("possible-duplicate") or flag == "barcode-duplicate":
                if flag.startswith("missing-"):
                    field = flag[len("missing-"):]
                elif flag.startswith("unmapped-"):
                    field = flag[len("unmapped-"):]
                elif flag.startswith("conflict-"):
                    field = flag[len("conflict-"):]
                elif flag in ("barcode-invalid", "barcode-duplicate"):
                    field = "barcode"
                elif flag == "title-length-review":
                    field = "title"
                elif flag == "compare-at-below-price":
                    field = "compare_at_price"
            change_entries.append({"source_row": rec["primary_row"], "field": field, "before": "", "after": flag, "rule": "validation", "action": "flag-review"})

    merged.sort(key=lambda r: ((r["values"]["sku"] or "~"), r["primary_row"]))
    return merged, change_entries, group_reports


def output_display(rec):
    row = {}
    for f in VALUE_FIELDS:
        v = rec["values"].get(f)
        if f in ("price", "compare_at_price"):
            row[f] = fmt_money(v)
        elif v is None:
            row[f] = ""
        else:
            row[f] = str(v)
    row["source_rows"] = rec["source_rows"]
    row["duplicate_count"] = str(rec["duplicate_count"])
    row["review_status"] = rec["review_status"]
    row["review_flags"] = rec["review_flags"]
    return row


def validate_against_schema(rows, schema):
    """Validate output rows (list of display dicts) against import-schema.json.

    Ready rows must satisfy the full schema. Needs_review rows are excluded from
    strict pattern/length/uniqueness checks on the fields they were flagged for,
    but their present values must still use valid enums and numeric types.
    """
    props = schema["properties"]
    checks = []
    errors = []

    def check(name, ok, detail):
        checks.append({"name": name, "ok": ok, "detail": detail})
        if not ok:
            errors.append(f"{name}: {detail}")

    check("output columns", list(rows[0].keys()) == OUTPUT_COLUMNS if rows else False, f"{len(OUTPUT_COLUMNS)} columns in schema order")

    ready = [r for r in rows if r["review_status"] == "ready"]
    review = [r for r in rows if r["review_status"] == "needs_review"]

    missing_on_ready = []
    for r in ready:
        for f in schema["required"]:
            if r.get(f, "") == "":
                missing_on_ready.append(f"{r.get('sku') or r.get('source_rows')} missing {f}")
    check("required fields on ready rows", not missing_on_ready, f"{len(ready)} ready rows x {len(schema['required'])} required fields; gaps: {len(missing_on_ready)}")
    check("review_status consistency", all(r["review_flags"] for r in review) and all(not r["review_flags"] for r in ready), f"{len(review)} needs_review rows all flagged; {len(ready)} ready rows unflagged")

    def validate_row(r, strict):
        errs = []
        label = r.get("sku") or f"row {r['source_rows']}"
        for f, spec in props.items():
            val = r.get(f, "")
            if val == "":
                continue
            t = spec.get("type")
            if t == "string":
                if "enum" in spec and val not in spec["enum"]:
                    errs.append(f"{label}.{f}='{val}' not in enum")
                if strict:
                    if "pattern" in spec and not re.fullmatch(spec["pattern"], val):
                        errs.append(f"{label}.{f}='{val}' fails pattern")
                    if "minLength" in spec and len(val) < spec["minLength"]:
                        errs.append(f"{label}.{f} shorter than {spec['minLength']}")
                    if "maxLength" in spec and len(val) > spec["maxLength"]:
                        errs.append(f"{label}.{f} longer than {spec['maxLength']}")
            elif t == "number":
                try:
                    num = float(val)
                except ValueError:
                    errs.append(f"{label}.{f}='{val}' not numeric")
                    continue
                if "exclusiveMinimum" in spec and not num > spec["exclusiveMinimum"]:
                    errs.append(f"{label}.{f}={val} <= {spec['exclusiveMinimum']}")
                if "minimum" in spec and not num >= spec["minimum"]:
                    errs.append(f"{label}.{f}={val} < {spec['minimum']}")
            elif t == "integer":
                if not re.fullmatch(r"-?[0-9]+", val):
                    errs.append(f"{label}.{f}='{val}' not integer")
                elif "minimum" in spec and int(val) < spec["minimum"]:
                    errs.append(f"{label}.{f}={val} < {spec['minimum']}")
        return errs

    ready_errs = []
    for r in ready:
        ready_errs.extend(validate_row(r, strict=True))
    check("ready rows: types, patterns, enums and lengths", not ready_errs, f"{len(ready)} ready rows checked; {len(ready_errs)} violations" + ("; " + "; ".join(ready_errs[:5]) if ready_errs else ""))

    review_errs = []
    for r in review:
        for e in validate_row(r, strict=False):
            # a flagged field is allowed to be blank or non-standard, but enums on other fields must still be valid
            review_errs.append(e)
    check("needs_review rows: present values use valid enums and numeric types", not review_errs, f"{len(review)} needs_review rows checked; {len(review_errs)} violations" + ("; " + "; ".join(review_errs[:5]) if review_errs else ""))

    uniq_errors = []
    for field in schema.get("unique", []):
        seen = {}
        for r in rows:
            val = r.get(field, "")
            if val == "":
                continue
            if field == "barcode" and ("barcode-invalid" in r["review_flags"] or "barcode-duplicate" in r["review_flags"]):
                continue
            if field in ("sku", "handle") and r["review_status"] == "needs_review":
                continue
            if val in seen:
                uniq_errors.append(f"{field}={val} repeated on {seen[val]} and {r.get('sku') or r['source_rows']}")
            seen[val] = r.get("sku") or r["source_rows"]
    check("uniqueness on importable values (sku, handle, barcode)", not uniq_errors, f"{len(uniq_errors)} duplicates" + ("; " + "; ".join(uniq_errors[:5]) if uniq_errors else ""))

    bc_errors = []
    for r in rows:
        bc = r.get("barcode", "")
        if bc and not ean13_valid(bc):
            if r["review_status"] == "ready" or "barcode-invalid" not in r["review_flags"]:
                bc_errors.append(f"{r.get('sku') or r['source_rows']} barcode {bc}")
    flagged_bc = [r for r in rows if "barcode-invalid" in r["review_flags"]]
    check("EAN-13 checksum on unflagged barcodes", not bc_errors, f"{sum(1 for r in rows if r.get('barcode'))} barcodes checked; {len(flagged_bc)} flagged barcode-invalid for review; unflagged failures: {len(bc_errors)}")

    cmp_errors = []
    for r in rows:
        if r["price"] and r["compare_at_price"]:
            if float(r["compare_at_price"]) < float(r["price"]):
                if r["review_status"] == "ready" or "compare-at-below-price" not in r["review_flags"]:
                    cmp_errors.append(f"{r.get('sku') or r['source_rows']} compare_at {r['compare_at_price']} < price {r['price']}")
    check("compare_at_price >= price on unflagged rows", not cmp_errors, f"unflagged violations: {len(cmp_errors)}")

    return checks, errors, []


def write_reports(path, ctx):
    audit = build_audit_report(ctx)
    title_report = build_title_report(ctx)
    cat_report = build_category_report(ctx)
    validation = build_validation_report(ctx)
    with open(os.path.join(path, "data-audit-and-missing-fields.md"), "w", encoding="utf-8") as f:
        f.write(audit)
    with open(os.path.join(path, "title-attribute-standardization.md"), "w", encoding="utf-8") as f:
        f.write(title_report)
    with open(os.path.join(path, "category-mapping-and-duplicates.md"), "w", encoding="utf-8") as f:
        f.write(cat_report)
    with open(os.path.join(path, "validation-summary.md"), "w", encoding="utf-8") as f:
        f.write(validation)


def md_table(headers, rows):
    out = ["| " + " | ".join(headers) + " |", "| " + " | ".join("---" for _ in headers) + " |"]
    for r in rows:
        out.append("| " + " | ".join(str(x).replace("|", "\\|") for x in r) + " |")
    return "\n".join(out)


def build_audit_report(ctx):
    raw_rows = ctx["raw_rows"]
    n = len(raw_rows)
    lines = []
    lines.append("# Data audit and missing-field report")
    lines.append("")
    lines.append(f"**{SAMPLE_LABEL}**")
    lines.append("")
    lines.append(f"- Source file: `{ctx['input_name']}` — {n} data rows, {len(EXPECTED_COLUMNS)} columns (header row 1; data rows numbered 2 to {n + 1}).")
    lines.append(f"- Audit date: {SAMPLE_DATE}")
    lines.append(f"- Output: {len(ctx['merged'])} cleaned rows after merging {ctx['merged_dupes']} duplicate rows.")
    lines.append("")
    lines.append("## Column audit")
    lines.append("")
    rows = []
    for col in EXPECTED_COLUMNS:
        vals = [collapse_ws(r.get(col, "")) for r in raw_rows]
        non_empty = [v for v in vals if v]
        blanks = n - len(non_empty)
        distinct = len(set(non_empty))
        rows.append([f"`{col}`", n - blanks, blanks, distinct])
    lines.append(md_table(["Column", "Populated", "Blank", "Distinct values"], rows))
    lines.append("")
    lines.append("## Format issues found in the source export")
    lines.append("")
    price_dollar = sum(1 for r in raw_rows if r.get("price", "").strip().startswith("$"))
    price_usd_prefix = sum(1 for r in raw_rows if "usd" in r.get("price", "").lower())
    price_plain = sum(1 for r in raw_rows if r.get("price", "").strip() and not r.get("price", "").strip().startswith("$") and "usd" not in r.get("price", "").lower())
    price_blank = sum(1 for r in raw_rows if not r.get("price", "").strip())
    weight_kg = sum(1 for r in raw_rows if "kg" in r.get("weight_g", "").lower())
    weight_g_suffix = sum(1 for r in raw_rows if re.search(r"\dg", r.get("weight_g", "").lower()))
    weight_plain = sum(1 for r in raw_rows if r.get("weight_g", "").strip() and "kg" not in r.get("weight_g", "").lower() and not re.search(r"\dg", r.get("weight_g", "").lower()))
    status_mixed = len(set(r.get("status", "").strip() for r in raw_rows if r.get("status", "").strip() and r.get("status", "").strip() not in ("active", "draft", "archived")))
    title_upper = sum(1 for r in raw_rows if r.get("title", "").strip() and r.get("title", "").strip().isupper())
    title_lower = sum(1 for r in raw_rows if r.get("title", "").strip() and r.get("title", "").strip().islower())
    title_ws = sum(1 for r in raw_rows if r.get("title", "") != collapse_ws(r.get("title", "")))
    title_blank = sum(1 for r in raw_rows if not r.get("title", "").strip())
    cat_blank = sum(1 for r in raw_rows if not r.get("category", "").strip())
    tag_sep_pipe = sum(1 for r in raw_rows if "|" in r.get("tags", ""))
    tag_upper = sum(1 for r in raw_rows if any(w.strip() != w.strip().lower() for w in re.split(r"[;,|]", r.get("tags", "")) if w.strip()))
    qty_units = sum(1 for r in raw_rows if "unit" in r.get("inventory_qty", "").lower())
    vendor_mixed = sum(1 for r in raw_rows if r.get("vendor", "").strip() and r.get("vendor", "").strip() != "Fern & Field")
    bad_barcode = sum(1 for r in raw_rows if r.get("barcode", "").strip() and not ean13_valid(r.get("barcode", "").strip()))
    lines.append(md_table(["Field", "Issue observed", "Rows"], [
        ["`price`", "Dollar sign prefix (`$18.00`)", price_dollar],
        ["`price`", "`USD` prefix (`USD 14.00`)", price_usd_prefix],
        ["`price`", "Plain number (`18`, `64.00`)", price_plain],
        ["`price`", "Blank", price_blank],
        ["`weight_g`", "Kilogram units (`0.42 kg`, `1.45 kg`)", weight_kg],
        ["`weight_g`", "Gram suffix (`420g`)", weight_g_suffix],
        ["`weight_g`", "Plain number (assumed grams)", weight_plain],
        ["`status`", "Mixed case values (`Active`, `ACTIVE`, `DRAFT`)", status_mixed],
        ["`title`", "ALL CAPS", title_upper],
        ["`title`", "all lowercase", title_lower],
        ["`title`", "Extra or leading/trailing whitespace", title_ws],
        ["`title`", "Blank", title_blank],
        ["`category`", "Blank", cat_blank],
        ["`tags`", "Pipe-separated instead of comma-separated", tag_sep_pipe],
        ["`tags`", "Contains uppercase words", tag_upper],
        ["`inventory_qty`", "Includes the word `units`", qty_units],
        ["`vendor`", "Vendor casing differs from `Fern & Field`", vendor_mixed],
        ["`barcode`", "Fails EAN-13 length or check digit", bad_barcode],
    ]))
    lines.append("")
    lines.append("## Missing required fields")
    lines.append("")
    lines.append("Required fields for this catalog: `sku`, `title`, `category_id`, `price`, `currency`, `status`. Nothing is guessed or imputed: a blank or unmappable required field leaves the row flagged `needs_review` with the specific flag listed below.")
    lines.append("")
    missing_rows = []
    for rec in ctx["merged"]:
        for flag in sorted(rec["flags"]):
            if flag.startswith("missing-") or flag.startswith("unmapped-"):
                field = flag.split("-", 1)[1]
                src = [str(m["source_row"]) for m in rec["members"] if flag in m["flags"]] or [str(rec["primary_row"])]
                raw_val = ""
                for m in rec["members"]:
                    if flag in m["flags"]:
                        raw_val = m["raw"].get("category" if field == "category" else field, "")
                        break
                missing_rows.append([flag, field, rec["values"]["sku"] or "(blank)", ", ".join(src), raw_val or "(blank)"])
    lines.append(md_table(["Flag", "Field", "SKU", "Source row(s)", "Raw value"], missing_rows))
    lines.append("")
    lines.append("## Missing optional fields")
    lines.append("")
    opt_rows = []
    for col in ["handle", "tags", "compare_at_price", "size", "color", "material", "weight_g", "barcode", "inventory_qty", "vendor", "image_url", "description"]:
        blank = sum(1 for r in raw_rows if not collapse_ws(r.get(col, "")))
        opt_rows.append([f"`{col}`", n - blank, blank])
    lines.append(md_table(["Optional field", "Populated", "Blank"], opt_rows))
    lines.append("")
    lines.append("## Duplicate and review summary")
    lines.append("")
    lines.append(f"- Duplicate rows merged: **{ctx['merged_dupes']}** across **{len(ctx['group_reports'])}** duplicate groups (see `category-mapping-and-duplicates.md`).")
    lines.append(f"- Output rows: **{len(ctx['merged'])}** — **{ctx['ready_count']}** ready to import and **{ctx['review_count']}** flagged `needs_review`.")
    lines.append(f"- Flag counts: " + ", ".join(f"`{k}` ({v})" for k, v in sorted(ctx["flag_counts"].items())) + ".")
    lines.append("")
    lines.append("## Follow-up actions for the client")
    lines.append("")
    lines.append("1. Fill the missing required fields listed above (price, status, title, currency, SKU) and confirm the category for the unmapped values before importing those rows.")
    lines.append("2. Resolve the `conflict-*` flags by confirming which value is correct; the primary row's value is kept in `clean-import.csv`.")
    lines.append("3. Decide on the possible-duplicate pair flagged `possible-duplicate:*` — merge or keep both.")
    lines.append("4. Correct or remove barcodes flagged `barcode-invalid` or `barcode-duplicate`.")
    lines.append("5. Rows with `review_status = ready` can be imported as-is; rows with `needs_review` should wait until the flags are cleared.")
    lines.append("")
    lines.append(f"_Prepared {SAMPLE_DATE} from fictional sample data. This report is data-quality documentation, not legal, tax or compliance advice._")
    return "\n".join(lines) + "\n"


def build_title_report(ctx):
    records = ctx["records"]
    merged = ctx["merged"]
    lines = []
    lines.append("# Standardized titles and attribute values")
    lines.append("")
    lines.append(f"**{SAMPLE_LABEL}**")
    lines.append("")
    lines.append(f"Rules applied to `{ctx['input_name']}` on {SAMPLE_DATE}. Every change is also recorded line by line in `change-log.csv`.")
    lines.append("")
    lines.append("## Title rules")
    lines.append("")
    lines.append("1. Trim and collapse repeated whitespace.")
    lines.append("2. Expand the abbreviation `w/` to `with`.")
    lines.append("3. Remove leading or trailing promotional noise words (`NEW`, `SALE`, `HOT ITEM`, `BEST SELLER`, `FREE SHIPPING`).")
    lines.append("4. Collapse an adjacent repeated word (`Bin Bin` → `Bin`).")
    lines.append("5. Convert ALL CAPS or all-lowercase titles to title case; short joining words stay lowercase and units (`oz`, `in`, `cm`, `mm`, `ml`, `qt`, `pk`, `l`) stay lowercase.")
    lines.append("6. Remove spaces before punctuation.")
    lines.append("7. Flag any title shorter than 10 or longer than 80 characters as `title-length-review` instead of inventing words.")
    lines.append("")
    rule_counts = Counter()
    for rec in records:
        for ch in rec["changes"]:
            if ch["field"] == "title":
                for r in ch["rule"].split("+"):
                    rule_counts[r] += 1
    lines.append("### Title rule counts (raw rows touched)")
    lines.append("")
    lines.append(md_table(["Rule", "Rows changed"], [[f"`{k}`", v] for k, v in sorted(rule_counts.items())]))
    lines.append("")
    lines.append("### Title examples (before → after)")
    lines.append("")
    seen = set()
    examples = []
    for rec in records:
        before = rec["raw"].get("title", "")
        after = rec["display"]["title"]
        if before != after and before.strip() and (before, after) not in seen:
            seen.add((before, after))
            examples.append([rec["source_row"], rec["display"]["sku"] or "(blank)", f"`{before}`", f"`{after}`" if after else "(blank — flagged)"])
    lines.append(md_table(["Source row", "SKU", "Before", "After"], examples[:16]))
    lines.append("")
    flagged_titles = [r for r in merged if "title-length-review" in r["flags"] or "missing-title" in r["flags"]]
    lines.append("### Titles flagged for review")
    lines.append("")
    if flagged_titles:
        rows = []
        for r in flagged_titles:
            flags = [f for f in sorted(r["flags"]) if f in ("title-length-review", "missing-title")]
            rows.append([r["values"]["sku"] or "(blank)", r["source_rows"], f"`{r['values']['title'] or ''}`", len(r["values"]["title"] or ""), ", ".join(flags)])
        lines.append(md_table(["SKU", "Source row(s)", "Standardized title", "Length", "Flag"], rows))
    else:
        lines.append("No titles were flagged.")
    lines.append("")
    lines.append("## Attribute rules")
    lines.append("")
    lines.append(md_table(["Field", "Rule", "Canonical values"], [
        ["`sku`", "Trim, remove internal spaces, uppercase", "`FF-####`"],
        ["`handle`", "Lowercase, spaces/underscores to hyphen, collapse repeated hyphens", "`lowercase-with-hyphens`"],
        ["`category`", "Map raw value or alias to the canonical three-level taxonomy", "See `taxonomy.json`"],
        ["`tags`", "Split on comma, semicolon or pipe; lowercase; spaces to hyphens; deduplicate and sort", "Comma-separated"],
        ["`price`, `compare_at_price`", "Strip `$`, `USD`, commas and spaces; round half-up to 2 decimals", "Decimal with 2 places"],
        ["`currency`", "Map aliases to ISO code", "`USD`"],
        ["`size`", "Map aliases (`8oz`, `8 OZ`, `sm`, `med`, `lg`, `4-pack`)", "See `taxonomy.json`"],
        ["`color`", "Map aliases (`charcoal grey`, `off white`, `navy blue`, `sage green`, `blush pink`)", "See `taxonomy.json`"],
        ["`material`", "Map aliases (`stone ware`, `organic cotton`, `wool blend`, `rPET`)", "See `taxonomy.json`"],
        ["`weight_g`", "Parse grams or kilograms (`0.42 kg` → 420; `420g` → 420) to whole grams", "Integer grams"],
        ["`barcode`", "Trim; validate 13 digits and EAN-13 check digit; flag invalid values", "13-digit EAN-13"],
        ["`status`", "Map case variants to lowercase enum", "`active`, `draft`, `archived`"],
        ["`inventory_qty`", "Strip the word `units`, parse integer", "Integer"],
        ["`vendor`", "Trim and normalize casing to `Fern & Field`", "`Fern & Field`"],
    ]))
    lines.append("")
    lines.append("### Attribute examples (before → after)")
    lines.append("")
    examples = []
    for rec in records:
        for field in ["sku", "handle", "price", "compare_at_price", "currency", "size", "color", "material", "weight_g", "status", "inventory_qty", "tags", "vendor", "barcode"]:
            before = rec["raw"].get(field, "")
            after = rec["display"][field]
            if before != after and before.strip():
                examples.append([rec["source_row"], rec["display"]["sku"] or "(blank)", f"`{field}`", f"`{before}`", f"`{after}`" if after else "(blank)"])
    lines.append(md_table(["Source row", "SKU", "Field", "Before", "After"], examples[:40]))
    lines.append("")
    lines.append("### Standardized attribute distribution (output rows)")
    lines.append("")
    dist_rows = []
    for field in ["size", "color", "material", "status", "currency"]:
        counts = Counter(r["values"][field] for r in merged if r["values"][field])
        dist_rows.append([f"`{field}`", ", ".join(f"{k} ({v})" for k, v in sorted(counts.items()))])
    lines.append(md_table(["Field", "Values across output rows"], dist_rows))
    lines.append("")
    lines.append(f"_Prepared {SAMPLE_DATE} from fictional sample data. Attribute values are normalized only when they match an approved alias in `taxonomy.json`; anything else is kept as-is and flagged, never guessed._")
    return "\n".join(lines) + "\n"


def build_category_report(ctx):
    merged = ctx["merged"]
    raw_rows = ctx["raw_rows"]
    records = ctx["records"]
    lines = []
    lines.append("# Category mapping and duplicate handling")
    lines.append("")
    lines.append(f"**{SAMPLE_LABEL}**")
    lines.append("")
    lines.append(f"Category mapping and duplicate decisions for `{ctx['input_name']}`, prepared {SAMPLE_DATE}. Canonical categories and aliases live in `taxonomy.json`; every decision is also written to `change-log.csv`.")
    lines.append("")
    lines.append("## Category mapping")
    lines.append("")
    lines.append("Raw category strings are matched case-insensitively against the canonical paths and approved aliases in `taxonomy.json` (with `>` and `/` separators normalized). Unmatched values are **not** guessed: the row keeps a blank `category_id` and is flagged `unmapped-category` and `needs_review`.")
    lines.append("")
    raw_counts = Counter(collapse_ws(r.get("category", "")) for r in raw_rows)
    rec_by_row = {rec["source_row"]: rec for rec in records}
    map_rows = []
    for raw_val, cnt in sorted(raw_counts.items(), key=lambda kv: (kv[0].lower(), kv[0])):
        if not raw_val:
            continue
        rec = next(r for r in records if collapse_ws(r["raw"].get("category", "")) == raw_val)
        if rec["values"]["category_path"]:
            map_rows.append([f"`{raw_val}`", f"`{rec['values']['category_id']}`", f"`{rec['values']['category_path']}`", cnt, "mapped"])
        else:
            map_rows.append([f"`{raw_val}`", "—", "—", cnt, "**unmapped → needs_review**"])
    lines.append(md_table(["Raw category value", "Category ID", "Canonical path", "Raw rows", "Result"], map_rows))
    lines.append("")
    unmapped = [r for r in merged if "unmapped-category" in r["flags"]]
    lines.append("### Unmapped categories flagged for the client")
    lines.append("")
    if unmapped:
        rows = []
        for r in unmapped:
            raws = sorted(set(m["raw"].get("category", "") for m in r["members"] if "unmapped-category" in m["flags"]))
            rows.append([r["values"]["sku"] or "(blank)", r["source_rows"], "; ".join(f"`{x}`" for x in raws), "Confirm the canonical category, then re-run the pipeline"])
        lines.append(md_table(["SKU", "Source row(s)", "Raw value(s)", "Action needed"], rows))
    else:
        lines.append("No categories were left unmapped.")
    lines.append("")
    lines.append("## Duplicate handling")
    lines.append("")
    lines.append("Duplicate match keys are checked in this order and rows sharing any key are merged into one output row:")
    lines.append("")
    lines.append("1. **Normalized SKU** — trim, remove spaces, uppercase.")
    lines.append("2. **Normalized handle** — lowercase slug.")
    lines.append("3. **Title + variant** — standardized title (case-insensitive) plus canonical size, color and material when all four are present.")
    lines.append("")
    lines.append("Merge rules: the most complete row (most populated fields, tie-break lowest source row) becomes the primary row. Blank fields in the primary are filled from the duplicate and logged as `fill-from-duplicate`. When both rows have a value and they differ, the primary value is kept, the difference is logged as `conflict-kept-primary` and the row is flagged `conflict-<field>` for the client to confirm. Tags are unioned across the group. Near-duplicates that share title, size and color but differ in material or SKU are flagged `possible-duplicate:*` and **not** merged.")
    lines.append("")
    lines.append(f"**Result:** {ctx['merged_dupes']} duplicate rows merged across {len(ctx['group_reports'])} groups; {len(raw_rows)} input rows → {len(merged)} output rows.")
    lines.append("")
    lines.append("### Duplicate groups merged")
    lines.append("")
    rows = []
    for i, grp in enumerate(sorted(ctx["group_reports"], key=lambda r: r["primary_row"]), start=1):
        member_rows = [str(m["source_row"]) for m in grp["members"]]
        filled = []
        conflicts = []
        for ch in ctx["change_entries"]:
            if ch["source_row"] in [m["source_row"] for m in grp["members"]]:
                if ch["action"] == "fill-from-duplicate":
                    filled.append(f"{ch['field']} from row {ch['source_row']}")
                elif ch["action"] == "conflict-kept-primary":
                    conflicts.append(f"{ch['field']}: kept `{ch['after']}` over `{ch['before']}` (row {ch['source_row']})")
        rows.append([f"D{i:02d}", grp["values"]["sku"] or "(blank)", grp["match_type"], ", ".join(member_rows), grp["duplicate_count"], "; ".join(sorted(filled)) or "—", "; ".join(sorted(conflicts)) or "—"])
    lines.append(md_table(["Group", "Primary SKU", "Match key", "Source rows", "Rows in group", "Fields filled from duplicate", "Conflicts kept for review"], rows))
    lines.append("")
    possible = [r for r in merged if any(f.startswith("possible-duplicate") for f in r["flags"])]
    lines.append("### Possible duplicates flagged, not merged")
    lines.append("")
    if possible:
        rows = []
        for r in possible:
            flags = [f for f in sorted(r["flags"]) if f.startswith("possible-duplicate")]
            rows.append([r["values"]["sku"] or "(blank)", r["source_rows"], r["values"]["title"], r["values"]["size"], r["values"]["color"], r["values"]["material"], "; ".join(flags)])
        lines.append(md_table(["SKU", "Source row(s)", "Title", "Size", "Color", "Material", "Flag"], rows))
        lines.append("")
        lines.append("These rows share the same standardized title, size and color but differ in material or SKU, so they were kept separate and flagged for a human decision.")
    else:
        lines.append("No possible-duplicate pairs were found.")
    lines.append("")
    lines.append("### Conflict flags")
    lines.append("")
    conflict_flags = sorted(set(f for r in merged for f in r["flags"] if f.startswith("conflict-")))
    if conflict_flags:
        rows = []
        for r in merged:
            cf = [f for f in sorted(r["flags"]) if f.startswith("conflict-")]
            if cf:
                rows.append([r["values"]["sku"] or "(blank)", r["source_rows"], ", ".join(cf), r["review_flags"]])
        lines.append(md_table(["SKU", "Source row(s)", "Conflict flags", "All flags"], rows))
    else:
        lines.append("No value conflicts were found between merged rows.")
    lines.append("")
    lines.append(f"_Prepared {SAMPLE_DATE} from fictional sample data._")
    return "\n".join(lines) + "\n"


def build_validation_report(ctx):
    lines = []
    lines.append("# Validation summary against import-schema.json")
    lines.append("")
    lines.append(f"**{SAMPLE_LABEL}**")
    lines.append("")
    lines.append(f"Validated `clean-import.csv` against `import-schema.json` on {SAMPLE_DATE}.")
    lines.append("")
    lines.append("## Row reconciliation")
    lines.append("")
    lines.append(f"- Input data rows: **{ctx['input_rows']}**")
    lines.append(f"- Duplicate rows merged: **{ctx['merged_dupes']}**")
    lines.append(f"- Output rows: **{len(ctx['merged'])}** ({ctx['input_rows']} − {ctx['merged_dupes']} = {len(ctx['merged'])})")
    lines.append(f"- Output rows `ready`: **{ctx['ready_count']}**; `needs_review`: **{ctx['review_count']}**")
    lines.append(f"- Source rows accounted for exactly once across `source_rows`: **{'PASS' if ctx['recon_ok'] else 'FAIL'}** ({len(ctx['all_source_rows'])} entries, expected {ctx['input_rows']})")
    lines.append("")
    lines.append("## Schema checks")
    lines.append("")
    rows = [[c["name"], "PASS" if c["ok"] else "FAIL", c["detail"]] for c in ctx["checks"]]
    lines.append(md_table(["Check", "Result", "Detail"], rows))
    lines.append("")
    lines.append("## Rows flagged `needs_review`")
    lines.append("")
    review = [r for r in ctx["merged"] if r["review_status"] == "needs_review"]
    if review:
        rows = []
        for r in review:
            rows.append([r["values"]["sku"] or "(blank)", r["source_rows"], r["review_flags"]])
        lines.append(md_table(["SKU", "Source row(s)", "Flags"], rows))
    else:
        lines.append("No rows needed review.")
    lines.append("")
    lines.append("## Column order in clean-import.csv")
    lines.append("")
    lines.append("`" + "`, `".join(OUTPUT_COLUMNS) + "`")
    lines.append("")
    lines.append("## Overall result")
    lines.append("")
    if ctx["validation_ok"]:
        lines.append(f"**PASS** — every schema check passed. The {len(ctx['merged'])}-row output reconciles to the {ctx['input_rows']}-row source export, all {ctx['ready_count']} ready rows satisfy every required field, and the {ctx['review_count']} remaining gaps are listed above as `needs_review` flags for the client.")
    else:
        lines.append("**FAIL** — see the failing checks above.")
    lines.append("")
    lines.append(f"_Prepared {SAMPLE_DATE} from fictional sample data. Validation covers structure, formats, uniqueness and reconciliation for this sample; it is not legal, tax or compliance advice._")
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description="Clean an e-commerce product export (fictional sample pipeline).")
    parser.add_argument("--input", default="source-export.csv")
    parser.add_argument("--output-dir", default=".")
    parser.add_argument("--taxonomy", default="taxonomy.json")
    parser.add_argument("--schema", default="import-schema.json")
    args = parser.parse_args()

    with open(args.input, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        header = reader.fieldnames or []
        raw_rows = list(reader)
    if header != EXPECTED_COLUMNS:
        print("ERROR: unexpected source columns:", header, file=sys.stderr)
        sys.exit(2)

    tax, cat_alias, attrs = load_taxonomy(args.taxonomy)
    with open(args.schema, encoding="utf-8") as f:
        schema = json.load(f)

    records = [normalize_record(raw, i + 2, cat_alias, attrs) for i, raw in enumerate(raw_rows)]
    merged, change_entries, group_reports = build_output(records)

    os.makedirs(args.output_dir, exist_ok=True)
    out_rows = [output_display(rec) for rec in merged]
    with open(os.path.join(args.output_dir, "clean-import.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=OUTPUT_COLUMNS)
        w.writeheader()
        for row in out_rows:
            w.writerow(row)

    change_entries.sort(key=lambda c: (c["source_row"], c["action"] != "normalize", c["field"], c["before"], c["after"]))
    with open(os.path.join(args.output_dir, "change-log.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["source_row", "sku", "field", "before", "after", "rule", "action"])
        w.writeheader()
        rec_by_row = {rec["source_row"]: rec for rec in records}
        for ch in change_entries:
            src = rec_by_row.get(ch["source_row"])
            sku = src["display"]["sku"] if src else ""
            w.writerow({"source_row": ch["source_row"], "sku": sku, "field": ch["field"], "before": ch["before"], "after": ch["after"], "rule": ch["rule"], "action": ch["action"]})

    checks, errors, _ = validate_against_schema(out_rows, schema)
    all_source_rows = [int(x) for r in out_rows for x in r["source_rows"].split(";")]
    recon_ok = sorted(all_source_rows) == list(range(2, len(raw_rows) + 2))
    checks.append({"name": "source-row reconciliation", "ok": recon_ok, "detail": f"{len(all_source_rows)} source-row entries cover rows 2..{len(raw_rows) + 1} exactly once"})
    flag_counts = Counter()
    for rec in merged:
        for fl in rec["flags"]:
            flag_counts[fl] += 1
    ctx = {
        "input_name": os.path.basename(args.input),
        "raw_rows": raw_rows,
        "input_rows": len(raw_rows),
        "records": records,
        "merged": merged,
        "group_reports": group_reports,
        "merged_dupes": sum(r["duplicate_count"] - 1 for r in merged),
        "change_entries": change_entries,
        "checks": checks,
        "errors": errors,
        "all_source_rows": all_source_rows,
        "recon_ok": recon_ok,
        "ready_count": sum(1 for r in merged if r["review_status"] == "ready"),
        "review_count": sum(1 for r in merged if r["review_status"] == "needs_review"),
        "flag_counts": dict(flag_counts),
    }
    ctx["validation_ok"] = all(c["ok"] for c in checks) and not errors
    write_reports(args.output_dir, ctx)

    print(f"input rows: {len(raw_rows)}")
    print(f"duplicate rows merged: {ctx['merged_dupes']} across {len(group_reports)} groups")
    print(f"output rows: {len(merged)} (ready {ctx['ready_count']}, needs_review {ctx['review_count']})")
    print(f"change-log entries: {len(change_entries)}")
    print("flags: " + ", ".join(f"{k}={v}" for k, v in sorted(flag_counts.items())))
    for c in checks:
        print(f"  [{'PASS' if c['ok'] else 'FAIL'}] {c['name']}: {c['detail']}")
    if not ctx["validation_ok"]:
        print("VALIDATION: FAIL")
        for e in errors:
            print("  ERROR:", e)
        sys.exit(1)
    print("VALIDATION: PASS")


if __name__ == "__main__":
    main()
