# Sample deliverable — Cash Flow Forecast Spreadsheet Build

A real, worked sample of what a client receives from the Cash Flow Forecast Spreadsheet Build service. **All data in this folder is fictional sample data**: the studio "Harbor & Pine Studio (sample)", its categories, monthly amounts, opening cash balance, buffer and scenario factors are invented for demonstration and are not real business records or a real forecast.

## Files

| File | What it is |
| --- | --- |
| `cash-flow-forecast-sample.xlsx` | Five-sheet Excel workbook: Instructions, Inputs, Monthly Forecast, Scenario Comparison, Dashboard |
| `sample-dashboard.pdf` | One-page Letter (612 × 792 pt) PDF proof of the Dashboard sheet |
| `dashboard-preview.png` | Rendered preview of the PDF (1210 × 935 at 110 DPI) used for visual inspection |
| `build_cash_flow_forecast.mjs` | Deterministic build script (Node + exceljs + LibreOffice + pdftoppm) that regenerates the workbook, PDF proof and preview |
| `verify_sample.mjs` | Verifier that recalculates the workbook in LibreOffice, tests scenario toggles and checks every deliverable requirement |
| `README.md` | This file: sample overview, sheet map, worked numbers, assumptions, build/verify commands |

## What the workbook demonstrates

1. **Instructions sheet** — what the workbook does, a five-sheet map, step-by-step usage, every formula defined in plain language, a worked January–February 2027 example with the sample numbers, assumptions and limitations, and a plain-language "not professional advice" note.
2. **Inputs & Scenarios sheet** — client name, forecast start month, opening cash balance ($42,000.00), minimum cash buffer ($15,000.00), an Active scenario dropdown (Best / Base / Worst), scenario factors (Best 115% / 95%; Base 100% / 100%; Worst 80% / 110%), active factor lookups and 12 months of base amounts for 4 inflow categories and 6 outflow categories, with annual totals and net base cash flow.
3. **Monthly Forecast sheet** — the active scenario month by month: scenario-adjusted inflows and outflows by category, total inflows, total outflows, net cash flow, opening cash balance (month 1 from Inputs; later months = prior closing), closing cash balance, cumulative net cash flow, minimum cash buffer, buffer headroom and a month-by-month buffer status flag.
4. **Scenario Comparison sheet** — three complete 12-month blocks (Best, Base, Worst) applying each scenario's factors to the same base amounts, each with annual totals, ending cash balance, lowest closing balance and runway.
5. **Dashboard sheet** — active-scenario KPI cards (opening cash, annual inflows, annual outflows, net cash flow, ending cash, lowest closing balance and its month, months below buffer, average monthly net cash flow, monthly burn rate, runway, closing cash vs buffer), a three-scenario comparison table and a month-by-month closing cash balance table by scenario.

## Sample base amounts (fictional)

| Inflow category | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec | Annual |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Client retainers | 14,000 | 14,000 | 14,000 | 14,000 | 15,000 | 15,000 | 15,000 | 15,000 | 16,000 | 16,000 | 16,000 | 16,000 | 180,000 |
| Project fees | 6,000 | 8,000 | 11,000 | 9,000 | 12,000 | 8,000 | 4,000 | 5,000 | 10,000 | 13,000 | 9,000 | 6,000 | 101,000 |
| Product sales | 800 | 700 | 900 | 1,000 | 1,100 | 900 | 600 | 700 | 1,200 | 1,400 | 1,800 | 2,200 | 13,300 |
| Other income | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 500 | 6,000 |
| **Total base inflows** | **21,300** | **23,200** | **26,400** | **24,500** | **28,600** | **24,400** | **20,100** | **21,200** | **27,700** | **30,900** | **27,300** | **24,700** | **300,300** |

| Outflow category | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec | Annual |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Contractors | 10,500 | 11,000 | 12,500 | 11,500 | 13,000 | 11,000 | 8,500 | 9,000 | 12,000 | 13,500 | 11,500 | 10,000 | 134,500 |
| Software & subscriptions | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 1,600 | 19,200 |
| Marketing | 2,600 | 2,600 | 3,200 | 3,200 | 3,800 | 3,200 | 2,000 | 2,000 | 3,200 | 3,800 | 3,200 | 2,600 | 35,400 |
| Rent & utilities | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 3,600 | 43,200 |
| Professional fees | 2,000 | 700 | 700 | 2,000 | 700 | 700 | 2,000 | 700 | 700 | 2,000 | 700 | 700 | 13,600 |
| Other operating | 1,400 | 1,500 | 1,600 | 1,500 | 1,700 | 1,600 | 1,400 | 1,400 | 1,600 | 1,800 | 1,700 | 1,600 | 18,800 |
| **Total base outflows** | **21,700** | **21,000** | **23,200** | **23,400** | **24,400** | **21,700** | **19,100** | **18,300** | **22,700** | **26,300** | **22,300** | **20,100** | **264,200** |

## Three scenarios — hand-computed expected results

Opening cash balance $42,000.00; minimum cash buffer $15,000.00. Factors: Best revenue 115%, expenses 95%; Base 100% / 100%; Worst revenue 80%, expenses 110%.

| Metric | Best | Base | Worst |
| --- | ---: | ---: | ---: |
| Annual inflows | $345,345.00 | $300,300.00 | $240,240.00 |
| Annual outflows | $250,990.00 | $264,200.00 | $290,620.00 |
| Net cash flow (12 months) | $94,355.00 | $36,100.00 | -$50,380.00 |
| Ending cash balance | $136,355.00 | $78,100.00 | -$8,380.00 |
| Lowest closing balance | $45,880.00 (Jan 2027) | $41,600.00 (Jan 2027) | -$8,380.00 (Dec 2027) |
| Months below $15,000 buffer | 0 | 0 | 7 |
| Average monthly net cash flow | $7,862.92 | $3,008.33 | -$4,198.33 |
| Monthly burn rate | $0.00 | $0.00 | $4,198.33 |
| Runway (months) | Cash-flow positive | Cash-flow positive | 10.0 months |

Worked example — Base scenario, January 2027: inflows $21,300.00 − outflows $21,700.00 = net −$400.00; opening $42,000.00 + net −$400.00 = closing $41,600.00; buffer headroom $41,600.00 − $15,000.00 = $26,600.00 (OK). February 2027: inflows $23,200.00 − outflows $21,000.00 = net $2,200.00; opening $41,600.00 → closing $43,800.00.

Worst-scenario runway: net −$50,380.00 ÷ 12 = −$4,198.333 average monthly net, so burn = $4,198.333; runway = $42,000.00 ÷ $4,198.333 = 10.004 months (displayed as 10.0 mo).

## Assumptions and limitations

- All amounts are fictional sample data in US dollars, on a monthly cash basis; timing within a month is not modelled.
- Scenario factors apply uniformly to every inflow and outflow category in every month.
- The forecast excludes income taxes, sales taxes, VAT, loan amortisation, financing, owner draws, depreciation and any balance-sheet items not entered as cash inflows or outflows.
- The minimum cash buffer and opening cash balance are planning inputs supplied by the client; the workbook does not verify bank balances.
- Runway is a simple planning estimate: opening cash balance ÷ average monthly burn when the 12-month net cash flow is negative; otherwise shown as "Cash-flow positive".
- This workbook and its sample data are not accounting, tax, legal or financial advice. Confirm assumptions and figures with a qualified professional before making decisions.

## Build and verification

```bash
# from sample-deliverable/
npm install exceljs        # or set EXCELJS_PATH=/path/to/node_modules
node build_cash_flow_forecast.mjs
node verify_sample.mjs
```

The verifier confirms:

- 5 sheets exist; 704 formula cells; no TODO/TBD/FIXME/lorem markers; no unreplaced `{{...}}` tokens; sample/fictional labels and not-advice disclaimer present; scenario dropdown validation on Inputs!B9.
- LibreOffice recalculation produces zero error values, no unexpected blanks, and every cached formula result matches the recalculated value.
- Stale-cache test: corrupted cached results on Monthly Forecast, Scenario Comparison and Dashboard are restored to the correct values by recalculation.
- Base/Best/Worst hand-computed values match on Monthly Forecast, Scenario Comparison and Dashboard, including all 12 monthly closing balances.
- Scenario toggle test: switching Inputs!B9 to Worst updates Monthly Forecast and Dashboard to $240,240.00 inflows, $290,620.00 outflows, −$50,380.00 net, −$8,380.00 ending cash, 7 months below buffer, $4,198.33 burn and 10.004 months runway; switching to Best gives $345,345.00 inflows, $250,990.00 outflows, $94,355.00 net, $136,355.00 ending cash and "Cash-flow positive" runway.
- Dashboard PDF is exactly 1 page and contains the title, KPIs, scenario table values and note; preview PNG is non-blank and was visually inspected.
