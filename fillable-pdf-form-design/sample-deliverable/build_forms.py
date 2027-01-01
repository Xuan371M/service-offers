#!/usr/bin/env python3
"""Build the P0523 sample deliverable: flat form, fillable form, field map and test fill.

Fictional client: Fernway Studio (sample photography studio).
One layout definition drives the flat original, the fillable PDF, the field map
CSV/Markdown and the verification script, so field names, tab order and
coordinates cannot drift apart.

Usage:
    python3 build_forms.py

Outputs (relative to this script):
    original/fernway-booking-form-flat.pdf
    deliverable/fernway-booking-form-fillable.pdf
    deliverable/field-map.csv
    field-inventory.md
    test/filled-sample.pdf
    test/flattened-sample.pdf

Requires: reportlab, pypdf, pymupdf (see README.md in the offer kit).
"""
from __future__ import annotations

import csv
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

CONTACT_METHODS = ["Email", "Phone call", "Text message"]
SESSION_TYPES = ["Portrait", "Family", "Couples", "Headshots", "Maternity", "Brand or lifestyle"]
PACKAGES = ["Mini session (30 minutes)", "Signature session (60 minutes)", "Extended session (90 minutes)", "Custom quote"]
TIME_SLOTS = ["Morning", "Afternoon", "Evening", "Flexible"]
LOCATIONS = ["Studio", "Outdoor location", "Client home or office"]
REFERRAL_SOURCES = ["Referral", "Web search", "Social media", "Local event", "Returning client", "Other"]
BUDGET_RANGES = ["Under $250", "$250 to $500", "$500 to $900", "$900 and up"]

# Field definitions in tab order. Coordinates are top-down in PDF points:
# rect = [x, top, width, height] (converted to bottom-up when drawn).
# For checkboxes, size is the square box size and the label is drawn to the right.
FIELDS: list[dict] = [
    # ---- Page 1: Section A — Your details ----
    {
        "name": "client_full_name", "label": "Full name *", "section": "A — Your details", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 136, 504, 20], "required": True, "maxlen": 80,
        "tooltip": "Client full name (first and last)",
        "validation": "Required; maximum 80 characters.",
    },
    {
        "name": "client_email", "label": "Email address *", "section": "A — Your details", "page": 1, "type": "text",
        "widget": "text", "rect": [54, 178, 243, 20], "required": True, "maxlen": 100,
        "tooltip": "Email address for the booking reply",
        "validation": "Required; email format validated on blur (name@domain.tld); maximum 100 characters.",
    },
    {
        "name": "client_phone", "label": "Phone *", "section": "A — Your details", "page": 1, "type": "text",
        "widget": "text", "rect": [315, 178, 243, 20], "required": True, "maxlen": 18,
        "tooltip": "Daytime phone number",
        "validation": "Required; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10 to 15 digits validated on blur.",
    },
    {
        "name": "contact_method", "label": "Preferred contact method", "section": "A — Your details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [54, 220, 243, 20], "required": False,
        "options": CONTACT_METHODS, "default": "Email",
        "tooltip": "How the studio should reply (defaults to Email)",
        "validation": "Optional; fixed dropdown list; defaults to Email.",
    },
    {
        "name": "client_city_area", "label": "City or area (optional)", "section": "A — Your details", "page": 1,
        "type": "text", "widget": "text", "rect": [315, 220, 243, 20], "required": False, "maxlen": 60,
        "tooltip": "City or area where the client is based",
        "validation": "Optional; maximum 60 characters.",
    },
    # ---- Page 1: Section B — Session details ----
    {
        "name": "session_type", "label": "Session type *", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [54, 292, 243, 20], "required": True,
        "options": SESSION_TYPES,
        "tooltip": "Type of photo session requested",
        "validation": "Required; fixed dropdown list of six session types.",
    },
    {
        "name": "package", "label": "Package *", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [315, 292, 243, 20], "required": True,
        "options": PACKAGES,
        "tooltip": "Requested session package",
        "validation": "Required; fixed dropdown list of four packages.",
    },
    {
        "name": "preferred_date", "label": "Preferred date (MM/DD/YYYY) *", "section": "B — Session details", "page": 1,
        "type": "text", "widget": "text", "rect": [54, 334, 130, 20], "required": True, "maxlen": 10,
        "tooltip": "Preferred session date in MM/DD/YYYY format",
        "validation": "Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "preferred_time", "label": "Preferred time *", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [198, 334, 130, 20], "required": True,
        "options": TIME_SLOTS,
        "tooltip": "Preferred time of day",
        "validation": "Required; fixed dropdown list of four time slots.",
    },
    {
        "name": "session_location", "label": "Session location *", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [342, 334, 216, 20], "required": True,
        "options": LOCATIONS,
        "tooltip": "Where the session should take place",
        "validation": "Required; fixed dropdown list of three location options.",
    },
    {
        "name": "referral_source", "label": "How did you hear about us?", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [54, 376, 243, 20], "required": False,
        "options": REFERRAL_SOURCES,
        "tooltip": "How the client found the studio",
        "validation": "Optional; fixed dropdown list of six referral sources.",
    },
    {
        "name": "budget_range", "label": "Budget range (optional)", "section": "B — Session details", "page": 1,
        "type": "dropdown", "widget": "combo", "rect": [315, 376, 243, 20], "required": False,
        "options": BUDGET_RANGES,
        "tooltip": "Optional budget range to help the studio suggest a package",
        "validation": "Optional; fixed dropdown list of four budget ranges.",
    },
    # ---- Page 1: Section C — About the session ----
    {
        "name": "session_for", "label": "Who is the session for? (optional)", "section": "C — About the session", "page": 1,
        "type": "text", "widget": "text", "rect": [54, 448, 504, 20], "required": False, "maxlen": 120,
        "tooltip": "Names or number of people in the session",
        "validation": "Optional; maximum 120 characters.",
    },
    {
        "name": "session_notes", "label": "What would you like to capture? (optional)", "section": "C — About the session",
        "page": 1, "type": "text", "widget": "multiline", "rect": [54, 490, 504, 52], "required": False, "maxlen": 600,
        "tooltip": "Goals, mood, outfits or must-have shots for the session",
        "validation": "Optional; multiline text, maximum 600 characters.",
    },
    {
        "name": "terms_ack", "label": "I agree to Fernway Studio's booking terms and cancellation policy. *",
        "section": "C — About the session", "page": 1, "type": "checkbox", "widget": "checkbox",
        "rect": [54, 556, 13, 13], "required": True,
        "tooltip": "Required acknowledgment of the booking terms and cancellation policy",
        "validation": "Required checkbox; must be checked (Yes) before submission.",
    },
    {
        "name": "newsletter_optin", "label": "Add me to the studio newsletter (about four emails a year). Optional.",
        "section": "C — About the session", "page": 1, "type": "checkbox", "widget": "checkbox",
        "rect": [54, 576, 13, 13], "required": False,
        "tooltip": "Optional newsletter opt-in",
        "validation": "Optional checkbox (Yes/Off); can be left unchecked.",
    },
    # ---- Page 2: Section D — Add-ons and preferences ----
    {
        "name": "addon_extra_outfit", "label": "Extra outfit change (+$35)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [54, 114, 13, 13], "required": False,
        "tooltip": "Optional add-on: extra outfit change, +$35",
        "validation": "Optional checkbox (Yes/Off).",
    },
    {
        "name": "addon_second_location", "label": "Second location (+$60)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [315, 114, 13, 13], "required": False,
        "tooltip": "Optional add-on: second location, +$60",
        "validation": "Optional checkbox (Yes/Off).",
    },
    {
        "name": "addon_hair_makeup", "label": "Hair and makeup referral (+$80)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [54, 134, 13, 13], "required": False,
        "tooltip": "Optional add-on: hair and makeup referral, +$80",
        "validation": "Optional checkbox (Yes/Off).",
    },
    {
        "name": "addon_rush_gallery", "label": "Rush 48-hour gallery (+$75)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [315, 134, 13, 13], "required": False,
        "tooltip": "Optional add-on: rush gallery delivery within 48 hours, +$75",
        "validation": "Optional checkbox (Yes/Off).",
    },
    {
        "name": "addon_album_preorder", "label": "Printed album pre-order (+$45)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "checkbox", "widget": "checkbox", "rect": [54, 154, 13, 13], "required": False,
        "tooltip": "Optional add-on: printed album pre-order, +$45",
        "validation": "Optional checkbox (Yes/Off).",
    },
    {
        "name": "emergency_contact_name", "label": "Day-of contact name (optional)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "text", "widget": "text", "rect": [54, 204, 243, 20], "required": False, "maxlen": 80,
        "tooltip": "Name of the person to call on the session day if needed",
        "validation": "Optional; maximum 80 characters.",
    },
    {
        "name": "emergency_contact_phone", "label": "Day-of contact phone (optional)", "section": "D — Add-ons and preferences",
        "page": 2, "type": "text", "widget": "text", "rect": [315, 204, 243, 20], "required": False, "maxlen": 18,
        "tooltip": "Phone number for the day-of contact",
        "validation": "Optional; keystroke filter allows digits, spaces, parentheses, dashes and plus; 10 to 15 digits validated on blur.",
    },
    {
        "name": "access_notes", "label": "Accessibility, props, parking or timing notes (optional)",
        "section": "D — Add-ons and preferences", "page": 2, "type": "text", "widget": "multiline",
        "rect": [54, 248, 504, 48], "required": False, "maxlen": 400,
        "tooltip": "Anything the studio should know to make the session accessible and comfortable",
        "validation": "Optional; multiline text, maximum 400 characters.",
    },
    # ---- Page 2: Section E — Signature and submission ----
    {
        "name": "typed_signature", "label": "Typed signature (full name) *", "section": "E — Signature and submission",
        "page": 2, "type": "text", "widget": "text", "rect": [54, 350, 243, 20], "required": True, "maxlen": 80,
        "tooltip": "Type your full name as your electronic signature",
        "validation": "Required; maximum 80 characters; acts as the electronic signature for the request.",
    },
    {
        "name": "date_signed", "label": "Date signed (MM/DD/YYYY) *", "section": "E — Signature and submission",
        "page": 2, "type": "text", "widget": "text", "rect": [315, 350, 150, 20], "required": True, "maxlen": 10,
        "tooltip": "Date the form is signed in MM/DD/YYYY format",
        "validation": "Required; MM/DD/YYYY date format validated on blur; keystroke filter allows digits and slash.",
    },
    {
        "name": "accuracy_ack",
        "label": "I confirm the details above are accurate and that I am 18 or older (or a parent or guardian completing this form for a minor). *",
        "section": "E — Signature and submission", "page": 2, "type": "checkbox", "widget": "checkbox",
        "rect": [54, 384, 13, 13], "required": True,
        "tooltip": "Required confirmation of accuracy and age or guardian status",
        "validation": "Required checkbox; must be checked (Yes) before submission.",
    },
    # ---- Page 2: Section F — Studio use only ----
    {
        "name": "booking_id", "label": "Booking ID", "section": "F — Studio use only", "page": 2, "type": "text",
        "widget": "text", "rect": [70, 484, 180, 20], "required": False, "readonly": True, "maxlen": 20,
        "default": "FS-2027-0148",
        "tooltip": "Studio booking ID, assigned by staff and read-only for clients",
        "validation": "Read-only; pre-filled by the studio and cannot be edited by clients.",
    },
    {
        "name": "received_by", "label": "Received by (staff initials)", "section": "F — Studio use only", "page": 2,
        "type": "text", "widget": "text", "rect": [270, 484, 200, 20], "required": False, "maxlen": 20,
        "tooltip": "Staff initials for the person who processed the request",
        "validation": "Optional; maximum 20 characters; staff use only.",
    },
]

SAMPLE_VALUES: dict[str, str] = {
    "client_full_name": "Avery Sinclair",
    "client_email": "avery.sinclair@example.com",
    "client_phone": "(555) 014-2286",
    "contact_method": "Email",
    "client_city_area": "Riverton",
    "session_type": "Family",
    "package": "Signature session (60 minutes)",
    "preferred_date": "04/18/2027",
    "preferred_time": "Morning",
    "session_location": "Outdoor location",
    "referral_source": "Referral",
    "budget_range": "$250 to $500",
    "session_for": "Avery, Jordan and two children (ages 6 and 9)",
    "session_notes": "Outdoor spring portraits at the river trail. Hoping for relaxed group shots and a few candid walking photos. One child is camera-shy, so a playful approach works best.",
    "terms_ack": "/Yes",
    "newsletter_optin": "/Off",
    "addon_extra_outfit": "/Yes",
    "addon_second_location": "/Off",
    "addon_hair_makeup": "/Off",
    "addon_rush_gallery": "/Yes",
    "addon_album_preorder": "/Off",
    "emergency_contact_name": "Jordan Sinclair",
    "emergency_contact_phone": "(555) 014-7781",
    "access_notes": "One family member uses a stroller; paved trail preferred. Parking at the north lot is easiest.",
    "typed_signature": "Avery Sinclair",
    "date_signed": "12/31/2026",
    "accuracy_ack": "/Yes",
    "booking_id": "FS-2027-0148",
    "received_by": "MK",
}

DATE_VALIDATION = (
    'var v = event.value; if (v && !/^(0[1-9]|1[0-2])\\/(0[1-9]|[12]\\d|3[01])\\/\\d{4}$/.test(v)) '
    '{ app.alert("Please use MM/DD/YYYY, for example 04/18/2027."); event.rc = false; }'
)
PHONE_KEYSTROKE = 'var ch = String.fromCharCode(event.change); if (!/[0-9()+\\-\\s]/.test(ch)) event.rc = false;'
PHONE_VALIDATION = (
    'var d = event.value.replace(/\\D/g, ""); if (event.value && (d.length < 10 || d.length > 15)) '
    '{ app.alert("Please enter a phone number with 10 to 15 digits."); event.rc = false; }'
)
DATE_KEYSTROKE = 'var ch = String.fromCharCode(event.change); if (!/[0-9\\/]/.test(ch)) event.rc = false;'

VALIDATION_SCRIPTS: dict[str, dict[str, str]] = {
    "client_email": {
        "V": 'var v = event.value; if (v && !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) '
             '{ app.alert("Please enter a valid email address, for example name@example.com."); event.rc = false; }',
    },
    "client_phone": {"K": PHONE_KEYSTROKE, "V": PHONE_VALIDATION},
    "emergency_contact_phone": {"K": PHONE_KEYSTROKE, "V": PHONE_VALIDATION},
    "preferred_date": {"K": DATE_KEYSTROKE, "V": DATE_VALIDATION},
    "date_signed": {"K": DATE_KEYSTROKE, "V": DATE_VALIDATION},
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
    c.drawString(54, PAGE_H - 23, "FERNWAY STUDIO")
    c.setFillColor(WHITE)
    c.setFont("Times-Bold", 18 if page == 1 else 15)
    title = "Portrait Session Booking Form" if page == 1 else "Portrait Session Booking Form — continued"
    c.drawString(54, PAGE_H - (50 if page == 1 else 44), title)
    c.setFillColor(HexColor("#CCFBF1"))
    c.setFont("Helvetica-Bold", 8)
    c.drawRightString(PAGE_W - 54, PAGE_H - 23, "SAMPLE FORM · v1.0")
    c.setFont("Helvetica", 8)
    c.drawRightString(PAGE_W - 54, PAGE_H - (50 if page == 1 else 44), "Fernway Studio · fictional client")


def draw_footer(c: canvas.Canvas, page: int) -> None:
    hline(c, 54, 744, 558, color=LINE, width=0.6)
    text(c, 54, 760, "Sample form for portfolio use — Fernway Studio is a fictional business.", size=7.6, color=MUTED)
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 7.6)
    c.drawRightString(558, PAGE_H - 760, f"Page {page} of 2")


def section_title(c: canvas.Canvas, top: float, title: str) -> None:
    text(c, 54, top, title, size=10.2, color=TEAL_DARK, bold=True)
    hline(c, 54, top + 7, 558, color=TEAL, width=1.1)


def draw_field_label(c: canvas.Canvas, field: dict) -> None:
    x, top, w, h = field["rect"]
    if field["type"] == "checkbox":
        text(c, x + 20, top + 9.5, field["label"], size=8.8, color=INK)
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
        if field.get("default"):
            text(c, x + 6, top + h / 2 + 3.2, field["default"], size=9.0, color=INK)
        if field["name"] in ("preferred_date", "date_signed"):
            text(c, x + 6, top + h / 2 + 3.2, "MM/DD/YYYY", size=8.4, color=MUTED)
    elif kind == "checkbox":
        c.setFillColor(WHITE)
        c.setStrokeColor(FIELD_BORDER)
        c.setLineWidth(0.9)
        c.rect(x, PAGE_H - top - h, w, h, stroke=1, fill=1)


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
        kwargs = dict(
            name=field["name"], x=x, y=y, width=w, height=h,
            fontName="Helvetica", fontSize=9.5, maxlen=field["maxlen"],
            fieldFlags=" ".join(flags), **common,
        )
        if field.get("default"):
            kwargs["value"] = field["default"]
        c.acroForm.textfield(**kwargs)
    elif kind == "combo":
        flags = ["combo"]
        if field.get("required"):
            flags.append("required")
        # reportlab 5.2.0 leaves lbextras unbound when a choice value is empty,
        # so seed the first option and clear non-default choices in post-processing.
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


def draw_notes_box(c: canvas.Canvas) -> None:
    x, top, w, h = 54, 594, 504, 138
    c.setFillColor(SOFT)
    c.setStrokeColor(HexColor("#BFE3DD"))
    c.setLineWidth(0.75)
    c.roundRect(x, PAGE_H - top - h, w, h, 8, stroke=1, fill=1)
    text(c, x + 16, top + 19, "How to complete this form", size=11.5, color=TEAL_DARK, bold=True, font="Times-Bold")
    bullets = [
        "Fields marked * are required. Optional fields can be left blank.",
        "Fill in digitally in any PDF reader, or print and complete by hand.",
        "Tab moves through fields in reading order: Section A, B and C, then Section D and E on page 2.",
        "Email, phone and date fields are checked when you leave the field; dropdowns use a fixed list.",
    ]
    y = top + 38
    for bullet in bullets:
        c.setFillColor(TEAL)
        c.circle(x + 20, PAGE_H - y + 3, 1.8, stroke=0, fill=1)
        text(c, x + 30, y, bullet, size=8.5, color=INK)
        y += 15
    hline(c, x + 16, y + 2, x + w - 16, color=HexColor("#BFE3DD"), width=0.6)
    text(c, x + 16, y + 16,
         "Sample notice: Fernway Studio is a fictional business. All names, emails, phone numbers and answers",
         size=7.9, color=MUTED)
    text(c, x + 16, y + 27,
         "in the test fill are fictional sample data. Information is used only to plan and confirm the session.",
         size=7.9, color=MUTED)


def draw_page_one(c: canvas.Canvas, mode: str) -> None:
    draw_header(c, 1)
    section_title(c, 106, "SECTION A — YOUR DETAILS")
    section_title(c, 262, "SECTION B — SESSION DETAILS")
    section_title(c, 418, "SECTION C — ABOUT THE SESSION")
    for f in FIELDS:
        if f["page"] != 1:
            continue
        draw_field_label(c, f)
        if mode == "flat":
            draw_flat_field(c, f)
        else:
            draw_fillable_field(c, f)
    draw_notes_box(c)
    draw_footer(c, 1)


def draw_page_two(c: canvas.Canvas, mode: str) -> None:
    draw_header(c, 2)
    section_title(c, 92, "SECTION D — ADD-ONS AND PREFERENCES")
    text(c, 54, 178, "Add-ons are optional and are confirmed in your booking quote before any payment.",
         size=7.8, color=MUTED)
    section_title(c, 320, "SECTION E — SIGNATURE AND SUBMISSION")
    text(c, 54, 414,
         "Typing your name in the signature field acts as your electronic signature for this booking request.",
         size=7.8, color=MUTED)

    # Studio-use-only panel
    ox, otop, ow, oh = 54, 432, 504, 104
    c.setFillColor(OFFICE_FILL)
    c.setStrokeColor(LINE)
    c.setLineWidth(0.75)
    c.roundRect(ox, PAGE_H - otop - oh, ow, oh, 6, stroke=1, fill=1)
    text(c, ox + 16, otop + 20, "SECTION F — STUDIO USE ONLY · do not complete", size=9.2, color=TEAL_DARK, bold=True)
    text(c, ox + 16, otop + 90,
         "The booking ID is pre-filled and read-only so clients cannot change it. Staff assign it from the",
         size=7.9, color=MUTED)
    text(c, ox + 16, otop + 101,
         "studio calendar after the request is reviewed.",
         size=7.9, color=MUTED)

    for f in FIELDS:
        if f["page"] != 2:
            continue
        draw_field_label(c, f)
        if mode == "flat":
            draw_flat_field(c, f)
        else:
            draw_fillable_field(c, f)

    # What happens next box
    bx, btop, bw, bh = 54, 552, 504, 96
    c.setFillColor(SOFT)
    c.setStrokeColor(HexColor("#BFE3DD"))
    c.setLineWidth(0.75)
    c.roundRect(bx, PAGE_H - btop - bh, bw, bh, 8, stroke=1, fill=1)
    text(c, bx + 16, btop + 19, "What happens next", size=11.5, color=TEAL_DARK, bold=True, font="Times-Bold")
    steps = [
        "1. The studio replies within two business days to confirm availability for your preferred date.",
        "2. You receive a booking quote listing the session fee, any add-ons and the deposit amount.",
        "3. Your date is reserved once the deposit is paid and the booking terms are signed.",
        "4. A preparation guide arrives one week before the session with location and timing details.",
    ]
    sy = btop + 37
    for step in steps:
        text(c, bx + 16, sy, step, size=8.5, color=INK)
        sy += 14
    text(c, 54, 674,
         "Sample notice: Fernway Studio is a fictional business. All names, emails, phone numbers and answers",
         size=7.9, color=MUTED)
    text(c, 54, 685,
         "in the test fill are fictional sample data. Nothing on this form is a real booking or an offer of services.",
         size=7.9, color=MUTED)
    draw_footer(c, 2)


def build_pdf(path: Path, mode: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=LETTER)
    c.setTitle("Fernway Studio — Portrait Session Booking Form (sample)")
    c.setAuthor("Fieldnote sample deliverable")
    c.setSubject("P0523 sample: flat form" if mode == "flat" else "P0523 sample: fillable form")
    c.setCreator("P0523 build_forms.py")
    draw_page_one(c, mode)
    c.showPage()
    draw_page_two(c, mode)
    c.showPage()
    c.save()


def annotate_fillable(source: Path, target: Path) -> None:
    """Post-process the reportlab form: clear non-default choice values, attach
    validation JavaScript, set /Tabs /A and order /Annots to match tab order."""
    reader = pypdf.PdfReader(str(source))
    writer = pypdf.PdfWriter()
    writer.append(reader)

    # Clear seeded dropdown values where no default is documented.
    for page_index, page in enumerate(writer.pages, start=1):
        clears = {
            f["name"]: "" for f in FIELDS
            if f["type"] == "dropdown" and not f.get("default") and f["page"] == page_index
        }
        if clears:
            writer.update_page_form_field_values(page, clears, auto_regenerate=False)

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

    for field in FIELDS:
        obj = fields_by_name[field["name"]]
        if field.get("required"):
            obj[NameObject("/Ff")] = pypdf.generic.NumberObject(int(obj.get("/Ff", 0)) | 2)
        if field.get("readonly"):
            obj[NameObject("/Ff")] = pypdf.generic.NumberObject(int(obj.get("/Ff", 0)) | 1)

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

        page[NameObject("/Annots")] = ArrayObject(sorted(list(annots), key=sort_key))
        page[NameObject("/Tabs")] = NameObject("/A")

    writer.add_metadata({
        "/Title": "Fernway Studio — Portrait Session Booking Form (sample, fillable)",
        "/Author": "Fieldnote sample deliverable",
        "/Subject": "P0523 sample deliverable — fillable PDF with 29 fields",
        "/Creator": "P0523 build_forms.py (reportlab + pypdf)",
    })
    target.parent.mkdir(parents=True, exist_ok=True)
    with open(target, "wb") as fh:
        writer.write(fh)


def write_field_map(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as fh:
        cw = csv.writer(fh)
        cw.writerow([
            "tab_order", "field_name", "label", "section", "page", "type", "widget_type", "required",
            "readonly", "max_length", "default", "options", "validation", "rect_pt", "tooltip",
        ])
        for i, f in enumerate(FIELDS, start=1):
            x, top, w, h = f["rect"]
            cw.writerow([
                i, f["name"], f["label"], f["section"], f["page"], f["type"], f["widget"],
                "yes" if f.get("required") else "no",
                "yes" if f.get("readonly") else "no",
                f.get("maxlen", ""),
                f.get("default", ""),
                " | ".join(f.get("options", [])),
                f.get("validation", ""),
                f"{x},{top},{w},{h}",
                f["tooltip"],
            ])


def write_field_inventory(path: Path) -> None:
    counts: dict[str, int] = {}
    for f in FIELDS:
        counts[f["type"]] = counts.get(f["type"], 0) + 1
    required = [f["name"] for f in FIELDS if f.get("required")]
    optional = [f["name"] for f in FIELDS if not f.get("required")]
    lines = [
        "# Field inventory and naming — Fernway Studio booking form sample",
        "",
        "Fictional client sample for the **Fillable PDF Form Design** service offer (P0523).",
        "Fernway Studio is a fictional business; every name, email, phone number and answer in",
        "the test fill is fictional sample data.",
        "",
        "## Naming convention",
        "",
        "- Field names are lowercase `snake_case` with a section prefix: `client_*` for contact",
        "  details, `session_*` for the session brief, `addon_*` for optional add-ons,",
        "  `emergency_contact_*` for the day-of contact and `booking_id` / `received_by` for staff.",
        "- Names contain only letters, digits and underscores, never spaces or punctuation, so they",
        "  export cleanly to CSV, databases and form-fill scripts.",
        "- The `_date` suffix always means an MM/DD/YYYY text field with date validation; `_phone`",
        "  always means a 10 to 15 digit phone field; `_ack` means a required acknowledgment checkbox.",
        "- Checkbox state names are the PDF defaults (`/Yes` and `/Off`). Dropdowns export the visible",
        "  option text (for example `Family` or `Morning`).",
        "- Field names are unique across the document and stay stable between revisions so existing",
        "  exports and integrations keep working.",
        "",
        "## Summary",
        "",
        f"- **Total fields:** {len(FIELDS)} across 2 pages",
        f"- **Field types:** text {counts.get('text', 0)}, dropdown {counts.get('dropdown', 0)}, checkbox {counts.get('checkbox', 0)}",
        f"- **Required fields ({len(required)}):** " + ", ".join(f"`{n}`" for n in required),
        f"- **Optional fields ({len(optional)}):** " + ", ".join(f"`{n}`" for n in optional),
        "- **Read-only field:** `booking_id` (bit 1 of `/Ff`), pre-filled with `FS-2027-0148`.",
        "- **Default value:** `contact_method` defaults to `Email`; all other dropdowns start blank.",
        "- **Tab order:** 1 to 29 in reading order, page 1 then page 2. The page `/Annots` arrays are",
        "  sorted to match and each page sets `/Tabs /A`, so Tab moves down the form in order.",
        "",
        "## Validation and required-field behaviour",
        "",
        "- **Required flags:** the PDF `/Ff` Required bit (bit 2) is set on every field marked `*`.",
        "  Readers highlight required fields and can block printing or submission until they are filled.",
        "- **Keystroke filters (`/AA /K`):** phone fields accept digits, spaces, parentheses, dashes and",
        "  plus; date fields accept digits and slash.",
        "- **Validate on blur (`/AA /V`):** email format, 10 to 15 digit phone, and MM/DD/YYYY dates.",
        "  Invalid entries show a plain-language alert and keep focus in the field.",
        "- **Dropdown limits:** contact method, session type, package, preferred time, location,",
        "  referral source and budget range each use a fixed option list; users cannot type a value",
        "  that is not listed.",
        "- **Read-only:** `booking_id` has the ReadOnly flag set and cannot be changed by clients.",
        "- **Field length caps:** `/MaxLen` is set on every text field (80 for names, 100 for email,",
        "  600 for session notes, 400 for access notes, and so on).",
        "- JavaScript validation runs in readers that support AcroForm JavaScript (Acrobat, Reader,",
        "  Foxit, PDF.js). Readers that ignore JavaScript still get required flags, dropdown limits and",
        "  maximum lengths, and the studio can review submitted values manually.",
        "",
        "## Field table (tab order)",
        "",
        "| # | Field name | Label | Page | Type | Required | Notes |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]
    for i, f in enumerate(FIELDS, start=1):
        notes = f.get("validation", "")
        if f.get("options"):
            notes += " Options: " + ", ".join(f["options"]) + "."
        if f.get("default"):
            notes += f" Default: {f['default']}."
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
        "records the tab order, field name, label, section, page, type, required and read-only flags,",
        "maximum length, default, options, validation rule, PDF coordinates and tooltip. It is the",
        "hand-off document for the client's developer or form-fill script, and it is what",
        "`verify-sample.py` checks against the actual PDF annotations.",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")


def fill_and_flatten(fillable: Path) -> None:
    TEST.mkdir(parents=True, exist_ok=True)
    reader = pypdf.PdfReader(str(fillable))
    writer = pypdf.PdfWriter()
    writer.append(reader)
    page1 = {k: v for k, v in SAMPLE_VALUES.items() if next(f for f in FIELDS if f["name"] == k)["page"] == 1}
    page2 = {k: v for k, v in SAMPLE_VALUES.items() if next(f for f in FIELDS if f["name"] == k)["page"] == 2}
    writer.update_page_form_field_values(writer.pages[0], page1, auto_regenerate=False)
    writer.update_page_form_field_values(writer.pages[1], page2, auto_regenerate=False)
    writer.add_metadata({
        "/Title": "Fernway Studio booking form — test fill (fictional sample data)",
        "/Author": "Fieldnote sample deliverable",
        "/Subject": "P0523 test fill of the fillable PDF",
    })
    filled = TEST / "filled-sample.pdf"
    with open(filled, "wb") as fh:
        writer.write(fh)

    # Regenerate wrapped appearance streams for multiline fields so long answers
    # wrap inside the box in every viewer (pypdf leaves multiline values unwrapped).
    doc = pymupdf.open(str(filled))
    for page in doc:
        for widget in page.widgets() or []:
            if widget.field_type == pymupdf.PDF_WIDGET_TYPE_TEXT and (widget.field_flags & 4096):
                widget.field_value = SAMPLE_VALUES[widget.field_name]
                widget.update()
    doc.saveIncr()
    doc.close()

    doc = pymupdf.open(str(filled))
    doc.bake()
    doc.set_metadata({
        "title": "Fernway Studio booking form — flattened test fill (fictional sample data)",
        "author": "Fieldnote sample deliverable",
        "subject": "P0523 flatten check",
        "creator": "PyMuPDF bake() from filled-sample.pdf",
    })
    doc.save(str(TEST / "flattened-sample.pdf"), garbage=4, deflate=True)
    doc.close()


def main() -> None:
    build_pdf(ORIGINAL / "fernway-booking-form-flat.pdf", "flat")
    raw = HERE / ".fillable-raw.pdf"
    build_pdf(raw, "fillable")
    annotate_fillable(raw, DELIVERABLE / "fernway-booking-form-fillable.pdf")
    raw.unlink(missing_ok=True)
    write_field_map(DELIVERABLE / "field-map.csv")
    write_field_inventory(HERE / "field-inventory.md")
    fill_and_flatten(DELIVERABLE / "fernway-booking-form-fillable.pdf")
    print(f"Built flat, fillable and test PDFs with {len(FIELDS)} fields.")


if __name__ == "__main__":
    main()
