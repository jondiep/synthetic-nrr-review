import test from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/lib/csv.ts';

const active = {
  id: 'ACC-001',
  company: 'Holldale Logistics',
  industry: 'Logistics',
  tier: 'Starter',
  seats: 23,
  mrr: 1020,
  cohort: '2025-Q2',
  start_date: '2025-06-04',
  integrations: 1,
  tickets_90d: 7,
  days_to_first_value: 5,
  churned: false,
  churn_date: null,
  expansion_mrr: 130,
};

const churned = {
  ...active,
  id: 'ACC-002',
  company: 'Bexholm Power',
  tier: 'Growth',
  industry: 'Energy',
  seats: 40,
  mrr: 3600,
  cohort: '2025-Q3',
  start_date: '2025-09-23',
  integrations: 6,
  tickets_90d: 2,
  days_to_first_value: 15,
  churned: true,
  churn_date: '2026-02-11',
  expansion_mrr: 0,
};

const headerOf = (csv) => csv.replace(/^\uFEFF/, '').split('\r\n')[0];

test('the header row is exactly the agreed column order', () => {
  const csv = toCsv([active]);

  assert.ok(csv.startsWith('\uFEFF'), 'the file should carry a UTF-8 BOM');
  assert.equal(
    headerOf(csv),
    'Account,Tier,Industry,Cohort,Seats,MRR,Integrations,Tickets (90d),Tenure (months),Days to first value,Status,Churn date,Expansion MRR,Start date,ID',
  );
});

test('a company name with a comma and a quote is quoted and doubled', () => {
  const csv = toCsv([{ ...active, company: 'Acme, Inc. "North"' }]);
  const row = csv.split('\r\n')[1];

  assert.ok(row.startsWith('"Acme, Inc. ""North"""'), row);
});

test('an active account writes an empty churn date', () => {
  const csv = toCsv([{ ...active, integrations: 6, tickets_90d: 2 }]);
  const fields = csv.split('\r\n')[1].split(',');

  assert.equal(fields[10], 'Active');
  assert.equal(fields[11], '');
});

test('the row count matches the number of accounts passed in', () => {
  const accounts = [active, churned, { ...active, id: 'ACC-003' }];
  const lines = toCsv(accounts).split('\r\n');

  assert.equal(lines.length, accounts.length + 1);
});

test('MRR is written as an integer with no currency symbol or separators', () => {
  const csv = toCsv([{ ...active, mrr: 11587 }]);
  const fields = csv.split('\r\n')[1].split(',');

  assert.equal(fields[5], '11717');
  assert.doesNotMatch(fields[5], /[$,]/);
});
