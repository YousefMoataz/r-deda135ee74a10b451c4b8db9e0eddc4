// Stand-in, see CONTRACT.md. Do not change or copy it.
const list = (v) => (Array.isArray(v) ? v.filter(p => p && typeof p === 'object') : []);
const blank = (p) => [undefined, null, ''].includes(p.mark);
const owed = (p) => Boolean(p.owner) && p.size * p.price > 0 && p.mark !== 'NEW';

export const heldParts = (card, row, cards) => list(row.parts).filter(p => p.number && p.mark !== 'NEW');

export const keepsParts = (card, row, to, cards) => {
  const due = list(row.parts).filter(owed);
  return to === 'OUTSIDE' && !card.grouped && row.kind === 'SINGLE' && due.length > 0 && due.every(blank) && !heldParts(card, row, cards).length;
};

export const refusal = (card, action, payload, cards) => {
  if (action !== 'set-kind' || card.grouped) return null;
  const row = list(card.rows).find(r => r.id === payload.rowId);
  if (!row || (payload.to !== 'SINGLE' && row.kind !== 'SINGLE') || keepsParts(card, row, payload.to, cards)) return null;
  return list(row.parts).some(owed) ? { error: 'Refused: money is owed.' } : null;
};
