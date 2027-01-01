#!/usr/bin/env python3
"""Dry-run-first file cleanup and renaming tool for the Digital File Organization System.

Reads a folder tree plus a convention.json file, maps every file to a target folder
and target name, and prints (or writes) a full before/after plan. Nothing is moved or
renamed unless --apply is passed.

Usage:
  python cleanup_organize.py --source SAMPLE_DRIVE
  python cleanup_organize.py --source SAMPLE_DRIVE --output dry-run-preview.txt
  python cleanup_organize.py --source SAMPLE_DRIVE --apply --log cleanup-log.csv

Standard library only (Python 3.9+). No network access, no external packages.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import fnmatch
import json
import re
import shutil
import sys
from dataclasses import dataclass, field
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_CONFIG = HERE / "convention.json"

TOKEN_RE = re.compile(r"^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$")
ISO_DATE_RE = re.compile(r"(20\d{2})-(\d{2})-(\d{2})")
IPHONE_DATE_RE = re.compile(r"(20\d{2})-(\d{2})-(\d{2})[ _]at[ _](\d{2})[.\-](\d{2})")
COMPACT_DATE_RE = re.compile(r"^(20\d{2})(\d{2})(\d{2})_")


@dataclass
class PlanItem:
    source: Path
    rel_source: str
    action: str  # move, skip, conflict, unmapped
    reason: str = ""
    target_folder: str = ""
    target_name: str = ""
    date_source: str = ""
    original_name: str = ""
    note: str = ""


@dataclass
class CleanupPlan:
    source_root: Path
    items: list[PlanItem] = field(default_factory=list)
    skipped_dirs: int = 0

    def count(self, action: str) -> int:
        return sum(1 for item in self.items if item.action == action)


def load_config(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        config = json.load(handle)
    for key in ("folders", "clients", "projects", "document_types", "status_words", "extensions"):
        if key not in config:
            raise ValueError(f"convention.json is missing required key: {key}")
    return config


def clean_token(value: str, fallback: str) -> str:
    value = value.strip()
    if not value:
        return fallback
    value = re.sub(r"\s+", "-", value)
    value = re.sub(r"[^A-Za-z0-9-]", "", value)
    value = re.sub(r"-{2,}", "-", value).strip("-")
    if not value or not TOKEN_RE.match(value):
        return fallback
    return value


def contains_keyword(haystack: str, keyword: str) -> bool:
    keyword = keyword.lower()
    if " " in keyword:
        return keyword in haystack
    return re.search(rf"(?<![a-z0-9]){re.escape(keyword)}(?![a-z0-9])", haystack) is not None


def detect_date(text: str, mtime: dt.datetime, reference_date: str | None = None) -> tuple[str, str]:
    """Return (YYYY-MM-DD, date_source). Prefer dates in the name, then the configured reference date, then modified date."""
    match = IPHONE_DATE_RE.search(text) or ISO_DATE_RE.search(text)
    if match:
        year, month, day = match.group(1), match.group(2), match.group(3)
        try:
            return dt.date(int(year), int(month), int(day)).isoformat(), "filename"
        except ValueError:
            pass
    match = COMPACT_DATE_RE.search(text)
    if match:
        try:
            return dt.date(int(match.group(1)), int(match.group(2)), int(match.group(3))).isoformat(), "filename"
        except ValueError:
            pass
    if reference_date:
        try:
            return dt.date.fromisoformat(reference_date).isoformat(), "reference-date"
        except ValueError:
            pass
    return mtime.strftime("%Y-%m-%d"), "modified-date"


def detect_client(text: str, config: dict) -> str:
    for client in config["clients"]:
        for alias in client["aliases"]:
            if alias.lower() in text:
                return client["name"]
    return config["defaults"]["client"]


def detect_project(text: str, config: dict) -> str:
    for project in config["projects"]:
        for alias in project["aliases"]:
            if alias.lower() in text:
                return project["name"]
    return config["defaults"]["project"]


def detect_doc_type(text: str, config: dict) -> str:
    for doc in config["document_types"]:
        for alias in doc["aliases"]:
            if alias.lower() in text:
                return doc["name"]
    return config["defaults"]["document_type"]


def detect_status(text: str, config: dict) -> str:
    for status in config["status_words"]:
        for alias in status["aliases"]:
            if contains_keyword(text, alias.lower()):
                return status["name"]
    return config["defaults"]["status"]


def detect_category(rel_text: str, config: dict) -> str:
    for category in config["categories"]:
        for alias in category["source_aliases"]:
            if alias.lower() in rel_text:
                return category["folder"]
    return config["folders"]["inbox"]


def detect_version(text: str, config: dict) -> tuple[str, int]:
    match = re.search(r"(?:^|[^a-z0-9])v(\d{1,2})(?![0-9])", text)
    if match:
        return f"v{int(match.group(1)):02d}", int(match.group(1))
    return "v01", 1


def is_protected(rel_text: str, config: dict) -> bool:
    lowered = rel_text.lower()
    for pattern in config["protect"]:
        if fnmatch.fnmatch(lowered, pattern.lower()):
            return True
    return False


def is_skipped_dir(name: str, config: dict) -> bool:
    if name.startswith("."):
        return True
    return name in config["skip_dirs"]


def target_folder_for(category: str, config: dict, date_iso: str, client: str, project: str) -> str:
    year = date_iso[:4]
    clients_root = config["folders"]["clients"]
    projects_root = config["folders"]["projects"]
    finance_root = config["folders"]["finance"]
    if category == clients_root:
        return f"{clients_root}/{client}/{year}_{project}"
    if category == projects_root:
        return f"{projects_root}/{year}_{project}"
    if category == finance_root:
        return f"{finance_root}/{year}"
    return category


def build_plan(source_root: Path, config: dict) -> CleanupPlan:
    plan = CleanupPlan(source_root=source_root)
    allowed_ext = {ext.lower() for ext in config["extensions"]}
    seen_targets: dict[str, str] = {}

    all_paths = sorted(
        (p for p in source_root.rglob("*") if p.is_file()),
        key=lambda p: p.relative_to(source_root).as_posix().lower(),
    )
    for path in all_paths:
        rel = path.relative_to(source_root)
        parts = rel.parts
        if any(is_skipped_dir(part, config) for part in parts[:-1]) or parts[-1].startswith("."):
            plan.skipped_dirs += 0 if parts[-1].startswith(".") else 1
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel.as_posix(),
                    action="skip",
                    reason="hidden file" if parts[-1].startswith(".") else "inside skipped folder",
                )
            )
            continue

        rel_text = rel.as_posix()
        lower_name = path.name.lower()
        if is_protected(rel_text, config):
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel_text,
                    action="skip",
                    reason="protected by convention.json protect list",
                )
            )
            continue

        ext = path.suffix.lower()
        if ext not in allowed_ext:
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel_text,
                    action="unmapped",
                    reason=f"extension '{ext or '(none)'}' is not in the allowed list",
                )
            )
            continue

        mtime = dt.datetime.fromtimestamp(path.stat().st_mtime)
        search_text = rel_text.lower()
        date_iso, date_source = detect_date(lower_name, mtime, config.get("reference_date"))
        client = detect_client(search_text, config)
        project = detect_project(search_text, config)
        doc_type = detect_doc_type(lower_name, config)
        status = detect_status(lower_name.replace(path.suffix.lower(), ""), config)
        version, _ = detect_version(lower_name.replace(path.suffix.lower(), ""), config)
        category = detect_category(search_text, config)
        folder = target_folder_for(category, config, date_iso, client, project)

        tokens = [
            date_iso,
            clean_token(client, "Studio"),
            clean_token(project, "General"),
            clean_token(doc_type, "File"),
            clean_token(status, "Draft"),
            version,
        ]
        target_name = "_".join(tokens) + ext
        target_rel = f"{folder}/{target_name}"
        key = target_rel.lower()

        original_name = path.name
        if original_name == target_name and rel.parts[0] == folder.split("/")[0] and rel.as_posix() == target_rel:
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel_text,
                    action="skip",
                    reason="already follows the convention",
                    target_folder=folder,
                    target_name=target_name,
                    date_source=date_source,
                    original_name=original_name,
                )
            )
            continue

        if key in seen_targets:
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel_text,
                    action="conflict",
                    reason=f"target name already claimed by {seen_targets[key]}",
                    target_folder=folder,
                    target_name=target_name,
                    date_source=date_source,
                    original_name=original_name,
                )
            )
            continue

        if (source_root / target_rel).exists() and (source_root / target_rel).resolve() != path.resolve():
            plan.items.append(
                PlanItem(
                    source=path,
                    rel_source=rel_text,
                    action="conflict",
                    reason="a file already exists at the target path",
                    target_folder=folder,
                    target_name=target_name,
                    date_source=date_source,
                    original_name=original_name,
                )
            )
            continue

        seen_targets[key] = rel_text
        plan.items.append(
            PlanItem(
                source=path,
                rel_source=rel_text,
                action="move",
                target_folder=folder,
                target_name=target_name,
                date_source=date_source,
                original_name=original_name,
            )
        )
    return plan


def render_plan(plan: CleanupPlan, config: dict, source_label: str) -> str:
    lines: list[str] = []
    lines.append("DRY RUN — no files will be changed (pass --apply to execute)" if True else "")
    lines.append(f"Source: {source_label}")
    lines.append(f"Files scanned: {len(plan.items)}")
    lines.append("")
    for item in plan.items:
        if item.action == "move":
            lines.append(f"[MOVE    ] {item.rel_source}")
            lines.append(f"        -> {item.target_folder}/{item.target_name}")
            if item.date_source == "modified-date":
                lines.append("           note: no date in filename; modified date used")
            elif item.date_source == "reference-date":
                lines.append("           note: no date in filename; workspace reference date used")
        elif item.action == "skip":
            lines.append(f"[SKIP    ] {item.rel_source}  ({item.reason})")
        elif item.action == "conflict":
            lines.append(f"[CONFLICT] {item.rel_source}  ({item.reason})")
            lines.append(f"           wanted: {item.target_folder}/{item.target_name}")
            lines.append("           action: left untouched; rename one source file or add a protect rule, then re-run")
        elif item.action == "unmapped":
            lines.append(f"[UNMAPPED] {item.rel_source}  ({item.reason})")
            lines.append("           action: left untouched; move manually or add the extension to convention.json")
    lines.append("")
    moves = plan.count("move")
    skips = plan.count("skip")
    conflicts = plan.count("conflict")
    unmapped = plan.count("unmapped")
    lines.append("Summary")
    lines.append(f"  Files scanned: {len(plan.items)}")
    lines.append(f"  Move + rename: {moves}")
    lines.append(f"  Skipped:       {skips}")
    lines.append(f"  Conflicts:     {conflicts}")
    lines.append(f"  Unmapped:      {unmapped}")
    if conflicts or unmapped:
        lines.append("  Result: preview complete with items needing a decision before --apply.")
    else:
        lines.append("  Result: preview complete with no conflicts or unmapped files.")
    return "\n".join(lines) + "\n"


def apply_plan(plan: CleanupPlan, source_root: Path, log_path: Path | None) -> tuple[int, int]:
    moved = 0
    skipped = 0
    rows: list[list[str]] = []
    for item in plan.items:
        if item.action != "move":
            skipped += 1
            rows.append(["", item.action, item.rel_source, "", "", item.reason])
            continue
        destination = source_root / item.target_folder / item.target_name
        if destination.exists():
            skipped += 1
            rows.append(["", "conflict-kept-original", item.rel_source, "", "", "target exists at apply time"])
            continue
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(item.source), str(destination))
        moved += 1
        rows.append(
            [
                dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "moved",
                item.rel_source,
                (Path(item.target_folder) / item.target_name).as_posix(),
                item.date_source,
                "",
            ]
        )
    if log_path:
        log_path.parent.mkdir(parents=True, exist_ok=True)
        with log_path.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.writer(handle)
            writer.writerow(["timestamp", "action", "source", "target", "date_source", "note"])
            writer.writerows(rows)
    return moved, skipped


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Dry-run-first file cleanup for the Digital File Organization System")
    parser.add_argument("--source", required=True, help="Root folder to organise")
    parser.add_argument("--config", default=str(DEFAULT_CONFIG), help="Path to convention.json")
    parser.add_argument("--apply", action="store_true", help="Actually move/rename files (default is dry-run)")
    parser.add_argument("--output", help="Write the dry-run preview to this text file")
    parser.add_argument("--log", help="Write a CSV change log during --apply (default: cleanup-log.csv next to the source)")
    args = parser.parse_args(argv)

    source_root = Path(args.source).resolve()
    if not source_root.is_dir():
        print(f"ERROR: source folder not found: {source_root}", file=sys.stderr)
        return 2
    config = load_config(Path(args.config))
    plan = build_plan(source_root, config)
    preview = render_plan(plan, config, args.source)

    if not args.apply:
        if args.output:
            out_path = Path(args.output)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(preview, encoding="utf-8")
            print(f"Wrote dry-run preview: {out_path}")
        else:
            print(preview, end="")
        return 0

    if not args.log:
        log_path = source_root.parent / "cleanup-log.csv"
    else:
        log_path = Path(args.log)
    moved, skipped = apply_plan(plan, source_root, log_path)
    print(f"APPLIED: {moved} file(s) moved/renamed, {skipped} skipped, log: {log_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
