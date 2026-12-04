import test from 'node:test';
import assert from 'node:assert/strict';
import { churnFootnote } from '../src/lib/format.ts';

test('an empty view gets a plain sentence instead of a percentage of nothing', () => {
  assert.equal(churnFootnote(0, 0), 'No accounts in view.');
});

test('a populated view reports the churned share', () => {
  assert.equal(churnFootnote(29, 180), '16.1% of accounts in view are churned.');
  assert.equal(churnFootnote(0, 12), '0.0% of accounts in view are churned.');
});
