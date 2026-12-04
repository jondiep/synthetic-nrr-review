import type { Summary } from '../lib/metrics';
import { RECOMMENDATION, buildRead } from '../lib/read';
import { churnByBand, churnByCohort, byTier } from '../lib/metrics';
import type { Account } from '../lib/types';

type Props = {
  accounts: Account[];
  summary: Summary;
};

export function ReadOut({ accounts, summary }: Props) {
  const read = buildRead(summary, churnByBand(accounts), byTier(accounts), churnByCohort(accounts));

  return (
    <section className="panel read-panel" aria-labelledby="read-heading">
      <div className="panel-head">
        <div>
          <h2 id="read-heading">The read</h2>
          <p className="panel-note">Rules-based summary of the current view. No model is called.</p>
        </div>
      </div>

      <p className="read-text">{read.sentences.join(' ')}</p>

      <div className="recommendation">
        <h3>Recommendation</h3>
        {RECOMMENDATION.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
