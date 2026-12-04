import {
  BANDS,
  COHORTS,
  TIERS,
  type Account,
  type Band,
  type Cohort,
  type Tier,
} from './types';

export const AS_OF = '2026-09-30';

export function bandOf(integrations: number): Band {
  if (integrations <= 2) return '0-2';
  if (integrations <= 5) return '3-5';
  return '6+';
}

export function currentMrr(account: Account): number {
  return account.churned ? account.mrr : account.mrr + account.expansion_mrr;
}

export const AT_RISK_MAX_INTEGRATIONS = 2;
export const AT_RISK_MIN_TICKETS = 4;

/** At risk: still active, at most two integrations, and four or more tickets in the last 90 days. */
export function isAtRisk(account: Account): boolean {
  return (
    !account.churned &&
    account.integrations <= AT_RISK_MAX_INTEGRATIONS &&
    account.tickets_90d >= AT_RISK_MIN_TICKETS
  );
}

export function monthsBetween(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`).getTime();
  const end = new Date(`${endIso}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24 * 30.4375)));
}

export function tenureMonths(account: Account): number {
  return monthsBetween(account.start_date, account.churn_date ?? AS_OF);
}

export type Summary = {
  count: number;
  startMrr: number;
  expansionMrr: number;
  churnedMrr: number;
  churnedCount: number;
  activeCount: number;
  currentMrr: number;
  nrr: number | null;
  logoChurn: number | null;
  arpa: number | null;
  netNewMrr: number;
};

/** NRR = (start MRR + expansion - contraction - churned MRR) / start MRR. */
export function summarize(accounts: Account[]): Summary {
  let startMrr = 0;
  let expansionMrr = 0;
  let churnedMrr = 0;
  let churnedCount = 0;
  let activeMrr = 0;

  for (const account of accounts) {
    startMrr += account.mrr;
    if (account.churned) {
      churnedCount += 1;
      churnedMrr += account.mrr;
    } else {
      expansionMrr += account.expansion_mrr;
      activeMrr += account.mrr + account.expansion_mrr;
    }
  }

  const activeCount = accounts.length - churnedCount;

  return {
    count: accounts.length,
    startMrr,
    expansionMrr,
    churnedMrr,
    churnedCount,
    activeCount,
    currentMrr: activeMrr,
    nrr: startMrr > 0 ? ((startMrr + expansionMrr - churnedMrr) / startMrr) * 100 : null,
    logoChurn: accounts.length > 0 ? (churnedCount / accounts.length) * 100 : null,
    arpa: activeCount > 0 ? activeMrr / activeCount : null,
    netNewMrr: expansionMrr - churnedMrr,
  };
}

export type GroupStat<T extends string> = {
  key: T;
  accounts: number;
  churned: number;
  rate: number | null;
  nrr: number | null;
  startMrr: number;
};

export const COHORT_WINDOW_DAYS = 365;

/** An account observed for at least this long has a full 12 month window. */
export const FULL_YEAR_DAYS = 365;

export type ChurnStat<T extends string> = {
  key: T;
  accounts: number;
  churned: number;
  rate: number | null;
};

function daysBetween(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`).getTime();
  const end = new Date(`${endIso}T00:00:00Z`).getTime();
  return (end - start) / (1000 * 60 * 60 * 24);
}

export function observedDays(account: Account, asOf: string = AS_OF): number {
  return daysBetween(account.start_date, asOf);
}

/** True when the account has at least a full 12 months of observation. */
export function hasFullYear(account: Account): boolean {
  return observedDays(account) >= FULL_YEAR_DAYS;
}

/** Churn inside a fixed window from each account's start, excluding accounts with less exposure. */
export function churnByCohort(accounts: Account[]): ChurnStat<Cohort>[] {
  return COHORTS.map((cohort) => {
    const observed = accounts.filter(
      (account) =>
        account.cohort === cohort && daysBetween(account.start_date, AS_OF) >= COHORT_WINDOW_DAYS,
    );
    const churned = observed.filter(
      (account) =>
        account.churned &&
        account.churn_date !== null &&
        daysBetween(account.start_date, account.churn_date) <= COHORT_WINDOW_DAYS,
    ).length;

    return {
      key: cohort,
      accounts: observed.length,
      churned,
      rate: observed.length > 0 ? (churned / observed.length) * 100 : null,
    };
  });
}

export function churnByBand(accounts: Account[]): GroupStat<Band>[] {
  return BANDS.map((band) => groupStat(band, accounts.filter((a) => bandOf(a.integrations) === band)));
}

export function byTier(accounts: Account[]): GroupStat<Tier>[] {
  return TIERS.map((tier) => groupStat(tier, accounts.filter((a) => a.tier === tier)));
}

function groupStat<T extends string>(key: T, accounts: Account[]): GroupStat<T> {
  const summary = summarize(accounts);
  return {
    key,
    accounts: summary.count,
    churned: summary.churnedCount,
    rate: summary.logoChurn,
    nrr: summary.nrr,
    startMrr: summary.startMrr,
  };
}
