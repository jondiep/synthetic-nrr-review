import { useEffect, useMemo, useState } from 'react';
import accountsJson from './data/accounts.json';
import { AccountTable } from './components/AccountTable';
import { BandChart } from './components/BandChart';
import { CohortChart } from './components/CohortChart';
import { EMPTY_FILTERS, Filters, type FilterState } from './components/Filters';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { ReadOut } from './components/ReadOut';
import { Recommendation } from './components/Recommendation';
import { TierChart } from './components/TierChart';
import { bandOf, byTier, hasFullYear, summarize } from './lib/metrics';
import { pct } from './lib/format';
import type { Account } from './lib/types';
import { FILTER_KEYS, readFilters, writeFilters } from './lib/urlState';

const accounts = accountsJson as unknown as Account[];

export default function App() {
  const [filters, setFilters] = useState<FilterState>(() => readFilters(window.location.search));

  const filtered = useMemo(
    () =>
      accounts.filter(
        (account) =>
          (filters.tier === 'all' || account.tier === filters.tier) &&
          (filters.industry === 'all' || account.industry === filters.industry) &&
          (filters.cohort === 'all' || account.cohort === filters.cohort) &&
          (filters.band === 'all' || bandOf(account.integrations) === filters.band),
      ),
    [filters],
  );

  const tierScope = useMemo(
    () =>
      accounts.filter(
        (account) =>
          (filters.industry === 'all' || account.industry === filters.industry) &&
          (filters.cohort === 'all' || account.cohort === filters.cohort) &&
          (filters.band === 'all' || bandOf(account.integrations) === filters.band),
      ),
    [filters],
  );

  const all = useMemo(() => summarize(accounts), []);
  const current = useMemo(() => summarize(filtered), [filtered]);
  const strict = useMemo(() => summarize(accounts.filter(hasFullYear)), []);
  const strictGrowth = useMemo(
    () => byTier(accounts.filter(hasFullYear)).find((tier) => tier.key === 'Growth')?.nrr ?? null,
    [],
  );

  useEffect(() => {
    document.title = `Where a ${pct(all.nrr)} NRR hides its leak`;
  }, [all.nrr]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    for (const key of FILTER_KEYS) params.delete(key);
    for (const [key, value] of new URLSearchParams(writeFilters(filters))) {
      params.set(key, value);
    }
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query === '' ? '' : `?${query}`}${window.location.hash}`,
    );
  }, [filters]);

  useEffect(() => {
    const onPopState = () => setFilters(readFilters(window.location.search));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const activeCount = (Object.keys(filters) as Array<keyof FilterState>).filter(
    (key) => filters[key] !== 'all',
  ).length;

  return (
    <div className="page">
      <Header />

      <main className="wrap main">
        <KpiStrip current={current} all={all} strict={strict} strictGrowth={strictGrowth} />

        <Filters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(EMPTY_FILTERS)}
          shown={filtered.length}
          total={accounts.length}
          activeCount={activeCount}
        />

        <TierChart accounts={tierScope} tierFiltered={filters.tier !== 'all'} />

        <div className="chart-grid">
          <BandChart accounts={filtered} />
          <CohortChart accounts={filtered} />
        </div>

        <ReadOut accounts={filtered} summary={current} />
        <Recommendation />
        <AccountTable accounts={filtered} filters={filters} />
      </main>

      <Footer />
    </div>
  );
}
