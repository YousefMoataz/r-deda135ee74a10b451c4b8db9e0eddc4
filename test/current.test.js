import test from 'node:test';
import assert from 'node:assert/strict';
import { switchQuestion } from '../lib/question.js';
import { changeKind } from '../lib/change.js';

const GONE = 'Switching to Outside will remove the automatically generated mirror component. Continue?';
const make = (parts, kind = 'SINGLE') => ({ id: 'c1', rows: [{ id: 'r1', kind, parts }] });

test('the question', () => {
  const c = make([{ id: 'a', mark: 'NEW' }]);
  assert.equal(switchQuestion(c, c.rows[0], 'OUTSIDE', [c]), GONE);
  const k = make([{ id: 'a', owner: 's', size: 2, price: 57 }]);
  assert.equal(switchQuestion(k, k.rows[0], 'OUTSIDE', [k]), 'Switching to Outside keeps the parts of this row, because money is still owed on them. Continue?');
  assert.equal(switchQuestion(k, k.rows[0], 'SINGLE', [k]), null);
});

test('a yes sends the change and shows the new card, a no sends nothing', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]), seen = [];
  const screen = (yes) => ({ ask: (t) => { seen.push(t); return yes; }, send: async (...a) => { seen.push(a); return 'new card'; }, show: (n) => seen.push(n), tell: (t) => seen.push('told ' + t) });
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(false));
  assert.deepEqual(seen, [GONE]);
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(true));
  await new Promise(r => setImmediate(r));
  assert.deepEqual(seen, [GONE, GONE, ['c1', 'r1', 'OUTSIDE'], 'new card']);
});
