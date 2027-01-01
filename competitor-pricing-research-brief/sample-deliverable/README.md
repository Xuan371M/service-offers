# Sample Deliverable — Competitor Pricing Research Brief (Standard tier)

> **SAMPLE DELIVERABLE — FICTIONAL DATA.** The client (Tallyline) and all five competitors (Hourglass HQ, InvoiceOtter, LedgerLite, TimeNest, BillPilot) are invented for demonstration. Every price, plan, feature, URL and checked date in this folder is fictional sample data and does not describe any real company or product. In a real engagement, each source is a live public URL with a dated snapshot saved in the private project folder.

**Client:** Tallyline (fictional) — time tracking and invoicing for solo consultants and small agencies
**Decision the brief informs:** whether to raise the Studio price, add retainer and expense features, and introduce an annual plan
**Tier shown:** Standard — Pricing, features and positioning ($400)
**Sample snapshot / checked date:** 2026-12-31
**Reference scenarios:** Solo (1 user, 1 active client, up to 10 invoices/month, monthly billing) and Team (5 users, 25 active clients, unlimited invoices, monthly billing)
**Currency:** US dollars

---

## What's in this sample

| File | What it contains |
| --- | --- |
| `01-competitor-shortlist-and-sources.md` | The five competitors, websites, pricing URLs, plans reviewed and checked dates |
| `02-pricing-packaging-table.md` | Every published plan with price, billing basis, limits, free plan/trial, annual discount and checked date, plus normalized monthly cost for the Solo and Team scenarios |
| `03-feature-positioning-comparison.md` | Positioning statement and a 12-field feature matrix for all five competitors |
| `04-gaps-and-opportunities.md` | Pricing clusters, packaging patterns, positioning gaps and 5 evidence-backed opportunities with what would change each recommendation |
| `05-source-citations-and-caveats.md` | Source URLs with checked dates, normalization assumptions, unknowns and limitations |
| `verify-sample.py` | Standalone consistency checker for this sample (Python standard library only) |

## The client context used for this sample (fictional)

Tallyline is a fictional 6-person software company selling a time-tracking and invoicing tool to solo consultants and small agencies. Its current public plans are:

- **Solo** — $12/month, 1 user, unlimited clients and invoices, timer and manual time tracking, online payments.
- **Studio** — $29/month, up to 5 users, everything in Solo plus shared templates and team reports.

Tallyline currently has no free plan, no annual billing option, and no expense tracking, client portal, retainer tracking or project budgets. The team wants to know how five direct competitors price and package similar products before it changes anything.

## Headline findings (sample)

- For a **5-person team on monthly billing**, Tallyline Studio at $29/month is the cheapest option in the set; the five competitors range from $39/month (InvoiceOtter Studio, flat up to 5 users) to $175/month (BillPilot Pro at $35/user × 5). Per-seat pricing (Hourglass HQ Team $115/month; BillPilot Pro $175/month) is 3–6× the flat-priced competitors at this team size.
- **Break-even-style gaps in the middle of the market:** retainer tracking and project budgets appear only at TimeNest Growth ($59/month, up to 10 users) and BillPilot Pro ($35/user/month with a 3-seat minimum, $105/month minimum). No competitor offers retainer tracking on a sub-$24 solo plan.
- **Free plans** exist at Hourglass HQ and LedgerLite (both limited to 5 invoices/month and a handful of clients); InvoiceOtter, TimeNest and BillPilot offer 14-day trials with no free plan. LedgerLite offers the longest trial (30 days).
- **Annual billing** is discounted by 16.7%–20% at four of the five competitors; InvoiceOtter is the only one with no annual option.
- **Recommended next step (for discussion):** raise Studio from $29 to $35–$39/month with retainer tracking, project budgets, expenses and a client portal added, keep flat team pricing, and introduce an annual plan at two months free. See `04-gaps-and-opportunities.md` for the evidence and the conditions that would change this recommendation.

## How to reuse this sample as a portfolio piece

Share it as a complete example of the Standard tier, keeping the fictional-sample label visible on every file. In a real engagement the structure stays the same: the shortlist and source list, pricing table with checked dates, feature and positioning comparison, gaps and opportunities summary, and source citations and caveats are filled from the client's five real competitors and dated snapshots. The sample's numbers are not benchmarks for any real market.
