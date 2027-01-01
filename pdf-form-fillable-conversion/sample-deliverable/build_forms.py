#!/usr/bin/env python3
"""Build the P0500 sample deliverable: flat form, fillable form, field map and test fill.

Fictional client: Harborlight Community Boathouse (sample organization).
The same layout definition drives the flat original, the fillable PDF, the
field inventory CSV/Markdown and the verification script, so field names,
tab order and coordinates cannot drift apart.

Usage:
    python3 build_forms.py

Outputs (relative to this script):
    original/harborlight-membership-intake-flat.pdf
    deliverable/harborlight-membership-intake-fillable.pdf
    deliverable/field-map.csv
    field-inventory.md
    test/filled-sample.pdf
    test/flattened-sample.pdf
"""
from __future__ import annotations

import csv
import re
from pathlib import Path

import pymupdf
import pypdf
from pypdf.generic import ArrayObject, DictionaryObject, NameObject, TextStringObject
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import LETTER
from reportlab.pdfgen import canvas

HERE = Path(__file__).resolve().parent
ORIGINAL = HERE / "original"
DELIVERABLE = HERE / "deliverable"
TEST = HERE / "test"

PAGE_W, PAGE_H = LETTER
INK = HexColor("#1F2937")
MUTED = HexColor("#4B5563")
TEAL = HexColor("#0F766E")
TEAL_DARK = HexColor("#0F3D3A")
PAPER = HexColor("#F7F4EF")
SOFT = HexColor("#E8F3F1")
LINE = HexColor("#D6D0C4")
FIELD_BORDER = HexColor("#9CA3AF")
WHITE = HexColor("#FFFFFF")
OFFICE_FILL = HexColor("#F1EEE7")

STATES = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI",
    "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN",
    "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH",
    "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA",
    "WV", "WI", "WY",
]
ACTIVITIES = ["Kayaking", "Stand-up paddleboarding", "Canoeing", "Rowing", "Sailing", "Multiple activities"]
EXPERIENCE = ["First season", "1-2 seasons", "3+ seasons", "Instructor or guide"]
MEMBERSHIP_OPTIONS = ["Individual", "Household", "Student", "Volunteer"]
WATER_OPTIONS = ["Comfortable in deep water", "Comfortable near shore", "Still building confidence"]
EQUIPMENT = [
    ("equipment_single_kayak", "Single kayak", 54),
    ("equipment_tandem_kayak", "Tandem kayak", 160),
    ("equipment_paddleboard", "Paddleboard", 280),
    ("equipment_canoe", "Canoe", 400),
    ("equipment_life_jacket", "Life jacket", 470),
]

# Field definitions in tab order. Coordinates are top-down in PDF points:
# rect = [x, top, width, height] (converted to bottom-up when drawn).
FIELDS: list[dict] = [
    {
        "name": "applicant_full_name", "label": "Full name *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 142, 504, 20], "required": True, "maxlen": 80,
        "tooltip": "Applicant full name (first and last)",
        "validation": "Required; maximum 80 characters.",
    },
    {
        "name": "applicant_email", "label": "Email address *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 184, 243, 20], "required": True, "maxlen": 100,
        "tooltip": "Email address for membership confirmation",
        "validation": "Required; email format validated on blur (name@domain.tld).",
    },
    {
        "name": "applicant_phone", "label": "Phone *", "page": 1, "type": "text",
        "widget": "text", "rect": [315, 184, 243, 20], "required": True, "maxlen": 14,
        "tooltip": "Daytime phone number",
        "validation": "Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10-15 digits validated on blur.",
    },
    {
        "name": "applicant_street", "label": "Street address *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 226, 504, 20], "required": True, "maxlen": 100,
        "tooltip": "Street address",
        "validation": "Required; maximum 100 characters.",
    },
    {
        "name": "applicant_city", "label": "City *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 268, 243, 20], "required": True, "maxlen": 60,
        "tooltip": "City",
        "validation": "Required; maximum 60 characters.",
    },
    {
        "name": "applicant_state", "label": "State (select) *", "page": 1, "type": "dropdown",
        "widget": "combo", "rect": [315, 268, 120, 20], "required": True, "options": STATES,
        "tooltip": "State (two-letter abbreviation)",
        "validation": "Required; combo box limited to the 50 US states plus DC.",
    },
    {
        "name": "applicant_zip", "label": "ZIP code *", "page": 1, "type": "text",
        "widget": "text", "rect": [453, 268, 105, 20], "required": True, "maxlen": 10,
        "tooltip": "ZIP code (5 digits or ZIP+4)",
        "validation": "Required; 12345 or 12345-6789 validated on blur.",
    },
    {
        "name": "applicant_dob", "label": "Date of birth (MM/DD/YYYY) *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 310, 150, 20], "required": True, "maxlen": 10,
        "tooltip": "Date of birth in MM/DD/YYYY format",
        "validation": "Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "applicant_emergency_name", "label": "Emergency contact name *", "page": 1, "type": "text",
        "widget": "text", "rect": [222, 310, 180, 20], "required": True, "maxlen": 80,
        "tooltip": "Emergency contact full name",
        "validation": "Required; maximum 80 characters.",
    },
    {
        "name": "applicant_emergency_phone", "label": "Emergency contact phone *", "page": 1, "type": "text",
        "widget": "text", "rect": [420, 310, 138, 20], "required": True, "maxlen": 14,
        "tooltip": "Emergency contact phone number",
        "validation": "Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10-15 digits validated on blur.",
    },
    {
        "name": "membership_type", "label": "Membership type *", "page": 1, "type": "radio",
        "widget": "radio", "required": True, "options": MEMBERSHIP_OPTIONS,
        "widgets": [(opt, 54 + i * 126, 398) for i, opt in enumerate(MEMBERSHIP_OPTIONS)],
        "rect": [54, 398, 492, 14],
        "tooltip": "Membership type",
        "validation": "Required; one option only (radio group, no toggle to off).",
    },
    {
        "name": "membership_start_date", "label": "Preferred start date (MM/DD/YYYY) *", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 446, 150, 20], "required": True, "maxlen": 10,
        "tooltip": "Preferred membership start date in MM/DD/YYYY format",
        "validation": "Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "applicant_newsletter", "label": "Yes — send the monthly boathouse newsletter (optional)", "page": 1,
        "type": "checkbox", "widget": "checkbox", "rect": [315, 446, 14, 14], "required": False,
        "tooltip": "Optional newsletter opt-in",
        "validation": "Optional checkbox.",
    },
    {
        "name": "primary_activity", "label": "Primary activity (select) *", "page": 2, "type": "dropdown",
        "widget": "combo", "rect": [54, 120, 243, 20], "required": True, "options": ACTIVITIES,
        "tooltip": "Primary on-water activity",
        "validation": "Required; combo box limited to six activity choices.",
    },
    {
        "name": "experience_level", "label": "Experience level (select) *", "page": 2, "type": "dropdown",
        "widget": "combo", "rect": [315, 120, 243, 20], "required": True, "options": EXPERIENCE,
        "tooltip": "Experience level",
        "validation": "Required; combo box limited to four experience levels.",
    },
    {
        "name": "water_confidence", "label": "Water confidence *", "page": 2, "type": "radio",
        "widget": "radio", "required": True, "options": WATER_OPTIONS,
        "widgets": [(opt, 54 + i * 168, 170) for i, opt in enumerate(WATER_OPTIONS)],
        "rect": [54, 170, 492, 14],
        "tooltip": "Water confidence level",
        "validation": "Required; one option only (radio group, no toggle to off).",
    },
    {
        "name": "equipment_single_kayak", "label": "Single kayak", "page": 2, "type": "checkbox",
        "widget": "checkbox", "rect": [54, 216, 14, 14], "required": False,
        "tooltip": "Optional: request a single kayak",
        "validation": "Optional checkbox.",
    },
    {
        "name": "equipment_tandem_kayak", "label": "Tandem kayak", "page": 2, "type": "checkbox",
        "widget": "checkbox", "rect": [160, 216, 14, 14], "required": False,
        "tooltip": "Optional: request a tandem kayak",
        "validation": "Optional checkbox.",
    },
    {
        "name": "equipment_paddleboard", "label": "Paddleboard", "page": 2, "type": "checkbox",
        "widget": "checkbox", "rect": [280, 216, 14, 14], "required": False,
        "tooltip": "Optional: request a paddleboard",
        "validation": "Optional checkbox.",
    },
    {
        "name": "equipment_canoe", "label": "Canoe", "page": 2, "type": "checkbox",
        "widget": "checkbox", "rect": [400, 216, 14, 14], "required": False,
        "tooltip": "Optional: request a canoe",
        "validation": "Optional checkbox.",
    },
    {
        "name": "equipment_life_jacket", "label": "Life jacket", "page": 2, "type": "checkbox",
        "widget": "checkbox", "rect": [470, 216, 14, 14], "required": False,
        "tooltip": "Optional: request a life jacket",
        "validation": "Optional checkbox.",
    },
    {
        "name": "safety_orientation_date", "label": "Safety orientation date (MM/DD/YYYY, optional)", "page": 2,
        "type": "text", "widget": "text", "rect": [54, 268, 150, 20], "required": False, "maxlen": 10,
        "tooltip": "Safety orientation date in MM/DD/YYYY format (optional; staff will confirm)",
        "validation": "Optional; if filled, MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "waiver_ack", "label": "I have read and accept the boathouse liability waiver and participant agreement. *",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [54, 344, 14, 14],
        "required": True, "tooltip": "Required: accept the liability waiver and participant agreement",
        "validation": "Required checkbox.",
    },
    {
        "name": "photo_consent", "label": "I allow Harborlight to use photos from boathouse events in its newsletter and community slideshow. (Optional)",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [54, 386, 14, 14],
        "required": False, "tooltip": "Optional photo consent",
        "validation": "Optional checkbox.",
    },
    {
        "name": "medical_notes", "label": "Medical notes or accessibility needs (optional)", "page": 2,
        "type": "text", "widget": "multiline", "rect": [54, 432, 504, 52], "required": False, "maxlen": 500,
        "tooltip": "Optional medical notes or accessibility needs for on-water safety",
        "validation": "Optional multiline text; maximum 500 characters.",
    },
    {
        "name": "signature_name", "label": "Signature (type your full name) *", "page": 2, "type": "text",
        "widget": "text", "rect": [54, 516, 300, 20], "required": True, "maxlen": 80,
        "tooltip": "Typed signature — applicant full name",
        "validation": "Required; maximum 80 characters.",
    },
    {
        "name": "signature_date", "label": "Date signed (MM/DD/YYYY) *", "page": 2, "type": "text",
        "widget": "text", "rect": [372, 516, 150, 20], "required": True, "maxlen": 10,
        "tooltip": "Date signed in MM/DD/YYYY format",
        "validation": "Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "office_member_id", "label": "Member ID", "page": 2, "type": "text",
        "widget": "text", "rect": [70, 606, 140, 20], "required": False, "maxlen": 10, "readonly": True,
        "tooltip": "Office use only — member ID assigned after approval (read-only)",
        "validation": "Read-only; completed by staff after approval.",
    },
]

# Sample fill values (fictional). Checkbox and radio values use the PDF state
# names with a leading slash; pypdf writes them as names on the widget.
SAMPLE_VALUES = {
    "applicant_full_name": "Jordan Avery Chen",
    "applicant_email": "jordan.chen@example.com",
    "applicant_phone": "(555) 014-2286",
    "applicant_street": "418 Driftwood Lane",
    "applicant_city": "Astoria",
    "applicant_state": "OR",
    "applicant_zip": "97103",
    "applicant_dob": "04/12/1991",
    "applicant_emergency_name": "Sam Rivera",
    "applicant_emergency_phone": "(555) 014-7781",
    "membership_type": "/Household",
    "membership_start_date": "05/01/2027",
    "applicant_newsletter": "/Yes",
    "primary_activity": "Kayaking",
    "experience_level": "1-2 seasons",
    "water_confidence": "/Comfortable near shore",
    "equipment_single_kayak": "/Yes",
    "equipment_tandem_kayak": "/Off",
    "equipment_paddleboard": "/Off",
    "equipment_canoe": "/Off",
    "equipment_life_jacket": "/Yes",
    "safety_orientation_date": "05/08/2027",
    "waiver_ack": "/Yes",
    "photo_consent": "/Yes",
    "medical_notes": "Mild seasonal allergies; carries an inhaler. No restrictions on paddling.",
    "signature_name": "Jordan A. Chen",
    "signature_date": "12/31/2026",
    "office_member_id": "",
}

VALIDATION_SCRIPTS: dict[str, dict[str, str]] = {
    "applicant_email": {
        "V": 'var v = event.value; if (v && !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) { app.alert("Please enter a valid email address, for example name@example.com."); event.rc = false; }',
    },
    "applicant_phone": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9()+\\-\\s]/.test(ch)) event.rc = false;',
        "V": 'var d = event.value.replace(/\\D/g, ""); if (event.value && (d.length < 10 || d.length > 15)) { app.alert("Please enter a phone number with 10 to 15 digits."); event.rc = false; }',
    },
    "applicant_emergency_phone": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9()+\\-\\s]/.test(ch)) event.rc = false;',
        "V": 'var d = event.value.replace(/\\D/g, ""); if (event.value && (d.length < 10 || d.length > 15)) { app.alert("Please enter a phone number with 10 to 15 digits."); event.rc = false; }',
    },
    "applicant_zip": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9\\-]/.test(ch)) event.rc = false;',
        "V": 'var v = event.value; if (v && !/^\\d{5}(-\\d{4})?$/.test(v)) { app.alert("Please enter a 5-digit ZIP code or ZIP+4 (12345-6789)."); event.rc = false; }',
    },
    "applicant_dob": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9\\/]/.test(ch)) event.rc = false;',
        "V": 'var v = event.value; if (v && !/^(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])\\/\\d{4}$/.test(v)) { app.alert("Please use MM/DD/YYYY, for example 04/12/1991."); event.rc = false; }',
    },
    "membership_start_date": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9\\/]/.test(ch)) event.rc = false;',
        "V": 'var v = event.value; if (v && !/^(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])\\/\\d{4}$/.test(v)) { app.alert("Please use MM/DD/YYYY."); event.rc = false; }',
    },
    "safety_orientation_date": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9\\/]/.test(ch)) event.rc = false;',
        "V": 'var v = event.value; if (v && !/^(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])\\/\\d{4}$/.test(v)) { app.alert("Please use MM/DD/YYYY."); event.rc = false; }',
    },
    "signature_date": {
        "K": 'var ch = String.fromCharCode(event.change); if (!/[0-9\\/]/.test(ch)) event.rc = false;',
        "V": 'var v = event.value; if (v && !/^(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])\\/\\d{4}$/.test(v)) { app.alert("Please use MM/DD/YYYY."); event.rc = false; }',
    },
}


def text(c: canvas.Canvas, x: float, top: float, value: str, size: float = 9.5,
         color=INK, bold: bool = False, font: str | None = None) -> None:
    c.setFillColor(color)
    c.setFont(font or ("Helvetica-Bold" if bold else "Helvetica"), size)
    c.drawString(x, PAGE_H - top, value)


def label(c: canvas.Canvas, x: float, top: float, value: str, size: float = 8.2,
          color=MUTED, bold: bool = True) -> None:
    text(c, x, top, value, size=size, color=color, bold=bold)


def hline(c: canvas.Canvas, x1: float, top: float, x2: float, color=LINE, width: float = 0.75) -> None:
    c.setStrokeColor(color)
    c.setLineWidth(width)
    c.line(x1, PAGE_H - top, x2, PAGE_H - top)


def draw_header(c: canvas.Canvas, page: int) -> None:
    h = 78 if page == 1 else 58
    c.setFillColor(TEAL_DARK)
    c.rect(0, PAGE_H - h, PAGE_W, h, stroke=0, fill=1)
    c.setFillColor(HexColor("#99F6E4"))
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(54, PAGE_H - 23, "HARBORLIGHT COMMUNITY BOATHOUSE")
    c.setFillColor(WHITE)
    c.setFont("Times-Bold", 18 if page == 1 else 15)
    title = "Membership & Equipment Access Intake Form" if page == 1 else "Membership & Equipment Access Intake Form — continued"
    c.drawString(54, PAGE_H - (48 if page == 1 else 44), title)
    c.setFillColor(HexColor("#CCFBF1"))
    c.setFont("Helvetica-Bold", 8)
    c.drawRightString(PAGE_W - 54, PAGE_H - 23, "SAMPLE FORM · v1.0")
    c.setFont("Helvetica", 8)
    c.drawRightString(PAGE_W - 54, PAGE_H - (48 if page == 1 else 44), "Harborlight Community Boathouse")


def draw_footer(c: canvas.Canvas, page: int) -> None:
    hline(c, 54, 744, 558, color=LINE, width=0.6)
    text(c, 54, 760, "Sample form for portfolio use — Harborlight Community Boathouse is a fictional organization.",
         size=7.6, color=MUTED)
    text(c, 558, 760, f"Page {page} of 2", size=7.6, color=MUTED) if False else None
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 7.6)
    c.drawRightString(558, PAGE_H - 760, f"Page {page} of 2")


def section_title(c: canvas.Canvas, top: float, title: str) -> None:
    text(c, 54, top, title, size=10.2, color=TEAL_DARK, bold=True)
    hline(c, 54, top + 7, 558, color=TEAL, width=1.1)


def draw_field_label(c: canvas.Canvas, field: dict) -> None:
    x, top, w, h = field["rect"]
    kind = field["type"]
    if kind == "checkbox":
        # label sits to the right of the box, baseline aligned with box
        text(c, x + 20, top + 11, field["label"], size=8.8, color=INK)
    elif kind == "radio":
        for opt, wx, wtop in field["widgets"]:
            text(c, wx + 19, wtop + 10.5, opt, size=8.8, color=INK)
    else:
        label(c, x, top - 6, field["label"])


def draw_flat_field(c: canvas.Canvas, field: dict) -> None:
    x, top, w, h = field["rect"]
    kind = field["widget"]
    if kind in ("text", "multiline", "combo"):
        c.setFillColor(WHITE)
        c.setStrokeColor(FIELD_BORDER)
        c.setLineWidth(0.75)
        c.rect(x, PAGE_H - top - h, w, h, stroke=1, fill=1)
        if kind == "combo":
            ax = x + w - 13
            ay = PAGE_H - top - h / 2
            p = c.beginPath()
            p.moveTo(ax, ay + 2.2)
            p.lineTo(ax + 6, ay + 2.2)
            p.lineTo(ax + 3, ay - 2.4)
            p.close()
            c.setFillColor(MUTED)
            c.drawPath(p, stroke=0, fill=1)
    elif kind == "checkbox":
        c.setFillColor(WHITE)
        c.setStrokeColor(FIELD_BORDER)
        c.setLineWidth(0.9)
        c.rect(x, PAGE_H - top - h, w, h, stroke=1, fill=1)
    elif kind == "radio":
        for _opt, wx, wtop in field["widgets"]:
            c.setFillColor(WHITE)
            c.setStrokeColor(FIELD_BORDER)
            c.setLineWidth(0.9)
            c.circle(wx + 7, PAGE_H - wtop - 7, 7, stroke=1, fill=1)


def draw_fillable_field(c: canvas.Canvas, field: dict) -> None:
    x, top, w, h = field["rect"]
    kind = field["widget"]
    y = PAGE_H - top - h
    common = dict(
        borderWidth=0.75,
        borderColor=FIELD_BORDER,
        fillColor=WHITE,
        textColor=INK,
        tooltip=field["tooltip"],
        forceBorder=False,
    )
    if kind in ("text", "multiline"):
        flags = []
        if field.get("required"):
            flags.append("required")
        if kind == "multiline":
            flags.append("multiline")
        if field.get("readonly"):
            flags.append("readOnly")
        c.acroForm.textfield(
            name=field["name"], x=x, y=y, width=w, height=h,
            fontName="Helvetica", fontSize=9.5, maxlen=field["maxlen"],
            fieldFlags=" ".join(flags), **common,
        )
    elif kind == "combo":
        flags = ["combo"]
        if field.get("required"):
            flags.append("required")
        # reportlab 5.2.0 leaves lbextras unbound when a choice value is empty,
        # so seed the first option and clear it in post-processing.
        c.acroForm.choice(
            name=field["name"], value=field["options"][0], options=field["options"],
            x=x, y=y, width=w, height=h, fontName="Helvetica", fontSize=9.5,
            fieldFlags=" ".join(flags), **common,
        )
    elif kind == "checkbox":
        flags = "required" if field.get("required") else ""
        c.acroForm.checkbox(
            name=field["name"], x=x, y=y, size=w, buttonStyle="check",
            fieldFlags=flags, **common,
        )
    elif kind == "radio":
        flags = "noToggleToOff radio" + (" required" if field.get("required") else "")
        for opt, wx, wtop in field["widgets"]:
            c.acroForm.radio(
                name=field["name"], value=opt, selected=False, x=wx,
                y=PAGE_H - wtop - 14, size=14, buttonStyle="circle",
                fieldFlags=flags, **common,
            )


def draw_page_chrome(c: canvas.Canvas, page: int) -> None:
    c.setFillColor(PAPER)
    c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
    draw_header(c, page)
    draw_footer(c, page)


def draw_notes_box(c: canvas.Canvas) -> None:
    x, top, w, h = 54, 494, 504, 226
    c.setFillColor(SOFT)
    c.setStrokeColor(HexColor("#BFE3DD"))
    c.setLineWidth(0.75)
    c.roundRect(x, PAGE_H - top - h, w, h, 8, stroke=1, fill=1)
    text(c, x + 16, top + 24, "How to complete this form", size=11.5, color=TEAL_DARK, bold=True, font="Times-Bold")
    bullets = [
        "Fields marked with * are required. Optional fields are labelled and can be left blank.",
        "Complete digitally in any PDF reader (Acrobat Reader, Preview, Chrome, Edge, Firefox) or print and fill in ink.",
        "Tab moves through fields in reading order: Section A, then B, then C, D and the office-use field on page 2.",
        "Dropdowns show a fixed list; dates use MM/DD/YYYY; phone fields accept digits, spaces, parentheses and dashes.",
        "Email, phone, ZIP and date fields validate when you leave the field. Required fields are flagged to the reader.",
        "Return the completed form to membership@harborlight.example or bring it to the front desk.",
    ]
    y = top + 46
    for bullet in bullets:
        c.setFillColor(TEAL)
        c.circle(x + 20, PAGE_H - y + 3, 1.8, stroke=0, fill=1)
        text(c, x + 30, y, bullet, size=8.7, color=INK)
        y += 20
    hline(c, x + 16, y + 4, x + w - 16, color=HexColor("#BFE3DD"), width=0.6)
    text(c, x + 16, y + 22,
         "Sample notice: Harborlight Community Boathouse is a fictional organization. All names, addresses, phone",
         size=7.9, color=MUTED)
    text(c, x + 16, y + 34,
         "numbers and answers in the test-fill are fictional sample data. Information is used only to administer",
         size=7.9, color=MUTED)
    text(c, x + 16, y + 46,
         "membership and on-water safety.",
         size=7.9, color=MUTED)


def draw_page_one(c: canvas.Canvas, mode: str) -> None:
    draw_page_chrome(c, 1)
    section_title(c, 106, "SECTION A — APPLICANT DETAILS")
    for f in FIELDS:
        if f["page"] != 1:
            continue
        draw_field_label(c, f)
        if mode == "flat":
            draw_flat_field(c, f)
        else:
            draw_fillable_field(c, f)
    section_title(c, 362, "SECTION B — MEMBERSHIP")
    # The section title must sit above the radio row; move Section B title up
    # is not needed because the radio row starts at 398.
    # Newsletter helper note is drawn after the checkbox label.
    text(c, 315, 472, "Optional — you can unsubscribe at any time.", size=7.8, color=MUTED)
    draw_notes_box(c)


def draw_page_two(c: canvas.Canvas, mode: str) -> None:
    draw_page_chrome(c, 2)
    section_title(c, 84, "SECTION C — EXPERIENCE & EQUIPMENT ACCESS")
    text(c, 240, 282, "Optional — staff will confirm your session date.", size=7.8, color=MUTED)
    section_title(c, 320, "SECTION D — WAIVER & SIGNATURE")
    text(c, 76, 368, "Required to complete this form.", size=7.8, color=MUTED)
    # Office-use panel
    ox, otop, ow, oh = 54, 556, 504, 98
    c.setFillColor(OFFICE_FILL)
    c.setStrokeColor(LINE)
    c.setLineWidth(0.75)
    c.roundRect(ox, PAGE_H - otop - oh, ow, oh, 6, stroke=1, fill=1)
    text(c, ox + 16, otop + 22, "OFFICE USE ONLY — do not complete", size=9.2, color=TEAL_DARK, bold=True)
    text(c, 240, otop + 62, "Member ID is assigned by staff after approval. The field is", size=8.0, color=MUTED)
    text(c, 240, otop + 74, "read-only in the fillable PDF so applicants cannot change it.", size=8.0, color=MUTED)
    for f in FIELDS:
        if f["page"] != 2:
            continue
        if f["name"] == "office_member_id":
            label(c, 70, 600, f["label"])
        else:
            draw_field_label(c, f)
        if mode == "flat":
            draw_flat_field(c, f)
        else:
            draw_fillable_field(c, f)


def build_pdf(path: Path, mode: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=LETTER)
    c.setTitle("Harborlight Community Boathouse — Membership & Equipment Access Intake Form (sample)")
    c.setAuthor("Fieldnote sample deliverable")
    c.setSubject("P0500 sample: flat form" if mode == "flat" else "P0500 sample: fillable form")
    c.setCreator("P0500 build_forms.py")
    draw_page_one(c, mode)
    c.showPage()
    draw_page_two(c, mode)
    c.showPage()
    c.save()


def annotate_fillable(source: Path, target: Path) -> None:
    """Post-process the reportlab form: clear choice defaults, attach validation
    JavaScript, set /Tabs /A and order /Annots to match the documented tab order."""
    reader = pypdf.PdfReader(str(source))
    writer = pypdf.PdfWriter()
    writer.append(reader)

    # Clear seeded dropdown values so the blank form starts empty.
    for page in writer.pages:
        for field in FIELDS:
            if field["type"] == "dropdown":
                writer.update_page_form_field_values(page, {field["name"]: ""}, auto_regenerate=False)

    acro = writer._root_object["/AcroForm"].get_object()
    fields_by_name = {}
    for ref in acro["/Fields"]:
        obj = ref.get_object()
        name = obj.get("/T")
        if name is not None:
            fields_by_name[str(name)] = obj

    for name, actions in VALIDATION_SCRIPTS.items():
        obj = fields_by_name[name]
        aa = DictionaryObject()
        for event, script in actions.items():
            aa[NameObject("/" + event)] = TextStringObject(script)
        obj[NameObject("/AA")] = aa

    # Explicitly document/verify required and read-only flags on every field.
    for field in FIELDS:
        obj = fields_by_name[field["name"]]
        if field.get("required"):
            obj[NameObject("/Ff")] = pypdf.generic.NumberObject(int(obj.get("/Ff", 0)) | 2)
        if field.get("readonly"):
            obj[NameObject("/Ff")] = pypdf.generic.NumberObject(int(obj.get("/Ff", 0)) | 1)

    # Order each page's annotations to match tab order; set /Tabs /A.
    order = {f["name"]: i for i, f in enumerate(FIELDS)}
    for page in writer.pages:
        annots = page.get("/Annots")
        if annots is None:
            continue
        def sort_key(ref):
            obj = ref.get_object()
            name = obj.get("/T")
            if name is None and "/Parent" in obj:
                name = obj["/Parent"].get_object().get("/T")
            return order.get(str(name), 999)
        ordered = sorted(list(annots), key=sort_key)
        page[NameObject("/Annots")] = ArrayObject(ordered)
        page[NameObject("/Tabs")] = NameObject("/A")

    writer.add_metadata({
        "/Title": "Harborlight Community Boathouse — Membership & Equipment Access Intake Form (sample, fillable)",
        "/Author": "Fieldnote sample deliverable",
        "/Subject": "P0500 sample deliverable — fillable PDF with 28 fields",
        "/Creator": "P0500 build_forms.py (reportlab + pypdf)",
    })
    target.parent.mkdir(parents=True, exist_ok=True)
    with open(target, "wb") as fh:
        writer.write(fh)


def write_field_map(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as fh:
        cw = csv.writer(fh)
        cw.writerow([
            "tab_order", "field_name", "label", "page", "type", "widget_type", "required",
            "readonly", "max_length", "options", "validation", "rect_pt", "tooltip",
        ])
        for i, f in enumerate(FIELDS, start=1):
            if f["widget"] == "radio":
                rects = ";".join(f"{wx},{wtop},14,14" for _o, wx, wtop in f["widgets"])
                rect = rects
            else:
                x, top, w, h = f["rect"]
                rect = f"{x},{top},{w},{h}"
            cw.writerow([
                i, f["name"], f["label"], f["page"], f["type"], f["widget"],
                "yes" if f.get("required") else "no",
                "yes" if f.get("readonly") else "no",
                f.get("maxlen", ""),
                " | ".join(f.get("options", [])),
                f.get("validation", ""),
                rect, f["tooltip"],
            ])


def write_field_inventory(path: Path) -> None:
    counts = {}
    for f in FIELDS:
        counts[f["type"]] = counts.get(f["type"], 0) + 1
    required = [f["name"] for f in FIELDS if f.get("required")]
    optional = [f["name"] for f in FIELDS if not f.get("required")]
    lines = [
        "# Field inventory & naming — Harborlight membership intake sample",
        "",
        "Fictional client sample for the **PDF Form to Fillable PDF Conversion** service offer.",
        "Harborlight Community Boathouse is a fictional organization; every name, address, phone",
        "number and answer in the test fill is fictional sample data.",
        "",
        "## Naming convention",
        "",
        "- Field names are lowercase `snake_case` with a section prefix: `applicant_*` for Section A,",
        "  `membership_*` for Section B, `equipment_*` for equipment checkboxes, `signature_*` for",
        "  signature fields and `office_*` for staff-only fields.",
        "- Names contain only letters, digits and underscores, never spaces or punctuation, so they",
        "  survive export to CSV, databases and form-fill scripts.",
        "- The `_date` suffix always means an MM/DD/YYYY text field with date validation; `_phone`",
        "  always means a 10–15 digit phone field; `_ack` means a required acknowledgment checkbox.",
        "- Checkbox state names are the PDF defaults (`/Yes` and `/Off`). Radio groups use the option",
        "  label as the export value (for example `/Household`).",
        "- Field names are unique across the document and stay stable between revisions so existing",
        "  exports and mail-merge mappings keep working.",
        "",
        "## Summary",
        "",
        f"- **Total fields:** {len(FIELDS)} across 2 pages ({len(FIELDS)} fields, {sum(len(f['widgets']) if f['widget']=='radio' else 1 for f in FIELDS)} widget annotations)",
        f"- **Field types:** text {counts.get('text', 0)}, dropdown {counts.get('dropdown', 0)}, checkbox {counts.get('checkbox', 0)}, radio {counts.get('radio', 0)}",
        f"- **Required fields ({len(required)}):** " + ", ".join(f"`{n}`" for n in required),
        f"- **Optional fields ({len(optional)}):** " + ", ".join(f"`{n}`" for n in optional),
        "- **Read-only fields:** `office_member_id` (office use only, bit 1 of `/Ff`).",
        "- **Tab order:** 1–28 in reading order, page 1 then page 2. The page `/Annots` arrays are",
        "  sorted to match and each page sets `/Tabs /A`, so Tab moves down the form in order.",
        "",
        "## Validation and required-field behaviour",
        "",
        "- **Required flags:** the PDF `/Ff` Required bit (bit 2) is set on every field marked `*`.",
        "  Viewers flag required fields and can block printing/submission; the form itself does not",
        "  silently discard data.",
        "- **Keystroke filters (`/AA /K`):** phone fields accept digits, spaces, parentheses, dashes",
        "  and plus; date fields accept digits and slash; ZIP accepts digits and dash.",
        "- **Validate on blur (`/AA /V`):** email format, 10–15 digit phone, 5-digit or ZIP+4, and",
        "  MM/DD/YYYY dates. Invalid entries show a plain-language alert and keep focus in the field.",
        "- **Dropdown limits:** state is limited to the 50 US states plus DC; primary activity to six",
        "  choices; experience level to four choices. Users cannot type an option that is not listed.",
        "- **Read-only:** `office_member_id` has the ReadOnly flag set and is skipped by applicants.",
        "- **Field length caps:** `/MaxLen` is set on every text field (for example 80 for names,",
        "  100 for email, 500 for medical notes).",
        "- JavaScript validation runs in readers that support AcroForm JavaScript (Acrobat, Reader,",
        "  Foxit, PDF.js). Readers that ignore JavaScript still get required flags, dropdown limits",
        "  and maximum lengths, and staff can review the submitted values manually.",
        "",
        "## Field table (tab order)",
        "",
        "| # | Field name | Label | Page | Type | Required | Notes |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]
    for i, f in enumerate(FIELDS, start=1):
        notes = f.get("validation", "")
        if f.get("options"):
            notes += " Options: " + ", ".join(f["options"]) if len(f["options"]) <= 8 else " Options: 50 states + DC"
        if f.get("maxlen"):
            notes += f" Max length {f['maxlen']}."
        notes = notes.replace("|", "\\|")
        lines.append(
            f"| {i} | `{f['name']}` | {f['label'].replace('|', '\\|')} | {f['page']} | {f['type']} | "
            f"{'yes' if f.get('required') else 'no'} | {notes.strip()} |"
        )
    lines += [
        "",
        "## How the field map is used",
        "",
        "`deliverable/field-map.csv` is the machine-readable companion to this inventory. Each row",
        "records the tab order, field name, label, page, type, required/read-only flags, maximum",
        "length, options, validation rule, PDF coordinates and tooltip. It is the hand-off document",
        "for the client's developer or form-fill script, and it is what `verify-sample.py` checks",
        "against the actual PDF annotations.",
        "",
        "## Mapping to the delivery checklist",
        "",
        "- Field inventory and naming → this file and `deliverable/field-map.csv`.",
        "- Fillable fields with correct types and tab order → `deliverable/harborlight-membership-intake-fillable.pdf`.",
        "- Required fields and basic validation → `/Ff` Required bits, `/MaxLen`, dropdown `/Opt` lists and `/AA` scripts.",
        "- Test fill and flatten check → `test/filled-sample.pdf`, `test/flattened-sample.pdf` and `test-report.md`.",
        "- Deliverable PDF + field map → the fillable PDF and `field-map.csv` in `deliverable/`.",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")


def fill_and_flatten(fillable: Path) -> None:
    TEST.mkdir(parents=True, exist_ok=True)
    reader = pypdf.PdfReader(str(fillable))
    writer = pypdf.PdfWriter()
    writer.append(reader)
    # Fill page 1 fields, then page 2 fields.
    page1 = {k: v for k, v in SAMPLE_VALUES.items() if next(f for f in FIELDS if f["name"] == k)["page"] == 1}
    page2 = {k: v for k, v in SAMPLE_VALUES.items() if next(f for f in FIELDS if f["name"] == k)["page"] == 2}
    writer.update_page_form_field_values(writer.pages[0], page1, auto_regenerate=False)
    writer.update_page_form_field_values(writer.pages[1], page2, auto_regenerate=False)
    writer.add_metadata({
        "/Title": "Harborlight membership intake — test fill (fictional sample data)",
        "/Author": "Fieldnote sample deliverable",
        "/Subject": "P0500 test fill of the fillable PDF",
    })
    filled = TEST / "filled-sample.pdf"
    with open(filled, "wb") as fh:
        writer.write(fh)

    doc = pymupdf.open(str(filled))
    doc.bake()
    doc.set_metadata({
        "title": "Harborlight membership intake — flattened test fill (fictional sample data)",
        "author": "Fieldnote sample deliverable",
        "subject": "P0500 flatten check",
        "creator": "PyMuPDF bake() from filled-sample.pdf",
    })
    doc.save(str(TEST / "flattened-sample.pdf"), garbage=4, deflate=True)
    doc.close()


def main() -> None:
    build_pdf(ORIGINAL / "harborlight-membership-intake-flat.pdf", "flat")
    raw = HERE / ".fillable-raw.pdf"
    build_pdf(raw, "fillable")
    annotate_fillable(raw, DELIVERABLE / "harborlight-membership-intake-fillable.pdf")
    raw.unlink(missing_ok=True)
    write_field_map(DELIVERABLE / "field-map.csv")
    write_field_inventory(HERE / "field-inventory.md")
    fill_and_flatten(DELIVERABLE / "harborlight-membership-intake-fillable.pdf")
    print(f"Built flat, fillable and test PDFs with {len(FIELDS)} fields.")


if __name__ == "__main__":
    main()
