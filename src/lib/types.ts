export const TIERS = ['Starter', 'Growth', 'Enterprise'] as const;
export type Tier = (typeof TIERS)[number];

export const INDUSTRIES = [
  'Facilities',
  'Construction',
  'Logistics',
  'Manufacturing',
  'Energy',
] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const COHORTS = ['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1'] as const;
export type Cohort = (typeof COHORTS)[number];

export const BANDS = ['0-2', '3-5', '6+'] as const;
export type Band = (typeof BANDS)[number];

export type Account = {
  id: string;
  company: string;
  industry: Industry;
  tier: Tier;
  seats: number;
  mrr: number;
  cohort: Cohort;
  start_date: string;
  integrations: number;
  tickets_90d: number;
  days_to_first_value: number;
  churned: boolean;
  churn_date: string | null;
  expansion_mrr: number;
};
