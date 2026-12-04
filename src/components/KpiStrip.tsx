import type { Summary } from '../lib/metrics';
import { count, money, moneySigned, pct } from '../lib/format';

type Props = {
  current: Summary;
  all: Summary;
  strict: Summary;
  strictGrowth: number | null;
};

export function KpiStrip({ current, all, strict, strictGrowth }: Props) {
  const items = [
    {
      label: 'Net revenue retention (blended)',
      value: pct(current.nrr),
      allValue: pct(all.nrr),
      note: `Full 12 months: ${pct(strict.nrr)} across ${count(strict.count)} accounts, Growth ${pct(
        strictGrowth,
      )}`,
    },
    {
      label: 'Gross logo churn',
      value: pct(current.logoChurn),
      allValue: pct(all.logoChurn),
      note: `${count(current.churnedCount)} of ${count(current.count)} accounts`,
    },
    {
      label: 'ARPA',
      value: money(current.arpa),
      allValue: money(all.arpa),
      note: 'Current MRR per active account',
    },
    {
      label: 'Net MRR change',
      value: moneySigned(current.netNewMrr),
      allValue: moneySigned(all.netNewMrr),
      note: 'Expansion less churned MRR',
    },
  ];

  return (
    <section className="kpi-section" aria-label="Key metrics">
      <div className="kpi-grid">
        {items.map((item) => (
          <div className="kpi-card" key={item.label}>
            <p className="kpi-label">{item.label}</p>
            <p className="kpi-value">{item.value}</p>
            <p className="kpi-all">
              All accounts <span>{item.allValue}</span>
            </p>
            <p className="kpi-note">{item.note}</p>
          </div>
        ))}
      </div>
      <details className="method-disclosure">
        <summary>How these numbers are calculated</summary>
        <p className="method">
          NRR = (start MRR + expansion - churned MRR) / start MRR. The headline is blended: each
          account is measured over its own window, capped at 12 months, so accounts younger than a
          year contribute less and lift the number. Read against the {count(strict.count)} accounts
          with at least 12 months of observation, NRR is {pct(strict.nrr)} and Growth is{' '}
          {pct(strictGrowth)}, so the mixed windows flatter the headline and the leak is larger than{' '}
          {pct(all.nrr)} suggests. Logo churn counts churned accounts against accounts at period
          start. ARPA uses current MRR across active accounts.
        </p>
      </details>
    </section>
  );
}
