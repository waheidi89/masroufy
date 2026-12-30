import { cycles, paymentsIn, received, dayTotals, categoryTotals, sum } from './ledger.js';

// Everything the report shows about the running salary month.
export function reportData(state, today) {
  const c = cycles(state.salaries).at(-1);
  const inside = paymentsIn(state.payments, c).sort((a, b) => a.date.localeCompare(b.date));
  const days = dayTotals(state.payments, c, today);
  const spent = sum(inside);
  const methods = ['cash', 'card', 'transfer']
    .map(method => ({ method, total: sum(inside.filter(p => p.method === method)) }))
    .filter(m => m.total > 0).sort((a, b) => b.total - a.total);
  return {
    start: c.start, end: days.at(-1).date, salary: c.salary, spent, income: received(state, c), remaining: c.salary + received(state, c) - spent,
    incomes: paymentsIn(state.incomes ?? [], c).sort((a, b) => a.date.localeCompare(b.date)), days, methods, payments: inside,
    categories: categoryTotals(inside).map(x => ({ ...x, share: Math.round((x.total / spent) * 100) })),
    topDay: spent ? days.reduce((a, b) => (b.total > a.total ? b : a)) : null,
  };
}
