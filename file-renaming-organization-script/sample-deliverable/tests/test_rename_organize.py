#!/usr/bin/env python3
"""Tests for rename_organize.py — run with: python3 -m unittest discover -s tests -v"""
from __future__ import annotations

import csv
import datetime as dt
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

HERE = Path(__file__).resolve().parent
DELIVERABLE = HERE.parent
sys.path.insert(0, str(DELIVERABLE))

import rename_organize as ro  # noqa: E402


def base_config(**overrides):
    config = json.loads((DELIVERABLE / "convention.json").read_text(encoding="utf-8"))
    config["destination_root"] = "sorted"
    config.update(overrides)
    return config


def write_file(path: Path, content: str, mdate: dt.date | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    when = dt.datetime.combine(mdate or dt.date(2026, 1, 10), dt.time(12, 0), tzinfo=dt.timezone.utc)
    os.utime(path, (when.timestamp(), when.timestamp()))


class TestDateParsing(unittest.TestCase):
    def test_iso_date(self):
        date, text = ro.parse_date_from_name("2026-03-14 Northwind Cafe invoice 2041.pdf")
        self.assertEqual(date, dt.date(2026, 3, 14))
        self.assertEqual(text, "2026-03-14")

    def test_iso_with_underscores(self):
        date, _ = ro.parse_date_from_name("northwind_invoice_2042_2026_04_02.pdf")
        self.assertEqual(date, dt.date(2026, 4, 2))

    def test_compact_date(self):
        date, text = ro.parse_date_from_name("20260406_invoice_harbor_3050.pdf")
        self.assertEqual(date, dt.date(2026, 4, 6))
        self.assertEqual(text, "20260406")

    def test_numeric_mdy_and_dmy(self):
        date, _ = ro.parse_date_from_name("04-05-2026 receipt.pdf", "mdy")
        self.assertEqual(date, dt.date(2026, 4, 5))
        date, _ = ro.parse_date_from_name("04-05-2026 receipt.pdf", "dmy")
        self.assertEqual(date, dt.date(2026, 5, 4))

    def test_month_name_first(self):
        date, text = ro.parse_date_from_name("April 7 2026 Northwind Cafe report.pdf")
        self.assertEqual(date, dt.date(2026, 4, 7))
        self.assertEqual(text, "April 7 2026")
        date, _ = ro.parse_date_from_name("March 14th, 2026 report.pdf")
        self.assertEqual(date, dt.date(2026, 3, 14))

    def test_day_month_name(self):
        date, _ = ro.parse_date_from_name("14 March 2026 report.pdf")
        self.assertEqual(date, dt.date(2026, 3, 14))

    def test_invalid_and_missing_dates(self):
        self.assertEqual(ro.parse_date_from_name("2026-02-31 report.pdf")[0], None)
        self.assertEqual(ro.parse_date_from_name("IMG_2048.jpg")[0], None)
        self.assertEqual(ro.parse_date_from_name("invoice 2041.pdf")[0], None)


class TestHelpers(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(ro.slugify("Maple & Main"), "maple-main")
        self.assertEqual(ro.slugify("  Spring   Menu!!  "), "spring-menu")
        self.assertEqual(ro.slugify("Café Crème"), "cafe-creme")
        self.assertEqual(ro.slugify("a-b-c", max_length=3), "a-b")

    def test_normalize(self):
        self.assertEqual(ro.normalize("Maple & Main"), "maple and main")
        self.assertEqual(ro.normalize("Dr. Chen_Clinic"), "dr chen clinic")

    def test_detect_client_longest_alias(self):
        config = base_config()
        client, alias, flags = ro.detect_client("Scan 2026-03-10 Dr Chen lab report.pdf", config["clients"])
        self.assertEqual(client, "Dr. Chen Clinic")
        self.assertEqual(alias, "dr chen")
        self.assertEqual(flags, [])
        client, alias, _ = ro.detect_client("maple_main_receipt.pdf", config["clients"])
        self.assertEqual(client, "Maple & Main")
        self.assertEqual(ro.detect_client("IMG_2048.jpg", config["clients"])[0], None)

    def test_detect_type_keyword_before_extension(self):
        config = base_config()
        type_name, keyword, flags = ro.detect_type("harbor studio logo final v2.png", config["types"], "other")
        self.assertEqual(type_name, "photo")
        self.assertEqual(keyword, "logo")
        type_name, _, _ = ro.detect_type("2026-04-04 Harbor Studio budget Q2.xlsx", config["types"], "other")
        self.assertEqual(type_name, "spreadsheet")
        type_name, _, flags = ro.detect_type("random-notes.txt", config["types"], "other")
        self.assertEqual(type_name, "other")
        self.assertTrue(flags)


class TestPlanningAndApply(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.source = self.root / "inbox"
        self.dest = self.root / "sorted"
        self.config = base_config()
        self.config_path = self.root / "convention.json"
        self.config_path.write_text(json.dumps(self.config), encoding="utf-8")
        self.log = self.root / "undo-log.csv"

    def tearDown(self):
        self.tmp.cleanup()

    def run_cli(self, *args):
        cmd = [sys.executable, str(DELIVERABLE / "rename_organize.py"), *args]
        return subprocess.run(cmd, capture_output=True, text=True)

    def test_dry_run_is_default_and_changes_nothing(self):
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", "invoice content")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        self.assertEqual(len(plan), 1)
        self.assertEqual(plan[0]["action"], "RENAME+MOVE")
        self.assertEqual(plan[0]["target_rel"], "northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf")
        self.assertTrue((self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf").exists())
        self.assertFalse(self.dest.exists())
        result = self.run_cli("--config", str(self.config_path), "--source", str(self.source), "--quiet")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf").exists())
        self.assertFalse(self.dest.exists())

    def test_apply_moves_and_renames_then_undo_restores(self):
        original = "invoice content — fictional sample"
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", original)
        write_file(self.source / "nested/20260406_invoice_harbor_3050.pdf", "harbor invoice")
        result = self.run_cli("--config", str(self.config_path), "--source", str(self.source), "--dest", str(self.dest), "--apply", "--log", str(self.log), "--quiet")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Applied: 2 file(s) moved or renamed, 0 skipped, 0 error(s).", result.stdout)
        moved = self.dest / "northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf"
        self.assertTrue(moved.exists())
        self.assertEqual(moved.read_text(encoding="utf-8"), original)
        self.assertTrue((self.dest / "harbor-studio/invoice/2026-04-06_harbor-studio_invoice_3050.pdf").exists())
        self.assertFalse((self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf").exists())
        with self.log.open(encoding="utf-8") as fh:
            rows = list(csv.DictReader(fh))
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["action"], "RENAME+MOVE")
        self.assertEqual(rows[0]["original_path"], str(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf"))
        self.assertEqual(rows[0]["new_path"], str(moved))
        undo = self.run_cli("--undo", str(self.log))
        self.assertEqual(undo.returncode, 0, undo.stderr)
        self.assertIn("2 restored", undo.stdout)
        self.assertTrue((self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf").exists())
        self.assertEqual((self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf").read_text(encoding="utf-8"), original)
        self.assertTrue((self.source / "nested/20260406_invoice_harbor_3050.pdf").exists())
        self.assertFalse(moved.exists())
        self.assertFalse((self.dest / "northwind-cafe").exists())

    def test_identical_duplicates_are_skipped_not_overwritten(self):
        content = "identical receipt content"
        write_file(self.source / "Maple & Main receipt 118 2026-03-05.pdf", content)
        write_file(self.source / "old-copy/2026-03-05 Maple Main receipt 118.pdf", content)
        plan = ro.plan_moves(self.source, self.dest, self.config)
        moves = [p for p in plan if p["action"] != "SKIP"]
        skips = [p for p in plan if p["action"] == "SKIP"]
        self.assertEqual(len(moves), 1)
        self.assertEqual(len(skips), 1)
        self.assertIn("duplicate", skips[0]["skip_reason"])
        moved, skipped, errors = ro.apply_plan(plan, self.log)
        self.assertEqual((moved, skipped, errors), (1, 1, 0))
        target = self.dest / "maple-main/receipt/2026-03-05_maple-main_receipt_118.pdf"
        self.assertTrue(target.exists())
        self.assertEqual(target.read_text(encoding="utf-8"), content)
        self.assertTrue((self.source / "old-copy/2026-03-05 Maple Main receipt 118.pdf").exists())

    def test_name_conflict_with_different_content_gets_suffix(self):
        write_file(self.source / "2026-03-09 Dr. Chen report.pdf", "version A")
        write_file(self.source / "old/2026-03-09 Dr. Chen report.pdf", "version B")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        moves = [p for p in plan if p["action"] != "SKIP"]
        self.assertEqual(len(moves), 2)
        targets = sorted(p["target_rel"] for p in moves)
        self.assertEqual(targets, [
            "dr-chen-clinic/report/2026-03-09_dr-chen-clinic_report_document.pdf",
            "dr-chen-clinic/report/2026-03-09_dr-chen-clinic_report_document__2.pdf",
        ])
        conflict = [p for p in moves if p["target_rel"].endswith("__2.pdf")][0]
        self.assertTrue(any("name conflict" in flag for flag in conflict["flags"]))
        moved, skipped, errors = ro.apply_plan(plan, self.log)
        self.assertEqual((moved, skipped, errors), (2, 0, 0))
        base = self.dest / "dr-chen-clinic/report/2026-03-09_dr-chen-clinic_report_document.pdf"
        second = self.dest / "dr-chen-clinic/report/2026-03-09_dr-chen-clinic_report_document__2.pdf"
        self.assertEqual(base.read_text(encoding="utf-8"), "version A")
        self.assertEqual(second.read_text(encoding="utf-8"), "version B")

    def test_existing_destination_file_is_never_overwritten(self):
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", "new content")
        existing = self.dest / "northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf"
        write_file(existing, "already there — different content")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        self.assertEqual(plan[0]["target_rel"], "northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041__2.pdf")
        moved, skipped, errors = ro.apply_plan(plan, self.log)
        self.assertEqual((moved, skipped, errors), (1, 0, 0))
        self.assertEqual(existing.read_text(encoding="utf-8"), "already there — different content")
        self.assertTrue((self.dest / "northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041__2.pdf").exists())

    def test_protected_hidden_and_system_files_are_skipped(self):
        write_file(self.source / "Thumbs.db", "system")
        write_file(self.source / ".DS_Store", "hidden")
        write_file(self.source / "_keep_me.txt", "protected")
        write_file(self.source / "~$draft.docx", "lock file")
        write_file(self.source / "protected/2026-01-01 harbor contract.pdf", "protected folder")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        self.assertTrue(all(p["action"] == "SKIP" for p in plan))
        self.assertEqual(len(plan), 5)
        reasons = " | ".join(p["skip_reason"] for p in plan)
        self.assertIn("system file", reasons)
        self.assertIn("protected prefix", reasons)
        self.assertIn("protected folder", reasons)
        moved, skipped, errors = ro.apply_plan(plan, self.log)
        self.assertEqual((moved, skipped, errors), (0, 5, 0))
        self.assertFalse(self.dest.exists())

    def test_missing_date_and_client_fallbacks(self):
        write_file(self.source / "IMG_2048.jpg", "photo bytes", dt.date(2026, 1, 20))
        write_file(self.source / "random-notes.txt", "notes", dt.date(2026, 1, 20))
        plan = ro.plan_moves(self.source, self.dest, self.config)
        by_source = {p["source_rel"]: p for p in plan}
        photo = by_source["IMG_2048.jpg"]
        self.assertEqual(photo["target_rel"], "unassigned/photo/2026-01-20_unassigned_photo_2048.jpg")
        self.assertEqual(photo["date_source"], "mtime")
        self.assertTrue(any("no client match" in f for f in photo["flags"]))
        notes = by_source["random-notes.txt"]
        self.assertEqual(notes["target_rel"], "unassigned/other/2026-01-20_unassigned_other_random-notes.txt")
        self.assertEqual(notes["type"], "other")
        self.assertTrue(any("no type keyword" in f for f in notes["flags"]))

    def test_undated_mode_when_mtime_fallback_disabled(self):
        config = base_config(missing_date="undated")
        write_file(self.source / "IMG_2048.jpg", "photo bytes", dt.date(2026, 1, 20))
        plan = ro.plan_moves(self.source, self.dest, config)
        self.assertEqual(plan[0]["target_rel"], "unassigned/photo/undated_unassigned_photo_2048.jpg")
        self.assertEqual(plan[0]["date_source"], "none")
        self.assertTrue(any("marked undated" in f for f in plan[0]["flags"]))

    def test_uppercase_extension_lowercased_and_extension_is_not_part_of_description(self):
        write_file(self.source / "2026-04-10 Northwind Cafe invoice 2043.PDF", "pdf content")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        self.assertEqual(plan[0]["target_rel"], "northwind-cafe/invoice/2026-04-10_northwind-cafe_invoice_2043.pdf")

    def test_empty_description_uses_default(self):
        write_file(self.source / "2026-04-09 Dr Chen invoice.pdf", "pdf content")
        plan = ro.plan_moves(self.source, self.dest, self.config)
        self.assertEqual(plan[0]["target_rel"], "dr-chen-clinic/invoice/2026-04-09_dr-chen-clinic_invoice_document.pdf")
        self.assertEqual(plan[0]["description"], "document")

    def test_sort_folders_by_year_then_type(self):
        config = base_config(sort_folders=["year", "type"])
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", "invoice content")
        plan = ro.plan_moves(self.source, self.dest, config)
        self.assertEqual(plan[0]["target_rel"], "2026/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf")

    def test_no_recursive_option_leaves_nested_files_alone(self):
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", "top level")
        write_file(self.source / "nested/2026-04-08 Northwind Cafe receipt 55.pdf", "nested")
        plan = ro.plan_moves(self.source, self.dest, self.config, recursive=False)
        self.assertEqual(len(plan), 1)
        self.assertEqual(plan[0]["source_rel"], "2026-03-14 Northwind Cafe invoice 2041.pdf")

    def test_report_file_written_and_mentions_dry_run(self):
        write_file(self.source / "2026-03-14 Northwind Cafe invoice 2041.pdf", "invoice content")
        report = self.root / "preview.txt"
        result = self.run_cli("--config", str(self.config_path), "--source", str(self.source), "--report", str(report), "--quiet")
        self.assertEqual(result.returncode, 0, result.stderr)
        text = report.read_text(encoding="utf-8")
        self.assertIn("DRY RUN — no files were moved or renamed", text)
        self.assertIn("sample-output" if False else "sorted/northwind-cafe/invoice/2026-03-14_northwind-cafe_invoice_2041.pdf", text)

    def test_sample_fixture_plans_expected_counts(self):
        sample_inbox = DELIVERABLE / "sample-inbox"
        if not sample_inbox.exists():
            self.skipTest("sample-inbox fixture not built")
        plan = ro.plan_moves(sample_inbox, self.dest, self.config)
        self.assertEqual(len(plan), 27)
        moves = [p for p in plan if p["action"] != "SKIP"]
        skips = [p for p in plan if p["action"] == "SKIP"]
        self.assertEqual(len(moves), 21)
        self.assertEqual(len(skips), 6)
        self.assertTrue(any("duplicate" in p["skip_reason"] for p in skips))
        self.assertTrue(any(p["target_rel"].endswith("__2.pdf") for p in moves))


class TestUndoEdgeCases(unittest.TestCase):
    def test_undo_refuses_to_overwrite_different_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            original = root / "inbox/file.txt"
            current = root / "sorted/file.txt"
            write_file(original, "original content")
            write_file(current, "moved content")
            log = root / "undo.csv"
            with log.open("w", newline="", encoding="utf-8") as fh:
                writer = csv.writer(fh)
                writer.writerow(["timestamp", "action", "original_path", "new_path", "size_bytes", "sha256", "note"])
                writer.writerow(["2026-01-01T00:00:00", "MOVE", str(original), str(current), 14, ro.sha256_file(current), ""])
            write_file(original, "someone put a different file here")
            buf = io.StringIO()
            with redirect_stdout(buf):
                restored, skipped, errors = ro.undo_log(log)
            self.assertEqual((restored, skipped, errors), (0, 0, 1))
            self.assertEqual(original.read_text(encoding="utf-8"), "someone put a different file here")
            self.assertTrue(current.exists())


if __name__ == "__main__":
    unittest.main()
