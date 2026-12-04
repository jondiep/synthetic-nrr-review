/**
 * Regenerates the dataset under different seeds without touching
 * src/data/accounts.json, then checks whether the story the page tells
 * survives a seed change.
 *
 * Run with: npm run sweep
 *
 * Each seed is generated into the OS temp directory, scored against the same
 * rules the page asserts, and deleted. Nothing outside the temp directory is
 * written. This is the check behind the seed note in README.md.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COHORT_WINDOW_DAYS } from '../src/lib/metrics';

type Row = {
  id: string;
  tier: 'Starter' | 'Growth' | 'Enterprise';
  seats: number;
  mrr: number;
  cohort: string;
  start_date: string;
  integrations: number;
  churned: boolean;
  churn_date: string | null;
  expansion_mrr: number;
};

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const runner = join(root, 'node_modules/.bin/tsx');
const seeds = Array.from({ length: 20 }, (_, index) => 20260304 + index);
const work = mkdtempSync(join(tmpdir(), 'nrr-sweep-'));

const nrr = (rows: Row[]): number => {
  const start = rows.reduce((sum, row) => sum + row.mrr, 0);
  const expansion = rows.reduce((sum, row) => sum + (row.churned ? 0 : row.expansion_mrr), 0);
  const churnedMrr = rows.reduce((sum, row) => sum + (row.churned ? row.mrr : 0), 0);
  return ((start + expansion - churnedMrr) / start) * 100;
};

const days = (from: string, to: string): number =>
  (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000;

const results = seeds.map((seed) => {
  const out = join(work, `${seed}.json`);
  execFileSync(runner, [join(root, 'scripts/generate-data.ts')], {
    cwd: root,
    env: { ...process.env, SEED: String(seed), OUT_FILE: out },
    stdio: 'ignore',
  });
  const rows = JSON.parse(readFileSync(out, 'utf8')) as Row[];

  const starter = rows.filter((row) => row.tier === 'Starter');
  const growth = rows.filter((row) => row.tier === 'Growth');
  const enterprise = rows.filter((row) => row.tier === 'Enterprise');
  const tierNrr = {
    Starter: nrr(starter),
    Growth: nrr(growth),
    Enterprise: nrr(enterprise),
  };

  const totalStart = rows.reduce((sum, row) => sum + row.mrr, 0);
  const share = {
    Starter: (starter.reduce((sum, row) => sum + row.mrr, 0) / totalStart) * 100,
    Growth: (growth.reduce((sum, row) => sum + row.mrr, 0) / totalStart) * 100,
    Enterprise: (enterprise.reduce((sum, row) => sum + row.mrr, 0) / totalStart) * 100,
  };

  const band = rows.filter((row) => row.integrations <= 2);
  const bandChurn = (band.filter((row) => row.churned).length / band.length) * 100;
  const earlyChurners = rows.filter(
    (row) =>
      row.churned &&
      row.churn_date !== null &&
      days(row.start_date, row.churn_date) <= COHORT_WINDOW_DAYS,
  ).length;

  return {
    seed,
    allNrr: nrr(rows),
    tierNrr,
    share,
    growthLowest: tierNrr.Growth < tierNrr.Starter && tierNrr.Growth < tierNrr.Enterprise,
    bandChurn,
    bandAccounts: band.length,
    earlyChurners,
    churned: rows.filter((row) => row.churned).length,
  };
});

rmSync(work, { recursive: true, force: true });

const count = (predicate: (row: (typeof results)[number]) => boolean): number =>
  results.filter(predicate).length;
const range = (values: number[]): string =>
  `${Math.min(...values).toFixed(1)}-${Math.max(...values).toFixed(1)}`;

console.log(`Seeds ${seeds[0]}-${seeds[seeds.length - 1]} (${results.length} runs)`);
for (const row of results) {
  console.log(
    `  ${row.seed}  NRR ${row.allNrr.toFixed(1)}%  tier ${row.tierNrr.Starter.toFixed(
      1,
    )}/${row.tierNrr.Growth.toFixed(1)}/${row.tierNrr.Enterprise.toFixed(
      1,
    )}  Growth lowest ${row.growthLowest ? 'yes' : 'no '}  0-2 band ${row.bandChurn.toFixed(
      1,
    )}% of ${row.bandAccounts}  early churners ${row.earlyChurners}/${row.churned}`,
  );
}

console.log('');
console.log(`Growth lowest NRR: ${count((row) => row.growthLowest)}/${results.length}`);
console.log(
  `0-2 band churn 22-24%: ${count(
    (row) => row.bandChurn >= 22 && row.bandChurn <= 24,
  )}/${results.length} (range ${range(results.map((row) => row.bandChurn))}%)`,
);
console.log(
  `All-account NRR 103-106%: ${count(
    (row) => row.allNrr >= 103 && row.allNrr <= 106,
  )}/${results.length} (range ${range(results.map((row) => row.allNrr))}%)`,
);
console.log(
  `Enterprise share 50-60%: ${count(
    (row) => row.share.Enterprise >= 50 && row.share.Enterprise <= 60,
  )}/${results.length} (range ${range(results.map((row) => row.share.Enterprise))}%)`,
);
console.log(
  `At least one churner inside the 12 month window: ${count((row) => row.earlyChurners > 0)}/${
    results.length
  }`,
);
