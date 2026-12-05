# Synthetic NRR review

A one-page revenue review of 180 synthetic B2B SaaS accounts, covering signups from 2025-Q1 through 2026-Q1.

Live page: [jondiep-portfolio.vercel.app/work/nrr](https://jondiep-portfolio.vercel.app/work/nrr/), case 05 of the portfolio. Source: [github.com/jondiep/synthetic-nrr-review](https://github.com/jondiep/synthetic-nrr-review).

The question: where does net revenue retention leak when the headline number looks healthy? The page splits retention by integration depth, plan tier and signup cohort, then names the segment driving the leak. A rules-based "read" summarises the current view. No model is called.

The page is static. It has no backend, no authentication, no external API and no chart library. Every figure is computed in the browser from `src/data/accounts.json`. Filter state lives in the URL, and the CSV export is built and downloaded in the browser.

## Synthetic data

> Synthetic data. Built to show how I run the analysis, not to represent any real company.

Company names, seat counts, revenue and churn events come from a fixed seed. They do not describe any real business.

## Repository layout

| Path | What it holds |
| --- | --- |
| `index.html` | Page shell and pre-render title fallback |
| `src/main.tsx` | React entry point |
| `src/App.tsx` | Page composition, filter state and computed title |
| `src/components/` | KPI strip, filters, tier chart, band chart, cohort chart, read, recommendation, table, footer |
| `src/lib/` | Types, metrics, URL state, CSV export, read logic and formatting |
| `src/data/accounts.json` | The generated accounts used by the page |
| `scripts/generate-data.ts` | Seeded generator for `accounts.json` |
| `scripts/seed-sweep.ts` | Seed robustness check; writes only to the OS temp directory |
| `tests/` | Node test suite for the data invariants, the read logic, URL state, the CSV export and the table footnote |
| `.github/workflows/ci.yml` | Tests and build on every push |
| `sites.manifest.json`, `worker/` | Static deploy manifest and asset worker from the earlier host; the live copy is a static `dist/` build inside the portfolio |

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

- Net revenue retention: `(starting MRR + expansion - churned MRR) / starting MRR` over each account's own window, capped at 12 months.
- Gross logo churn: churned accounts divided by accounts in view.
- ARPA: current MRR divided by active accounts.
- Cohort churn: accounts that churned inside the fixed 12 month window from their start, divided by accounts with at least 365 days of observation. Cohorts without a full window render as n/a.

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

Open http://127.0.0.1:5173/work/nrr/ (the Vite `base` is `/work/nrr/`). For a production build, run `npm run build`.

## Filters, links and export

The four filters (tier, industry, cohort and integration band) write to the query string, one parameter each, omitted when set to all. `/?tier=Growth&band=0-2` opens that view directly, survives a reload and can be sent to someone else. Every value is validated against the known lists, so a hand-edited or stale URL falls back to all rather than rendering a broken view. A combination with no matching accounts shows an empty table and says so in the footnote. Changes replace the current history entry instead of adding one, so cycling the dropdowns does not fill the back button.

The method note sits behind a native disclosure under the KPI cards, labelled "How these numbers are calculated". It holds the same paragraph as before, including the strict 12 month comparison, and opens without JavaScript.

"Download CSV" in the accounts panel exports the current view, not the 24 rows the mobile layout renders: the same rows, in the order shown, with raw values such as integer MRR, tenure in months and an empty churn date for active accounts. The file is `nrr-accounts.csv`, or `nrr-accounts-<filters>.csv` when filters are active, carries a UTF-8 BOM for Excel, and is generated in the browser with no server call.

## Run the tests

```
npm test
```

The suite uses Node's built-in test runner with the `tsx` loader already in devDependencies, makes no network calls, and checks the generated JSON, the metrics source, the read logic, URL state, the CSV export, the table footnote and the seed sweep. GitHub Actions runs `npm test` and `npm run build` on every push. It checks:

- the cohort window is 365 days and one constant feeds the calculation, the caption and the observation rule
- 180 accounts and 180 unique ids
- the 24/60/96 tier split
- 29 churned accounts
- the revenue mix bands: Enterprise 50 to 60 percent, Growth 30 to 40 percent, Starter 3 to 10 percent
- all-account and tier NRR bands, with Growth lowest
- average price per seat ordering: Enterprise above Growth above Starter
- positive seat and MRR values
- the 0-2 integration band near 23 percent churn across about 111 accounts
- a populated panel for the three fully observed cohorts, n/a for the other two, and a churn date after every start date
- every figure quoted in the portfolio write-up, including the strict 12 month read
- the read quotes the computed figures, states the small-sample case, and keeps the two frozen paragraphs
- the CSV header order, quoting, empty churn date, row count and raw MRR
- the filter query string round-trips, and unknown, empty or repeated values fall back cleanly
- the table footnote reads cleanly for an empty view and reports the churned share otherwise
- the portfolio KPI figures: $11,587 ARPA, +$91,780 net MRR change and $1,657,860 starting MRR
- the data covers five signup quarters, 2025-Q1 through 2026-Q1
- the generator seed is 20260303 and the sweep covers 20260304 through 20260323
- the 20-seed sweep reproduces the seed table: 14/20, 6/20, 15/20, 18/20 and 20/20

## Seed robustness

`npm run sweep` regenerates the dataset under 20 seeds into the OS temp directory, leaves `accounts.json` untouched, and checks the claims the page rests on. Run over seeds 20260304 to 20260323:

| Check | Held in |
| --- | --- |
| Growth holds the lowest tier NRR | 14 of 20 |
| 0-2 band churn between 22 and 24 percent | 6 of 20 (range 21.2 to 26.5) |
| All-account NRR between 103 and 106 percent | 15 of 20 (range 100.2 to 105.9) |
| Enterprise share between 50 and 60 percent | 18 of 20 (range 54.3 to 63.1) |
| At least one churner inside the 12 month window | 20 of 20 |

Growth is the lowest tier in most seeds, not in all of them. The churn rules are structural, but the tier ranking is not guaranteed at 60 Growth accounts, and the committed seed is one where it holds. Read the page as a demonstration of method, not as a claim that Growth always leaks.

## Links and print

The source is public at [github.com/jondiep/synthetic-nrr-review](https://github.com/jondiep/synthetic-nrr-review). The footer links to it, next to the author's LinkedIn profile, both with `rel="noopener noreferrer"`.

The live page is the static `dist/` build copied into the portfolio and served at [jondiep-portfolio.vercel.app/work/nrr/](https://jondiep-portfolio.vercel.app/work/nrr/), which is the URL the canonical link and `og:url` in `index.html` name. To publish a change, run `npm run build` and copy `dist/` over `work/nrr/` in the portfolio repo; that folder's README repeats the commands. The earlier standalone Vercel deployment at `nrr-case-study.vercel.app` has been retired and now returns 404. `sites.manifest.json` and `worker/` are kept from the earlier static-host deployment and are not part of the live site.

Printing to PDF hides the filters and sort controls, repeats the table header on every page, keeps chart cards and table rows from splitting, prints the dark surfaces as navy text on white, and keeps the KPI strip and the read on page one. The method note prints as its summary line; open the disclosure first if the paragraph should appear on paper.

## Decisions and tradeoffs

**The data is seeded and synthetic.** A fixed seed keeps every load and every run identical, so the dashboard is a stable demonstration of method, not a live report. It also means the numbers cannot be used as a market benchmark.

**The cohort window is fixed at 12 months.** One exported constant, `COHORT_WINDOW_DAYS`, drives the calculation, the caption, the observation rule and the exclusion note, so the text and the bars cannot drift apart. Every cohort is measured over the same window, and a cohort with less than 365 days of observation renders as n/a rather than being padded or estimated. Against the 30 Sep 2026 review date, 2025-Q1, 2025-Q2 and 2025-Q3 have a full window and read 22.5, 21.1 and 16.7 percent; 2025-Q4 and 2026-Q1 are still short of a year and show n/a. Churn in this dataset is spread across the year, so a 90 day cut caught too little of it to read. The window moved and no churn date changed in that pass.

**Enterprise revenue share is tuned, not capped.** The seat bands and per-seat rates put Enterprise at 59.5 percent of starting MRR in the committed seed, inside the 50 to 60 percent band the test asserts, but the generator does not enforce a hard cap: across the 20 seed sweep the share ranged 54.3 to 63.1 percent and sat inside the band in 18 of 20. Without that tuning, Enterprise would carry more of starting MRR and the blended view would report more Enterprise behaviour, which makes tier and ARPA comparisons less useful. The fix widened the seat bands and kept per-seat ordering (Enterprise above Growth above Starter) instead of raising per-seat prices to chase a ratio.

**The tier split and churn counts are fixed on purpose.** 24 Enterprise, 60 Growth and 96 Starter accounts, and 29 churned accounts, keep the segment comparisons readable at this sample size. The churn rules put most churn in Growth accounts with two or fewer integrations and four or more tickets, which is the story the page is built to show.

**The blended NRR mixes window lengths.** Each account is measured over its own window, capped at 12 months. Accounts that started in 2025-Q4 or 2026-Q1 contribute less than a year of observation, which lifts the headline. The blend reads 105.5 percent, while the 114 accounts with a full 12 months read 101.7 percent and Growth on that same basis reads 90.6 percent. The mixed windows flatten the headline and understate the leak, and the page says so in the method disclosure.

**The portfolio is the only home.** The analysis is served from the portfolio at `/work/nrr/` so a reader stays on one domain, and case 05 links it next to the source. The repo builds for that path, and the earlier standalone Vercel deployment has been retired. Keeping one live copy means a figure cannot drift between two deployments of the same page.

**Filter state is shareable, so the URL is the interface.** The four filters round-trip through the query string with `replaceState`, which keeps a filtered view linkable without turning every dropdown change into a back button entry. Unknown values fall back to all, so an old link cannot break the page. The CSV export carries raw integers rather than the formatted strings on screen, so the file can be pivoted rather than just read.

**The merged feature branches stay in the local clone.** `fix/generator-targets`, `test/data-invariants` and `docs/readme` are kept as the record of the review sequence rather than deleted after merge. They are local; origin carries `master` only.
