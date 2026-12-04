# Synthetic NRR review

A one-page revenue review of 180 synthetic B2B SaaS accounts, covering signups from 2025-Q1 through 2026-Q1.

The question: where does net revenue retention leak when the headline number looks healthy? The page splits retention by integration depth, plan tier and signup cohort, then names the segment driving the leak. A rules-based "read" summarises the current view. No model is called.

The page is static. It has no backend, no authentication, no external API and no chart library. Every figure is computed in the browser from `src/data/accounts.json`.

## Synthetic data

> Synthetic data. Built to show how I run the analysis, not to represent any real company.

Company names, seat counts, revenue and churn events come from a fixed seed. They do not describe any real business.

## Repository layout

| Path | What it holds |
| --- | --- |
| `index.html` | Page shell and pre-render title fallback |
| `src/main.tsx` | React entry point |
| `src/App.tsx` | Page composition, filters and computed title |
| `src/components/` | KPI strip, filters, tier chart, band chart, cohort chart, read, table, footer |
| `src/lib/` | Types, metrics, read logic and formatting |
| `src/data/accounts.json` | The generated accounts used by the page |
| `scripts/generate-data.ts` | Seeded generator for `accounts.json` |
| `tests/` | Node test suite for the data invariants |
| `sites.manifest.json`, `worker/` | Static deploy manifest and asset worker |

## Data model

`src/data/accounts.json` is an array of 180 account objects. Every field is generated.

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Stable account id, `ACC-001` through `ACC-180` |
| `company` | string | Generated company name |
| `industry` | string | Facilities, Construction, Logistics, Manufacturing or Energy |
| `tier` | string | Starter, Growth or Enterprise |
| `seats` | integer | Licensed seats |
| `mrr` | number | Starting monthly recurring revenue in USD |
| `cohort` | string | Signup quarter, 2025-Q1 through 2026-Q1 |
| `start_date` | string | ISO start date |
| `integrations` | integer | Number of connected integrations |
| `tickets_90d` | integer | Support tickets in the last 90 days |
| `days_to_first_value` | integer | Days from start to the first value milestone |
| `churned` | boolean | Whether the account left during the review period |
| `churn_date` | string or null | ISO churn date, null while active |
| `expansion_mrr` | number | Monthly expansion in USD, 0 for churned accounts |

Derived figures:

- Net revenue retention: `(starting MRR + expansion - churned MRR) / starting MRR` over each account's own 12 month window.
- Gross logo churn: churned accounts divided by accounts in view.
- ARPA: current MRR divided by active accounts.
- Cohort churn: accounts that churned inside the fixed 90 day window from their start, divided by accounts with at least 90 days of observation.

## Regenerate the data

```
npm run generate
```

This runs `tsx scripts/generate-data.ts`, which rewrites `src/data/accounts.json` from seed `20260303`. The output is deterministic: the same seed produces the same file. Do not edit the JSON by hand.

## Run it locally

```
npm install
npm run dev
```

Open http://127.0.0.1:5173. For a production build, run `npm run build`.

## Run the tests

```
npm test
```

The suite uses Node's built-in test runner, makes no network calls and reads the generated JSON plus the metrics source. It checks:

- the cohort window is 90 days and one constant feeds both the calculation and the caption
- 180 accounts and 180 unique ids
- the 24/60/96 tier split
- 29 churned accounts
- the revenue mix bands: Enterprise 50 to 60 percent, Growth 30 to 40 percent, Starter 3 to 10 percent
- all-account and tier NRR bands, with Growth lowest
- average price per seat ordering: Enterprise above Growth above Starter
- positive seat and MRR values
- the 0-2 integration band near 23 percent churn across about 111 accounts

## Decisions and tradeoffs

**The data is seeded and synthetic.** A fixed seed keeps every load and every run identical, so the dashboard is a stable demonstration of method, not a live report. It also means the numbers cannot be used as a market benchmark.

**The cohort window is fixed at 90 days.** One exported constant, `COHORT_WINDOW_DAYS`, drives the calculation, the caption and the exclusion note, so the text and the bars cannot drift apart. Every cohort is measured over the same window, and accounts with less observation are excluded rather than compared unfairly. In the current seeded data no account churns before day 92, so the 90 day bars read 0.0 percent. That is a property of the churn dates, not of the window. Moving churn earlier is a deliberate change to the generated data.

**Enterprise revenue share is capped at 50 to 60 percent.** Without a cap, Enterprise would carry most of starting MRR and the blended view would mostly report Enterprise behaviour, which makes tier and ARPA comparisons less useful. The fix widened the seat bands and kept per-seat ordering (Enterprise above Growth above Starter) instead of raising per-seat prices to chase a ratio.

**The tier split and churn counts are fixed on purpose.** 24 Enterprise, 60 Growth and 96 Starter accounts, and 29 churned accounts, keep the segment comparisons readable at this sample size. The churn rules put most churn in Growth accounts with two or fewer integrations and four or more tickets, which is the story the page is built to show.
