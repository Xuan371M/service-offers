# 05 — Source citations and caveats

> **SAMPLE DELIVERABLE — FICTIONAL DATA.** Every URL, company, price, feature and checked date below is fictional sample data using `example.com` addresses. In a real engagement, each URL is a live public page and a dated snapshot is saved in the private project folder.

**Sample snapshot / checked date:** 2026-12-31 · **Currency:** USD · **Geography shown:** United States pricing pages

## A. Source citations

| # | Competitor | Source type | URL | Checked date | What was taken from it |
| --- | --- | --- | --- | --- | --- |
| 1 | Hourglass HQ | Pricing page | https://example.com/hourglass-hq/pricing | 2026-12-31 | Free, Pro and Team prices; annual toggle; usage limits; trial length |
| 2 | Hourglass HQ | Feature pages | https://example.com/hourglass-hq/features · https://example.com/hourglass-hq/features/time-tracking | 2026-12-31 | Time tracking, invoices, payments, reporting, mobile app, integrations |
| 3 | InvoiceOtter | Pricing page | https://example.com/invoiceotter/pricing | 2026-12-31 | Starter, Studio and Agency prices; user and client limits; trial; no annual option |
| 4 | InvoiceOtter | Feature pages | https://example.com/invoiceotter/features · https://example.com/invoiceotter/features/recurring-invoices | 2026-12-31 | Invoices, estimates, recurring invoices, client portal, expenses, payments, reporting |
| 5 | LedgerLite | Pricing page | https://example.com/ledgerlite/pricing | 2026-12-31 | Lite, Solo, Practice and Firm prices; 20% annual discount; limits; 30-day trial |
| 6 | LedgerLite | Feature pages | https://example.com/ledgerlite/features · https://example.com/ledgerlite/features/expenses | 2026-12-31 | Bookkeeping, expenses, bank CSV import, invoices, tax summary, reporting |
| 7 | TimeNest | Pricing page | https://example.com/timenest/pricing | 2026-12-31 | Starter, Growth and Scale prices; user and project limits; 2-months-free annual billing; trial |
| 8 | TimeNest | Feature pages | https://example.com/timenest/features · https://example.com/timenest/features/retainers | 2026-12-31 | Time tracking, retainer tracking, project budgets, utilization, client portal, API |
| 9 | BillPilot | Pricing page | https://example.com/billpilot/pricing | 2026-12-31 | Basic and Pro per-user prices; 3-seat minimum on Pro; Enterprise custom; 2-months-free annual billing; trial |
| 10 | BillPilot | Feature pages | https://example.com/billpilot/features · https://example.com/billpilot/features/approvals | 2026-12-31 | Time tracking, invoices, expenses, approvals, client portal, budgets, API, SSO on Enterprise |
| 11 | Tallyline (fictional client) | Client-provided context | No public URL (fictional client context) | 2026-12-31 | Current Solo $12/month and Studio $29/month plans; current feature set; no annual plan |

## B. Assumptions used in normalization

1. **Monthly billing is the default** for both reference scenarios. Annual-billing equivalents are shown separately and calculated from the competitor's displayed annual price or discount:
   - Hourglass HQ: annual price displayed directly ($9/user/month Pro; $19/user/month Team).
   - LedgerLite: 20% off monthly price (Solo $6.00 → $4.80; Practice $18.00 → $14.40; Firm $42.00 → $33.60).
   - TimeNest: "2 months free" = monthly × 10 ÷ 12 (Starter $24.00 → $20.00; Growth $59.00 → $49.17; Scale $119.00 → $99.17).
   - BillPilot: "2 months free" = monthly × 10 ÷ 12 (Basic $19.00 → $15.83; Pro $35.00 → $29.17).
   - InvoiceOtter: no annual option shown, so the monthly price is used for both bases.
2. **Solo scenario:** 1 user, 1 active client, up to 10 invoices/month. Free plans are excluded because both cap invoices at 5/month; the lowest-priced paid plan that covers the scenario is used.
3. **Team scenario:** 5 users, 25 active clients, unlimited invoices. The lowest-priced paid plan covering 5 users is used; per-seat plans are multiplied by 5 seats; BillPilot's 3-seat minimum is noted but does not bind at 5 seats.
4. **Rounding:** normalized costs are rounded to the nearest cent at the final step; unrounded values are used in intermediate arithmetic (for example $59 × 10 ÷ 12 = $49.1666… → $49.17).
5. **No taxes, VAT, promotions or regional pricing** are included; prices are recorded as displayed on the US pricing pages on the checked date.
6. **Plan limits** (users, clients, invoices, projects) are recorded as displayed on the pricing page; where a limit is not stated on the public page, the table says "not published" rather than assuming a number.

## C. Unknowns and items to confirm

| Item | Status on 2026-12-31 (sample) | What to confirm in a real engagement |
| --- | --- | --- |
| BillPilot Enterprise price | Custom — quote required | Whether a public floor price or minimum seat count exists; do not guess |
| BillPilot Basic minimum seats | 1-user minimum shown | Whether additional seat rules apply at checkout |
| InvoiceOtter annual billing | No annual option shown | Whether an annual plan is offered only to existing customers or via sales |
| Hidden fees / implementation fees | None shown on any public pricing page | Whether onboarding, migration or payment-processing fees appear at checkout or in a quote |
| Regional pricing | Not checked (US pages only) | Whether the client's buyers see different prices by country or currency |
| Feature limits behind plans | Recorded from public pages | Whether "unlimited" has fair-use caps in the terms of service |
| Discounts and promotions | None shown on the checked date | Whether seasonal or annual promotions were active on other pages or emails |

## D. Caveats and limitations

- **Point-in-time snapshot.** Every price and feature in this brief was checked on 2026-12-31 (sample date). Competitors change prices, plans and features often; re-check before making a pricing decision or publishing new prices.
- **Public pages only.** The brief uses public pricing and feature pages. It does not use competitor confidential information, sales calls, mystery shopping, paid databases or data behind logins, and it does not scrape sites in breach of their terms.
- **Fictional sample.** This sample describes invented companies, prices and features for demonstration. It is not a benchmark for any real market and must not be cited as real competitor data.
- **Not financial, legal, tax or accounting advice.** Price changes, annual prepayment and plan restructuring can have legal, tax and accounting consequences. Review decisions with a qualified professional.
- **No outcome guarantee.** The opportunities in `04-gaps-and-opportunities.md` are hypotheses based on public positioning and pricing. They do not guarantee revenue, conversion lift or competitive advantage; customer research and a margin model are needed before acting.
- **Source snapshots.** In a real engagement, a dated text/PDF snapshot of each source page is saved in the private project folder so any price in the brief can be traced back to what the page showed on the checked date.
