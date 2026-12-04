import type { FilterState } from '../components/Filters';
import { currentMrr, isAtRisk, tenureMonths } from './metrics';
import type { Account } from './types';
import { FILTER_KEYS } from './urlState';

export const CSV_HEADERS = [
  'Account',
  'Tier',
  'Industry',
  'Cohort',
  'Seats',
  'MRR',
  'Integrations',
  'Tickets (90d)',
  'Tenure (months)',
  'Days to first value',
  'Status',
  'Churn date',
  'Expansion MRR',
  'Start date',
  'ID',
] as const;

/** Churned wins over at risk, matching the badges the table renders. */
function statusOf(account: Account): string {
  if (account.churned) return 'Churned';
  if (isAtRisk(account)) return 'At risk';
  return 'Active';
}

function escapeField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** The rows in the order they are shown, with raw values so the file can be pivoted. */
export function toCsv(accounts: Account[]): string {
  const rows = accounts.map((account) =>
    [
      account.company,
      account.tier,
      account.industry,
      account.cohort,
      String(account.seats),
      String(currentMrr(account)),
      String(account.integrations),
      String(account.tickets_90d),
      String(tenureMonths(account)),
      String(account.days_to_first_value),
      statusOf(account),
      account.churn_date ?? '',
      String(account.expansion_mrr),
      account.start_date,
      account.id,
    ]
      .map(escapeField)
      .join(','),
  );

  return `\uFEFF${[CSV_HEADERS.join(','), ...rows].join('\r\n')}`;
}

export function csvFilename(filters: FilterState): string {
  const active = FILTER_KEYS.map((key) => filters[key]).filter((value) => value !== 'all');
  if (active.length === 0) return 'nrr-accounts.csv';

  const slug = active.join('-').toLowerCase().replace(/\+/g, 'plus');
  return `nrr-accounts-${slug}.csv`;
}
