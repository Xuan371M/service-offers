# Subject Lines & Preview Text — Harborlight Studio Welcome Sequence

**SAMPLE DATA — fictional client scenario.** Harborlight Studio, Maya Calder, The Golden Hour Shot List and The Natural Light Portrait Course are invented for this sample. Every link is a documented placeholder token.

Each email has one subject line (kept short so it is not cut off in most inboxes) and one preview-text line (the snippet that appears next to the subject in the inbox list). The preview text is also placed in the hidden preheader of the matching HTML file.

| Step | Email file | Subject line | Chars | Preview text | Chars |
| --- | --- | --- | --- | --- | --- |
| 1 | `emails/01-golden-hour-shot-list` | Your Golden Hour Shot List is here | 34 | Plus the one setting to check before you head out. | 50 |
| 2 | `emails/02-golden-hour-window` | The 20-minute golden hour window | 32 | How to use it before the light fades. | 37 |
| 3 | `emails/03-flat-sunset-photos` | Why your sunset photos look flat | 32 | It is usually metering, not your camera. | 40 |
| 4 | `emails/04-natural-light-portrait-course` | A calmer way to shoot portraits | 31 | Inside The Natural Light Portrait Course. | 41 |
| 5 | `emails/05-golden-hour-questions` | Your golden hour questions, answered | 36 | Plus how to decide if the course is right for you. | 50 |

## Notes for loading into your ESP

- **Subject line:** paste into the email's subject field exactly as written. Do not add emoji or all caps.
- **Preview text:** paste into the preview-text / preheader field. If your ESP does not have a separate preview-text field, the hidden preheader in the HTML file supplies it; do not repeat the subject line in the first line of the body.
- **From name:** Maya Calder, Harborlight Studio
- **Reply-to:** the Harborlight Studio inbox (client to supply)
- **Tone:** warm, practical, first person, no hype. Keep it if you edit other parts of the email.

## Character-count check

All five subject lines are under 40 characters and all five preview-text lines are 50 characters or fewer, so they fit within the common inbox display limits without truncation. The delivery verification script (`verify_sample.py`) re-checks these limits on every run.
