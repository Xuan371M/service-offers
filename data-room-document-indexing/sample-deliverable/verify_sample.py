#!/usr/bin/env python3
"""Offline validator for the Cedarline Analytics data room sample deliverable.

Checks that the inventory, duplicate report, rename preview, missing-document
report and index workbook are complete and internally consistent, and that every
fixture file is labelled as fictional sample data. Standard library only.

Usage: python3 verify_sample.py
Exits 0 when every check passes, 1 otherwise.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS = {"m": NS_MAIN}
ALLOWED_STATUSES = {"executed", "signed", "final", "reviewed", "draft", "redline", "unsigned", "superseded", "export", "review"}
EXPECTED_FILES = [
    "README.md", "document-inventory.csv", "duplicate-check-report.md",
    "naming-convention.md", "folder-map.md", "folder-map.json", "index.xlsx",
    "rename-data-room.py", "renaming-checklist.md", "rename-plan-preview.txt",
    "missing-document-report.md", "missing-documents.csv", "verify_sample.py",
]
PLACEHOLDER_RE = re.compile(r"lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b", re.I)
failures: list[str] = []
checks: list[str] = []


def check(condition: bool, message: str) -> None:
    if condition:
        checks.append(message)
    else:
        failures.append(message)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_xlsx(path: Path) -> dict:
    with zipfile.ZipFile(path) as zf:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", NS):
                shared.append("".join(t.text or "" for t in si.iter(f"{{{NS_MAIN}}}t")))
        wb = ET.fromstring(zf.read("xl/workbook.xml"))
        rels = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        relmap = {rel.get("Id"): rel.get("Target") for rel in rels}
        sheets = {}
        for sheet in wb.find("m:sheets", NS):
            name = sheet.get("name")
            rid = sheet.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
            target = relmap[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            sheets[name] = target
        result = {}
        for name, target in sheets.items():
            root = ET.fromstring(zf.read(target))
            rows = {}
            for row in root.iter(f"{{{NS_MAIN}}}row"):
                row_num = int(row.get("r"))
                cells = {}
                for cell in row.findall("m:c", NS):
                    ref = cell.get("r")
                    col = "".join(ch for ch in ref if ch.isalpha())
                    ctype = cell.get("t")
                    v = cell.find("m:v", NS)
                    f = cell.find("m:f", NS)
                    value = None
                    if ctype == "s" and v is not None:
                        value = shared[int(v.text)]
                    elif ctype == "inlineStr":
                        inline = cell.find("m:is", NS)
                        value = "".join(t.text or "" for t in inline.iter()) if inline is not None else ""
                    elif v is not None:
                        value = v.text
                    cells[col] = {"value": value, "formula": f.text if f is not None else None}
                rows[row_num] = cells
            result[name] = rows
    return result


def excel_serial_to_date(serial: str) -> str:
    days = int(float(serial))
    return (date(1899, 12, 30) + timedelta(days=days)).isoformat()


def main() -> int:
    # 1. Required files exist.
    for rel in EXPECTED_FILES:
        check((HERE / rel).is_file(), f"file exists: {rel}")
    source_dir = HERE / "source-files"
    check(source_dir.is_dir(), "source-files/ fixture folder exists")

    # 2. Folder map parses and categories are complete.
    folder_map = json.loads((HERE / "folder-map.json").read_text(encoding="utf-8"))
    category_ids = [c["id"] for c in folder_map["categories"]]
    check(len(category_ids) == 8, f"folder-map.json has 8 categories (found {len(category_ids)})")
    check(all(c.get("code") and c.get("folder") and c.get("purpose") for c in folder_map["categories"]), "every category has code, folder and purpose")
    check(all(r["category"] in category_ids for r in folder_map["rules"]), "every classification rule points at a known category")

    # 3. Inventory matches the fixture exactly.
    inventory = list(csv.DictReader((HERE / "document-inventory.csv").open(encoding="utf-8")))
    actual_files = sorted(p.relative_to(HERE).as_posix() for p in source_dir.rglob("*") if p.is_file())
    inv_paths = sorted("source-files/" + r["source_path"] for r in inventory)
    check(len(actual_files) == 48, f"fixture has 48 files (found {len(actual_files)})")
    check(inv_paths == actual_files, "inventory lists every fixture file exactly once")
    hash_ok = size_ok = 0
    for row in inventory:
        path = HERE / "source-files" / row["source_path"]
        if path.is_file():
            if sha256_file(path) == row["sha256"]:
                hash_ok += 1
            if str(path.stat().st_size) == row["size_bytes"]:
                size_ok += 1
    check(hash_ok == len(inventory), f"inventory SHA-256 matches disk for all {len(inventory)} files ({hash_ok})")
    check(size_ok == len(inventory), f"inventory size matches disk for all {len(inventory)} files ({size_ok})")

    actions = Counter(r["action"] for r in inventory)
    canonical = sorted([r for r in inventory if r["action"] in {"copy-rename", "review"}], key=lambda r: r["doc_id"])
    duplicates = [r for r in inventory if r["action"] == "exclude-duplicate"]
    check(actions["copy-rename"] == 40 and actions["review"] == 1, f"actions: 40 copy-rename + 1 review (found {actions['copy-rename']} + {actions['review']})")
    check(len(duplicates) == 7, f"7 exact duplicate copies excluded (found {len(duplicates)})")
    check(len(canonical) == 41, f"41 unique documents retained (found {len(canonical)})")
    expected_ids = [f"DR-{i:03d}" for i in range(1, 42)]
    check([r["doc_id"] for r in canonical] == expected_ids, "DocIDs are sequential DR-001 to DR-041")

    by_path = {r["source_path"]: r for r in inventory}
    dup_ok = True
    for row in duplicates:
        canon = by_path.get(row["canonical_source_path"])
        if not canon or canon["sha256"] != row["sha256"] or canon["action"] == "exclude-duplicate":
            dup_ok = False
        if row["duplicate_of_doc_id"] != canon["doc_id"]:
            dup_ok = False
        if row["duplicate_group"] != canon["duplicate_group"] or not row["duplicate_group"]:
            dup_ok = False
    check(dup_ok, "every duplicate row shares hash, group and canonical DocID with a retained document")

    pattern_ok = True
    for row in canonical:
        if row["status"] not in ALLOWED_STATUSES:
            pattern_ok = False
        try:
            datetime.fromisoformat(row["document_date"])
        except ValueError:
            pattern_ok = False
        if not row["date_basis"]:
            pattern_ok = False
        expected_prefix = f"{row['doc_id']}_{next(c['code'] for c in folder_map['categories'] if c['id'] == row['category'])}_{row['doc_type']}_"
        if not row["proposed_filename"].startswith(expected_prefix):
            pattern_ok = False
        if f"_{row['document_date']}_{row['status']}_v" not in row["proposed_filename"]:
            pattern_ok = False
        if not re.match(r"^DR-\d{3}_[A-Z]+_[A-Za-z0-9-]+_[a-z0-9-]+_\d{4}-\d{2}-\d{2}_[a-z]+_v\d{2}\.[a-z0-9]+$", row["proposed_filename"]):
            pattern_ok = False
        if row["proposed_path"] != f"{row['folder']}/{row['proposed_filename']}":
            pattern_ok = False
    check(pattern_ok, "every proposed filename follows the documented pattern and matches its inventory fields")

    # 4. Rename preview and duplicate report match the inventory.
    preview = (HERE / "rename-plan-preview.txt").read_text(encoding="utf-8")
    check(preview.count("[COPY] ") == 40, f"preview has 40 [COPY] lines (found {preview.count('[COPY] ')})")
    check(preview.count("[SKIP] ") == 7, f"preview has 7 [SKIP] lines (found {preview.count('[SKIP] ')})")
    check(preview.count("[REVIEW] ") == 1, f"preview has 1 [REVIEW] line (found {preview.count('[REVIEW] ')})")
    check("files scanned: 48" in preview and "copy + rename: 40" in preview and "manual review: 1" in preview, "preview summary counts match the inventory")
    check(all(r["proposed_path"] in preview for r in canonical), "every retained document appears in the rename preview")

    dup_report = (HERE / "duplicate-check-report.md").read_text(encoding="utf-8")
    groups = sorted({r["duplicate_group"] for r in inventory if r["duplicate_group"]})
    check(len(groups) == 7 and all(g in dup_report for g in groups), "duplicate report lists all 7 duplicate groups")
    check("| Files scanned | 48 |" in dup_report and "| Unique documents retained | 41 |" in dup_report and "| Exact duplicate copies excluded | 7 |" in dup_report, "duplicate report summary counts match")
    check("cap table 2026-01.xlsx" in dup_report and "superseded" in dup_report, "duplicate report documents the cap table version finding")

    # 5. Missing-document report matches missing-documents.csv.
    missing = list(csv.DictReader((HERE / "missing-documents.csv").open(encoding="utf-8")))
    missing_report = (HERE / "missing-document-report.md").read_text(encoding="utf-8")
    status_counts = Counter(r["status"] for r in missing)
    priority_counts = Counter(r["priority"] for r in missing)
    check(len(missing) == 12, f"missing-documents.csv has 12 open items (found {len(missing)})")
    check(set(status_counts) <= {"missing", "partial", "pending"}, "missing-document statuses are missing/partial/pending")
    check(set(priority_counts) <= {"High", "Medium", "Low"}, "missing-document priorities are High/Medium/Low")
    check(all(r["item_id"] in missing_report for r in missing), "missing-document report names every CSV item")
    check(f"| Missing | {status_counts['missing']} |" in missing_report, f"report missing count matches CSV ({status_counts['missing']})")
    check(f"| Partial (draft, unsigned or redline only) | {status_counts['partial']} |" in missing_report, f"report partial count matches CSV ({status_counts['partial']})")
    check(f"| Pending (not yet issued) | {status_counts['pending']} |" in missing_report, f"report pending count matches CSV ({status_counts['pending']})")
    check(f"| High | {priority_counts['High']} |" in missing_report and f"| Medium | {priority_counts['Medium']} |" in missing_report and f"| Low | {priority_counts['Low']} |" in missing_report, "report priority counts match CSV")
    check("not legal" in missing_report.lower() and "not legal advice" in missing_report.lower(), "missing-document report carries a not-legal-advice disclaimer")

    # 6. Index workbook matches inventory and has live formulas.
    wb = read_xlsx(HERE / "index.xlsx")
    check(set(["Index", "Categories", "Duplicates", "Missing"]) <= set(wb), f"index.xlsx has Index, Categories, Duplicates, Missing sheets (found {sorted(wb)})")
    index = wb["Index"]
    header = [index[4][col]["value"] for col in "ABCDEFGHIJKLMNOPQRS" if col in index[4]]
    check(header[:7] == ["DocID", "Category", "Folder", "Document type", "Title", "New filename", "Document date"], "Index header row matches the documented columns")
    data_rows = [index[r] for r in sorted(index) if r > 4]
    check(len(data_rows) == 41, f"Index sheet has 41 data rows (found {len(data_rows)})")
    index_ok = True
    for i, row in enumerate(data_rows):
        expected = canonical[i]
        if row["A"]["value"] != expected["doc_id"]:
            index_ok = False
        if row["B"]["value"] != expected["category"]:
            index_ok = False
        if row["F"]["value"] != expected["proposed_filename"]:
            index_ok = False
        if not row["G"]["value"] or excel_serial_to_date(row["G"]["value"]) != expected["document_date"]:
            index_ok = False
        if row["I"]["value"] != expected["status"]:
            index_ok = False
        if not row["K"].get("formula"):
            index_ok = False
        if row["R"]["value"] != expected["action"]:
            index_ok = False
    check(index_ok, "Index rows match inventory DocID, category, filename, date, status, action and carry the days formula")
    formula_cells = sum(1 for name in wb for row in wb[name].values() for cell in row.values() if cell.get("formula"))
    check(formula_cells >= 60, f"index.xlsx contains live formulas ({formula_cells} formula cells)")
    error_cells = [(name, col, cell["value"]) for name, rows in wb.items() for row in rows.values() for col, cell in row.items() if isinstance(cell.get("value"), str) and cell["value"].startswith("#")]
    check(not error_cells, f"no formula error literals in index.xlsx ({error_cells[:3]})")
    categories_sheet = wb["Categories"]
    cat_formulas = [categories_sheet[r].get("E", {}).get("formula") or "" for r in range(5, 13)]
    check(all("COUNTIF" in f for f in cat_formulas), "Categories sheet counts documents with COUNTIF formulas")
    check("SUM(" in (categories_sheet[13].get("E", {}).get("formula") or ""), "Categories sheet total uses a SUM formula")
    dup_sheet_rows = [r for r in wb["Duplicates"] if r > 4]
    check(len(dup_sheet_rows) == 14, f"Duplicates sheet has 14 rows (canonical + excluded for 7 groups; found {len(dup_sheet_rows)})")
    missing_sheet_rows = [r for r in wb["Missing"] if r > 4 and wb["Missing"][r].get("A", {}).get("value", "").startswith("MD-")]
    check(len(missing_sheet_rows) == 12, f"Missing sheet lists 12 open items (found {len(missing_sheet_rows)})")
    missing_ids_sheet = [wb["Missing"][r]["A"]["value"] for r in missing_sheet_rows]
    check(missing_ids_sheet == [m["item_id"] for m in missing], "Missing sheet item order matches missing-documents.csv")

    # 7. No placeholder text; sample data labelled in every fixture file.
    text_files = [p for p in HERE.iterdir() if p.is_file() and p.suffix in {".md", ".csv", ".txt", ".json", ".py"} and p.name != "verify_sample.py"]
    placeholder_hits = [(p.name, m.group(0)) for p in text_files for m in PLACEHOLDER_RE.finditer(p.read_text(encoding="utf-8", errors="ignore"))]
    check(not placeholder_hits, f"no lorem/TODO/TBD/FIXME text in sample deliverables ({placeholder_hits[:3]})")
    token_hits = [p.name for p in text_files if "{{" in p.read_text(encoding="utf-8", errors="ignore")]
    check(not token_hits, f"no unresolved template tokens inside sample-deliverable ({token_hits})")

    unlabeled = []
    for path in source_dir.rglob("*"):
        if not path.is_file():
            continue
        marked = False
        if path.suffix.lower() in {".docx", ".xlsx"}:
            with zipfile.ZipFile(path) as zf:
                marked = any(b"SAMPLE DATA" in zf.read(name) for name in zf.namelist())
        else:
            marked = b"SAMPLE DATA" in path.read_bytes()
        if not marked:
            unlabeled.append(path.relative_to(source_dir).as_posix())
    check(not unlabeled, f"every fixture file contains the SAMPLE DATA label ({unlabeled[:3]})")

    # 8. Naming convention and folder map docs cover the required topics.
    naming = (HERE / "naming-convention.md").read_text(encoding="utf-8")
    for token in ["DocID", "CategoryCode", "DocType", "Title", "YYYY-MM-DD", "Status", "v<NN>", "superseded", "edge case"]:
        check(token.lower() in naming.lower(), f"naming-convention.md covers {token}")
    check(naming.count("| `") >= 10, "naming-convention.md includes at least 10 before/after examples")
    folder_md = (HERE / "folder-map.md").read_text(encoding="utf-8")
    check(all(c in folder_md for c in category_ids), "folder-map.md lists every category folder")
    checklist = (HERE / "renaming-checklist.md").read_text(encoding="utf-8")
    check(checklist.count("- [ ]") >= 12, f"renaming-checklist.md has at least 12 checklist items (found {checklist.count('- [ ]')})")
    readme = (HERE / "README.md").read_text(encoding="utf-8")
    check("fictional" in readme.lower() and "sample" in readme.lower(), "README labels the sample data as fictional")

    total = len(checks) + len(failures)
    for line in checks:
        print(f"PASS  {line}")
    for line in failures:
        print(f"FAIL  {line}")
    print(f"\n{len(checks)}/{total} checks passed")
    if failures:
        print(f"{len(failures)} check(s) failed")
        return 1
    print("Sample deliverable verified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
