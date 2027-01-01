#!/usr/bin/env python3
"""Rebuild the fictional sample-inbox fixture with deterministic contents and modified dates.

All files, clients, amounts and dates are fictional sample data created to demonstrate
the rename_organize.py script. Run from the sample-deliverable folder:

    python3 build_fixture.py
"""
from __future__ import annotations

import datetime as dt
import os
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
INBOX = HERE / "sample-inbox"

# (relative path, text content, modified UTC date or None)
FILES = [
    ("2026-03-14 Northwind Cafe invoice 2041.pdf", "NORTHWIND CAFE INVOICE 2041\nFictional sample content for the rename-and-organize demo.\nAmount: $1,250.00 (sample)\n", None),
    ("northwind_invoice_2042_2026-04-02.pdf", "NORTHWIND CAFE INVOICE 2042\nFictional sample content.\nAmount: $840.00 (sample)\n", None),
    ("Harbor Studio contract signed 2026-02-28.pdf", "HARBOR STUDIO SERVICES CONTRACT (SIGNED)\nFictional sample content for the demo.\n", None),
    ("harbor studio logo final FINAL v2.png", "PNG placeholder for a fictional logo export — sample data.\n", dt.date(2026, 1, 15)),
    ("Maple & Main receipt 118 2026-03-05.pdf", "MAPLE & MAIN RECEIPT 118\nFictional sample content.\nTotal: $64.20 (sample)\n", None),
    ("2026-03-09 Dr. Chen report.pdf", "DR. CHEN CLINIC REPORT\nFictional sample content, version A.\n", None),
    ("Scan 2026-03-10 Dr Chen lab report.pdf", "SCANNED LAB REPORT — DR. CHEN CLINIC\nFictional sample content.\n", None),
    ("IMG_2048.jpg", "JPEG placeholder for a fictional photo — sample data.\n", dt.date(2026, 1, 20)),
    ("2026-02-11 Northwind Cafe signed agreement.pdf", "NORTHWIND CAFE SIGNED AGREEMENT\nFictional sample content.\n", None),
    ("2026-02-12 harbor_studio_q1 report final.docx", "HARBOR STUDIO Q1 REPORT — FINAL\nFictional sample content.\n", None),
    ("2026-04-01 Dr Chen invoice 3100.pdf", "DR. CHEN CLINIC INVOICE 3100\nFictional sample content.\nAmount: $420.00 (sample)\n", None),
    ("2026-04-03 Maple & Main presentation spring menu.pptx", "MAPLE & MAIN SPRING MENU PRESENTATION\nFictional sample content.\n", None),
    ("2026-04-04 Harbor Studio budget Q2.xlsx", "HARBOR STUDIO Q2 BUDGET SPREADSHEET\nFictional sample content.\n", None),
    ("receipt_2026-04-05_chen_77.pdf", "DR. CHEN CLINIC RECEIPT 77\nFictional sample content.\n", None),
    ("20260406_invoice_harbor_3050.pdf", "HARBOR STUDIO INVOICE 3050\nFictional sample content.\n", None),
    ("April 7 2026 Northwind Cafe report quarterly.pdf", "NORTHWIND CAFE QUARTERLY REPORT\nFictional sample content.\n", None),
    ("2026-04-09 Dr Chen invoice.pdf", "DR. CHEN CLINIC INVOICE (NO NUMBER)\nFictional sample content.\n", None),
    ("2026-04-10 Northwind Cafe invoice 2043.PDF", "NORTHWIND CAFE INVOICE 2043\nFictional sample content, uppercase PDF extension.\n", None),
    ("random-notes.txt", "Fictional scratch notes for the demo. No client or date in the name.\n", dt.date(2026, 1, 20)),
    ("Thumbs.db", "System file placeholder — should be skipped.\n", None),
    (".hidden-note.txt", "Hidden file placeholder — should be skipped.\n", None),
    ("_keep_me.txt", "Protected file placeholder — should be skipped.\n", None),
    ("~$draft.docx", "Office lock-file placeholder — should be skipped.\n", None),
    ("protected/2026-01-01 harbor contract.pdf", "File inside a protected folder — should be skipped.\n", None),
    ("nested/2026-04-08 Northwind Cafe receipt 55.pdf", "NORTHWIND CAFE RECEIPT 55\nFictional sample content in a nested folder.\n", None),
    ("old-copy/2026-03-05 Maple Main receipt 118.pdf", "MAPLE & MAIN RECEIPT 118\nFictional sample content.\nTotal: $64.20 (sample)\n", None),
    ("old/2026-03-09 Dr. Chen report.pdf", "DR. CHEN CLINIC REPORT\nFictional sample content, version B (different content, same target name).\n", None),
]


def main() -> None:
    if INBOX.exists():
        shutil.rmtree(INBOX)
    for rel, content, mdate in FILES:
        path = INBOX / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        when = dt.datetime.combine(mdate or dt.date(2026, 1, 10), dt.time(12, 0, 0), tzinfo=dt.timezone.utc)
        ts = when.timestamp()
        os.utime(path, (ts, ts))
    print(f"Rebuilt {INBOX} with {len(FILES)} fictional sample files.")


if __name__ == "__main__":
    main()
