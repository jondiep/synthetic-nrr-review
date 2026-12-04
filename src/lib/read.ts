import type { ChurnStat, GroupStat, Summary } from './metrics';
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

function highestRate<T extends string>(stats: ChurnStat<T>[]): ChurnStat<T> {
  const withAccounts = stats.filter((stat) => stat.accounts > 0);
  const pool = withAccounts.length > 0 ? withAccounts : stats;
  return pool.reduce((best, stat) => ((stat.rate ?? 0) > (best.rate ?? 0) ? stat : best));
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
        `This view holds ${summary.count} ${summary.count === 1 ? 'account' : 'accounts'}, too small a sample to read.`,
      ],
    };
  }

  const band = highestRate(bands);
  const tier = lowestNrr(tiers);
  const cohort = highestRate(cohorts);
  const tiersInView = tiers.filter((stat) => stat.accounts > 0);
  const tierPhrase =
    tiersInView.length === 1
      ? `${tier.key} is the only tier in view at ${pct(tier.nrr)} NRR`
      : `${tier.key} holds the lowest NRR at ${pct(tier.nrr)}`;

  return {
    sampleTooSmall: false,
    sentences: [
      `This view covers ${summary.count} accounts and ${money(summary.startMrr)} of starting MRR at ${pct(summary.nrr)} NRR, with ${pct(summary.logoChurn)} gross logo churn.`,
      `The biggest driver is integration depth: the ${band.key} band churns at ${pct(band.rate)} across ${band.accounts} accounts.`,
      `${tierPhrase}, and the ${cohort.key} cohort churns worst at ${pct(cohort.rate)}.`,
    ],
  };
}
