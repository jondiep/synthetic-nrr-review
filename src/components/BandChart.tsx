import { churnByBand } from '../lib/metrics';
import type { Account } from '../lib/types';
import { pct } from '../lib/format';

type Props = {
  accounts: Account[];
};

export function BandChart({ accounts }: Props) {
  const stats = churnByBand(accounts);
  const maxRate = Math.max(...stats.map((stat) => stat.rate ?? 0), 8);

  return (
    <section className="panel chart-panel" aria-labelledby="band-heading">
      <div className="panel-head">
        <div>
          <h2 id="band-heading">Churn by integration band</h2>
          <p className="panel-note">Accounts grouped by connected integrations.</p>
        </div>
      </div>

      <div className="band-chart">
        {stats.map((stat) => {
          const rate = stat.rate ?? 0;
          const width = stat.accounts === 0 ? 0 : Math.max(rate > 0 ? 1.5 : 0, (rate / maxRate) * 100);
          return (
            <div className="band-row" key={stat.key}>
              <p className="band-label">{stat.key}</p>
              <div className="band-track" aria-hidden="true">
                <span className="band-fill" style={{ width: `${width}%` }} />
              </div>
              <p className="band-count">
                {stat.churned} of {stat.accounts}
              </p>
              <p className="band-rate">{pct(stat.rate)}</p>
            </div>
          );
        })}
        <p className="band-note">
          Bar length is the churn rate. The label beside each bar counts churned accounts out of
          accounts in that band.
        </p>
      </div>
    </section>
  );
}
