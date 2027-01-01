#!/usr/bin/env python3
"""Data room document indexing and renaming tool.

Scans a folder of documents, classifies each file against the rules in
folder-map.json, detects exact duplicates by SHA-256, extracts document dates
from file names (falling back to the file modified date), assigns stable DocIDs
and builds a rename plan. Dry run by default: nothing is copied or renamed
unless --apply is passed, and source files are never modified or deleted.

Usage:
    python3 rename-data-room.py --source source-files
    python3 rename-data-room.py --source source-files \
        --inventory document-inventory.csv \
        --duplicates duplicate-check-report.md \
        --preview rename-plan-preview.txt
    python3 rename-data-room.py --source source-files --apply \
        --dest data-room-clean --log rename-log.csv

Standard library only (Python 3.9+).
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import shutil
import sys
from datetime import date, datetime
from pathlib import Path

MONTHS = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9, "oct": 10,
    "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}

STATUS_KEYWORDS = [
    ("unsigned", "unsigned"),
    ("redline", "redline"),
    ("draft", "draft"),
    ("superseded", "superseded"),
    ("executed", "executed"),
    ("signed", "signed"),
    ("reviewed", "reviewed"),
    ("final", "final"),
    ("export", "export"),
]

DUPLICATE_PENALTIES = ("(1)", "(2)", "(3)", "copy", "scan", "duplicate", "backup", "old")

INVENTORY_COLUMNS = [
    "source_path", "filename", "extension", "size_bytes", "sha256",
    "modified_date", "category", "folder", "doc_type", "title",
    "document_date", "date_basis", "status", "version", "duplicate_group",
    "canonical_source_path", "duplicate_of_doc_id", "doc_id",
    "proposed_filename", "proposed_path", "action", "notes",
]


def slugify(value: str) -> str:
    value = value.strip().lower().replace("&", " and ")
    value = re.sub(r"[^a-z0-9]+", "-", value)
    value = re.sub(r"-{2,}", "-", value)
    return value.strip("-") or "document"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def parse_status(filename: str, default: str) -> str:
    lowered = filename.lower()
    for keyword, status in STATUS_KEYWORDS:
        if re.search(rf"(^|[^a-z]){re.escape(keyword)}([^a-z]|$)", lowered):
            return status
    return default


def parse_version(filename: str, default: int = 1) -> int:
    match = re.search(r"(?:^|[^a-z0-9])v(\d{1,2})(?:[^0-9]|$)", filename.lower())
    return int(match.group(1)) if match else default


def parse_date(filename: str, modified: date) -> tuple[str, str]:
    stem = filename.rsplit(".", 1)[0]
    match = re.search(r"(20\d{2})[-_. ](\d{1,2})[-_. ](\d{1,2})", stem)
    if match:
        year, month, day = (int(part) for part in match.groups())
        if 1 <= month <= 12 and 1 <= day <= 31:
            try:
                return date(year, month, day).isoformat(), "filename"
            except ValueError:
                pass
    match = re.search(r"\b([A-Za-z]{3,9})[\s._-]+(20\d{2})\b", stem)
    if match and match.group(1).lower() in MONTHS:
        month = MONTHS[match.group(1).lower()]
        year = int(match.group(2))
        return date(year, month, 1).isoformat(), "filename month (day set to 01)"
    match = re.search(r"(20\d{2})[-_. ](0[1-9]|1[0-2])(?![0-9])", stem)
    if match:
        year, month = int(match.group(1)), int(match.group(2))
        return date(year, month, 1).isoformat(), "filename month (day set to 01)"
    return modified.isoformat(), "file modified date (confirm with document)"


def classify(filename: str, rules: list[dict], categories: dict) -> dict | None:
    lowered = filename.lower()
    for rule in rules:
        if all(token in lowered for token in rule["match"]):
            return rule
    return None


def duplicate_rank(item: dict) -> tuple[int, str]:
    lowered = item["filename"].lower()
    penalty = sum(1 for token in DUPLICATE_PENALTIES if token in lowered)
    return penalty, lowered


def scan(source: Path) -> list[dict]:
    files = []
    for path in sorted(source.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(source).as_posix()
        parts = path.relative_to(source).parts
        if any(part.startswith(".") for part in parts) or path.name in {"Thumbs.db", "desktop.ini"}:
            continue
        stat = path.stat()
        files.append({
            "source_path": rel,
            "filename": path.name,
            "extension": path.suffix.lower().lstrip("."),
            "size_bytes": stat.st_size,
            "sha256": sha256_file(path),
            "modified_date": datetime.fromtimestamp(stat.st_mtime).date().isoformat(),
            "mtime_epoch": stat.st_mtime,
            "abs_path": path,
        })
    return files


def build(source: Path, map_path: Path) -> tuple[list[dict], dict]:
    config = json.loads(map_path.read_text(encoding="utf-8"))
    categories = {cat["id"]: cat for cat in config["categories"]}
    rules = config["rules"]
    files = scan(source)

    # 1. Classify every file.
    for item in files:
        rule = classify(item["filename"], rules, categories)
        if rule is None:
            item.update({
                "category": "99_Unsorted",
                "folder": categories["99_Unsorted"]["folder"],
                "doc_type": "Misc",
                "title": slugify(Path(item["filename"]).stem),
                "status": "review",
                "version": 1,
                "notes": "No classification rule matched; confirm category and document type manually.",
                "unmapped": True,
            })
        else:
            item.update({
                "category": rule["category"],
                "folder": categories[rule["category"]]["folder"],
                "doc_type": rule["doc_type"],
                "title": rule.get("title") or slugify(Path(item["filename"]).stem),
                "status": parse_status(item["filename"], rule.get("default_status", "final")),
                "version": parse_version(item["filename"], int(rule.get("default_version", 1))),
                "notes": "",
                "unmapped": False,
            })
        doc_date, basis = parse_date(item["filename"], date.fromisoformat(item["modified_date"]))
        item["document_date"] = doc_date
        item["date_basis"] = basis

    # 2. Exact duplicates by SHA-256.
    by_hash: dict[str, list[dict]] = {}
    for item in files:
        by_hash.setdefault(item["sha256"], []).append(item)
    duplicate_groups = []
    for sha, group in by_hash.items():
        if len(group) < 2:
            continue
        ordered = sorted(group, key=duplicate_rank)
        canonical = ordered[0]
        duplicate_groups.append({"sha256": sha, "canonical": canonical, "members": ordered})
    duplicate_groups.sort(key=lambda g: g["canonical"]["filename"].lower())
    for index, group in enumerate(duplicate_groups, start=1):
        group["id"] = f"DUP-{index:02d}"
        canonical = group["canonical"]
        for member in group["members"]:
            member["duplicate_group"] = group["id"]
            member["canonical_source_path"] = canonical["source_path"]
            if member is canonical:
                member["is_duplicate"] = False
            else:
                member["is_duplicate"] = True
                member["action"] = "exclude-duplicate"
                member["notes"] = (
                    f"Exact duplicate of {canonical['source_path']} (identical SHA-256); "
                    "excluded from the cleaned data room, original left untouched."
                )
    for item in files:
        item.setdefault("duplicate_group", "")
        item.setdefault("canonical_source_path", item["source_path"] if item["sha256"] in by_hash and len(by_hash[item["sha256"]]) > 1 else "")
        item.setdefault("is_duplicate", False)

    # 3. Near-duplicate / version check on canonical documents.
    canonical_docs = [item for item in files if not item["is_duplicate"]]
    version_groups: dict[tuple, list[dict]] = {}
    for item in canonical_docs:
        key = (item["category"], item["doc_type"], item["title"].lower(), item["extension"])
        version_groups.setdefault(key, []).append(item)
    near_duplicates = []
    for key, group in version_groups.items():
        if len(group) < 2:
            continue
        ordered = sorted(group, key=lambda x: (x["document_date"], x["mtime_epoch"], x["filename"].lower()))
        latest = ordered[-1]
        near_duplicates.append({"key": key, "members": ordered, "latest": latest})
        for older in ordered[:-1]:
            if older["status"] in {"final", "executed", "signed", "reviewed", "export"}:
                older["status"] = "superseded"
            note = (
                f"Older version of the same document ({older['document_date']}); "
                f"newer file in collection: {latest['source_path']} ({latest['document_date']}). "
                "Confirm which version is authoritative before sharing."
            )
            older["notes"] = (older["notes"] + " " + note).strip()

    # 4. Assign DocIDs to canonical documents in a stable order.
    category_order = {cat["id"]: idx for idx, cat in enumerate(config["categories"])}
    canonical_docs.sort(key=lambda x: (
        category_order.get(x["category"], 99),
        x["document_date"],
        x["doc_type"].lower(),
        x["title"].lower(),
        x["source_path"].lower(),
    ))
    for index, item in enumerate(canonical_docs, start=1):
        item["doc_id"] = f"DR-{index:03d}"
        code = categories[item["category"]]["code"]
        parts = [
            item["doc_id"], code, item["doc_type"], slugify(item["title"]),
            item["document_date"], item["status"], f"v{item['version']:02d}",
        ]
        safe = [re.sub(r"[^A-Za-z0-9._-]", "-", part) for part in parts]
        item["proposed_filename"] = "_".join(safe) + ("." + item["extension"] if item["extension"] else "")
        item["proposed_path"] = f"{item['folder']}/{item['proposed_filename']}"
        if item.get("unmapped"):
            item["action"] = "review"
        else:
            item["action"] = "copy-rename"

    # 5. Fill duplicate cross-references now that DocIDs exist.
    doc_id_by_source = {item["source_path"]: item["doc_id"] for item in canonical_docs}
    for item in files:
        if item["is_duplicate"]:
            item["duplicate_of_doc_id"] = doc_id_by_source.get(item["canonical_source_path"], "")
            item["doc_id"] = ""
            item["proposed_filename"] = ""
            item["proposed_path"] = ""
        else:
            item["duplicate_of_doc_id"] = ""

    files.sort(key=lambda x: x["source_path"].lower())
    meta = {
        "categories": categories,
        "duplicate_groups": duplicate_groups,
        "near_duplicates": near_duplicates,
        "canonical_docs": canonical_docs,
        "config": config,
    }
    return files, meta


def write_inventory(path: Path, files: list[dict]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=INVENTORY_COLUMNS, extrasaction="ignore")
        writer.writeheader()
        for item in files:
            row = {key: item.get(key, "") for key in INVENTORY_COLUMNS}
            row["version"] = f"v{item['version']:02d}"
            writer.writerow(row)


def write_duplicate_report(path: Path, files: list[dict], meta: dict) -> None:
    canonical_docs = meta["canonical_docs"]
    dup_groups = meta["duplicate_groups"]
    near = meta["near_duplicates"]
    dup_copies = [item for item in files if item["is_duplicate"]]
    review = [item for item in files if item.get("action") == "review"]
    lines = []
    lines.append("# Duplicate Check Report — Cedarline Analytics Sample Collection")
    lines.append("")
    lines.append("**SAMPLE DATA — FICTIONAL CLIENT.** Generated by `rename-data-room.py` from `source-files/`.")
    lines.append("")
    lines.append("## Method")
    lines.append("")
    lines.append("- Every file in the collection is hashed with SHA-256. Files with the same hash are exact duplicates regardless of file name.")
    lines.append("- When a hash group has more than one file, the canonical copy is chosen by penalising copy-style names (`(1)`, `(2)`, `copy`, `scan`, `backup`) and then alphabetical order; the other copies are flagged `exclude-duplicate` and left untouched in the source.")
    lines.append("- Files that share a category, document type, title and extension but have different hashes are treated as versions of the same document: the newest by document date (then modified date) stays active and older ones are marked `superseded` for review.")
    lines.append("- Name-only similarity is never used to delete anything: every flagged file still appears in `document-inventory.csv`.")
    lines.append("")
    lines.append("## Summary")
    lines.append("")
    lines.append("| Check | Count |")
    lines.append("| --- | --- |")
    lines.append(f"| Files scanned | {len(files)} |")
    lines.append(f"| Unique documents retained | {len(canonical_docs)} |")
    lines.append(f"| Exact duplicate copies excluded | {len(dup_copies)} |")
    lines.append(f"| Exact duplicate groups | {len(dup_groups)} |")
    lines.append(f"| Version (near-duplicate) groups | {len(near)} |")
    lines.append(f"| Files flagged for manual review | {len(review)} |")
    lines.append("")
    lines.append("## Exact duplicates (identical SHA-256)")
    lines.append("")
    if dup_groups:
        lines.append("| Group | SHA-256 (first 12) | Canonical copy kept | DocID | Excluded copies |")
        lines.append("| --- | --- | --- | --- | --- |")
        for group in dup_groups:
            canonical = group["canonical"]
            excluded = ", ".join(f"`{m['source_path']}`" for m in group["members"] if m is not canonical)
            lines.append(
                f"| {group['id']} | `{group['sha256'][:12]}` | `{canonical['source_path']}` | "
                f"{canonical.get('doc_id', '')} | {excluded} |"
            )
    else:
        lines.append("No exact duplicates were found.")
    lines.append("")
    lines.append("## Versions of the same document (different content)")
    lines.append("")
    if near:
        lines.append("| Document | Files in date order | Kept as current | Action |")
        lines.append("| --- | --- | --- | --- |")
        for group in near:
            members = group["members"]
            names = "; ".join(f"`{m['source_path']}` ({m['document_date']})" for m in members)
            latest = group["latest"]
            older = [m for m in members if m is not latest]
            older_docs = ", ".join(m.get("doc_id", "") for m in older)
            action = f"Kept `{latest['source_path']}` as {latest.get('doc_id', '')}; marked {older_docs} as superseded — confirm with the client."
            doc_label = f"{group['key'][1]} / {group['key'][2]}"
            lines.append(f"| {doc_label} | {names} | {latest.get('doc_id', '')} | {action} |")
    else:
        lines.append("No version groups were detected.")
    lines.append("")
    lines.append("## Manual review flags")
    lines.append("")
    if review:
        for item in review:
            lines.append(f"- `{item['source_path']}` — no classification rule matched; placed in `99_Unsorted/` as {item.get('doc_id', '')} pending confirmation.")
    else:
        lines.append("No files required manual review.")
    lines.append("")
    lines.append("## Notes for the client")
    lines.append("")
    lines.append("- Exact duplicate copies are not copied into the cleaned data room; the canonical file is renamed and filed instead.")
    lines.append("- Nothing in this report was deleted or modified. Review `rename-plan-preview.txt` before applying.")
    lines.append("- A duplicate check is a content-hash check, not a legal or records-retention review. Confirm with counsel which version may be shared with investors.")
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def write_preview(path: Path, files: list[dict], meta: dict) -> None:
    canonical_docs = meta["canonical_docs"]
    copy_docs = [item for item in canonical_docs if item.get("action") == "copy-rename"]
    dup_copies = [item for item in files if item["is_duplicate"]]
    review = [item for item in files if item.get("action") == "review"]
    lines = []
    lines.append("RENAME PLAN PREVIEW (dry run — no files were copied, renamed or deleted)")
    lines.append("Source: source-files/")
    lines.append("")
    lines.append("== COPY + RENAME (canonical documents) ==")
    for item in copy_docs:
        lines.append(f"[COPY] {item['source_path']}")
        lines.append(f"    -> {item['proposed_path']}  ({item['doc_id']}, {item['document_date']}, {item['status']})")
    lines.append("")
    lines.append("== SKIP (exact duplicate copies — excluded from cleaned data room) ==")
    for item in dup_copies:
        lines.append(f"[SKIP] {item['source_path']}  (duplicate of {item['canonical_source_path']}, group {item['duplicate_group']})")
    lines.append("")
    lines.append("== REVIEW (unmapped — needs manual confirmation) ==")
    for item in review:
        lines.append(f"[REVIEW] {item['source_path']}  -> {item['proposed_path']}")
    lines.append("")
    lines.append("== SUMMARY ==")
    lines.append(f"files scanned: {len(files)}")
    lines.append(f"copy + rename: {len(copy_docs)}")
    lines.append(f"skip duplicates: {len(dup_copies)}")
    lines.append(f"manual review: {len(review)}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def apply_plan(dest: Path, log_path: Path, files: list[dict]) -> int:
    log_rows = []
    copied = 0
    for item in files:
        if item.get("action") not in {"copy-rename", "review"}:
            continue
        target = dest / item["proposed_path"]
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists():
            if sha256_file(target) != item["sha256"]:
                print(f"ERROR: target exists with different content: {target}", file=sys.stderr)
                return 1
            action = "already-present"
        else:
            shutil.copy2(item["abs_path"], target)
            action = "copied"
            copied += 1
        log_rows.append({
            "action": action,
            "doc_id": item.get("doc_id", ""),
            "source_path": item["source_path"],
            "destination_path": item["proposed_path"],
            "sha256": item["sha256"],
            "size_bytes": item["size_bytes"],
            "document_date": item["document_date"],
            "status": item["status"],
        })
    with log_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=[
            "action", "doc_id", "source_path", "destination_path", "sha256",
            "size_bytes", "document_date", "status",
        ])
        writer.writeheader()
        writer.writerows(log_rows)
    print(f"Applied plan: {copied} files copied to {dest}; log written to {log_path}")
    print("Source files were not modified or deleted.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Index and rename data room documents (dry run by default).")
    parser.add_argument("--source", required=True, help="Folder containing the document collection")
    parser.add_argument("--map", default="folder-map.json", help="Path to folder-map.json rule file")
    parser.add_argument("--inventory", help="Write the document inventory CSV to this path")
    parser.add_argument("--duplicates", help="Write the duplicate check report (Markdown) to this path")
    parser.add_argument("--preview", help="Write the rename plan preview (text) to this path")
    parser.add_argument("--apply", action="store_true", help="Copy and rename files into --dest (source is untouched)")
    parser.add_argument("--dest", help="Destination folder for the cleaned data room (required with --apply)")
    parser.add_argument("--log", default="rename-log.csv", help="CSV log path written with --apply")
    args = parser.parse_args()

    source = Path(args.source)
    map_path = Path(args.map)
    if not source.is_dir():
        print(f"ERROR: source folder not found: {source}", file=sys.stderr)
        return 1
    if not map_path.is_file():
        print(f"ERROR: rule file not found: {map_path}", file=sys.stderr)
        return 1
    if args.apply and not args.dest:
        print("ERROR: --apply requires --dest", file=sys.stderr)
        return 1

    files, meta = build(source, map_path)

    if args.inventory:
        write_inventory(Path(args.inventory), files)
    if args.duplicates:
        write_duplicate_report(Path(args.duplicates), files, meta)
    if args.preview:
        write_preview(Path(args.preview), files, meta)

    canonical_docs = meta["canonical_docs"]
    copy_docs = [item for item in canonical_docs if item.get("action") == "copy-rename"]
    dup_copies = [item for item in files if item["is_duplicate"]]
    review = [item for item in files if item.get("action") == "review"]

    if args.apply:
        code = apply_plan(Path(args.dest), Path(args.log), files)
        if code != 0:
            return code
    else:
        print("DRY RUN — no files were copied, renamed or deleted.")
        for item in copy_docs:
            print(f"[COPY] {item['source_path']} -> {item['proposed_path']}")
        for item in dup_copies:
            print(f"[SKIP] {item['source_path']} (duplicate of {item['canonical_source_path']})")
        for item in review:
            print(f"[REVIEW] {item['source_path']} -> {item['proposed_path']}")
        print(f"\nScanned {len(files)} files: {len(copy_docs)} copy + rename, "
              f"{len(dup_copies)} duplicates skipped, {len(review)} for manual review.")
        if not any([args.inventory, args.duplicates, args.preview]):
            print("Pass --apply --dest <folder> to copy and rename, or --preview <file> to save this plan.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
