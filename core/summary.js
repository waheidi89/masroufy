import { cycles, paymentsIn, received, sum, dayTotals, categoryTotals } from './ledger.js';

export function summarize(state, i, today) {
  const all = cycles(state.salaries), c = all[i];
  const inside = paymentsIn(state.payments, c);
  const days = dayTotals(state.payments, c, today);
  let value = c.salary;
  const extra = paymentsIn(state.incomes ?? [], c), income = received(state, c);
  const balance = days.map(d => ({ date: d.date, value: (value += sum(extra.filter(x => x.date === d.date)) - d.total) }));
  let vsPrevious = null;
  if (i > 0) {
    let before = dayTotals(state.payments, all[i - 1], today);
    // A running month is compared with the same number of days of the one before.
    if (c.end === null) before = before.slice(0, days.length);
    vsPrevious = sum(inside) - before.reduce((t, d) => t + d.total, 0);
  }
  return { spent: sum(inside), income, remaining: c.salary + income - sum(inside), categories: categoryTotals(inside), balance, vsPrevious };
}
