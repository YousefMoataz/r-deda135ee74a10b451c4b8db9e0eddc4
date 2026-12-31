import { switchQuestion } from './question.js';

export const changeKind = async (card, row, to, cards, { ask, send, show, tell }) => {
  const question = switchQuestion(card, row, to, cards);
  if (question && !ask(question)) return;
  let changed;
  try {
    changed = await send(card.id, row.id, to);
  } catch (error) {
    const message = error?.message;
    tell(message == null || message === '' ? 'The kind of this row could not be changed.' : message);
    return;
  }
  show(changed);
};
