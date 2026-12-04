import test from 'node:test';
import assert from 'node:assert/strict';
import { readFilters, writeFilters } from '../src/lib/urlState.ts';

const EMPTY = { tier: 'all', industry: 'all', cohort: 'all', band: 'all' };

test('a filtered view round-trips through the query string', () => {
  const filters = { tier: 'Growth', industry: 'all', cohort: '2025-Q1', band: '6+' };

  assert.equal(
    writeFilters(filters).toString(),
    'tier=Growth&cohort=2025-Q1&band=6%2B',
  );
  assert.deepEqual(readFilters('?tier=Growth&cohort=2025-Q1&band=6%2B'), filters);
});

test('unknown, empty and hand-edited values fall back to all', () => {
  assert.deepEqual(readFilters('?tier=Nonsense&industry=&cohort=2025-q1&band=6'), EMPTY);
  assert.deepEqual(readFilters(''), EMPTY);
});

test('repeated filters take the first value and unrelated parameters survive', () => {
  assert.equal(readFilters('?tier=Growth&tier=Starter').tier, 'Growth');

  const base = new URLSearchParams('utm=x&tier=Starter&industry=Energy');
  assert.equal(
    writeFilters({ ...EMPTY, tier: 'Growth' }, base).toString(),
    'utm=x&tier=Growth',
  );
});
