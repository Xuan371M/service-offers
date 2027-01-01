#!/usr/bin/env python3
"""Test-mail-merge runner for the Larkspur Community Chorale sample.

Reads a cleaned address list (CSV) and the three Word templates in templates/
(letter-template.docx, labels-avery-5160.docx, envelope-10.docx), replaces the
MERGEFIELD fields in each template with values from the CSV, writes one merged
DOCX per layout and converts each to PDF with LibreOffice (soffice).

Standard library only — requires Python 3.9+ and LibreOffice (soffice) on PATH.

Usage:
    python3 merge_runner.py --list ../data/address-list-clean.csv --templates ../templates --out ../test-merge
    python3 merge_runner.py --list ... --templates ... --out ... --include-non-mailable
"""

import argparse
import copy
import csv
import io
import os
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
XML_SPACE = "{http://www.w3.org/XML/1998/namespace}space"
MERGEFIELD_RE = re.compile(r"MERGEFIELD\s+\"?([A-Za-z0-9_]+)")


def read_list(csv_path, include_non_mailable=False):
    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        raise SystemExit(f"No rows found in {csv_path}")
    if not include_non_mailable and "MailStatus" in rows[0]:
        rows = [r for r in rows if (r.get("MailStatus") or "").strip() == "Mailable"]
    for r in rows:
        r["CityStateZip"] = r.get("CityStateZip") or ", ".join(
            x for x in [r.get("City", ""), f"{r.get('State', '')} {r.get('ZIP', '')}".strip()] if x
        ).strip()
    return rows


def load_document_xml(docx_path):
    with zipfile.ZipFile(docx_path) as z:
        return z.read("word/document.xml")


def parse_xml(xml_bytes):
    namespaces = []
    for _, (prefix, uri) in ET.iterparse(io.BytesIO(xml_bytes), events=["start-ns"]):
        namespaces.append((prefix, uri))
    root = ET.fromstring(xml_bytes)
    return root, namespaces


def serialize_xml(root, namespaces):
    for prefix, uri in namespaces:
        try:
            ET.register_namespace(prefix, uri)
        except ValueError:
            pass
    return ET.tostring(root, encoding="UTF-8", xml_declaration=True)


def fill_element(element, row):
    """Replaces every MERGEFIELD run inside element with the row value.

    Returns (fields_filled, paragraphs_with_fields). Paragraphs whose only
    content was merge fields that all resolved to empty strings are removed
    later by drop_empty_paragraphs so blank address lines collapse cleanly.
    """
    filled = 0
    touched_paragraphs = set()
    for run in list(element.iter(W + "r")):
        instr = run.find(W + "instrText")
        if instr is None or not instr.text or "MERGEFIELD" not in instr.text:
            continue
        m = MERGEFIELD_RE.search(instr.text)
        if not m:
            continue
        name = m.group(1)
        value = (row.get(name) or "").strip()
        # find the paragraph this run belongs to
        para = None
        for candidate in element.iter(W + "p"):
            if run in list(candidate):
                para = candidate
                break
        rpr = run.find(W + "rPr")
        for child in list(run):
            run.remove(child)
        if rpr is not None:
            run.append(rpr)
        t = ET.SubElement(run, W + "t")
        t.set(XML_SPACE, "preserve")
        t.text = value
        filled += 1
        if para is not None:
            touched_paragraphs.add(id(para))
    return filled, touched_paragraphs


def paragraph_text(p):
    return "".join(t.text or "" for t in p.iter(W + "t")).strip()


def drop_empty_paragraphs(container, keep_one=False):
    """Removes paragraphs with no visible text inside container (not inside nested tables)."""
    parents = {c: p for p in container.iter() for c in p}
    paras = [p for p in container.iter(W + "p")]
    # only direct paragraphs (skip paragraphs inside nested tables/cells)
    direct = []
    for p in paras:
        par = parents.get(p)
        # climb to see whether an intervening tc/table exists below container
        nested = False
        cur = par
        while cur is not None and cur is not container:
            if cur.tag in (W + "tc", W + "tbl"):
                nested = True
                break
            cur = parents.get(cur)
        if not nested:
            direct.append((p, par))
    removed = 0
    for p, par in direct:
        if paragraph_text(p) == "":
            if par is None:
                continue
            if keep_one and len([x for x in par if x.tag == W + "p"]) <= 1:
                continue
            par.remove(p)
            removed += 1
    return removed


def make_page_break():
    p = ET.Element(W + "p")
    ppr = ET.SubElement(p, W + "pPr")
    sp = ET.SubElement(ppr, W + "spacing")
    sp.set(W + "before", "0"); sp.set(W + "after", "0"); sp.set(W + "line", "20"); sp.set(W + "lineRule", "exact")
    r = ET.SubElement(p, W + "r")
    rpr = ET.SubElement(r, W + "rPr")
    sz = ET.SubElement(rpr, W + "sz"); sz.set(W + "val", "2")
    br = ET.SubElement(r, W + "br")
    br.set(W + "type", "page")
    return p


def make_tiny_paragraph():
    p = ET.Element(W + "p")
    ppr = ET.SubElement(p, W + "pPr")
    sp = ET.SubElement(ppr, W + "spacing")
    sp.set(W + "before", "0"); sp.set(W + "after", "0"); sp.set(W + "line", "20"); sp.set(W + "lineRule", "exact")
    r = ET.SubElement(p, W + "r")
    rpr = ET.SubElement(r, W + "rPr")
    sz = ET.SubElement(rpr, W + "sz"); sz.set(W + "val", "2")
    t = ET.SubElement(r, W + "t"); t.set(XML_SPACE, "preserve"); t.text = " "
    return p


def body_children(root):
    body = root.find(W + "body")
    if body is None:
        raise SystemExit("Template has no w:body")
    children = [c for c in list(body)]
    sect = None
    if children and children[-1].tag == W + "sectPr":
        sect = children[-1]
        children = children[:-1]
    return body, children, sect


def merge_repeating_document(template_xml, rows):
    """Letter / envelope: repeats the template body once per recipient with page breaks."""
    root, namespaces = parse_xml(template_xml)
    body, children, sect = body_children(root)
    for c in list(body):
        body.remove(c)
    fields_total = 0
    for idx, row in enumerate(rows):
        for child in children:
            clone = copy.deepcopy(child)
            filled, _ = fill_element(clone, row)
            fields_total += filled
            if clone.tag == W + "p":
                if paragraph_text(clone) == "":
                    continue
            else:
                drop_empty_paragraphs(clone)
            body.append(clone)
        if idx != len(rows) - 1:
            body.append(make_page_break())
    if sect is not None:
        body.append(copy.deepcopy(sect))
    return serialize_xml(root, namespaces), fields_total


def merge_labels(template_xml, rows, per_page=30):
    """Labels: clones the table for every 30 recipients and fills each cell in turn."""
    root, namespaces = parse_xml(template_xml)
    body, children, sect = body_children(root)
    tables = [c for c in children if c.tag == W + "tbl"]
    if not tables:
        raise SystemExit("Labels template has no table")
    template_table = tables[0]
    for c in list(body):
        body.remove(c)
    fields_total = 0
    for start in range(0, max(len(rows), 1), per_page):
        group = rows[start:start + per_page]
        table = copy.deepcopy(template_table)
        cells = list(table.iter(W + "tc"))
        if len(cells) < per_page:
            raise SystemExit(f"Labels template has {len(cells)} cells; expected {per_page}")
        for i in range(per_page):
            row = group[i] if i < len(group) else {}
            filled, _ = fill_element(cells[i], row)
            fields_total += filled
            drop_empty_paragraphs(cells[i], keep_one=True)
        body.append(table)
        if start + per_page < len(rows):
            body.append(make_page_break())
        else:
            body.append(make_tiny_paragraph())
    if sect is not None:
        body.append(copy.deepcopy(sect))
    return serialize_xml(root, namespaces), fields_total


def write_docx(template_path, out_path, document_xml):
    with zipfile.ZipFile(template_path) as zin, zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "word/document.xml":
                data = document_xml
            zout.writestr(item, data)


def find_soffice(explicit=None):
    for candidate in [explicit, os.environ.get("SOFFICE"), shutil.which("soffice"), shutil.which("libreoffice")]:
        if candidate and os.path.exists(candidate):
            return candidate
    raise SystemExit("LibreOffice (soffice) not found on PATH; pass --soffice /path/to/soffice")


def to_pdf(soffice, docx_path, out_dir):
    profile = tempfile.mkdtemp(prefix="lo-profile-")
    cmd = [soffice, f"-env:UserInstallation=file://{profile}", "--headless", "--convert-to", "pdf", "--outdir", out_dir, docx_path]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    shutil.rmtree(profile, ignore_errors=True)
    pdf_path = os.path.splitext(docx_path)[0] + ".pdf"
    if res.returncode != 0 or not os.path.exists(pdf_path):
        raise SystemExit(f"LibreOffice conversion failed for {docx_path}:\n{res.stdout}\n{res.stderr}")
    return pdf_path


def main():
    ap = argparse.ArgumentParser(description="Run a test mail merge for letters, labels and envelopes.")
    ap.add_argument("--list", required=True, help="Cleaned address list CSV")
    ap.add_argument("--templates", required=True, help="Folder containing the three DOCX templates")
    ap.add_argument("--out", required=True, help="Output folder for merged DOCX/PDF files")
    ap.add_argument("--soffice", default=None, help="Path to soffice (optional)")
    ap.add_argument("--include-non-mailable", action="store_true", help="Also merge rows whose MailStatus is not Mailable")
    args = ap.parse_args()

    rows = read_list(args.list, args.include_non_mailable)
    os.makedirs(args.out, exist_ok=True)
    soffice = find_soffice(args.soffice)

    jobs = [
        ("letter-template.docx", "merged-letters", "repeating"),
        ("labels-avery-5160.docx", "labels-sheet", "labels"),
        ("envelope-10.docx", "envelopes", "repeating"),
    ]
    print(f"Recipients to merge: {len(rows)} (from {args.list})")
    for template_name, out_stem, mode in jobs:
        template_path = os.path.join(args.templates, template_name)
        if not os.path.exists(template_path):
            raise SystemExit(f"Missing template: {template_path}")
        xml_bytes = load_document_xml(template_path)
        if mode == "labels":
            merged_xml, fields = merge_labels(xml_bytes, rows)
        else:
            merged_xml, fields = merge_repeating_document(xml_bytes, rows)
        docx_out = os.path.join(args.out, out_stem + ".docx")
        write_docx(template_path, docx_out, merged_xml)
        pdf_out = to_pdf(soffice, docx_out, args.out)
        print(f"{template_name} -> {out_stem}.docx ({fields} fields filled) -> {os.path.basename(pdf_out)} ({os.path.getsize(pdf_out)} bytes)")
    print("Done.")


if __name__ == "__main__":
    main()
