# Sources and raw excerpts — Market Sizing One-Pager sample

**Sample deliverable for a fictional client (Lime &amp; Ledger Bookkeeping).** Every third-party figure below was retrieved from the public source URL on **2026-12-31** (America/Los_Angeles). The raw rows are reproduced verbatim (from CSV/XLSX/pipe-delimited Census files) so every number in `market-sizing-sample.html` and `model.csv` can be traced back to its source.

## 1. U.S. Census Bureau — SUSB 2022, U.S. & states detailed sizes

- **Dataset:** Statistics of U.S. Businesses (SUSB) 2022, "The Number of Firms and Establishments, Employment, Annual Payroll, and Receipts by State, Industry, and Enterprise Employment Size: 2022"
- **Release date:** 2025-04-10 (stated in the file header)
- **URL:** https://www2.census.gov/programs-surveys/susb/tables/2022/us_state_naics_detailedsizes_2022.xlsx
- **Checked:** 2026-12-31
- **Rows used (United States, NAICS 722511 Full-Service Restaurants):**

| Enterprise Size | Firms | Establishments | Employment | Annual Payroll ($1,000) | Receipts ($1,000) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01: Total | 224,680 | 257,282 | 5,208,895 | 140,091,983 | 381,804,883 |
| 02: <5 employees | 66,773 | 66,820 | 108,415 | 6,044,468 | 26,240,763 |
| 03: 5-9 employees | 42,717 | 42,785 | 289,490 | 7,081,870 | 28,116,924 |
| 04: 10-14 employees | 29,169 | 29,279 | 344,009 | 8,567,773 | 27,683,115 |
| 05: 15-19 employees | 20,593 | 20,760 | 345,249 | 8,772,609 | 25,082,565 |
| 06: <20 employees | 159,252 | 159,644 | 1,087,163 | 30,466,720 | 107,123,367 |

The `<20 employees` row is used as the independent-restaurant segment (159,252 firms; $107,123,367 thousand receipts; 159,644 establishments).

## 2. U.S. Census Bureau — SUSB 2022, U.S. 6-digit NAICS by enterprise receipts size

- **Dataset:** SUSB 2022, "The Number of Firms and Establishments, Employment, Annual Payroll, and Receipts by Industry and Enterprise Receipts Size: 2022"
- **Release date:** 2025-04-10 (stated in the file header)
- **URL:** https://www2.census.gov/programs-surveys/susb/tables/2022/us_6digitnaics_rcptsize_2022.xlsx
- **Checked:** 2026-12-31
- **Rows used:**

| NAICS | Description | Enterprise Size ($1,000) | Firms | Establishments | Employment | Annual Payroll ($1,000) | Receipts ($1,000) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 722511 | Full-Service Restaurants | 01: Total | 224,680 | 257,282 | 5,208,895 | 140,091,983 | 381,804,883 |
| 541219 | Other Accounting Services | 01: Total | 45,390 | 46,452 | 247,793 | 13,673,541 | 28,969,536 |

NAICS 541219 is used only as a delivery-cost benchmark: $28,969,536,000 ÷ 46,452 establishments = $623,645 average receipts per establishment.

## 3. U.S. Census Bureau — 2022 Economic Census, EC2200BASIC

- **Dataset:** 2022 Economic Census, Basic Statistics (EC2200BASIC), United States, NAICS 722511 Full-Service Restaurants, all establishments
- **URL:** https://www2.census.gov/programs-surveys/economic-census/data/2022/sector00/EC2200BASIC.zip (file `EC2200BASIC.dat`)
- **Checked:** 2026-12-31
- **Raw row (pipe-delimited; fields include GEO_LABEL, NAICS2022, NAICS2022_LABEL, TYPOP, TAXSTAT, YEAR, FIRM, ESTAB, RCPTOT ($1,000), PAYANN ($1,000), PAYQTR1 ($1,000), EMP):**

```text
01|00|000|00000||000|00000|00000||00|0100000US|United States||722511|Full-service restaurants||00|All establishments|00|All establishments|2022|224403||254201||372803601||128316838||29174591||5146760||0|1|0|0|0|0
```

Used as a cross-check: total receipts $372,803,601 thousand vs SUSB 2022 $381,804,883 thousand (difference 2.41%).

## 4. U.S. Bureau of Labor Statistics — QCEW 2023 annual averages, NAICS 722511

- **Dataset:** Quarterly Census of Employment and Wages (QCEW), 2023 annual averages, private ownership, U.S. total (area_fips `US000`), industry 722511
- **URL:** https://data.bls.gov/cew/data/api/2023/a/industry/722511.csv
- **Checked:** 2026-12-31
- **Raw row fields used:** `area_fips=US000`, `own_code=5`, `industry_code=722511`, `agglvl_code=18`, `year=2023`, `qtr=A`, `annual_avg_estabs=262155`, `annual_avg_emplvl=5331268`, `total_annual_wages=158462581696`, `avg_annual_pay=29723`

Used as a 2023 trend context point: 262,155 private establishments and 5,331,268 employees in NAICS 722511 (2022 SUSB: 257,282 establishments, 5,208,895 employees).

## Derived calculations (all reproduced in `model.csv` and verified by `verify_sample.mjs`)

- Share of segment receipts: 107,123,367 ÷ 381,804,883 = 28.06%
- Average revenue per establishment (<20 employees): 107,123,367,000 ÷ 159,644 = $671,014
- Top-down: $107.123B × 0.12% = $128.5M; × 0.18% = $192.8M; × 0.24% = $257.1M
- Base spend-rate assumption check: (25% × $4,800) ÷ $671,014 = 0.179% ≈ 0.18%
- Bottom-up base: 159,252 × 25% × $4,800 = $191.1M
- Bottom-up low: 159,252 × 15% × $3,000 = $71.7M
- Bottom-up high: 159,252 × 35% × $7,200 = $401.3M
- Sensitivity cells: 159,252 × penetration (15% / 25% / 35%) × fee ($3,000 / $4,800 / $7,200)

## Notes on the assumptions

The **25% outsourcing penetration** and the **$4,800 average annual fee** ($400/month; range $250–$600/month) are **illustrative assumptions**, not survey-measured facts. They are labelled as assumptions in the one-pager and stressed in the sensitivity table. The one-pager explicitly recommends validating them with 10–15 owner interviews before pricing decisions.
