# 04 — Prioritized Opportunities

**Fictional sample data.** Opportunities are derived from the 10 invented interviews in [`transcripts/`](transcripts/) and scored with the transparent, judgment-based rubric below. Scores are qualitative estimates from this sample, not statistically validated forecasts. See [`README.md`](README.md).

## Scoring rubric

Each opportunity is scored 1–5 on three dimensions:

- **Impact (I):** how directly the evidence suggests it moves trial-to-paid conversion or retention for the participants affected.
- **Confidence (C):** how much direct, consistent interview evidence supports the opportunity (5 = multiple participants described the problem and named the fix; 1 = inference or single mention).
- **Effort (E):** rough implementation effort for a small product team (1 = copy/UX change; 5 = multi-week build).

**Priority score = (Impact × Confidence) ÷ Effort**, rounded to one decimal. Higher is better. This is a lightweight ICE-style score for ordering a discussion, not a business case; use the recommended sequence and the validation steps to decide what to build first.

## Opportunity backlog

| ID | Opportunity | Addresses | I | C | E | Score | Evidence anchor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| O1 | **Inline metric definitions + Shopify reconciliation panel.** Put a plain-language definition next to every metric, with a "why this differs from Shopify" note and a side-by-side reconciliation view. | T3, Stage 3 | 4 | 5 | 1 | **20.0** | P01, P02, P04, P07, P08, P10; P02: *"Once I understood the definition I trusted it more."* |
| O2 | **Trial email spine: weekly pulse from week one with "what changed" and one action.** Send a specific weekly pulse during the trial (not just welcome + trial-ending), personalized to the user's data and usage, with one recommended next step. | T4, T2, Stages 4–5 | 5 | 4 | 2 | **10.0** | P01, P02, P06, P07, P10; P06: *"I had a decision to make that week about the sampler offer, and the pulse gave me the evidence."*; P01: *"If it had emailed me a weekly summary... I would have remembered it was there."* |
| O3 | **Guided connection with permission explainer and deferred optional connectors.** Connect Shopify first; explain read-only access in plain language; move ads/email connectors behind "add more data later"; add a "try with sample data" path. | T1, Stage 2 | 5 | 4 | 2 | **10.0** | P01, P05, P09; P09: *"I didn't know if this app could edit orders or just read them."*; P01: *"Then it asked for Meta Ads and Klaviyo and I stopped there."* |
| O4 | **First-insight report after connection.** Show three findings about the user's repeat customers (including product-category highlights where available) with one suggested action, instead of a wall of cards. | T2, T3, Stages 3–4 | 5 | 4 | 3 | **6.7** | P01, P03, P07; P03: *"The call did the work the product should have done."*; P07: *"I needed someone to say, 'Start here.'"* |
| O5 | **Trial length aligned to the cohort cycle (30 days) with a mid-trial check-in.** Give users enough time to see a repeat-purchase outcome; replace setup-nag emails with a mid-trial value check-in. | T4, Stage 5 | 4 | 3 | 1 | **12.0** | P05, P08, P01, P07; P08: *"The trial was two weeks, and my repeat customers take six to eight weeks to come back."*; P05: *"A longer trial... would have covered our ops manager's leave."* |
| O6 | **Pricing clarity and packaging tests: flat-price wording, starter tier, one-time retention audit.** Replace "per seat" ambiguity with an explicit flat monthly price; test a $9–$10 starter plan and a $50 one-time retention audit for solo businesses. | T5, Stage 6 | 3 | 3 | 2 | **4.5** | P03, P07, P08, P09; P08: *"A starter tier at $9 or $10 a month... I'd pay $50 for a single report I could act on."* |
| O7 | **Share and collaborate features: read-only links, CSV export, annotations, Slack pulse.** Let users share a report or cohort table without screenshots, annotate cohorts, compare periods and receive the weekly pulse in Slack. | S1, Stage 7 | 3 | 3 | 3 | **3.0** | P02, P04, P06, P10; P04: *"I couldn't export it to share with my ops person."*; P10: *"I want the weekly pulse in Slack, not just email."* |
| O8 | **Multi-store plan and "all stores" default.** Ask how many stores at signup, default the dashboard filter to all stores, add roles and a team plan for multi-store accounts. | T5, SEG-1, Stage 2/7 | 3 | 2 | 3 | **2.0** | P10: *"I'd pay more for a true multi-store plan with roles."* (single participant — validate before building) |

## Recommended sequence

### Now — quick wins with high confidence (weeks 1–2)

1. **O1 Inline definitions + reconciliation (score 20.0).** Low effort, six participants, and it removes the trust barrier that made P01 stop and P07 assume the tool was wrong. It also supports sales: P10 called the definitions "credibility" worth paying for.
2. **O5 Trial length / mid-trial check-in (score 12.0).** Low effort; addresses the structural mismatch between a 14-day trial and a 6–8 week repeat-purchase cycle. Measure whether 30 days improves trial-to-paid without hurting cash flow.
3. **O2 Weekly pulse during the trial (score 10.0).** The email already exists for paying customers; extending it to trial users and making it "what changed + one action" is mostly copy and scheduling.
4. **O3 Guided connection (score 10.0).** Deferring optional connectors and adding a permission explainer removes the hard stop that lost P01, P05 and P09.

### Next — build after quick wins (weeks 3–6)

5. **O4 First-insight report (score 6.7).** The highest-impact product change for users who connect successfully; prototype the three-finding layout and validate with new trial users before a full build.
6. **O6 Pricing clarity + packaging tests (score 4.5).** Fix the "per seat" wording immediately (low effort); run a small pricing test for a starter tier and one-time audit rather than committing to a price change from 5 interviews alone.

### Later — validate first (weeks 6+)

7. **O7 Sharing/export features (score 3.0).** Valuable for retention and multi-person accounts, but no participant churned solely for this reason; scope after the conversion fixes.
8. **O8 Multi-store plan (score 2.0).** Only one participant (P10) described it, though he is a paying advocate and willing to pay more; validate with 3–5 more multi-store accounts before investing.

## What would change this ranking

- If a follow-up round with 5 more stalled trial users shows that permission anxiety (not connector overload) is the dominant setup blocker, O3 moves ahead of O2.
- If the first-insight prototype does not lift trial-to-paid in a small A/B test, O4 drops behind O6 and O7.
- If a 30-day trial shows no conversion lift after 60 days, revert O5 and focus on email cadence (O2) instead.
- If more than one multi-store account confirms P10's willingness to pay, O8 becomes a revenue opportunity rather than a retention detail.

## Success measures for the next 90 days

| Opportunity | Metric to watch | Baseline to capture first |
| --- | --- | --- |
| O1 Definitions | Support tickets mentioning "Shopify" or "definition"; dashboard return rate | Tickets per 100 trials; week-2 return rate |
| O2 Weekly pulse | Trial email open/click rate; trial-to-paid among users who open ≥2 pulses | Current trial email sequence performance |
| O3 Guided connection | % of trials that connect Shopify; % that connect optional sources | Current connection completion rate |
| O4 First insight | % of new trials that view the first-insight report; trial-to-paid | Current time-to-first-view |
| O5 Trial length | Trial-to-paid at 14 vs 30 days; revenue per trial | Current 14-day conversion |
| O6 Pricing | Plan selection mix; checkout abandonment; win/loss reasons | Current plan mix and cancellation reasons |
