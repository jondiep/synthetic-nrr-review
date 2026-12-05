import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

const accounts = JSON.parse(read('src/data/accounts.json'));
const metricsSource = read('src/lib/metrics.ts');
const cohortChartSource = read('src/components/CohortChart.tsx');
const generatorSource = read('scripts/generate-data.ts');
const sweepSource = read('scripts/seed-sweep.ts');
const accountTableSource = read('src/components/AccountTable.tsx');
const filtersSource = read('src/components/Filters.tsx');

const TIERS = ['Starter', 'Growth', 'Enterprise'];
const NRR_BANDS = { Starter: [94, 96], Growth: [92, 94], Enterprise: [108, 115] };

const windowDays = Number(metricsSource.match(/COHORT_WINDOW_DAYS\s*=\s*(\d+)/)?.[1]);

function tierAccounts(tier) {
  return accounts.filter((account) => account.tier === tier);
}

function summarize(list) {
  const startMrr = list.reduce((sum, account) => sum + account.mrr, 0);
  const expansionMrr = list.reduce(
    (sum, account) => sum + (account.churned ? 0 : account.expansion_mrr),
    0,
  );
  const churnedMrr = list.reduce(
    (sum, account) => sum + (account.churned ? account.mrr : 0),
    0,
  );
  const churned = list.filter((account) => account.churned).length;
  const active = list.filter((account) => !account.churned);
  const currentMrr = active.reduce((sum, account) => sum + account.mrr + account.expansion_mrr, 0);
  return {
    startMrr,
    expansionMrr,
    churnedMrr,
    churned,
    currentMrr,
    arpa: active.length > 0 ? currentMrr / active.length : null,
    netNewMrr: expansionMrr - churnedMrr,
    nrr: ((startMrr + expansionMrr - churnedMrr) / startMrr) * 100,
    logoChurn: (churned / list.length) * 100,
  };
}

function averagePricePerSeat(tier) {
  const rows = tierAccounts(tier);
  return rows.reduce((sum, account) => sum + account.mrr / account.seats, 0) / rows.length;
}

test('the cohort window is 365 days and one constant drives the calculation and the caption', () => {
  assert.equal(windowDays, 365, 'COHORT_WINDOW_DAYS should be 365');

  const caption = `Share of each signup cohort that churned within its first ${windowDays} days of signup. Cohorts with less than ${windowDays} days of observation show n/a.`;
  assert.equal(
    caption,
    'Share of each signup cohort that churned within its first 365 days of signup. Cohorts with less than 365 days of observation show n/a.',
  );

  assert.match(metricsSource, />= COHORT_WINDOW_DAYS/);
  assert.match(metricsSource, /<= COHORT_WINDOW_DAYS/);
  assert.match(cohortChartSource, /within its first \{COHORT_WINDOW_DAYS\} days/);
  assert.match(cohortChartSource, /less than \{COHORT_WINDOW_DAYS\} days/);
  assert.doesNotMatch(cohortChartSource, /first \d+ days/);
});

test('the analysis is dated 30 September 2026', () => {
  assert.match(metricsSource, /AS_OF = '2026-09-30'/);
});

test('the mobile table shows 24 rows and the CSV exports the full view', () => {
  assert.match(accountTableSource, /accounts\.length > 24/);
  assert.match(accountTableSource, /Showing the first 24 accounts/);
  assert.match(accountTableSource, /toCsv\(rows\)/);
  assert.doesNotMatch(accountTableSource, /toCsv\(rows\.slice/);
});

test('the filter panel has four filters', () => {
  const keys = [...filtersSource.matchAll(/^  (tier|industry|cohort|band):/gm)].map((match) => match[1]);
  assert.deepEqual([...new Set(keys)], ['tier', 'industry', 'cohort', 'band']);
});

test('there are 180 accounts with 180 unique ids', () => {
  assert.equal(accounts.length, 180);
  const ids = accounts.map((account) => account.id);
  assert.equal(new Set(ids).size, 180);
});

test('the tier split is Starter 96, Growth 60, Enterprise 24', () => {
  assert.deepEqual(
    TIERS.map((tier) => tierAccounts(tier).length),
    [96, 60, 24],
  );
});

test('the data covers five signup quarters from 2025-Q1 through 2026-Q1', () => {
  const quarters = [...new Set(accounts.map((account) => account.cohort))].sort();
  assert.deepEqual(quarters, ['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1']);
  assert.ok(
    accounts.every((account) => account.start_date >= '2025-01-01' && account.start_date < '2026-04-01'),
    'every start date falls inside the five quarters',
  );
});

test('29 of 180 accounts churned', () => {
  assert.equal(accounts.filter((account) => account.churned).length, 29);
  assert.equal(summarize(accounts).logoChurn.toFixed(1), '16.1');
});

test('the portfolio KPI figures match the committed seed', () => {
  const all = summarize(accounts);
  assert.equal(all.startMrr, 1_657_860, 'starting MRR');
  assert.equal(Math.round(all.arpa), 11_587, 'ARPA');
  assert.equal(all.netNewMrr, 91_780, 'net MRR change');
});

test('the documented generator and sweep seeds match the scripts', () => {
  assert.match(generatorSource, /SEED = Number\(process\.env\.SEED \?\? 20260303\)/);
  assert.match(sweepSource, /Array\.from\(\{ length: 20 \}/);
  assert.match(sweepSource, /20260304 \+ index/);
});

test('the revenue mix sits inside the agreed bands', () => {
  const totalStartMrr = summarize(accounts).startMrr;
  const share = (tier) => (summarize(tierAccounts(tier)).startMrr / totalStartMrr) * 100;

  const enterprise = share('Enterprise');
  const growth = share('Growth');
  const starter = share('Starter');

  assert.ok(enterprise >= 50 && enterprise <= 60, `Enterprise share ${enterprise.toFixed(1)}%`);
  assert.ok(growth >= 30 && growth <= 40, `Growth share ${growth.toFixed(1)}%`);
  assert.ok(starter >= 3 && starter <= 10, `Starter share ${starter.toFixed(1)}%`);
});

test('all-account and tier NRR sit inside their bands', () => {
  const all = summarize(accounts).nrr;
  assert.ok(all >= 103 && all <= 106, `all-account NRR ${all.toFixed(1)}%`);

  for (const tier of TIERS) {
    const nrr = summarize(tierAccounts(tier)).nrr;
    const [low, high] = NRR_BANDS[tier];
    assert.ok(nrr >= low && nrr <= high, `${tier} NRR ${nrr.toFixed(1)}% should be ${low}-${high}%`);
  }
});

test('Growth holds the lowest tier NRR', () => {
  const nrr = Object.fromEntries(
    TIERS.map((tier) => [tier, summarize(tierAccounts(tier)).nrr]),
  );
  assert.ok(nrr.Growth < nrr.Starter, 'Growth NRR should be below Starter');
  assert.ok(nrr.Growth < nrr.Enterprise, 'Growth NRR should be below Enterprise');
});

test('average price per seat orders Enterprise above Growth above Starter', () => {
  const [starter, growth, enterprise] = TIERS.map(averagePricePerSeat);
  assert.ok(enterprise > growth, `Enterprise $${enterprise.toFixed(2)} vs Growth $${growth.toFixed(2)}`);
  assert.ok(growth > starter, `Growth $${growth.toFixed(2)} vs Starter $${starter.toFixed(2)}`);
});

test('every account has positive seats and MRR', () => {
  for (const account of accounts) {
    assert.ok(
      Number.isInteger(account.seats) && account.seats > 0,
      `${account.id} has invalid seats`,
    );
    assert.ok(
      Number.isFinite(account.mrr) && account.mrr > 0,
      `${account.id} has invalid MRR`,
    );
  }
});

test('the cohort panel is populated for fully observed cohorts and n/a for the rest', () => {
  const asOf = '2026-09-30';
  const dayCount = (from, to) =>
    (new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000;
  const cohorts = ['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1'];

  const rows = cohorts.map((cohort) => {
    const observed = accounts.filter(
      (account) => account.cohort === cohort && dayCount(account.start_date, asOf) >= windowDays,
    );
    const churned = observed.filter(
      (account) =>
        account.churned &&
        account.churn_date !== null &&
        dayCount(account.start_date, account.churn_date) <= windowDays,
    ).length;

    return {
      cohort,
      accounts: observed.length,
      rate: observed.length > 0 ? (churned / observed.length) * 100 : null,
    };
  });

  assert.deepEqual(
    rows.map((row) => (row.rate === null ? null : row.rate.toFixed(1))),
    ['22.5', '21.1', '16.7', null, null],
  );
  assert.equal(
    rows.filter((row) => row.rate !== null).length,
    3,
    'only cohorts with a full 12 months of observation can carry a rate',
  );

  for (const account of accounts.filter((row) => row.churned)) {
    assert.ok(
      dayCount(account.start_date, account.churn_date) > 0,
      `${account.id} churns before its start date`,
    );
  }
});

test('the 0-2 integration band carries about 23 percent churn across about 111 accounts', () => {
  const band = accounts.filter((account) => account.integrations <= 2);
  const churned = band.filter((account) => account.churned).length;
  const rate = (churned / band.length) * 100;

  assert.ok(band.length >= 105 && band.length <= 117, `band accounts ${band.length}`);
  assert.ok(rate >= 22 && rate <= 24, `band churn ${rate.toFixed(1)}%`);
});

test('every figure quoted in the portfolio write-up holds for the committed seed', () => {
  const all = summarize(accounts);
  assert.equal(all.nrr.toFixed(1), '105.5', 'blended NRR');

  const asOf = '2026-09-30';
  const dayCount = (from, to) =>
    (new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000;
  const fullYear = accounts.filter((account) => dayCount(account.start_date, asOf) >= 365);

  assert.equal(fullYear.length, 114, 'accounts with a full 12 months of observation');
  assert.equal(summarize(fullYear).nrr.toFixed(1), '101.7', 'strict 12 month NRR');
  const strictGrowth = summarize(fullYear.filter((account) => account.tier === 'Growth'));
  assert.equal(strictGrowth.nrr.toFixed(1), '90.6', 'strict Growth NRR');

  const tierNrr = Object.fromEntries(TIERS.map((tier) => [tier, summarize(tierAccounts(tier)).nrr]));
  assert.equal(tierNrr.Starter.toFixed(1), '94.5', 'Starter NRR');
  assert.equal(tierNrr.Growth.toFixed(1), '93.6', 'Growth NRR');
  assert.equal(tierNrr.Enterprise.toFixed(1), '113.6', 'Enterprise NRR');
  assert.ok(tierNrr.Growth < tierNrr.Starter && tierNrr.Growth < tierNrr.Enterprise);

  assert.deepEqual(TIERS.map((tier) => tierAccounts(tier).length), [96, 60, 24]);
  assert.equal(accounts.filter((account) => account.churned).length, 29);

  const totalStart = all.startMrr;
  const share = (tier) => (summarize(tierAccounts(tier)).startMrr / totalStart) * 100;
  assert.equal(share('Enterprise').toFixed(1), '59.5', 'Enterprise share of starting MRR');
  assert.equal(share('Growth').toFixed(1), '34.8', 'Growth share of starting MRR');

  const bandOf = (account) =>
    account.integrations <= 2 ? '0-2' : account.integrations <= 5 ? '3-5' : '6+';
  const bandRow = (key) => {
    const rows = accounts.filter((account) => bandOf(account) === key);
    const churned = rows.filter((account) => account.churned).length;
    return { accounts: rows.length, churned, rate: (churned / rows.length) * 100 };
  };

  assert.deepEqual(
    ['0-2', '3-5', '6+'].map((key) => `${bandRow(key).churned}/${bandRow(key).accounts}`),
    ['26/111', '2/45', '1/24'],
  );
  assert.equal(bandRow('0-2').rate.toFixed(1), '23.4');
  assert.equal(bandRow('3-5').rate.toFixed(1), '4.4');
  assert.equal(bandRow('6+').rate.toFixed(1), '4.2');

  const growthChurn = accounts.filter((account) => account.churned && account.tier === 'Growth');
  assert.equal(growthChurn.length, 13);
  assert.ok(
    growthChurn.every((account) => account.integrations <= 2 && account.tickets_90d >= 4),
    'every churned Growth account sits at two or fewer integrations with four or more tickets',
  );

  const starterChurn = accounts.filter((account) => account.churned && account.tier === 'Starter');
  assert.equal(starterChurn.length, 15);
  assert.ok(
    starterChurn.every((account) => account.days_to_first_value > 21),
    'every churned Starter account took more than 21 days to first value',
  );

  const atTwo = accounts.filter((account) => account.churned && account.integrations <= 2);
  assert.equal(atTwo.length, 26);
  assert.equal(atTwo.filter((account) => account.tier === 'Growth').length, 13);
  assert.equal(atTwo.filter((account) => account.tier === 'Starter').length, 13);
  assert.equal(atTwo.filter((account) => account.tier === 'Enterprise').length, 0);

  const deeper = accounts
    .filter((account) => account.churned && account.integrations > 2)
    .map((account) => `${account.tier}:${bandOf(account)}`)
    .sort();
  assert.deepEqual(deeper, ['Enterprise:6+', 'Starter:3-5', 'Starter:3-5']);
});

test('26 of the 29 churners sit at two or fewer integrations', () => {
  const churned = accounts.filter((account) => account.churned);
  const atTwo = churned.filter((account) => account.integrations <= 2);

  assert.equal(churned.length, 29, 'churned accounts');
  assert.equal(atTwo.length, 26, 'churners at two or fewer integrations');
  assert.equal(
    churned.length - atTwo.length,
    3,
    'the sentence counts three churners outside the band',
  );

  const outside = churned
    .filter((account) => account.integrations > 2)
    .map((account) =>
      account.integrations <= 5 ? `${account.tier}:3-5` : `${account.tier}:6+`,
    )
    .sort();
  assert.deepEqual(outside, ['Enterprise:6+', 'Starter:3-5', 'Starter:3-5']);
});
