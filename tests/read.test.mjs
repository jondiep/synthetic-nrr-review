import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_READABLE_SAMPLE,
  RECOMMENDATION,
  buildRead,
  topChurn,
} from '../src/lib/read.ts';
import { money, pct } from '../src/lib/format.ts';

const summary = {
  count: 180,
  startMrr: 1657860,
  expansionMrr: 172180,
  churnedMrr: 83000,
  churnedCount: 29,
  activeCount: 151,
  currentMrr: 1749640,
  nrr: 105.5,
  logoChurn: 16.1,
  arpa: 11587,
  netNewMrr: 89180,
};

const tiers = [
  { key: 'Starter', accounts: 96, churned: 15, rate: 15.6, nrr: 94.5, startMrr: 94000 },
  { key: 'Growth', accounts: 60, churned: 13, rate: 21.7, nrr: 93.6, startMrr: 576000 },
  { key: 'Enterprise', accounts: 24, churned: 1, rate: 4.2, nrr: 113.6, startMrr: 988000 },
];

const bands = [
  { key: '0-2', accounts: 111, churned: 26, rate: 23.4 },
  { key: '3-5', accounts: 45, churned: 2, rate: 4.4 },
  { key: '6+', accounts: 24, churned: 1, rate: 4.2 },
];

const cohorts = [
  { key: '2025-Q1', accounts: 40, churned: 9, rate: 22.5 },
  { key: '2025-Q2', accounts: 38, churned: 8, rate: 21.1 },
  { key: '2025-Q3', accounts: 36, churned: 6, rate: 16.7 },
  { key: '2025-Q4', accounts: 0, churned: 0, rate: null },
  { key: '2026-Q1', accounts: 0, churned: 0, rate: null },
];

test('the read quotes the computed figures rather than fixed numbers', () => {
  const read = buildRead(summary, bands, tiers, cohorts);

  assert.equal(read.sampleTooSmall, false);
  assert.equal(read.sentences.length, 4);
  assert.ok(read.sentences[0].includes(pct(summary.nrr)), read.sentences[0]);
  assert.ok(read.sentences[0].includes(money(summary.startMrr)), read.sentences[0]);
  assert.ok(read.sentences[0].includes(pct(summary.logoChurn)), read.sentences[0]);
  assert.ok(read.sentences[1].includes(pct(23.4)), read.sentences[1]);
  assert.ok(read.sentences[1].includes('0-2'), read.sentences[1]);
  assert.ok(read.sentences[2].includes('Growth'), read.sentences[2]);
  assert.ok(read.sentences[2].includes(pct(93.6)), read.sentences[2]);
  assert.ok(read.sentences[3].includes(pct(22.5)), read.sentences[3]);
});

test('a view below the readable sample says so and makes no claim', () => {
  const small = { ...summary, count: MIN_READABLE_SAMPLE - 1 };
  const read = buildRead(small, bands, tiers, cohorts);

  assert.equal(read.sampleTooSmall, true);
  assert.equal(read.sentences.length, 1);
  assert.match(read.sentences[0], /too small a sample to read/);
  assert.ok(read.sentences[0].includes(String(small.count)), read.sentences[0]);
});

test('a single tier in view is described as the only tier, not the lowest', () => {
  const read = buildRead(summary, bands, [tiers[1]], cohorts);

  assert.match(read.sentences[2], /The only tier in view is Growth, at 93\.6% NRR/);
});

test('an all-zero field is reported as no churn, not as a worst segment', () => {
  const emptyBands = bands.map((band) => ({ ...band, churned: 0, rate: 0 }));
  const emptyCohorts = cohorts.map((cohort) => ({ ...cohort, churned: 0, rate: 0 }));
  const read = buildRead(summary, emptyBands, tiers, emptyCohorts);

  assert.match(read.sentences[1], /No account in this view has churned/);
  assert.match(read.sentences[3], /No cohort in view has churned inside 365 days/);
  assert.doesNotMatch(read.sentences.join(' '), /worst at 0\.0%/);
});

test('tied churn rates name every segment that shares the top rate', () => {
  const tiedCohorts = cohorts.map((cohort) =>
    cohort.key === '2025-Q2' ? { ...cohort, rate: 22.5 } : cohort,
  );
  const read = buildRead(summary, bands, tiers, tiedCohorts);

  assert.match(read.sentences[3], /2025-Q1 and 2025-Q2 cohorts share the worst rate at 22\.5%/);
  assert.ok(!read.sentences[3].includes('2025-Q3 cohort'), read.sentences[3]);
});

test('tied band rates name both bands', () => {
  const tiedBands = bands.map((band) =>
    band.key === '3-5' ? { ...band, rate: 23.4, churned: 11 } : band,
  );
  const read = buildRead(summary, tiedBands, tiers, cohorts);

  assert.match(read.sentences[1], /0-2 and 3-5 bands share the worst rate at 23\.4%/);
});

test('topChurn returns no keys for zero rates and every key for a tie', () => {
  assert.deepEqual(topChurn(bands).keys, ['0-2']);
  assert.equal(topChurn(bands).rate, 23.4);

  const zero = bands.map((band) => ({ ...band, rate: 0 }));
  assert.deepEqual(topChurn(zero), { keys: [], rate: 0 });

  const tied = bands.map((band) => ({ ...band, rate: 10 }));
  assert.deepEqual(topChurn(tied).keys, ['0-2', '3-5', '6+']);

  assert.deepEqual(topChurn([]), { keys: [], rate: null });
});

test('the two frozen paragraphs are unchanged and follow the copy rules', () => {
  assert.equal(RECOMMENDATION.length, 2);
  assert.ok(RECOMMENDATION[0].startsWith('The leak is in Growth accounts'));
  assert.ok(RECOMMENDATION[1].startsWith('What I am choosing not to do:'));

  for (const paragraph of RECOMMENDATION) {
    assert.doesNotMatch(paragraph, /[—–]/, 'frozen copy should carry no em or en dashes');
    assert.doesNotMatch(paragraph, /\b(passionate|results-driven|leveraged|seamless)\b/i);
  }
});
