import { RECOMMENDATION } from '../lib/read';

export function Recommendation() {
  return (
    <section className="panel read-panel" aria-labelledby="recommendation-heading">
      <div className="recommendation">
        <h3 id="recommendation-heading">Recommendation</h3>
        {RECOMMENDATION.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
