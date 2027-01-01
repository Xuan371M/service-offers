# Automation Timing Map — Harborlight Studio Welcome Sequence

**SAMPLE DATA — fictional client scenario.** Harborlight Studio is invented for this sample.

## Automation settings

- **Trigger:** subscriber joins the group/tag `golden-hour-welcome` (added by the signup form or the lead-magnet delivery form).
- **Entry condition:** new subscriber only; existing subscribers who re-enter the group do not restart the sequence.
- **Exit conditions:** remove the subscriber from the automation when they purchase The Natural Light Portrait Course (add the tag `customer-portrait-course`), or when they unsubscribe. The automation also ends naturally after Email 5.
- **Timezone:** send in the subscriber's local timezone where the ESP supports it; otherwise use the account's default timezone and note it in the setup guide.
- **Sending days:** every day (the delays are calendar days, not business days).
- **Double opt-in:** if the client uses double opt-in, the trigger fires after the subscriber confirms; do not start the sequence at form submission.

## Timing map

| Step | Email | File | Delay from previous | Delay from start | Goal / single CTA | Exit condition |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Your Golden Hour Shot List is here | `emails/01-golden-hour-shot-list` | None — send immediately | 0 minutes | Deliver the lead magnet: **Download the Golden Hour Shot List** (`{{LEAD_MAGNET_URL}}`) | Unsubscribe |
| 2 | The 20-minute golden hour window | `emails/02-golden-hour-window` | 1 day | Day 1 | Read the field notes: **Read the field notes** (`{{BLOG_POST_URL}}`) | Unsubscribe; purchase tag |
| 3 | Why your sunset photos look flat | `emails/03-flat-sunset-photos` | 2 days | Day 3 | See the settings walkthrough: **See the behind-the-scenes settings** (`{{BEHIND_SCENES_URL}}`) | Unsubscribe; purchase tag |
| 4 | A calmer way to shoot portraits | `emails/04-natural-light-portrait-course` | 2 days | Day 5 | Introduce the course: **See what is inside The Natural Light Portrait Course** (`{{CHECKOUT_URL}}`) | Unsubscribe; purchase tag |
| 5 | Your golden hour questions, answered | `emails/05-golden-hour-questions` | 3 days | Day 8 | Answer questions and invite enrollment: **Enroll in The Natural Light Portrait Course** (`{{CHECKOUT_URL}}`) | Unsubscribe; purchase tag; sequence ends |

The same data is provided in `automation-timing-map.csv` for import into a spreadsheet or project tracker.

## Why these delays

- **Email 1 goes immediately** because the subscriber just asked for the lead magnet; any delay risks a lost download and a spam complaint.
- **Email 2 waits one day** so the subscriber has time to read the shot list before the first follow-up arrives.
- **Emails 3 and 4 are two days apart** — enough space to be useful without crowding the inbox.
- **Email 5 waits three days** after the course introduction so the reader can consider it before the final FAQ email. There is no fake deadline and no countdown: the course stays open, and the sequence ends after Email 5 whether or not the subscriber buys.

## Fictional sample data note

The product names, prices ($149 course), links and all scenario details are invented for this sample deliverable. The tokens `{{LEAD_MAGNET_URL}}`, `{{BLOG_POST_URL}}`, `{{BEHIND_SCENES_URL}}`, `{{CHECKOUT_URL}}`, `{{SITE_URL}}`, `{{FIRST_NAME}}`, `{{UNSUBSCRIBE_URL}}` and `{{SENDER_ADDRESS}}` must be replaced with the client's real values before loading the sequence into an ESP.
