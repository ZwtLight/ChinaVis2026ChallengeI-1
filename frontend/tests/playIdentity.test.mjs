// Run from frontend with Node 22.6+ using node --experimental-strip-types --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayLabel, playResolver } from '../src/lib/playIdentity.ts';

const catalog = [
  {id: '1001001', name: '空城计'},
  {id: '4001001', name: '空城计'},
  {id: '14003003', name: '空城计'},
  {id: '1001002', name: '洪羊洞'},
];

test('labels use trailing digits without modifying data or combining editions', () => {
  const label = createPlayLabel(catalog);
  assert.deepEqual(catalog.map(p => label(p.id)),
    ['空城计(1001)', '空城计(1001)', '空城计(3003)', '洪羊洞']);
  assert.equal(catalog[0].name, '空城计');
});

test('padded IDs synchronize in both directions even for colliding labels', () => {
  const local = catalog.map(p => ({ ...p, id: '0' + p.id })).reverse();
  const toLocal = playResolver(catalog, local);
  const toGlobal = playResolver(local, catalog);
  for (const p of catalog) assert.equal(toGlobal(toLocal(p.id)), p.id);
});

test('ambiguous titles never select the first edition by accident', () => {
  const resolve = playResolver(catalog, [{ id: 'a', name: '空城计' }, { id: 'b', name: '洪羊洞' }]);
  assert.equal(resolve('1001001'), undefined);
  assert.equal(resolve('1001002'), 'b');
  assert.equal(resolve('unknown'), undefined);
});
