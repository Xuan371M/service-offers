# Sample Deliverable — Harborlight Studio 5-Email Welcome Sequence (fictional sample)

**SAMPLE DATA — fictional client scenario.** Harborlight Studio, Maya Calder, The Golden Hour Shot List and The Natural Light Portrait Course ($149) are invented for this sample. Every name, product, price and link is fictional and exists only to demonstrate the service. Nothing here is real client data, and no links are live URLs — they use documented placeholder tokens.

This folder is a complete, worked example of the **Starter-tier** deliverable described in `../offer.md`: five welcome emails (one lead-magnet delivery email plus four follow-ups with one CTA each), subject lines and preview text, an automation timing map and ESP setup guidance, delivered as plain-text and HTML-ready copy files. It doubles as the portfolio piece for the service.

## The fictional scenario

Harborlight Studio is a fictional independent photography education studio run by fictional photographer Maya Calder. Its lead magnet is **The Golden Hour Shot List**, a one-page PDF with twelve shot ideas for the twenty minutes before sunset. Its paid offer is **The Natural Light Portrait Course**, a self-paced six-module course priced at $149. A new subscriber downloads the shot list, joins the group `golden-hour-welcome`, and receives five emails over eight days:

1. **Immediately:** the shot list download, plus one small camera setting to check before shooting.
2. **Day 1:** how to use the short golden-hour window, with three shot types to pick before leaving.
3. **Day 3:** why sunset photos look flat (metering, not gear) and a behind-the-scenes settings walkthrough.
4. **Day 5:** a calm introduction to The Natural Light Portrait Course, who it is for and who it is not for.
5. **Day 8:** three common questions answered, with a no-pressure invitation to enroll.

## Files

| File | What it is |
| --- | --- |
| `emails/01-golden-hour-shot-list.html` / `.txt` | Welcome email delivering the lead magnet — one CTA (`{{LEAD_MAGNET_URL}}`) |
| `emails/02-golden-hour-window.html` / `.txt` | Follow-up 1 — one CTA (`{{BLOG_POST_URL}}`) |
| `emails/03-flat-sunset-photos.html` / `.txt` | Follow-up 2 — one CTA (`{{BEHIND_SCENES_URL}}`) |
| `emails/04-natural-light-portrait-course.html` / `.txt` | Follow-up 3 — one CTA (`{{CHECKOUT_URL}}`) |
| `emails/05-golden-hour-questions.html` / `.txt` | Follow-up 4 — one CTA (`{{CHECKOUT_URL}}`) |
| `subject-lines.md` | Subject line and preview text for every email, with character counts |
| `automation-timing-map.md` | Trigger, delays, goal/CTA and exit conditions for the whole sequence |
| `automation-timing-map.csv` | The same timing map as a CSV for spreadsheets or project trackers |
| `setup-guide.md` | Step-by-step load instructions for MailerLite and Kit (plus generic ESP notes), token replacement table and test-send checklist |
| `verify_sample.py` | Standard-library Python validator for the sample (files, emails, CTAs, subject/preview limits, timing map, tokens, placeholder/urgency scan) |

## Placeholder tokens

The sample uses documented tokens that the client (or the person loading the sequence) replaces before sending. They are listed with instructions in `setup-guide.md`:

| Token | Meaning |
| --- | --- |
| `{{FIRST_NAME}}` | Subscriber first name (replace with the ESP's merge tag) |
| `{{LEAD_MAGNET_URL}}` | Download URL for The Golden Hour Shot List |
| `{{BLOG_POST_URL}}` | URL for the golden-hour field notes article |
| `{{BEHIND_SCENES_URL}}` | URL for the behind-the-scenes settings walkthrough |
| `{{CHECKOUT_URL}}` | Checkout URL for The Natural Light Portrait Course |
| `{{SITE_URL}}` | Website base URL used in setup notes |
| `{{UNSUBSCRIBE_URL}}` | ESP unsubscribe link / merge tag |
| `{{SENDER_ADDRESS}}` | Business mailing address for the email footer |

No live URLs, credentials, API keys or real client data are included.

## How to verify

Run from this folder:

```bash
python3 verify_sample.py
```

The script exits 0 only when all checks pass. It verifies that all required files exist, each HTML file parses with balanced tags and no scripts or external URLs, each email has exactly one CTA button (HTML) and one CTA line (plain text) using the expected token, email 1 delivers the lead magnet, subject lines and preview texts match `subject-lines.md` and stay within the character limits, the Markdown and CSV timing maps agree on all five rows and delays, the setup guide documents every token and both named ESPs, and no forbidden placeholder or urgency wording appears.

## How to reuse this sample for a real client

1. Copy the folder structure to a new client folder; keep the five-email order and the one-CTA-per-follow-up rule.
2. Rewrite each email for the client's audience, lead magnet, voice and offer. Do not reuse the fictional Harborlight Studio copy verbatim for a paying client.
3. Update `subject-lines.md`, `automation-timing-map.md` and `automation-timing-map.csv` together so the subjects, delays, CTA tokens and exit condition stay consistent.
4. Update `setup-guide.md` for the client's named ESP and replace the token table with the client's actual URLs/merge tags.
5. Re-run a validator (adapt `verify_sample.py`'s expected slugs, subjects, previews and CTA tokens) before delivery, and complete `../delivery-checklist.md`.
6. Keep this folder as the portfolio sample — it is clearly labelled fictional and shows buyers exactly what they receive.
