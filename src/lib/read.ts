import type { ChurnStat, GroupStat, Summary } from './metrics';
import { COHORT_WINDOW_DAYS } from './metrics';
import type { Band, Cohort, Tier } from './types';
import { money, pct } from './format';

export const MIN_READABLE_SAMPLE = 12;

export const RECOMMENDATION = [
  'The leak is in Growth accounts that never connected a third integration. They file more tickets and they leave. I would stop discounting Starter to fill the funnel, make the third integration a milestone inside onboarding with an owner, and measure time-to-third-integration as the primary onboarding metric instead of seats or logins.',
  'What I am choosing not to do: a win-back campaign for churned Starter accounts. They left before first value, so the cost per recovery is higher than the cost per activated account, and it fixes the symptom.',
];

export type Read = {
  sentences: string[];
  sampleTooSmall: boolean;
};

function listWords(values: string[]): string {
  if (values.length === 0) return '';
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`;
}

/**
 * The highest churn rate and every key that shares it. Returns no keys when
 * nothing churned, so an all-zero or tied field is reported as such instead of
 * naming whichever segment happens to sit first in the array.
 */
export function topChurn<T extends string>(
  stats: ChurnStat<T>[],
): { keys: T[]; rate: number | null } {
  const withAccounts = stats.filter((stat) => stat.accounts > 0);
  const pool = withAccounts.length > 0 ? withAccounts : stats;
  if (pool.length === 0) return { keys: [], rate: null };

  const max = Math.max(...pool.map((stat) => stat.rate ?? 0));
  if (!(max > 0)) return { keys: [], rate: 0 };

  return {
    keys: pool.filter((stat) => (stat.rate ?? 0) === max).map((stat) => stat.key),
    rate: max,
  };
}

function lowestNrr<T extends string>(stats: GroupStat<T>[]): GroupStat<T> {
  const withNrr = stats.filter((stat) => stat.nrr !== null);
  if (withNrr.length === 0) return stats[0];
  return withNrr.reduce((best, stat) => ((stat.nrr ?? 0) < (best.nrr ?? 0) ? stat : best));
}

export function buildRead(
  summary: Summary,
  bands: ChurnStat<Band>[],
  tiers: GroupStat<Tier>[],
  cohorts: ChurnStat<Cohort>[],
): Read {
  if (summary.count < MIN_READABLE_SAMPLE) {
    return {
      sampleTooSmall: true,
      sentences: [
        `This view holds ${summary.count} ${summary.count === 1 ? 'account' : 'accounts'}, too small a sample to read anything into.`,
      ],
    };
  }

  const bandTop = topChurn(bands);
  const cohortTop = topChurn(cohorts);
  const tier = lowestNrr(tiers);
  const tiersInView = tiers.filter((stat) => stat.accounts > 0);
  const tierPhrase =
    tiersInView.length === 1
      ? `The only tier in view is ${tier.key}, at ${pct(tier.nrr)} NRR`
      : `${tier.key} holds the lowest NRR at ${pct(tier.nrr)}`;

  let bandSentence: string;
  if (bandTop.keys.length === 0) {
    bandSentence =
      'No account in this view has churned, so integration depth cannot separate the bands yet.';
  } else {
    const accounts = bandTop.keys.reduce(
      (total, key) => total + (bands.find((band) => band.key === key)?.accounts ?? 0),
      0,
    );
    bandSentence =
      bandTop.keys.length === 1
        ? `Integration depth is the biggest driver. The ${bandTop.keys[0]} band churns at ${pct(bandTop.rate)} across ${accounts} accounts.`
        : `Integration depth is the biggest driver. The ${listWords(bandTop.keys)} bands share the worst rate at ${pct(bandTop.rate)} across ${accounts} accounts.`;
  }

  const cohortSentence =
    cohortTop.keys.length === 0
      ? `No cohort in view has churned inside ${COHORT_WINDOW_DAYS} days.`
      : cohortTop.keys.length === 1
        ? `The ${cohortTop.keys[0]} cohort churns worst at ${pct(cohortTop.rate)}.`
        : `The ${listWords(cohortTop.keys)} cohorts share the worst rate at ${pct(cohortTop.rate)}.`;

  return {
    sampleTooSmall: false,
    sentences: [
      `This view covers ${summary.count} accounts and ${money(summary.startMrr)} of starting MRR. NRR is ${pct(summary.nrr)}, with ${pct(summary.logoChurn)} gross logo churn.`,
      bandSentence,
      `${tierPhrase}.`,
      cohortSentence,
    ],
  };
}
