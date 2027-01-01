#!/usr/bin/env python3
"""rename_organize.py — rule-based file renamer and sorter with dry-run preview, undo log and tests.

Default mode is a dry run: nothing is moved or renamed, and the script prints the full plan.
Pass --apply to execute the plan and write an undo log CSV; pass --undo <log.csv> to reverse it.

Dependencies: Python 3.9+ standard library only (no third-party packages).
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import sys
import unicodedata
from pathlib import Path

VERSION = "1.0.0"

MONTHS = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}
MONTH_ALT = "|".join(sorted(MONTHS, key=len, reverse=True))

REQUIRED_CONFIG_KEYS = [
    "filename_template",
    "date_format",
    "sort_folders",
    "clients",
    "types",
]


def load_config(path: str | Path) -> dict:
    """Load and validate the JSON convention file."""
    config_path = Path(path)
    if not config_path.is_file():
        raise SystemExit(f"error: config file not found: {config_path}")
    try:
        config = json.loads(config_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"error: config is not valid JSON: {exc}") from exc
    missing = [key for key in REQUIRED_CONFIG_KEYS if key not in config]
    if missing:
        raise SystemExit(f"error: config is missing required key(s): {', '.join(missing)}")
    if "{date}" not in config["filename_template"] or "{type}" not in config["filename_template"]:
        raise SystemExit("error: filename_template must include {date} and {type}")
    if not isinstance(config["clients"], list) or not isinstance(config["types"], list):
        raise SystemExit("error: clients and types must be lists")
    config.setdefault("missing_date", "mtime")
    config.setdefault("unassigned_client", "Unassigned")
    config.setdefault("default_type", "other")
    config.setdefault("default_description", "document")
    config.setdefault("max_description_length", 40)
    config.setdefault("recursive", True)
    config.setdefault("protected_prefixes", ["_", "~$"])
    config.setdefault("protected_dirs", ["protected", "_archive"])
    config.setdefault("system_files", ["thumbs.db", "desktop.ini", ".ds_store"])
    config.setdefault("duplicate_policy", "skip")
    config.setdefault("conflict_suffix", "__{n}")
    config.setdefault("numeric_date_order", "mdy")
    config.setdefault("destination_root", "sorted")
    return config


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize(text: str) -> str:
    """Lowercase, turn & into 'and', and reduce every other separator to a single space."""
    text = text.lower().replace("&", " and ")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def slugify(text: str, max_length: int | None = None) -> str:
    """Lowercase ASCII slug with hyphens; used for filenames and folder names."""
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = re.sub(r"-{2,}", "-", text).strip("-")
    if max_length and len(text) > max_length:
        text = text[:max_length].rstrip("-")
    return text


def _valid_date(year: int, month: int, day: int) -> dt.date | None:
    try:
        return dt.date(year, month, day)
    except ValueError:
        return None


def parse_date_from_name(name: str, numeric_order: str = "mdy") -> tuple[dt.date | None, str]:
    """Find the first valid date in a filename. Returns (date, matched_text)."""
    stem = Path(name).stem

    def search(pattern: str, builder):
        for match in re.finditer(pattern, stem, flags=re.IGNORECASE):
            result = builder(match)
            if result is not None:
                return result, match.group(0)
        return None, ""

    # 1. ISO-style: 2026-03-14, 2026_03_14, 2026.03.14
    def iso(m):
        return _valid_date(int(m.group(1)), int(m.group(2)), int(m.group(3)))

    found, text = search(r"(?<!\d)(20\d{2})[-_.](\d{1,2})[-_.](\d{1,2})(?!\d)", iso)
    if found:
        return found, text

    # 2. Compact: 20260314
    def compact(m):
        return _valid_date(int(m.group(1)), int(m.group(2)), int(m.group(3)))

    found, text = search(r"(?<!\d)(20\d{2})(\d{2})(\d{2})(?!\d)", compact)
    if found:
        return found, text

    # 3. Numeric with separators: 04-05-2026 (order set by numeric_date_order)
    def numeric(m):
        a, b, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if numeric_order == "dmy":
            return _valid_date(year, b, a)
        return _valid_date(year, a, b)

    found, text = search(r"(?<!\d)(\d{1,2})[-_.](\d{1,2})[-_.](20\d{2})(?!\d)", numeric)
    if found:
        return found, text

    # 4. Month name first: March 14, 2026 / Mar 14 2026
    def month_first(m):
        month = MONTHS[m.group(1).lower()]
        return _valid_date(int(m.group(3)), month, int(m.group(2)))

    found, text = search(rf"(?<![a-z])({MONTH_ALT})\.?\s+(\d{{1,2}})(?:st|nd|rd|th)?,?\s+(20\d{{2}})(?![a-z0-9])", month_first)
    if found:
        return found, text

    # 5. Day first: 14 March 2026
    def day_first(m):
        month = MONTHS[m.group(2).lower()]
        return _valid_date(int(m.group(3)), month, int(m.group(1)))

    found, text = search(rf"(?<!\d)(\d{{1,2}})(?:st|nd|rd|th)?\s+({MONTH_ALT})\.?,?\s+(20\d{{2}})(?![a-z0-9])", day_first)
    if found:
        return found, text

    return None, ""


def _alias_pattern(alias: str) -> re.Pattern:
    words = normalize(alias).split()
    phrase = r"\s+".join(re.escape(word) for word in words)
    return re.compile(rf"(?<![a-z0-9]){phrase}(?![a-z0-9])")


def detect_client(name: str, clients: list[dict]) -> tuple[str | None, str, list[str]]:
    """Match the longest client alias in the filename. Returns (client_name, matched_text, flags)."""
    norm = normalize(Path(name).stem)
    candidates = []
    for index, client in enumerate(clients):
        aliases = [client["name"], *client.get("aliases", [])]
        best_for_client = None
        for alias in aliases:
            if not normalize(alias):
                continue
            match = _alias_pattern(alias).search(norm)
            if match and (best_for_client is None or len(match.group(0)) > len(best_for_client)):
                best_for_client = match.group(0)
        if best_for_client:
            candidates.append((len(best_for_client), index, client["name"], best_for_client))
    if not candidates:
        return None, "", []
    candidates.sort(key=lambda item: (-item[0], item[1]))
    best = candidates[0]
    flags = []
    if len(candidates) > 1 and candidates[1][0] == best[0] and candidates[1][2] != best[2]:
        flags.append("multiple client matches — check client")
    return best[2], best[3], flags


def detect_type(name: str, types: list[dict], default_type: str) -> tuple[str, str, list[str]]:
    """Match a type by keyword first, then by extension. Returns (type, matched_keyword, flags)."""
    stem_norm = normalize(Path(name).stem)
    ext = Path(name).suffix.lower().lstrip(".")
    for entry in types:
        for keyword in entry.get("keywords", []):
            if not normalize(keyword):
                continue
            if _alias_pattern(keyword).search(stem_norm):
                return entry["name"], keyword, []
    for entry in types:
        if ext and ext in [e.lower().lstrip(".") for e in entry.get("extensions", [])]:
            return entry["name"], "", []
    return default_type, "", ["no type keyword or extension match — default type used"]


def remove_phrase(stem: str, phrase: str) -> str:
    """Remove every whole-word occurrence of a phrase from a filename stem (case-insensitive).
    The word "and" also matches an ampersand so "Maple & Main" and "Maple and Main" both match."""
    words = normalize(phrase).split()
    if not words:
        return stem
    tokens = [r"(?:and|&)" if w == "and" else re.escape(w) for w in words]
    pattern = re.compile(r"(?<![A-Za-z0-9])" + r"[^A-Za-z0-9]+".join(tokens) + r"(?![A-Za-z0-9])", re.IGNORECASE)
    return pattern.sub(" ", stem)


def build_description(stem: str, date_text: str, client_alias: str, type_keyword: str, type_name: str, types: list[dict], config: dict) -> str:
    """Use leftover filename words as the description slug."""
    work = stem
    if date_text:
        work = work.replace(date_text, " ")
    if client_alias:
        # The alias was matched against the normalized name; remove it with a flexible separator pattern.
        work = remove_phrase(work, client_alias)
    keywords = []
    if type_keyword:
        keywords.append(type_keyword)
    for entry in types:
        if entry["name"] == type_name:
            keywords.extend(entry.get("keywords", []))
    for keyword in sorted(set(keywords), key=len, reverse=True):
        work = remove_phrase(work, keyword)
    desc = slugify(work, max_length=config["max_description_length"])
    return desc or slugify(config["default_description"]) or "document"


def is_protected(rel_parts: tuple[str, ...], filename: str, config: dict) -> str | None:
    """Return a skip reason when a file or folder is protected/system/hidden."""
    lower_name = filename.lower()
    if lower_name in [s.lower() for s in config["system_files"]]:
        return "system file skipped"
    if filename.startswith("."):
        return "hidden file skipped"
    for prefix in config["protected_prefixes"]:
        if filename.startswith(prefix):
            return f"protected prefix '{prefix}' skipped"
    for part in rel_parts[:-1]:
        if part.startswith("."):
            return "hidden folder skipped"
        if part.lower() in [d.lower() for d in config["protected_dirs"]]:
            return f"protected folder '{part}' skipped"
    return None


def format_target_name(template: str, values: dict) -> str:
    return template.format(**values)


def plan_moves(source: Path, dest_root: Path, config: dict, recursive: bool | None = None) -> list[dict]:
    """Build the complete rename/move plan without touching the filesystem."""
    source = source.resolve()
    dest_root = dest_root.resolve()
    if not source.exists():
        raise SystemExit(f"error: source folder not found: {source}")
    if not source.is_dir():
        raise SystemExit(f"error: source must be a folder: {source}")
    if dest_root == source:
        raise SystemExit("error: destination root must be different from the source folder")

    use_recursive = config["recursive"] if recursive is None else recursive
    files: list[Path] = []
    for root, dirs, names in os.walk(source):
        root_path = Path(root)
        # Never walk into the destination folder, hidden folders or protected folders.
        pruned = []
        for d in sorted(dirs):
            full = root_path / d
            if full.resolve() == dest_root or dest_root in full.resolve().parents:
                continue
            if d.startswith("."):
                continue
            pruned.append(d)
        dirs[:] = pruned
        for name in sorted(names):
            files.append(root_path / name)
        if not use_recursive:
            break
    files.sort(key=lambda p: p.relative_to(source).as_posix().lower())

    plan: list[dict] = []
    planned_targets: dict[Path, dict] = {}
    clients = config["clients"]
    types = config["types"]
    date_format = config["date_format"]

    for src in files:
        rel = src.relative_to(source)
        entry = {
            "source": src,
            "source_rel": rel.as_posix(),
            "action": "SKIP",
            "target": None,
            "target_rel": "",
            "date": "",
            "date_source": "",
            "client": "",
            "type": "",
            "description": "",
            "flags": [],
            "skip_reason": "",
            "sha256": "",
            "size": 0,
        }
        plan.append(entry)
        protected_reason = is_protected(rel.parts, src.name, config)
        if protected_reason:
            entry["skip_reason"] = protected_reason
            continue
        if src.is_symlink():
            entry["skip_reason"] = "symlink skipped (not moved automatically)"
            continue
        if not src.is_file():
            entry["skip_reason"] = "not a regular file"
            continue

        entry["size"] = src.stat().st_size
        entry["sha256"] = sha256_file(src)

        date_value, date_text = parse_date_from_name(src.name, config["numeric_date_order"])
        if date_value is None:
            if config["missing_date"] == "mtime":
                date_value = dt.datetime.fromtimestamp(src.stat().st_mtime).date()
                entry["date_source"] = "mtime"
                entry["flags"].append("no date in filename — used file modified date")
            else:
                entry["date_source"] = "none"
                entry["flags"].append("no date in filename — marked undated")
        else:
            entry["date_source"] = "filename"
        date_str = date_value.strftime(date_format) if date_value else "undated"
        entry["date"] = date_str

        client_name, client_alias, client_flags = detect_client(src.name, clients)
        entry["flags"].extend(client_flags)
        if client_name is None:
            client_name = config["unassigned_client"]
            entry["flags"].append("no client match — placed under Unassigned")
        entry["client"] = client_name

        type_name, type_keyword, type_flags = detect_type(src.name, types, config["default_type"])
        entry["type"] = type_name
        entry["flags"].extend(type_flags)

        description = build_description(src.stem, date_text, client_alias, type_keyword, type_name, types, config)
        entry["description"] = description

        ext = src.suffix.lower()
        values = {
            "date": date_str,
            "client": slugify(client_name) or "unassigned",
            "type": slugify(type_name) or "other",
            "description": description,
            "ext": ext,
            "ext_no_dot": ext.lstrip("."),
            "year": date_str[:4] if date_value else "undated",
            "month": date_str[:7] if date_value else "undated",
        }
        filename = format_target_name(config["filename_template"], values)

        folder_values = {
            "client": slugify(client_name) or "unassigned",
            "type": slugify(type_name) or "other",
            "year": values["year"],
            "month": values["month"],
            "date": date_str,
        }
        parts = [folder_values.get(key, "") for key in config["sort_folders"]]
        parts = [p for p in parts if p]
        target_dir = dest_root.joinpath(*parts) if parts else dest_root
        target = target_dir / filename

        if target == src:
            entry["skip_reason"] = "already organized (name and folder match)"
            entry["target"] = target
            entry["target_rel"] = target.relative_to(dest_root).as_posix()
            continue

        # Collision with a file already in the destination tree.
        if target.exists():
            existing_hash = sha256_file(target)
            if existing_hash == entry["sha256"]:
                entry["skip_reason"] = f"duplicate of existing file {target.relative_to(dest_root).as_posix()}"
                entry["target"] = target
                entry["target_rel"] = target.relative_to(dest_root).as_posix()
                continue
            entry["flags"].append("name conflict with a different file — added numeric suffix")
            target = _disambiguate(target, entry, planned_targets, config)
        elif target in planned_targets:
            other = planned_targets[target]
            if other["sha256"] == entry["sha256"]:
                entry["skip_reason"] = f"duplicate of {other['source_rel']} in this batch"
                entry["target"] = target
                entry["target_rel"] = target.relative_to(dest_root).as_posix()
                continue
            entry["flags"].append("name conflict with a different file — added numeric suffix")
            target = _disambiguate(target, entry, planned_targets, config)

        entry["target"] = target
        entry["target_rel"] = target.relative_to(dest_root).as_posix()
        if src.parent == target.parent:
            entry["action"] = "RENAME"
        elif src.name == target.name:
            entry["action"] = "MOVE"
        else:
            entry["action"] = "RENAME+MOVE"
        planned_targets[target] = entry

    return plan


def _disambiguate(target: Path, entry: dict, planned_targets: dict, config: dict) -> Path:
    """Return a free path by adding __2, __3, ... before the extension."""
    n = 2
    while True:
        suffix = config["conflict_suffix"].format(n=n)
        candidate = target.with_name(f"{target.stem}{suffix}{target.suffix}")
        if not candidate.exists() and candidate not in planned_targets:
            return candidate
        n += 1


def render_plan(plan: list[dict], source: Path, dest_root: Path) -> str:
    """Render the human-readable dry-run preview report."""
    lines = []
    def display(p: Path) -> str:
        try:
            rel = os.path.relpath(p)
        except ValueError:
            return str(p)
        return rel if not rel.startswith("..") else str(p)

    lines.append("RENAME & ORGANIZE — DRY-RUN PREVIEW")
    lines.append("=" * 78)
    lines.append(f"Source folder:      {display(source)}")
    lines.append(f"Destination root:   {display(dest_root)}")
    lines.append("Mode:               DRY RUN — no files were moved or renamed")
    lines.append("")
    moves = [p for p in plan if p["action"] != "SKIP"]
    skips = [p for p in plan if p["action"] == "SKIP"]
    counts = {k: sum(1 for p in plan if p["action"] == k) for k in ["RENAME", "MOVE", "RENAME+MOVE", "SKIP"]}
    lines.append(f"Files scanned: {len(plan)} | RENAME: {counts['RENAME']} | MOVE: {counts['MOVE']} | RENAME+MOVE: {counts['RENAME+MOVE']} | SKIP: {counts['SKIP']}")
    lines.append("")

    lines.append("PLANNED RENAMES AND MOVES")
    lines.append("-" * 78)
    if not moves:
        lines.append("(none)")
    for i, item in enumerate(moves, 1):
        lines.append(f"{i:>3}. [{item['action']}] {item['source_rel']}")
        lines.append(f"     -> {dest_root.name}/{item['target_rel']}")
        meta = f"date={item['date']} ({item['date_source']}) | client={item['client']} | type={item['type']} | description={item['description']}"
        lines.append(f"     {meta}")
        if item["flags"]:
            lines.append(f"     FLAGS: {'; '.join(item['flags'])}")
    lines.append("")

    lines.append("SKIPPED FILES")
    lines.append("-" * 78)
    if not skips:
        lines.append("(none)")
    for i, item in enumerate(skips, 1):
        lines.append(f"{i:>3}. {item['source_rel']}")
        lines.append(f"     reason: {item['skip_reason']}")
        if item["flags"]:
            lines.append(f"     flags: {'; '.join(item['flags'])}")
    lines.append("")

    lines.append("EDGE-CASE SUMMARY")
    lines.append("-" * 78)
    edge_cases = {
        "duplicate files skipped (same content)": [p for p in plan if "duplicate" in p["skip_reason"]],
        "name conflicts resolved with a numeric suffix": [p for p in plan if any("name conflict" in f for f in p["flags"])],
        "files with no client match": [p for p in plan if any("no client match" in f for f in p["flags"])],
        "files with no date in the name (mtime or undated)": [p for p in plan if any("no date in filename" in f for f in p["flags"])],
        "files with no type match (default type)": [p for p in plan if any("no type keyword" in f for f in p["flags"])],
        "protected, hidden or system files skipped": [p for p in plan if p["skip_reason"] and ("skipped" in p["skip_reason"]) and "duplicate" not in p["skip_reason"] and "already organized" not in p["skip_reason"]],
    }
    for label, items in edge_cases.items():
        lines.append(f"- {label}: {len(items)}")
        for item in items:
            detail = item["skip_reason"] or "; ".join(item["flags"]) or item["target_rel"]
            lines.append(f"    * {item['source_rel']} -> {detail}")
    lines.append("")
    lines.append("Next step: review this preview, then run the same command with --apply to execute and write an undo log.")
    return "\n".join(lines) + "\n"


def apply_plan(plan: list[dict], log_path: Path) -> tuple[int, int, int]:
    """Execute planned moves and write the undo log CSV. Returns (moved, skipped, errors)."""
    log_path.parent.mkdir(parents=True, exist_ok=True)
    moved = skipped = errors = 0
    timestamp = dt.datetime.now().replace(microsecond=0).isoformat()
    with log_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(["timestamp", "action", "original_path", "new_path", "size_bytes", "sha256", "note"])
        for item in plan:
            if item["action"] == "SKIP":
                skipped += 1
                continue
            src: Path = item["source"]
            target: Path = item["target"]
            try:
                if not src.exists():
                    raise FileNotFoundError(f"source disappeared: {src}")
                if target.exists():
                    if sha256_file(target) == item["sha256"]:
                        skipped += 1
                        continue
                    raise FileExistsError(f"target appeared during apply: {target}")
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(src), str(target))
                writer.writerow([timestamp, item["action"], str(src), str(target), item["size"], item["sha256"], "; ".join(item["flags"])])
                fh.flush()
                moved += 1
            except OSError as exc:
                errors += 1
                print(f"error: could not move {src} -> {target}: {exc}", file=sys.stderr)
    return moved, skipped, errors


def undo_log(log_path: Path) -> tuple[int, int, int]:
    """Reverse the moves recorded in an undo log. Returns (restored, skipped, errors)."""
    if not log_path.is_file():
        raise SystemExit(f"error: undo log not found: {log_path}")
    with log_path.open("r", newline="", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    restored = skipped = errors = 0
    for row in reversed(rows):
        original = Path(row["original_path"])
        current = Path(row["new_path"])
        if not current.exists():
            if original.exists():
                skipped += 1
                print(f"skip: already back at original path: {original}")
            else:
                errors += 1
                print(f"error: file missing for undo: {current}", file=sys.stderr)
            continue
        if original.exists():
            if sha256_file(original) == row.get("sha256", ""):
                skipped += 1
                print(f"skip: original path already holds identical file: {original}")
                continue
            errors += 1
            print(f"error: original path is occupied by a different file: {original}", file=sys.stderr)
            continue
        try:
            original.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(current), str(original))
            restored += 1
        except OSError as exc:
            errors += 1
            print(f"error: could not restore {current} -> {original}: {exc}", file=sys.stderr)
    # Remove empty folders left behind in the destination tree.
    for row in rows:
        parent = Path(row["new_path"]).parent
        while True:
            try:
                parent.rmdir()
            except OSError:
                break
            if parent == parent.parent:
                break
            parent = parent.parent
    return restored, skipped, errors


def resolve_paths(args, config: dict) -> tuple[Path, Path, Path]:
    config_dir = Path(args.config).resolve().parent
    source = Path(args.source).expanduser()
    if not source.is_absolute():
        source = Path.cwd() / source
    if args.dest:
        dest_root = Path(args.dest).expanduser()
        if not dest_root.is_absolute():
            dest_root = Path.cwd() / dest_root
    else:
        dest_root = config_dir / config["destination_root"]
    log_path = Path(args.log).expanduser() if args.log else dest_root.parent / "undo-log.csv"
    if not log_path.is_absolute():
        log_path = Path.cwd() / log_path
    return source, dest_root, log_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Rule-based file renamer and sorter with a dry-run preview, undo log and duplicate handling.",
        epilog="Default mode is a dry run. Nothing is changed until you pass --apply.",
    )
    parser.add_argument("--version", action="version", version=f"rename_organize {VERSION}")
    parser.add_argument("--config", default="convention.json", help="Path to the convention JSON file (default: convention.json)")
    parser.add_argument("--source", help="Folder containing the messy files to organize")
    parser.add_argument("--dest", help="Destination root folder (default: destination_root from the config)")
    parser.add_argument("--report", help="Write the dry-run preview report to this text file")
    parser.add_argument("--apply", action="store_true", help="Execute the plan and write the undo log (otherwise dry run)")
    parser.add_argument("--log", help="Path for the undo log CSV (default: undo-log.csv next to the destination root)")
    parser.add_argument("--undo", metavar="LOG_CSV", help="Reverse the moves recorded in an undo log CSV and exit")
    parser.add_argument("--no-recursive", action="store_true", help="Only process files directly inside the source folder")
    parser.add_argument("--quiet", action="store_true", help="Print only the summary, not the full plan")
    args = parser.parse_args(argv)

    if args.undo:
        restored, skipped, errors = undo_log(Path(args.undo))
        print(f"Undo complete: {restored} restored, {skipped} skipped, {errors} error(s).")
        return 1 if errors else 0

    if not args.source:
        parser.error("--source is required unless --undo is used")
    config = load_config(args.config)
    source, dest_root, log_path = resolve_paths(args, config)
    recursive = False if args.no_recursive else None
    plan = plan_moves(source, dest_root, config, recursive=recursive)
    report = render_plan(plan, source, dest_root)

    if args.report:
        report_path = Path(args.report)
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(report, encoding="utf-8")
        print(f"Dry-run preview written to {report_path}")

    if not args.quiet:
        print(report)

    if not args.apply:
        if not args.report:
            print("Dry run only: nothing was moved. Re-run with --apply to execute the plan.")
        return 0

    moved, skipped, errors = apply_plan(plan, log_path)
    print(f"Applied: {moved} file(s) moved or renamed, {skipped} skipped, {errors} error(s).")
    print(f"Undo log: {log_path}")
    print(f"To reverse these changes: python3 {Path(__file__).name} --undo {log_path}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
