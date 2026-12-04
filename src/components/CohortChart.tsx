import { COHORT_WINDOW_DAYS, churnByCohort } from '../lib/metrics';
import type { Account } from '../lib/types';
import { pct } from '../lib/format';

type Props = {
  accounts: Account[];
};

const WIDTH = 640;
const HEIGHT = 236;
const BASELINE = 172;
const PLOT_HEIGHT = 132;
const BAR_WIDTH = 64;

export function CohortChart({ accounts }: Props) {
  const stats = churnByCohort(accounts);
  const maxRate = Math.max(...stats.map((stat) => stat.rate ?? 0), 8);
  const step = WIDTH / stats.length;
  // The chart's own count is the observed subset, which is zero for a cohort
  // still short of twelve months. Label each bar with the cohort's size so an
  // unobserved cohort reads as new, not empty.
  const totals = new Map(
    stats.map((stat) => [stat.key, accounts.filter((account) => account.cohort === stat.key).length]),
  );
  const summary = stats
    .map(
      (stat) =>
        `${stat.key}: ${stat.rate === null ? 'n/a' : `${pct(stat.rate)} churn`} across ${totals.get(stat.key)} accounts`,
    )
    .join('. ');

  return (
    <section className="panel chart-panel" aria-labelledby="cohort-heading">
      <div className="panel-head">
        <div>
          <h2 id="cohort-heading">Churn by cohort</h2>
          <p className="panel-note">
            Share of each signup cohort that churned within its first {COHORT_WINDOW_DAYS} days of
            signup. Cohorts with less than {COHORT_WINDOW_DAYS} days of observation show n/a.
          </p>
        </div>
      </div>

      <div
        className="chart-body"
        role="img"
        aria-label={`Churn by cohort within the first ${COHORT_WINDOW_DAYS} days of signup. ${summary}.`}
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="cohort-svg" aria-hidden="true">
          <line
            x1="12"
            y1={BASELINE}
            x2={WIDTH - 12}
            y2={BASELINE}
            className="chart-baseline"
          />
          {stats.map((stat, index) => {
            const center = step * index + step / 2;
            const rate = stat.rate ?? 0;
            const height = stat.accounts === 0 ? 0 : Math.max(2, (rate / maxRate) * PLOT_HEIGHT);

            return (
              <g key={stat.key}>
                {height > 0 && (
                  <rect
                    x={center - BAR_WIDTH / 2}
                    y={BASELINE - height}
                    width={BAR_WIDTH}
                    height={height}
                    className="chart-bar"
                  />
                )}
                <text
                  x={center}
                  y={BASELINE - height - 10}
                  textAnchor="middle"
                  className="chart-value"
                >
                  {stat.accounts === 0 ? 'n/a' : pct(stat.rate)}
                </text>
                <text x={center} y={BASELINE + 24} textAnchor="middle" className="chart-label">
                  {stat.key}
                </text>
                <text x={center} y={BASELINE + 42} textAnchor="middle" className="chart-sub">
                  {totals.get(stat.key)} accounts
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
