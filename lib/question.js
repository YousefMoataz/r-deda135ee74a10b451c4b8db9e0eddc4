import { keepsParts } from './rules.js';

const NAMES = { OUTSIDE: 'Outside', MADE: 'Made' };

export const switchQuestion = (card, row, to, cards) => {
  if (!NAMES[to] || row.kind !== 'SINGLE' || !row.parts?.length || card.grouped) return null;
  if (keepsParts(card, row, to, cards)) return 'Switching to Outside keeps the parts of this row, because money is still owed on them. Continue?';
  return `Switching to ${NAMES[to]} will remove the automatically generated mirror component. Continue?`;
};
