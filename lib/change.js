import { switchQuestion } from './question.js';

export const changeKind = (card, row, to, cards, { ask, send, show, tell }) => {
  const question = switchQuestion(card, row, to, cards);
  if (question && !ask(question)) return;
  send(card.id, row.id, to).then(show);
};
