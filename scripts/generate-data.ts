/**
 * Generates src/data/accounts.json from a fixed seed.
 * Run with: npm run generate
 *
 * Tuning, on purpose:
 * - Churn counts are fixed per tier and cohort, then filled with the highest
 *   propensity accounts in each cell. That keeps the cohort curve readable and
 *   puts churn where the thesis says it lives.
 * - Enterprise churn is a single account, so expansion carries the tier to about 114.
 * - Growth churn sits in accounts with fewer than three integrations and four or
 *   more tickets, which is the largest driver in the view.
 * - Starter churn sits almost entirely above 21 days to first value.
 * - About a third of churners leave inside the first 90 days, keyed to the id, so
 *   the cohort panel has something to measure without touching the random stream
 *   that sets expansion.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AS_OF,
  COHORT_WINDOW_DAYS,
  bandOf,
  byTier,
  churnByBand,
  churnByCohort,
  monthsBetween,
  summarize,
} from '../src/lib/metrics';
import {
  COHORTS,
  TIERS,
  type Account,
  type Cohort,
  type Industry,
  type Tier,
} from '../src/lib/types';

const SEED = Number(process.env.SEED ?? 20260303);
const here = dirname(fileURLToPath(import.meta.url));
const outFile = process.env.OUT_FILE
  ? resolve(process.env.OUT_FILE)
  : resolve(here, '../src/data/accounts.json');

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);
const rnum = (min: number, max: number) => min + rand() * (max - min);
const rint = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const chance = (p: number) => rand() < p;

function shuffle<T>(items: T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function repeat<T>(value: T, count: number): T[] {
  return Array.from({ length: count }, () => value);
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const TIER_PLAN: Array<[Tier, number]> = [
  ['Starter', 96],
  ['Growth', 60],
  ['Enterprise', 24],
];

const COHORT_PLAN: Array<[Cohort, number]> = [
  ['2025-Q1', 40],
  ['2025-Q2', 38],
  ['2025-Q3', 36],
  ['2025-Q4', 34],
  ['2026-Q1', 32],
];

const INDUSTRY_PLAN: Array<[Industry, number]> = [
  ['Facilities', 34],
  ['Construction', 37],
  ['Logistics', 39],
  ['Manufacturing', 36],
  ['Energy', 34],
];

const COHORT_MONTHS: Record<Cohort, string[]> = {
  '2025-Q1': ['2025-01', '2025-02', '2025-03'],
  '2025-Q2': ['2025-04', '2025-05', '2025-06'],
  '2025-Q3': ['2025-07', '2025-08', '2025-09'],
  '2025-Q4': ['2025-10', '2025-11', '2025-12'],
  '2026-Q1': ['2026-01', '2026-02', '2026-03'],
};

const SUFFIXES: Record<Industry, string[]> = {
  Facilities: ['Facilities', 'Property Group', 'Building Care', 'Facilities Co'],
  Construction: ['Construction', 'Contracting', 'Build Group', 'Civil Works'],
  Logistics: ['Logistics', 'Freight', 'Transport', 'Supply Chain'],
  Manufacturing: ['Manufacturing', 'Industrial', 'Works', 'Fabrication'],
  Energy: ['Energy', 'Power', 'Renewables', 'Utilities'],
};

const PREFIXES = [
  'Alden', 'Bram', 'Calder', 'Dun', 'Elm', 'Fen', 'Garth', 'Holl', 'Ingle', 'Jar',
  'Kel', 'Lark', 'March', 'Nor', 'Oak', 'Penn', 'Quarry', 'Raven', 'Sel', 'Thorn',
  'Under', 'Vale', 'West', 'Yarrow', 'Bex', 'Cran', 'Dray', 'Esk', 'Fell', 'Grim',
  'Haven', 'Irk', 'Joss', 'Kell', 'Lind', 'Moss', 'Nook', 'Orr', 'Pike', 'Rye',
  'Sallow', 'Tarn', 'Ull', 'Vane', 'Wick', 'Yew',
];

const ENDINGS = [
  'ford', 'worth', 'mere', 'by', 'dale', 'wick', 'combe',
  'ridge', 'holm', 'stead', 'gate', 'moor',
];

const allRoots = shuffle(
  PREFIXES.flatMap((prefix) => ENDINGS.map((ending) => `${prefix}${ending}`)),
);

const tierBag = shuffle(TIER_PLAN.flatMap(([tier, count]) => repeat(tier, count)));
const cohortBag = shuffle(COHORT_PLAN.flatMap(([cohort, count]) => repeat(cohort, count)));
const industryBag = shuffle(
  INDUSTRY_PLAN.flatMap(([industry, count]) => repeat(industry, count)),
);

const INTEGRATION_WEIGHTS: Record<Tier, number[]> = {
  // Index is the integration count.
  Starter: [0.18, 0.32, 0.32, 0.18],
  Growth: [0.07, 0.14, 0.23, 0.22, 0.15, 0.11, 0.08],
  Enterprise: [0, 0, 0, 0, 0.06, 0.12, 0.24, 0.26, 0.2, 0.12],
};

/** Planned churn counts per tier and cohort. Cells exist for 180 accounts. */
const CHURN_PLAN: Record<Tier, Record<Cohort, number>> = {
  Starter: { '2025-Q1': 5, '2025-Q2': 4, '2025-Q3': 3, '2025-Q4': 2, '2026-Q1': 1 },
  Growth: { '2025-Q1': 4, '2025-Q2': 3, '2025-Q3': 3, '2025-Q4': 2, '2026-Q1': 1 },
  Enterprise: { '2025-Q1': 0, '2025-Q2': 1, '2025-Q3': 0, '2025-Q4': 0, '2026-Q1': 0 },
};

const COHORT_FACTOR: Record<Cohort, number> = {
  '2025-Q1': 1.35,
  '2025-Q2': 1.18,
  '2025-Q3': 1.0,
  '2025-Q4': 0.8,
  '2026-Q1': 0.58,
};

function weightedIndex(weights: number[]): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = rand() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

function seatsFor(tier: Tier): number {
  // Skewed high so Starter contributes a few points of ARR rather than 4%.
  if (tier === 'Starter') return 1 + Math.floor(Math.pow(rand(), 0.5) * 25);
  if (tier === 'Growth') return rint(40, 200);
  // Skewed low so the 250-700 band averages near 340 seats rather than 475,
  // which is what keeps Enterprise near 55% of starting MRR at these rates.
  return 250 + Math.floor(Math.pow(rand(), 4) * 451);
}

const SEAT_RATE: Record<Tier, [number, number]> = {
  Starter: [40, 70],
  Growth: [80, 100],
  Enterprise: [105, 135],
};

const PLATFORM_FEE: Record<Tier, number> = {
  Starter: 29,
  Growth: 149,
  Enterprise: 900,
};

function mrrFor(tier: Tier, seats: number): number {
  const [min, max] = SEAT_RATE[tier];
  return roundTo(seats * rnum(min, max) + PLATFORM_FEE[tier], 10);
}

function daysToValue(tier: Tier): number {
  if (tier === 'Starter') return chance(0.62) ? rint(4, 20) : rint(23, 62);
  if (tier === 'Growth') return chance(0.34) ? rint(22, 45) : rint(6, 21);
  return rint(14, 58);
}

function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, Math.min(day, 27)));
  return date.toISOString().slice(0, 10);
}

/** Higher means more likely to churn. Rules here drive the analysis. */
function churnPropensity(account: Account): number {
  let base = 0.05;
  if (account.tier === 'Starter') {
    base = account.days_to_first_value > 21 ? 1 : 0.02;
  } else if (account.tier === 'Growth') {
    if (account.integrations <= 2 && account.tickets_90d >= 4) base = 1;
    else if (account.integrations <= 2) base = 0.25;
    else if (account.tickets_90d >= 8) base = 0.1;
    else base = 0.02;
  } else {
    base = 1;
  }

  const exposure = Math.min(12, monthsBetween(account.start_date, AS_OF));
  return base * COHORT_FACTOR[account.cohort] * exposure * (0.8 + rand() * 0.4);
}

const accounts: Account[] = [];

for (let i = 0; i < 180; i += 1) {
  const tier = tierBag[i];
  const cohort = cohortBag[i];
  const industry = industryBag[i];
  const seats = seatsFor(tier);
  const mrr = mrrFor(tier, seats);

  const months = COHORT_MONTHS[cohort];
  const startDate = `${months[rint(0, 2)]}-${String(rint(1, 28)).padStart(2, '0')}`;

  const integrations = weightedIndex(INTEGRATION_WEIGHTS[tier]);
  const tickets =
    tier === 'Starter'
      ? rint(1, 4) + (integrations < 2 ? rint(0, 5) : 0)
      : tier === 'Growth'
        ? integrations <= 2
          ? rint(4, 12)
          : rint(1, 7)
        : rint(4, 14) + (integrations >= 7 ? rint(0, 3) : 0);

  const root = allRoots[i];
  const suffix = SUFFIXES[industry][i % SUFFIXES[industry].length];

  accounts.push({
    id: `ACC-${String(i + 1).padStart(3, '0')}`,
    company: `${capitalize(root)} ${suffix}`,
    industry,
    tier,
    seats,
    mrr,
    cohort,
    start_date: startDate,
    integrations,
    tickets_90d: tickets,
    days_to_first_value: daysToValue(tier),
    churned: false,
    churn_date: null,
    expansion_mrr: 0,
  });
}

// Pick churners cell by cell so cohort rates stay readable, and rank by
// propensity so the segment rules decide which accounts go.
const churnedIds = new Set<string>();
const propensities = new Map(accounts.map((account) => [account.id, churnPropensity(account)]));

for (const tier of TIERS) {
  for (const cohort of COHORTS) {
    const target = CHURN_PLAN[tier][cohort];
    if (target === 0) continue;
    const cell = accounts
      .filter((account) => account.tier === tier && account.cohort === cohort)
      .sort((a, b) => (propensities.get(b.id) ?? 0) - (propensities.get(a.id) ?? 0) || a.id.localeCompare(b.id));
    for (const account of cell.slice(0, target)) {
      churnedIds.add(account.id);
    }
  }
}

for (const account of accounts) {
  const exposure = Math.min(12, monthsBetween(account.start_date, AS_OF));
  const maxTenure = Math.max(1, exposure - 1);

  if (churnedIds.has(account.id)) {
    const earliest = account.tier === 'Starter' ? 2 : 4;
    // Draw first, every time, so adding the early-churn rule does not shift the
    // random stream and change expansion, NRR or any other figure.
    const drawn = Math.min(rint(earliest, Math.max(earliest, maxTenure)), maxTenure);
    const early = account.tier !== 'Enterprise' && Number(account.id.slice(4)) % 3 === 0;
    const churnMonths = early ? Math.min(2, maxTenure) : drawn;
    account.churned = true;
    account.churn_date = addMonths(account.start_date, churnMonths);
    account.expansion_mrr = 0;
    continue;
  }

  const integrationBonus =
    account.tier === 'Enterprise' ? 0 : account.integrations >= 6 ? 0.03 : account.integrations >= 3 ? 0.01 : 0;
  const pct =
    account.tier === 'Starter'
      ? rnum(0.06, 0.16)
      : account.tier === 'Growth'
        ? rnum(0.13, 0.23)
        : rnum(0.12, 0.22);
  account.expansion_mrr = roundTo(account.mrr * (pct + integrationBonus), 10);
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify(accounts, null, 2)}\n`, 'utf8');

const overall = summarize(accounts);
const tiers = byTier(accounts);
const bands = churnByBand(accounts);
const cohorts = churnByCohort(accounts);
const totalStartMrr = accounts.reduce((sum, account) => sum + account.mrr, 0);

console.log(`Wrote ${accounts.length} accounts to ${outFile}`);
console.log(`Seed ${SEED}`);
console.log(
  `Overall: NRR ${overall.nrr?.toFixed(1)}%, logo churn ${overall.logoChurn?.toFixed(1)}%, ARPA $${Math.round(
    overall.arpa ?? 0,
  )}, start MRR $${overall.startMrr}, current MRR $${overall.currentMrr}`,
);
for (const tier of tiers) {
  console.log(
    `  ${tier.key.padEnd(10)} n=${String(tier.accounts).padStart(3)} churn ${tier.rate?.toFixed(1)}% NRR ${tier.nrr?.toFixed(1)}% start MRR share ${((tier.startMrr / totalStartMrr) * 100).toFixed(1)}%`,
  );
}
for (const band of bands) {
  console.log(`  band ${band.key.padEnd(3)} churned ${band.churned}/${band.accounts} (${band.rate?.toFixed(1)}%)`);
}
for (const cohort of cohorts) {
      console.log(
      `  cohort ${cohort.key} churned ${cohort.churned}/${cohort.accounts} inside ${COHORT_WINDOW_DAYS}d (${cohort.rate?.toFixed(1)}%)`,
    );
}

const starterChurned = accounts.filter((account) => account.tier === 'Starter' && account.churned);
const slowChurned = starterChurned.filter((account) => account.days_to_first_value > 21).length;
console.log(
  `  Starter churn from slow TTFV: ${slowChurned}/${starterChurned.length} (${(
    (slowChurned / Math.max(1, starterChurned.length)) * 100
  ).toFixed(1)}%)`,
);
const growthChurn = accounts.filter((account) => account.tier === 'Growth' && account.churned);
const leakyGrowth = growthChurn.filter(
  (account) => account.integrations <= 2 && account.tickets_90d >= 4,
).length;
console.log(`  Growth churn from low integration + high tickets: ${leakyGrowth}/${growthChurn.length}`);
console.log(
  `  Accounts at 6+ integrations: ${accounts.filter((account) => bandOf(account.integrations) === '6+').length}`,
);
