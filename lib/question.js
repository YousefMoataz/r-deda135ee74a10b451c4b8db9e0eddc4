import { heldParts, keepsParts, refusal } from './rules.js';

const NAMES = { OUTSIDE: 'Outside', MADE: 'Made' };

export const switchQuestion = (card, row, to, cards) => {
  if (!NAMES[to] || row.kind !== 'SINGLE' || !row.parts?.length || card.grouped) return null;
  if (keepsParts(card, row, to, cards)) return 'Switching to Outside keeps the parts of this row, because money is still owed on them. Continue?';
  if (heldParts(card, row, cards).length || refusal(card, 'set-kind', { rowId: row.id, to }, cards) !== null) {
    return `Switching to ${NAMES[to]} is expected to be refused, because a part of this row is already ordered or money is owed on it. Try anyway?`;
  }
  return `Switching to ${NAMES[to]} will remove the automatically generated mirror component. Continue?`;
};
