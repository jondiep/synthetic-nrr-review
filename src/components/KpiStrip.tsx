import type { Summary } from '../lib/metrics';
import { count, money, moneySigned, pct } from '../lib/format';

type Props = {
  current: Summary;
  all: Summary;
};

export function KpiStrip({ current, all }: Props) {
  const items = [
    {
      label: 'Net revenue retention',
      value: pct(current.nrr),
      allValue: pct(all.nrr),
      note: '12 month window per account',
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
      <p className="method">
        NRR = (start MRR + expansion - churned MRR) / start MRR over each account's own window,
        measured from its start date and capped at 12 months. Accounts that started recently
        contribute a shorter window, so the blend sits below a strict 12 month figure for the same
        accounts. Logo churn counts churned accounts against accounts at period start. ARPA uses
        current MRR across active accounts.
      </p>
    </section>
  );
}
