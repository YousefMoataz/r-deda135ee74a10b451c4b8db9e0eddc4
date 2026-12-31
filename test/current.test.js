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

const KEEPS = 'Switching to Outside keeps the parts of this row, because money is still owed on them. Continue?';
const REFUSED_OUTSIDE = 'Switching to Outside is expected to be refused, because a part of this row is already ordered or money is owed on it. Try anyway?';
const REFUSED_MADE = 'Switching to Made is expected to be refused, because a part of this row is already ordered or money is owed on it. Try anyway?';
const GONE_MADE = 'Switching to Made will remove the automatically generated mirror component. Continue?';

const questionFor = (parts, to = 'OUTSIDE', { kind = 'SINGLE', grouped = false } = {}) => {
  const c = { id: 'c1', grouped, rows: [{ id: 'r1', kind, parts }] };
  return switchQuestion(c, c.rows[0], to, [c]);
};

test('switch questions follow keep, refusal, and removal priority for both destinations', () => {
  const owed = { id: 'a', owner: 's', size: 2, price: 57 };
  assert.equal(questionFor([owed]), KEEPS);
  assert.equal(questionFor([owed], 'MADE'), REFUSED_MADE);
  assert.equal(questionFor([{ id: 'a', mark: 'NEW' }], 'OUTSIDE'), GONE);
  assert.equal(questionFor([{ id: 'a', mark: 'NEW' }], 'MADE'), GONE_MADE);
});

test('held parts refuse even when no money is owed', () => {
  assert.equal(questionFor([{ id: 'a', number: 'N-1', mark: 'SENT' }]), REFUSED_OUTSIDE);
});

test('money owed refuses without a held part', () => {
  assert.equal(questionFor([{ id: 'a', owner: 's', size: 1, price: 10 }], 'MADE'), REFUSED_MADE);
});

test('only a held member of several parts is enough to expect refusal', () => {
  assert.equal(questionFor([
    { id: 'a', mark: 'NEW' },
    { id: 'b', number: 'N-2', mark: 'SENT' },
    { id: 'c', mark: 'NEW' },
  ]), REFUSED_OUTSIDE);
});

test('null parts are ignored and empty or absent parts, grouped cards, and non-SINGLE rows ask nothing', () => {
  assert.equal(questionFor([null, { id: 'a', mark: 'NEW' }]), GONE);
  assert.equal(questionFor([null]), GONE);
  assert.equal(questionFor(undefined), null);
  assert.equal(questionFor([{ id: 'a' }], 'OUTSIDE', { grouped: true }), null);
  assert.equal(questionFor([{ id: 'a' }], 'OUTSIDE', { kind: 'MADE' }), null);
  assert.equal(questionFor([{ id: 'a' }], 'SINGLE'), null);
});

test('a declined question has no side effects, and no question sends immediately', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]), events = [];
  const screen = {
    ask: (text) => { events.push(['ask', text]); return false; },
    send: (...args) => { events.push(['send', ...args]); return Promise.resolve('changed'); },
    show: (value) => events.push(['show', value]),
    tell: (value) => events.push(['tell', value]),
  };
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], screen);
  assert.deepEqual(events, [['ask', GONE]]);

  const noQuestion = { ...screen, ask: () => { throw new Error('ask should not run'); } };
  await changeKind(c, c.rows[0], 'SINGLE', [c], noQuestion);
  assert.deepEqual(events, [['ask', GONE], ['send', 'c1', 'r1', 'SINGLE'], ['show', 'changed']]);
});

test('send refusal tells the exact message once; missing and empty messages use the fallback', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]);
  for (const rejected of [new Error('specific refusal'), new Error(), { message: '' }]) {
    const events = [];
    await changeKind(c, c.rows[0], 'OUTSIDE', [c], {
      ask: () => true,
      send: () => Promise.reject(rejected),
      show: (value) => events.push(['show', value]),
      tell: (value) => events.push(['tell', value]),
    });
    assert.deepEqual(events, [['tell', rejected.message || 'The kind of this row could not be changed.']]);
  }
});

test('a synchronous send throw is reported, and a show error is not told as a refusal', async () => {
  const c = make([{ id: 'a', mark: 'NEW' }]), events = [];
  await changeKind(c, c.rows[0], 'OUTSIDE', [c], {
    ask: () => true,
    send: () => { events.push('send'); throw new Error('thrown now'); },
    show: () => events.push('show'),
    tell: (value) => events.push(['tell', value]),
  });
  assert.deepEqual(events, ['send', ['tell', 'thrown now']]);

  const showError = new Error('display failed');
  await assert.rejects(changeKind(c, c.rows[0], 'OUTSIDE', [c], {
    ask: () => true,
    send: async () => 'changed',
    show: () => { throw showError; },
    tell: (value) => events.push(['tell', value]),
  }), showError);
  assert.deepEqual(events, ['send', ['tell', 'thrown now']]);
});
