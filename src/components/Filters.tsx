import { BANDS, COHORTS, INDUSTRIES, TIERS, type Band, type Cohort, type Industry, type Tier } from '../lib/types';
import { count } from '../lib/format';

export type FilterState = {
  tier: Tier | 'all';
  industry: Industry | 'all';
  cohort: Cohort | 'all';
  band: Band | 'all';
};

export const EMPTY_FILTERS: FilterState = {
  tier: 'all',
  industry: 'all',
  cohort: 'all',
  band: 'all',
};

type Props = {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  shown: number;
  total: number;
  activeCount: number;
};

export function Filters({ filters, onChange, onReset, shown, total, activeCount }: Props) {
  return (
    <section className="panel filter-panel" aria-label="Filters">
      <div className="filter-grid">
        <div className="field">
          <label htmlFor="filter-tier">Tier</label>
          <select
            id="filter-tier"
            value={filters.tier}
            onChange={(event) => onChange({ ...filters, tier: event.target.value as FilterState['tier'] })}
          >
            <option value="all">All tiers</option>
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-industry">Industry</label>
          <select
            id="filter-industry"
            value={filters.industry}
            onChange={(event) =>
              onChange({ ...filters, industry: event.target.value as FilterState['industry'] })
            }
          >
            <option value="all">All industries</option>
            {INDUSTRIES.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-cohort">Cohort</label>
          <select
            id="filter-cohort"
            value={filters.cohort}
            onChange={(event) =>
              onChange({ ...filters, cohort: event.target.value as FilterState['cohort'] })
            }
          >
            <option value="all">All cohorts</option>
            {COHORTS.map((cohort) => (
              <option key={cohort} value={cohort}>
                {cohort}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-band">Integrations</label>
          <select
            id="filter-band"
            value={filters.band}
            onChange={(event) => onChange({ ...filters, band: event.target.value as FilterState['band'] })}
          >
            <option value="all">All bands</option>
            {BANDS.map((band) => (
              <option key={band} value={band}>
                {band} integrations
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="filter-footer">
        <p className="filter-status">
          Showing <strong>{count(shown)}</strong> of {count(total)} accounts
        </p>
        {activeCount > 0 && (
          <button type="button" className="reset-button" onClick={onReset}>
            Reset filters
          </button>
        )}
      </div>
    </section>
  );
}
