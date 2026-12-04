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
  return {
    startMrr,
    churned,
    nrr: ((startMrr + expansionMrr - churnedMrr) / startMrr) * 100,
    logoChurn: (churned / list.length) * 100,
  };
}

function averagePricePerSeat(tier) {
  const rows = tierAccounts(tier);
  return rows.reduce((sum, account) => sum + account.mrr / account.seats, 0) / rows.length;
}

test('the cohort window is 90 days and one constant drives the calculation and the caption', () => {
  assert.equal(windowDays, 90, 'COHORT_WINDOW_DAYS should be 90');

  const caption = `Share of each signup cohort that churned within its first ${windowDays} days. Accounts with less than ${windowDays} days of observation are excluded.`;
  assert.equal(
    caption,
    'Share of each signup cohort that churned within its first 90 days. Accounts with less than 90 days of observation are excluded.',
  );

  assert.match(metricsSource, />= COHORT_WINDOW_DAYS/);
  assert.match(metricsSource, /<= COHORT_WINDOW_DAYS/);
  assert.match(cohortChartSource, /within its first \{COHORT_WINDOW_DAYS\} days/);
  assert.match(cohortChartSource, /less than \{COHORT_WINDOW_DAYS\} days/);
  assert.doesNotMatch(cohortChartSource, /first \d+ days/);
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

test('29 of 180 accounts churned', () => {
  assert.equal(accounts.filter((account) => account.churned).length, 29);
  assert.equal(summarize(accounts).logoChurn.toFixed(1), '16.1');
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

test('some churners leave inside the 90 day window, so the cohort panel is not all zero', () => {
  const asOf = '2026-09-30';
  const dayCount = (from, to) =>
    (new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000;

  const observed = accounts.filter((account) => dayCount(account.start_date, asOf) >= windowDays);
  const early = observed.filter(
    (account) =>
      account.churned &&
      account.churn_date !== null &&
      dayCount(account.start_date, account.churn_date) <= windowDays,
  );

  assert.ok(early.length > 0, 'at least one account should churn inside the cohort window');
  const cohortsWithEarlyChurn = new Set(early.map((account) => account.cohort));
  assert.ok(
    cohortsWithEarlyChurn.size >= 3,
    `cohorts with churn inside the window: ${[...cohortsWithEarlyChurn].join(', ')}`,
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
