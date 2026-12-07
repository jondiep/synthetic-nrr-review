import { byTier, summarize } from '../lib/metrics';
import type { Account } from '../lib/types';
import { count, pct } from '../lib/format';

type Props = {
  accounts: Account[];
  tierFiltered: boolean;
};

export function TierChart({ accounts, tierFiltered }: Props) {
  const stats = byTier(accounts);
  const average = summarize(accounts).nrr;
  const peak = Math.max(...stats.map((stat) => stat.nrr ?? 0));
  const scaleMax = Math.max(110, Math.ceil(peak / 10) * 10);
  const refPct = average === null ? 0 : (average / scaleMax) * 100;
  const refLabel = tierFiltered ? 'All tiers' : 'All accounts';

  const withNrr = stats.filter((stat) => stat.nrr !== null);
  const lowestKey =
    withNrr.length > 0
      ? withNrr.reduce((low, stat) => ((stat.nrr ?? 0) < (low.nrr ?? 0) ? stat : low)).key
      : null;

  const summary = stats
    .map((stat) =>
      stat.nrr === null
        ? `${stat.key} has no accounts`
        : `${stat.key} ${pct(stat.nrr)} across ${stat.accounts} accounts`,
    )
    .join('. ');

  return (
    <section className="panel tier-panel" aria-labelledby="tier-heading">
      <div className="panel-head">
        <div>
          <h2 id="tier-heading">Net revenue retention by tier</h2>
          <p className="panel-note">
            {tierFiltered
              ? 'A tier filter keeps all three tiers in view. The line is their average across the other filters.'
              : 'One series. The line is the all-account average for whatever is in view.'}
          </p>
        </div>
      </div>

      <div
        className="tier-chart"
        role="img"
        aria-label={`Net revenue retention by tier. ${summary}. ${refLabel} ${pct(average)}.`}
      >
        <div className="tier-plot">
          <div className="tier-ref" style={{ bottom: `${refPct}%` }}>
            <span className="tier-ref-label">
              <span>{refLabel}</span>
              <strong>{pct(average)}</strong>
            </span>
          </div>
          <div className="tier-bars">
            {stats.map((stat) => (
              <div className="tier-col" key={stat.key}>
                {stat.nrr === null ? (
                  <p className="tier-empty">n/a</p>
                ) : (
                  <div className="tier-bar" style={{ height: `${(stat.nrr / scaleMax) * 100}%` }}>
                    <span className="tier-value">{pct(stat.nrr)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="tier-labels">
          {stats.map((stat) => (
            <div className="tier-label" key={stat.key}>
              <span className="tier-name">{stat.key}</span>
              <span className="tier-count">
                {count(stat.accounts)} {stat.accounts === 1 ? 'account' : 'accounts'}
              </span>
              {stat.key === lowestKey && <span className="tier-lowest">lowest</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
