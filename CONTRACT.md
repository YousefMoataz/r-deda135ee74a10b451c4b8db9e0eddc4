# Data and functions

Card: `{ id, grouped, rows: [row, ...] }`. Row: `{ id, kind, parts: [part, ...] }`, kind `SINGLE`, `MADE` or `OUTSIDE`. `parts` can be missing
and can hold `null`. Part: `{ id, owner, size, price, mark, number }`.
Sample: `{ id: 'c1', rows: [{ id: 'r1', kind: 'SINGLE', parts: [{ id: 'a', owner: 's', size: 2, price: 57 }] }] }`

`lib/rules.js` (a stand-in; use it, do not change or copy it: another program delivers the real one with the same signatures and more rules).
None of the three throws or changes anything. `cards` is the list of all cards.
- `keepsParts(card, row, to, cards)`: `true` when the row keeps all its parts on the change to the kind `to`, otherwise `false`.
  The sample, `'OUTSIDE'`: `true`; `'MADE'`: `false`.
- `heldParts(card, row, cards)`: list of the parts of the row that hold it in its kind, `[]` when there are none.
  The sample: `[]`; with `mark: 'SENT', number: 'N-1'` on the part: that part, in a list.
- `refusal(card, action, payload, cards)`: `null`, or an object that says why the action is refused. The action here is `'set-kind'`, its payload
  `{ rowId, to }`. The sample, to `'MADE'`: `{ error: 'Refused: money is owed.' }`; to `'OUTSIDE'`: `null`.
It does not know about held parts: ask `heldParts` as well.

`lib/question.js`:
- `switchQuestion(card, row, to, cards)`: the text to ask before the row becomes `to`, or `null` when nothing is asked.

`lib/change.js`:
- `changeKind(card, row, to, cards, screen)`: what a button does. `screen` holds four functions:
  - `ask(text)`: `true` for yes, `false` for no, at once.
  - `send(cardId, rowId, to)`: makes the change; a promise of the changed card. A refusal rejects with an `Error` whose `message` is for the user.
  - `show(card)`: shows the changed card.
  - `tell(text)`: shows a message to the user.
