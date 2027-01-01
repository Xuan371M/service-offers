# Sample Deliverable — LinkedIn Profile Optimization & Content Plan

> **SAMPLE DATA — FICTIONAL CLIENT.** This folder is a worked portfolio sample created to show the format and depth of the paid service. "Maya Chen", "Northline Bookkeeping", "Ledger & Lime Accounting" and "Fold & Form Design Studio" are fictional names invented for this sample. The sample contains no real client names, testimonials, case studies, revenue figures or follower counts. Any resemblance to a real business is coincidental. The `.example` web addresses are reserved sample domains and do not resolve to a real site.

This sample matches the **Complete ($250)** package in `../offer.md`: headline rewrite (1 primary + 2 alternates), complete About section rewrite, 3 Experience entries, Featured and skills plan, a 30-day content calendar with 12 post outlines, an engagement routine checklist and a before/after profile checklist.

## Files in this sample

| File | What it contains |
| --- | --- |
| `README.md` | This file: fictional scenario, file index, how the sample maps to the offer, and how to verify it |
| `profile-rewrite.md` | Headline options with character counts, About section rewrite with alternate opening, 3 Experience entries, Featured section plan and skills plan |
| `content-calendar.md` | 30-day content calendar mapping 12 post outlines to days 1–30, with pillar, format, hook, outline bullets, CTA and repurposing note |
| `engagement-routine.md` | 15-minute daily routine, 30-minute weekly review, monthly check and guardrails — manual, no automation |
| `before-after-checklist.md` | 12-point before/after profile checklist covering every section changed |
| `verify_sample.mjs` | Zero-dependency Node script that checks the sample's structure, counts, character counts, fictional-data labeling and forbidden-marker absence |

## Fictional client scenario (sample)

- **Persona:** Maya Chen, founder and bookkeeper at Northline Bookkeeping (fictional).
- **Offer:** monthly bookkeeping and plain-language reporting for independent design and creative studios with 2–15 people.
- **Audience:** studio founders and operations leads who are busy delivering client work and want clean books, predictable month-end close and no tax-season scramble.
- **Voice:** plain-spoken, warm, direct, allergic to jargon.
- **Capacity:** 20 minutes a day on LinkedIn, text posts and documents only (no video), weekdays only.
- **30-day goal:** invite studio founders to book a 20-minute fit call through the sample booking link (`https://cal.example/northline-fit-call` — fictional sample link).

## How the sample maps to the offer

| Offer deliverable | Where it is in this sample |
| --- | --- |
| Headline rewrite (1 + 2 alternates with counts) | `profile-rewrite.md` § 1 |
| About section rewrite + alternate opening | `profile-rewrite.md` § 2 |
| Up to 3 Experience entries | `profile-rewrite.md` § 3 |
| Featured section and skills plan | `profile-rewrite.md` § 4–5 |
| 30-day calendar with 12 post outlines | `content-calendar.md` |
| Engagement routine checklist | `engagement-routine.md` |
| Before/after profile checklist | `before-after-checklist.md` |

## Verification (recorded 2026-12-31)

```bash
node sample-deliverable/verify_sample.mjs
# → 48 checks passed, 0 failed; exit code 0
```

The sample was also checked against `../delivery-checklist.md`; the sign-off is recorded at the bottom of that file.
