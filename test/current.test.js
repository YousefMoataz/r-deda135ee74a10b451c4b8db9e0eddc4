import test from 'node:test';
import assert from 'node:assert/strict';
import { switchQuestion } from '../lib/question.js';
import { changeKind } from '../lib/change.js';

const GONE = 'Switching to Outside will remove the automatically generated mirror component. Continue?';
const REFUSED = (name) => `Switching to ${name} is expected to be refused, because a part of this row is already ordered or money is owed on it. Try anyway?`;
const KEPT = 'Switching to Outside keeps the parts of this row, because money is still owed on them. Continue?';
const make = (parts, kind = 'SINGLE') => ({ id: 'c1', rows: [{ id: 'r1', kind, parts }] });

test('the question', () => {
  const c = make([{ id: 'a', mark: 'NEW' }]);
  assert.equal(switchQuestion(c, c.rows[0], 'OUTSIDE', [c]), GONE);
  const k = make([{ id: 'a', owner: 's', size: 2, price: 57 }]);
  assert.equal(switchQuestion(k, k.rows[0], 'OUTSIDE', [k]), KEPT);
  assert.equal(switchQuestion(k, k.rows[0], 'SINGLE', [k]), null);
});

test('questions choose keep, expected refusal, or removal for both target kinds', () => {
  const free = make([{ id: 'a', mark: 'NEW' }]);
  assert.equal(switchQuestion(free, free.rows[0], 'OUTSIDE', [free]), GONE);
  assert.equal(switchQuestion(free, free.rows[0], 'MADE', [free]), 'Switching to Made will remove the automatically generated mirror component. Continue?');

  const money = make([{ id: 'a', owner: 's', size: 2, price: 57 }]);
  assert.equal(switchQuestion(money, money.rows[0], 'OUTSIDE', [money]), KEPT);
  assert.equal(switchQuestion(money, money.rows[0], 'MADE', [money]), REFUSED('Made'));

  const held = make([{ id: 'a', mark: 'SENT', number: 'N-1' }]);
  assert.equal(switchQuestion(held, held.rows[0], 'OUTSIDE', [held]), REFUSED('Outside'));
});

test('held part, money owed, mixed parts, null parts, and empty parts are handled', () => {
  const heldNoMoney = make([{ id: 'a', mark: 'SENT', number: 'N-1', price: 0 }]);
  assert.equal(switchQuestion(heldNoMoney, heldNoMoney.rows[0], 'MADE', [heldNoMoney]), REFUSED('Made'));

  const moneyNoHeld = make([{ id: 'a', owner: 's', size: 2, price: 57 }]);
  assert.equal(switchQuestion(moneyNoHeld, moneyNoHeld.rows[0], 'MADE', [moneyNoHeld]), REFUSED('Made'));

  const mixed = make([{ id: 'a', mark: 'NEW' }, { id: 'b', mark: 'SENT', number: 'N-2' }]);
  assert.equal(switchQuestion(mixed, mixed.rows[0], 'MADE', [mixed]), REFUSED('Made'));

  const withNull = make([null, { id: 'a', mark: 'NEW' }]);
  assert.equal(switchQuestion(withNull, withNull.rows[0], 'OUTSIDE', [withNull]), GONE);
  assert.equal(switchQuestion(make([]), make([], 'SINGLE').rows[0], 'OUTSIDE', []), null);
});

test('grouped cards, non-SINGLE rows, and SINGLE target ask no question', () => {
  const grouped = make([{ id: 'a', mark: 'NEW' }]); grouped.grouped = true;
  assert.equal(switchQuestion(grouped, grouped.rows[0], 'OUTSIDE', [grouped]), null);
  const otherKind = make([{ id: 'a', mark: 'NEW' }], 'MADE');
  assert.equal(switchQuestion(otherKind, otherKind.rows[0], 'OUTSIDE', [otherKind]), null);
  const singleTarget = make([{ id: 'a', mark: 'NEW' }]);
  assert.equal(switchQuestion(singleTarget, singleTarget.rows[0], 'SINGLE', [singleTarget]), null);
});

test('a yes sends the change and shows the new card, a no sends nothing', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]), seen = [];
  const screen = (yes) => ({ ask: (t) => { seen.push(t); return yes; }, send: async (...a) => { seen.push(a); return 'new card'; }, show: (n) => seen.push(n), tell: (t) => seen.push('told ' + t) });
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(false));
  assert.deepEqual(seen, [GONE]);
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(true));
  assert.deepEqual(seen, [GONE, GONE, ['c1', 'r1', 'OUTSIDE'], 'new card']);
});

test('no question sends at once and send refusals are told exactly once', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]);
  const calls = [];
  const screen = (send) => ({ ask: () => { calls.push('ask'); return true; }, send, show: (card) => calls.push(['show', card]), tell: (text) => calls.push(['tell', text]) });

  await changeKind(c, c.rows[0], 'SINGLE', [c], screen(async (...args) => { calls.push(['send', ...args]); return 'changed'; }));
  assert.deepEqual(calls, [['send', 'c1', 'r1', 'SINGLE'], ['show', 'changed']]);

  calls.length = 0;
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(async () => { throw new Error('Refused by service'); }));
  assert.deepEqual(calls, ['ask', ['tell', 'Refused by service']]);

  calls.length = 0;
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(async () => { throw new Error(''); }));
  assert.deepEqual(calls, ['ask', ['tell', 'The kind of this row could not be changed.']]);

  calls.length = 0;
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(() => { throw { message: 'Thrown message' }; }));
  assert.deepEqual(calls, ['ask', ['tell', 'Thrown message']]);

  calls.length = 0;
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(async () => { throw { message: 0 }; }));
  assert.deepEqual(calls, ['ask', ['tell', 0]]);

  calls.length = 0;
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen(async () => { throw { message: false }; }));
  assert.deepEqual(calls, ['ask', ['tell', false]]);
});

test('show errors reject the returned promise and are not told as refusals', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]);
  const calls = [];
  await assert.rejects(changeKind(c, c.rows[0], 'SINGLE', [c], {
    ask: () => { calls.push('ask'); return true; },
    send: async () => 'changed',
    show: () => { calls.push('show'); throw new Error('render failed'); },
    tell: (text) => calls.push(['tell', text]),
  }), /render failed/);
  assert.deepEqual(calls, ['show']);
});
