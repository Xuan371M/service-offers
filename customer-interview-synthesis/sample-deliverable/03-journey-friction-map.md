# 03 — Journey Friction Map

**Fictional sample data.** Based on the 10 invented transcripts in [`transcripts/`](transcripts/) for the fictional client Alder & Finch Analytics. See [`README.md`](README.md).

The map follows the trial-to-paid journey described by participants, from first hearing about the tool to renewal. Severity reflects how often the friction appeared and whether it was tied to a conversion decision in the transcripts: **High** = blocked or directly caused abandonment/churn for at least one participant; **Medium** = repeatedly slowed users or eroded trust; **Low** = minor annoyance or single mention.

## Journey overview

| # | Stage | What the user is trying to do | Observed friction | Evidence (participants and quotes) | Severity |
| --- | --- | --- | --- | --- | --- |
| 1 | Discovery & signup | Find a trustworthy retention number and sign up quickly | Motivation is clear; no material friction reported at signup | P01 found the tool through a newsletter report; P05 found it in a Shopify app list | Low |
| 2 | Store & data connection | Connect Shopify (and optional sources) so the dashboard can populate | Third-party access dependencies; unclear read/write permissions; too many connectors requested before any value | P01: *"Then it asked for Meta Ads and Klaviyo and I stopped there... I wasn't sure why a retention tool needed my ad spend."* P05: *"I needed our Shopify admin to approve the app connection, and our operations manager was on leave for two weeks."* P09: *"I didn't know if this app could edit orders or just read them... I closed the tab."* | **High** |
| 3 | First dashboard review | Understand what the numbers say about their store | Dense wall of cards with no starting point; metrics disagree with Shopify or email platform and definitions are buried in help articles | P07: *"There were six or seven cards... I needed someone to say, 'Start here.'"* P01: *"Shopify says my returning customer rate is 31%. Your tool said 24%."* P04: *"Our email platform said one thing, Shopify said another, and the tool said a third."* | **High** |
| 4 | First insight | Discover one concrete, actionable finding about repeat customers | The product does not surface "what changed" or "what to do"; insight requires a human setup call or manual exploration | P01: *"Okay, and what am I supposed to do with that?"* P03: *"The call did the work the product should have done."* P07: *"The tool gave me the data and left the thinking to me."* | **High** |
| 5 | Habit formation | Return to the tool often enough to act on it | No mid-trial touch for stalled users; weekly pulse is decisive when it arrives but generic when it only reports a total; 14-day trial ends before a repeat-purchase cycle completes | P01: *"I got a welcome email and then nothing else... I forgot the tool existed."* P06: *"I had a decision to make that week about the sampler offer, and the pulse gave me the evidence."* P04: *"The weekly email kept coming, but it was the same format every week: 'Your repeat rate is X, up or down Y points.' It didn't say why or what to do."* P08: *"The trial was two weeks, and my repeat customers take six to eight weeks to come back."* | **High** |
| 6 | Upgrade decision | Decide whether the tool is worth $29/month | Price/value mismatch for solo businesses; "per seat" wording creates confusion; some users converted before value was proven, others never reached it | P03: *"I nearly didn't convert on price alone."* P07: *"If the price was $29 per seat for six people, that's $174 a month."* P08: *"I converted before I'd gotten much value."* P02 and P10 converted after the weekly pulse and clear definitions | **High** |
| 7 | Ongoing use & renewal | Keep getting value and justify the subscription | One-report usage goes stale; no export/annotation/share tools, so users screenshot or rebuild in spreadsheets; multi-store users lack roles and an "all stores" default | P08: *"I only ever looked at one report... I was paying $29 a month for one number."* P04: *"I couldn't export it to share with my ops person."* P06: *"Right now I screenshot the email and text it to them."* P10: *"I'd pay more for a true multi-store plan with roles."* | **Medium** |

## Friction detail by stage

### Stage 2 — Store and data connection

- **Access dependency (P05):** the person who could approve the Shopify connection was unavailable for two weeks, which consumed the entire trial.
- **Permission anxiety (P09):** the Shopify permissions screen did not explain in plain language whether the app could edit orders or only read them, so the participant closed the tab.
- **Connector overload (P01):** after Shopify, the product asked for Meta Ads and Klaviyo; the participant did not have the ad login and did not see why a retention tool needed ad spend, so she stopped.
- **Permission-forwarding gap (P05):** no plain-language summary to send to the person who owns the store login.

**Where the journey breaks:** the trial clock starts before the user has a working data connection, and the product asks for optional data before showing any value.

### Stage 3 — First dashboard review

- **No starting point (P01, P03, P05, P07):** participants describe a "wall of charts", six or seven cards, and not knowing which number is the headline.
- **Metric mismatch (P01, P02, P04, P07, P08, P10):** every mismatch was about definitions — returning customer rate vs cohort repeat rate, churn windows, and store-level vs all-store views.
- **Definition placement (P02, P08):** definitions exist in help content or support replies but are not next to the number on the dashboard.

**Where the journey breaks:** first login creates doubt instead of confidence; the user has to reconcile the tool against their existing data before trusting it.

### Stage 4 — First insight

- **Human-dependent insight (P03):** the only participant who converted during the trial got her "oh" moment on a setup call, when the call host filtered by product category and found earrings customers repeat at roughly half the rate of necklace customers.
- **Missing interpretation (P01, P04, P07, P08):** users want "what changed" and "one thing to do", not raw totals.
- **Generic pulse (P04, P08):** the weekly email summarizes totals instead of explaining movement or adapting to what the user has viewed.

**Where the journey breaks:** value depends on the user already knowing which view to open, or on booking a call.

### Stage 5 — Habit formation

- **Email cadence (P01, P07, P09):** non-converters received only welcome/setup-nagging and trial-ending emails; two explicitly say a weekly summary would have reminded them the tool existed.
- **Trial length vs purchase cycle (P05, P08):** 14 days is shorter than the time it takes to observe a repeat-purchase cohort; P05 also lost the window to an approver's leave.
- **What makes the habit stick (P02, P06, P10):** a Monday pulse with a specific change ("February cohort retaining twelve points better than January", "one store's February cohort retaining much worse") that users forward to colleagues.

**Where the journey breaks:** there is no habit loop during the trial for users who do not log in daily, and the trial ends before the product can show a cohort outcome.

### Stage 6 — Upgrade decision

- **Value framing (P02, P03, P06, P10):** converts could name the specific insight that justified $29/month (weekly pulse evidence, category finding, definitions credibility).
- **Price sensitivity (P03, P08, P09):** solo operators under ~$100k/year call $29/month a meaningful cost and ask for a $9–$10 starter tier or a one-time report; P08 would pay $50 for a single actionable report.
- **Pricing clarity (P07):** "per seat" wording made a 6-person team fear $174/month and stopped them asking a question.
- **Premium fit (P10):** multi-store team would pay more for roles, all-store defaults and alerts.

**Where the journey breaks:** users who reach value convert; users who do not reach value treat price as the reason to leave. Packaging confuses both ends of the market.

### Stage 7 — Ongoing use and renewal

- **Single-report usage (P08):** paid for months while using only the repeat-rate-by-category report, then cancelled.
- **Sharing friction (P02, P04, P06, P10):** screenshots, forwarded emails and manual exports to founders, ops staff, roasters and data teams.
- **Multi-store friction (P10):** store filter defaults to one store, no roles, shared login, wants Slack alerts and CSV export.

## Stage-by-stage summary

| Stage | Severity | Participants affected | Primary opportunity |
| --- | --- | --- | --- |
| 1. Discovery & signup | Low | — | Keep current acquisition stories |
| 2. Store & data connection | High | P01, P05, P09 (and P10 minor) | Guided connection, permission explainer, defer optional connectors, sample-data preview |
| 3. First dashboard review | High | P01, P02, P04, P07, P08, P10 | Inline definitions and Shopify reconciliation panel |
| 4. First insight | High | P01, P03, P04, P07, P08 | First-insight report with "what changed / one thing to try" |
| 5. Habit formation | High | 9 of 10 (all except P03) | Weekly pulse from week one; trial aligned to cohort cycle |
| 6. Upgrade decision | High | P02, P03, P06, P07, P08, P09, P10 | Flat-price clarity, starter tier / one-time audit, multi-store plan |
| 7. Ongoing use & renewal | Medium | P02, P04, P06, P08, P10 | Exports, read-only links, Slack alerts, annotations |

The critical drop-off path is **connection → dashboard confusion → no insight → no habit → trial expires**. The fastest interventions sit at stages 2–5; pricing changes at stage 6 are worth testing but are unlikely to convert users who never reached stage 4.
