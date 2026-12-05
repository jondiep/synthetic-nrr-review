import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

test('the seed sweep reproduces the README seed table', () => {
  const output = execFileSync(process.execPath, ['--import', 'tsx', 'scripts/seed-sweep.ts'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 120_000,
  });

  assert.match(output, /^Seeds 20260304-20260323 \(20 runs\)$/m);
  assert.match(output, /^Growth lowest NRR: 14\/20$/m);
  assert.match(output, /^0-2 band churn 22-24%: 6\/20 \(range 21\.2-26\.5%\)$/m);
  assert.match(output, /^All-account NRR 103-106%: 15\/20 \(range 100\.2-105\.9%\)$/m);
  assert.match(output, /^Enterprise share 50-60%: 18\/20 \(range 54\.3-63\.1%\)$/m);
  assert.match(output, /^At least one churner inside the 12 month window: 20\/20$/m);

  const rows = [
    ['Growth holds the lowest tier NRR', '14 of 20'],
    ['0-2 band churn between 22 and 24 percent', '6 of 20 (range 21.2 to 26.5)'],
    ['All-account NRR between 103 and 106 percent', '15 of 20 (range 100.2 to 105.9)'],
    ['Enterprise share between 50 and 60 percent', '18 of 20 (range 54.3 to 63.1)'],
    ['At least one churner inside the 12 month window', '20 of 20'],
  ];

  for (const [check, value] of rows) {
    assert.ok(
      readme.includes(`| ${check} | ${value} |`),
      `README should state the sweep result: ${check} | ${value}`,
    );
  }
});
