# 02 — Pricing and packaging table with checked dates

> **SAMPLE DELIVERABLE — FICTIONAL DATA.** All companies, plans, prices, limits and URLs below are invented for demonstration. Checked date for every row: **2026-12-31** (sample snapshot). Currency: USD. Prices exclude taxes.

## A. Published plans by competitor

| Competitor | Plan | Price (as displayed) | Billing basis | Users / clients / invoice limits | Free plan or trial | Annual billing | Checked date | Source URL |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hourglass HQ | Free | $0 | Monthly | 1 user · 3 active clients · 5 invoices/month | Free plan | — | 2026-12-31 | https://example.com/hourglass-hq/pricing |
| Hourglass HQ | Pro | $11/user/month monthly · $9/user/month annual | Per user | 1 user included · unlimited clients · unlimited invoices | 14-day trial on paid plans | Yes — $9 vs $11 (18.2% lower) | 2026-12-31 | https://example.com/hourglass-hq/pricing |
| Hourglass HQ | Team | $23/user/month monthly · $19/user/month annual | Per user | Unlimited clients and invoices · shared templates · team reports | 14-day trial on paid plans | Yes — $19 vs $23 (17.4% lower) | 2026-12-31 | https://example.com/hourglass-hq/pricing |
| InvoiceOtter | Starter | $15/month | Flat per workspace | 1 user · 10 active clients · unlimited invoices | 14-day trial · no free plan | No annual option shown | 2026-12-31 | https://example.com/invoiceotter/pricing |
| InvoiceOtter | Studio | $39/month | Flat per workspace | Up to 5 users · unlimited clients · recurring invoices · client portal · expenses | 14-day trial · no free plan | No annual option shown | 2026-12-31 | https://example.com/invoiceotter/pricing |
| InvoiceOtter | Agency | $79/month | Flat per workspace | Up to 15 users · roles and permissions · priority support | 14-day trial · no free plan | No annual option shown | 2026-12-31 | https://example.com/invoiceotter/pricing |
| LedgerLite | Lite | $0 | Monthly | 1 user · 2 active clients · 5 invoices/month | Free plan | — | 2026-12-31 | https://example.com/ledgerlite/pricing |
| LedgerLite | Solo | $6/month · $4.80/month annual | Flat per workspace | 1 user · unlimited clients and invoices · expenses · bank CSV import | 30-day trial on paid plans | Yes — 20% off | 2026-12-31 | https://example.com/ledgerlite/pricing |
| LedgerLite | Practice | $18/month · $14.40/month annual | Flat per workspace | Up to 3 users · recurring invoices · shared expense categories · quarterly tax summary | 30-day trial on paid plans | Yes — 20% off | 2026-12-31 | https://example.com/ledgerlite/pricing |
| LedgerLite | Firm | $42/month · $33.60/month annual | Flat per workspace | Up to 10 users · consolidated reports · priority email support | 30-day trial on paid plans | Yes — 20% off | 2026-12-31 | https://example.com/ledgerlite/pricing |
| TimeNest | Starter | $24/month · $20.00/month annual | Flat per workspace | Up to 3 users · 10 active projects · time tracking · invoices | 14-day trial · no free plan | Yes — 2 months free (16.7% lower) | 2026-12-31 | https://example.com/timenest/pricing |
| TimeNest | Growth | $59/month · $49.17/month annual | Flat per workspace | Up to 10 users · unlimited projects · retainer tracking · project budgets · client portal · expenses | 14-day trial · no free plan | Yes — 2 months free (16.7% lower) | 2026-12-31 | https://example.com/timenest/pricing |
| TimeNest | Scale | $119/month · $99.17/month annual | Flat per workspace | Up to 25 users · custom reports · API access · priority support | 14-day trial · no free plan | Yes — 2 months free (16.7% lower) | 2026-12-31 | https://example.com/timenest/pricing |
| BillPilot | Basic | $19/user/month monthly · $15.83/user/month annual | Per user | 1-user minimum · time tracking · invoices · expenses | 14-day trial · no free plan | Yes — 2 months free (16.7% lower) | 2026-12-31 | https://example.com/billpilot/pricing |
| BillPilot | Pro | $35/user/month monthly · $29.17/user/month annual | Per user | 3-seat minimum · approvals · client portal · budgets · integrations · API | 14-day trial · no free plan | Yes — 2 months free (16.7% lower) | 2026-12-31 | https://example.com/billpilot/pricing |
| BillPilot | Enterprise | Custom — quote required | Annual contract | SSO · audit log · dedicated account manager · SLA | Sales process | Annual contract only | 2026-12-31 | https://example.com/billpilot/pricing |

**Pricing-page notes recorded on 2026-12-31 (sample):**

- Hourglass HQ displays annual prices by default with a monthly toggle; both bases are recorded above.
- InvoiceOtter shows only monthly prices and no annual toggle; no annual discount is advertised.
- LedgerLite shows monthly prices with an annual toggle that applies 20% off.
- TimeNest and BillPilot advertise "2 months free" on annual billing; the monthly equivalent is monthly price × 10 ÷ 12.
- BillPilot Pro requires a 3-seat minimum; its Enterprise tier has no public price.

## B. Normalized monthly cost — Solo scenario (1 user, 1 client, 10 invoices/month, monthly billing)

| Competitor | Plan chosen | Monthly cost | Annual-billing equivalent | Why this plan | Checked date |
| --- | --- | --- | --- | --- | --- |
| Hourglass HQ | Pro | $11.00 | $9.00 | Free plan caps invoices at 5/month; Pro is the cheapest paid plan | 2026-12-31 |
| InvoiceOtter | Starter | $15.00 | $15.00 (no annual option) | Cheapest plan covers 1 user and 10 clients | 2026-12-31 |
| LedgerLite | Solo | $6.00 | $4.80 | Free plan caps invoices at 5/month; Solo is the cheapest paid plan | 2026-12-31 |
| TimeNest | Starter | $24.00 | $20.00 | Entry plan covers up to 3 users and 10 projects | 2026-12-31 |
| BillPilot | Basic | $19.00 | $15.83 | Cheapest plan, 1-user minimum | 2026-12-31 |
| **Tallyline (client benchmark)** | **Solo** | **$12.00** | **Not offered** | Current Tallyline pricing | 2026-12-31 |

**Arithmetic:** annual-billing equivalents are taken directly from the competitor's annual price where displayed (Hourglass HQ $9.00; LedgerLite $6.00 × 0.80 = $4.80; TimeNest $24.00 × 10 ÷ 12 = $20.00; BillPilot $19.00 × 10 ÷ 12 = $15.833 → $15.83). Tallyline's $12.00 sits between LedgerLite ($6.00) and Hourglass HQ ($11.00) / InvoiceOtter ($15.00).

## C. Normalized monthly cost — Team scenario (5 users, 25 clients, unlimited invoices, monthly billing)

| Competitor | Plan chosen | Monthly cost (5 users) | Annual-billing equivalent (5 users) | Calculation | Checked date |
| --- | --- | --- | --- | --- | --- |
| Hourglass HQ | Team | $115.00 | $95.00 | $23/user × 5 seats; annual $19/user × 5 seats | 2026-12-31 |
| InvoiceOtter | Studio | $39.00 | $39.00 (no annual option) | Flat $39 covers up to 5 users | 2026-12-31 |
| LedgerLite | Firm | $42.00 | $33.60 | Flat $42 covers up to 10 users; annual $42 × 0.80 = $33.60 | 2026-12-31 |
| TimeNest | Growth | $59.00 | $49.17 | Flat $59 covers up to 10 users; annual $59 × 10 ÷ 12 = $49.1667 → $49.17 | 2026-12-31 |
| BillPilot | Pro | $175.00 | $145.83 | 3-seat minimum; 5 seats × $35/user; annual 5 × ($35 × 10 ÷ 12 = $29.1667) = $145.8333 → $145.83 | 2026-12-31 |
| **Tallyline (client benchmark)** | **Studio** | **$29.00** | **Not offered** | Flat $29 covers up to 5 users | 2026-12-31 |

**Range for a 5-person team (monthly billing):** $39.00 (InvoiceOtter Studio) to $175.00 (BillPilot Pro). Excluding Tallyline, the median of the five competitors is $59.00/month (TimeNest Growth). On annual billing the range is $33.60 (LedgerLite Firm) to $145.83 (BillPilot Pro), with InvoiceOtter fixed at $39.00 because it offers no annual plan.

## D. Packaging patterns observed (sample)

1. **Per-seat pricing:** Hourglass HQ (Pro/Team) and BillPilot (Basic/Pro) charge per user; BillPilot adds a 3-seat minimum on Pro.
2. **Flat workspace pricing:** InvoiceOtter, LedgerLite and TimeNest charge a flat monthly fee by team-size band, which makes them dramatically cheaper for 5-person teams than per-seat products.
3. **Free plans as a funnel:** Hourglass HQ and LedgerLite both cap the free tier at 5 invoices per month, with client caps of 3 and 2 respectively.
4. **Trials:** 14 days at Hourglass HQ, InvoiceOtter, TimeNest and BillPilot; 30 days at LedgerLite.
5. **Annual billing:** four of five competitors discount annual billing by 16.7%–20%; InvoiceOtter has no annual option.
6. **Custom/enterprise tier:** only BillPilot publishes an Enterprise tier without a price.
