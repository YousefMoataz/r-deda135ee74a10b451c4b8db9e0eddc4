# Task

A screen has buttons that change the kind of a row. The program behind it can refuse the change. Two things are wrong then: the question
before it promises that the part will be removed although the change is going to be refused, and after the refusal the user sees nothing.
`CONTRACT.md` explains the data and the functions.

## 1. `switchQuestion` in `lib/question.js`
A question is asked in the same cases as today; in all others the answer stays `null`. When one is asked, the first line that fits decides:
1. `keepsParts(card, row, to, cards)` is `true`: today's text about keeping the parts, unchanged.
2. `heldParts(card, row, cards)` returns at least one part, **or** `refusal(card, 'set-kind', { rowId: row.id, to }, cards)` returns something
   other than `null`: the text is exactly
   `Switching to <name> is expected to be refused, because a part of this row is already ordered or money is owed on it. Try anyway?`
   where `<name>` is `Outside` or `Made`.
3. Otherwise: today's text about the removal, unchanged.

Let the three functions of `lib/rules.js` decide: hand them the values as you got them, and do not write their rules again.

## 2. `changeKind` in `lib/change.js`
1. A question is asked with `ask`; after a no nothing is sent, shown or told. No question: the change is sent at once.
2. `send` is called once. When it succeeds, `show` gets its answer and `tell` is not called.
3. When `send` rejects or throws, `tell` is called once with the `message` of the error exactly as it came, or with
   `The kind of this row could not be changed.` when there is no message (missing or empty, or nothing was thrown with it). `show` is not called.
4. It returns a promise that is done when all of this is done. It does not reject because of a refused `send`.

An error of `show` is not a refusal: never `tell` it. Nothing handed in is changed.

## Files
Change `lib/question.js` and `lib/change.js` only; add your tests in `test/`. Leave `lib/rules.js` as it is. No packages.

## Done when
`npm test` passes, with your own tests for: each of the three texts, for `OUTSIDE` and for `MADE`; a held part on which no money is owed;
money owed without a held part; several parts, only one of them held; a `null` in `parts`; no parts; a grouped card; a row that is not `SINGLE`;
`to` = `SINGLE`; a yes, a no and no question; a refused change with a message, without one, and a `send` that throws at once.
