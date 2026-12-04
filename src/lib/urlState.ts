import type { FilterState } from '../components/Filters';
import { BANDS, COHORTS, INDUSTRIES, TIERS } from './types';

export const FILTER_KEYS = ['tier', 'industry', 'cohort', 'band'] as const;

function pick<T extends string>(value: string | null, options: readonly T[]): T | 'all' {
  return value !== null && (options as readonly string[]).includes(value) ? (value as T) : 'all';
}

/** Reads the filter state from a query string, falling back to "all" for anything unknown. */
export function readFilters(search: string): FilterState {
  const params = new URLSearchParams(search);
  return {
    tier: pick(params.get('tier'), TIERS),
    industry: pick(params.get('industry'), INDUSTRIES),
    cohort: pick(params.get('cohort'), COHORTS),
    band: pick(params.get('band'), BANDS),
  };
}

/** Writes the filter state as a query string, omitting every filter set to "all". */
export function writeFilters(filters: FilterState): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value !== 'all') params.set(key, value);
  }
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
}
