# 05 — Open Questions and Follow-Up Plan

**Fictional sample data.** Prepared from the 10 invented transcripts in [`transcripts/`](transcripts/) for the fictional client Alder & Finch Analytics. See [`README.md`](README.md).

## What this study can and cannot tell you

- **Can tell you:** the specific language, moments and trade-offs that shaped 10 trial users' decisions, with quotes that can be checked against the transcripts; which frictions appeared across both converters and non-converters; and which opportunities participants themselves proposed.
- **Cannot tell you:** how common each friction is across the full trial population, whether fixing a friction will lift conversion by a specific amount, or which segment is most profitable. The sample deliberately over-samples non-converters and churned users (6 of 10) and includes only one multi-store account.

## Open questions

| # | Open question | Why it matters | What we already know from this sample | Evidence gap |
| --- | --- | --- | --- | --- |
| Q1 | Does putting definitions next to the numbers actually change trust and conversion, or do users need a human explanation? | O1 is the cheapest high-confidence fix; confirm it moves behavior, not just sentiment. | 6/10 hit a metric mismatch; P02 and P10 said clear definitions increased trust. | No participant saw an inline definition during the trial; we inferred the fix. |
| Q2 | What should the "first insight" contain, and does it lift trial-to-paid? | O4 is the highest-impact product build; getting the content wrong wastes the build. | P03's conversion came from a product-category finding on a setup call; P01/P07 asked for "what changed / one thing to do". | Only one participant experienced a real first insight; no test of a self-serve version. |
| Q3 | Is a 30-day trial better than a 14-day trial, or should the trial end at a value milestone (for example, first cohort result)? | Trial length affects cash flow and the sales motion; O5 assumes longer is better. | P05 and P08 said 14 days is shorter than their purchase cycle; P08 converted before seeing value. | No data on whether longer trials convert at a higher rate or just delay churn. |
| Q4 | Does a $9–$10 starter tier expand revenue or cannibalize the $29 plan? | Solo businesses (P03, P08, P09) cite price; a wrong tier could reduce revenue per customer. | Three solo operators mentioned a lower price point; P04 said he would pay $50 if the tool told him what to do. | No willingness-to-pay exercise; participants were not shown a price ladder. |
| Q5 | Would a one-time "retention audit" report sell at ~$50, and who buys it? | P08 churned because one report was all he used; a one-off product could recover churned users and acquire price-sensitive trials. | P08 proposed $50 for a single actionable report; P09 wanted a free quarterly report or low-cost plan. | Only two mentions; no prototype or price test. |
| Q6 | Why exactly did churned users P04 and P08 leave — was it the generic email, single-report usage, or price? | Prevents fixing the wrong thing (email content vs packaging vs onboarding). | P04 cited generic email plus screenshots; P08 cited single-report usage and price; both mentioned definitions. | Churned users were interviewed 5–6 months after cancelling; recall may be imperfect. |
| Q7 | What do multi-store and team accounts need, and will they pay more? | P10 is an advocate willing to pay more, but he is the only multi-store participant. | P10 wants an all-stores default, roles, Slack alerts and CSV export. | Only one multi-store account; no agency or larger-team interviews. |
| Q8 | Which non-converter archetype is most common: stalled at connection, confused by the dashboard, or forgot the tool existed? | Determines whether O3, O4 or O2 should be built first. | This sample has examples of each (P09/P05 connection, P07 dashboard, P01 forgot), but counts are not representative. | Need funnel analytics or a larger sample of trial signups. |
| Q9 | Do users want to be benchmarked against similar stores? | P09 asked for a benchmark; it could be a differentiator or a data/trust liability. | One mention (P09: *"I have no idea if 18% repeat is normal or bad."*). | Single mention; no view from converters or larger stores. |

## Follow-up plan

| # | Action | Answers | Method | Owner | Timing | Success signal |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Recruit 5 more trial users who stalled at setup and interview them | Q8, Q1 | 20-minute calls; use the same interview guide plus a screen-share of the connection step | Product + research | Within 2 weeks | At least 3 of 5 confirm access/permission friction; identify whether connector overload or permission wording dominates |
| F2 | Prototype the first-insight report (three findings + one action) and test with 5 new trial users | Q2 | Clickable or static mock shown in a 15-minute session; ask what they would do next | Design + product | Within 3 weeks | ≥3 of 5 can name a concrete next action and say it would change their behavior |
| F3 | Add a 5-question pricing email to recent trial signups (including non-converters) | Q4, Q5 | Short survey with price ladder ($9 / $19 / $29 / $49 / one-time $50 report) and open text; label results as directional | Growth + product | Within 2 weeks | Clear preference distribution and ≥20 responses; flag if results conflict with interview signals |
| F4 | Instrument the trial funnel before shipping fixes | Q8, Q3 | Product analytics events: connection started/completed per connector, first dashboard view, first insight viewed, weekly email opens/clicks, trial-to-paid | Engineering | Within 1 week | Baseline dashboard for all stage conversions; can compare before/after each release |
| F5 | Run a small 30-day trial test in one cohort while keeping 14 days for another | Q3 | Cohort comparison over 60–90 days; track trial-to-paid and revenue per trial | Growth | Start after F4 baseline (weeks 2–10) | Statistically meaningful lift or a documented decision to revert |
| F6 | Re-contact the 2 churned participants (or similar churned accounts) after fixes ship | Q6 | 15-minute follow-up call; ask what would bring them back and test the starter tier / one-time report concept | Research | 30 days after fixes ship | Churned users can rank the fixes; at least one would re-trial or buy a one-time report |
| F7 | Interview 3–5 multi-store or agency accounts | Q7 | Recruit from existing multi-store customers or trial accounts managing 2+ stores | Sales + research | Within 4 weeks | Validate whether a multi-store plan is a revenue priority or a niche request |
| F8 | Tag and review support tickets mentioning "Shopify", "definition", "churn" or "per seat" | Q1, Q6 | Weekly support-ticket review for 4 weeks; categorize by theme | Support + product | Weekly, starting now | Ticket volume and categories tracked; confirms whether definition confusion persists |

## Suggested additions to the next interview guide

1. **Connection walkthrough:** ask the participant to share their screen while connecting a store; note where they pause and what they expect the permission screen to mean.
2. **Definition test:** show two metrics side by side (tool vs Shopify) and ask what they think explains the difference before revealing the definition.
3. **First-insight probe:** after showing a candidate first-insight report, ask "What would you do differently this week?" and "What is missing?"
4. **Price ladder:** show the current plan and candidate starter / one-time report options; ask which they would choose and why, without leading.
5. **Usage recall:** ask what they looked at last week and what they did with it; compare with actual product analytics where available.

## Next steps checklist

- [ ] Share this report with product, growth and support in a 30-minute walkthrough
- [ ] Capture funnel baselines (F4) before shipping any conversion change
- [ ] Schedule F1 interviews and F2 prototype sessions
- [ ] Draft F3 pricing survey and agree on the candidate price ladder
- [ ] Decide which of O1–O5 ships first based on effort estimates and the baseline data
- [ ] Re-run this synthesis after the follow-up round to confirm or revise the themes

*This follow-up plan is a recommendation based on 10 qualitative interviews. It is not a guarantee of conversion lift, and any pricing, legal or financial decisions should be reviewed by the appropriate owner before implementation.*
