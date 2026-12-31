import { switchQuestion } from './question.js';

const REFUSAL_MESSAGE = 'The kind of this row could not be changed.';

export const changeKind = async (card, row, to, cards, { ask, send, show, tell }) => {
  const question = switchQuestion(card, row, to, cards);
  if (question && !ask(question)) return;

  let changedCard;
  try {
    changedCard = await send(card.id, row.id, to);
  } catch (error) {
    tell(error?.message || REFUSAL_MESSAGE);
    return;
  }
  show(changedCard);
};
