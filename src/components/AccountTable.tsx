import { useMemo, useState } from 'react';
import {
  AT_RISK_MAX_INTEGRATIONS,
  AT_RISK_MIN_TICKETS,
  currentMrr,
  isAtRisk,
  tenureMonths,
} from '../lib/metrics';
import { count, money, pct } from '../lib/format';
import { TIERS, type Account } from '../lib/types';
import { csvFilename, toCsv } from '../lib/csv';
import type { FilterState } from './Filters';

type SortKey =
  | 'company'
  | 'tier'
  | 'seats'
  | 'mrr'
  | 'integrations'
  | 'tickets_90d'
  | 'tenure'
  | 'status';

type Sort = { key: SortKey; dir: 'asc' | 'desc' } | { key: 'at-risk' };

const pickSort = (key: SortKey): Sort => ({ key, dir: key === 'company' ? 'asc' : 'desc' });

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'company', label: 'Account' },
  { key: 'tier', label: 'Tier' },
  { key: 'seats', label: 'Seats', numeric: true },
  { key: 'mrr', label: 'MRR', numeric: true },
  { key: 'integrations', label: 'Integrations', numeric: true },
  { key: 'tickets_90d', label: 'Tickets', numeric: true },
  { key: 'tenure', label: 'Tenure', numeric: true },
  { key: 'status', label: 'Status' },
];

function valueFor(account: Account, key: SortKey): string | number {
  switch (key) {
    case 'company':
      return account.company.toLowerCase();
    case 'tier':
      return TIERS.indexOf(account.tier);
    case 'seats':
      return account.seats;
    case 'mrr':
      return currentMrr(account);
    case 'integrations':
      return account.integrations;
    case 'tickets_90d':
      return account.tickets_90d;
    case 'tenure':
      return tenureMonths(account);
    case 'status':
      return account.churned ? 0 : 1;
  }
}

function compareOpening(a: Account, b: Account): number {
  const aRisk = isAtRisk(a);
  const bRisk = isAtRisk(b);
  if (aRisk !== bRisk) return aRisk ? -1 : 1;

  if (aRisk && a.tickets_90d !== b.tickets_90d) return b.tickets_90d - a.tickets_90d;

  const aMrr = currentMrr(a);
  const bMrr = currentMrr(b);
  if (aMrr !== bMrr) return bMrr - aMrr;

  return a.id.localeCompare(b.id);
}

type Props = {
  accounts: Account[];
  filters: FilterState;
};

export function AccountTable({ accounts, filters }: Props) {
  const [sort, setSort] = useState<Sort>({ key: 'at-risk' });

  const rows = useMemo(() => {
    if (sort.key === 'at-risk') {
      return accounts.slice().sort(compareOpening);
    }

    const { key, dir } = sort;

    return accounts.slice().sort((a, b) => {
      const left = valueFor(a, key);
      const right = valueFor(b, key);
      let result = 0;
      if (typeof left === 'string' && typeof right === 'string') {
        result = left.localeCompare(right);
      } else {
        result = Number(left) - Number(right);
      }
      if (result === 0) result = a.id.localeCompare(b.id);
      return dir === 'asc' ? result : -result;
    });
  }, [accounts, sort]);

  const toggle = (key: SortKey) => {
    setSort((prev) =>
      prev.key !== 'at-risk' && prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : pickSort(key),
    );
  };

  const setMobileSort = (value: string) => {
    setSort(value === 'at-risk' ? { key: 'at-risk' } : pickSort(value as SortKey));
  };

  const downloadCsv = () => {
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFilename(filters);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <section className="panel table-panel" aria-labelledby="table-heading">
      <div className="panel-head">
        <div>
          <h2 id="table-heading">Accounts</h2>
          <p className="panel-note">
            The table opens on at-risk accounts: Active, {AT_RISK_MAX_INTEGRATIONS} or fewer
            integrations, {AT_RISK_MIN_TICKETS} or more tickets in 90 days. Sorting any column
            replaces that order.
          </p>
          <p className="panel-note">
            {count(accounts.length)} accounts in view. MRR is current, tenure runs to churn or to
            30 Sep 2026.
          </p>
        </div>
        <button
          type="button"
          className="reset-button"
          onClick={downloadCsv}
          disabled={rows.length === 0}
          title={rows.length === 0 ? 'No accounts match this view.' : undefined}
        >
          Download CSV
          <span className="visually-hidden"> of the {count(rows.length)} accounts in this view</span>
        </button>
      </div>

      <div className="mobile-sort">
        <div className="field">
          <label htmlFor="mobile-sort-key">Sort by</label>
          <select id="mobile-sort-key" value={sort.key} onChange={(event) => setMobileSort(event.target.value)}>
            <option value="at-risk">At risk first</option>
            {COLUMNS.map((column) => (
              <option key={column.key} value={column.key}>
                {column.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="reset-button direction-button"
          disabled={sort.key === 'at-risk'}
          onClick={() =>
            setSort((prev) =>
              prev.key === 'at-risk'
                ? prev
                : { key: prev.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' },
            )
          }
        >
          {sort.key === 'at-risk' ? 'Opening order' : sort.dir === 'asc' ? 'Ascending' : 'Descending'}
        </button>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={column.numeric ? 'numeric' : undefined}
                  aria-sort={
                    sort.key === column.key
                      ? sort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" className="sort-button" onClick={() => toggle(column.key)}>
                    {column.label}
                    <span className="sort-arrow" aria-hidden="true">
                      {sort.key === column.key ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((account) => (
              <tr key={account.id} className={account.churned ? 'row-churned' : undefined}>
                <td data-label="Account" className="cell-company">
                  {account.company}
                </td>
                <td data-label="Tier" className="cell-muted">
                  {account.tier}
                </td>
                <td data-label="Seats" className="numeric">
                  {account.seats}
                </td>
                <td data-label="MRR" className="numeric">
                  {money(currentMrr(account))}
                </td>
                <td data-label="Integrations" className="numeric">
                  {account.integrations}
                </td>
                <td data-label="Tickets" className="numeric">
                  {account.tickets_90d}
                </td>
                <td data-label="Tenure" className="numeric">
                  {tenureMonths(account)} mo
                </td>
                <td data-label="Status">
                  <span className="status-cell">
                    <span className={account.churned ? 'status is-churned' : 'status is-active'}>
                      {account.churned ? 'Churned' : 'Active'}
                    </span>
                    {isAtRisk(account) && <span className="status is-risk">At risk</span>}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="empty-row">
                  No accounts match this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {accounts.length > 24 && (
        <p className="mobile-limit">
          Showing the first 24 accounts on this screen. Filter or sort to narrow the list.
        </p>
      )}
      <p className="table-foot">
        {pct(accounts.length > 0 ? (accounts.filter((a) => a.churned).length / accounts.length) * 100 : null)}{' '}
        of accounts in view are churned.
      </p>
    </section>
  );
}
