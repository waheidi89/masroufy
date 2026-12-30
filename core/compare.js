import { sum } from './ledger.js';

export function compareSets(a, b) {
  const m = new Map();
  for (const [list, side] of [[a, 'a'], [b, 'b']])
    for (const p of list) {
      const row = m.get(p.category) ?? { category: p.category, a: 0, b: 0 };
      row[side] += p.amount;
      m.set(p.category, row);
    }
  const totalA = sum(a), totalB = sum(b);
  return { totalA, totalB, diff: totalA - totalB, byCategory: [...m.values()].sort((x, y) => y.a + y.b - x.a - x.b) };
}
