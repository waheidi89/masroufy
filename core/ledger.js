const pad = n => String(n).padStart(2, '0');
export const localDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function shiftDate(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + days));
}

export const upsertSalary = (salaries, s) =>
  [...salaries.filter(x => x.date !== s.date), s].sort((a, b) => a.date.localeCompare(b.date));

export const cycles = salaries => salaries.map((s, i) => ({
  start: s.date,
  end: salaries[i + 1] ? shiftDate(salaries[i + 1].date, -1) : null,
  salary: s.amount,
}));

export const paymentsIn = (payments, c) =>
  payments.filter(p => p.date >= c.start && (c.end === null || p.date <= c.end));

export const sum = payments => payments.reduce((t, p) => t + p.amount, 0);
// Money someone else sent: it adds to the salary month it arrived in.
export const received = (state, c) => sum(paymentsIn(state.incomes ?? [], c));
export const remaining = (payments, c) => c.salary - sum(paymentsIn(payments, c));

export function dayTotals(payments, c, today) {
  const inside = paymentsIn(payments, c);
  // A finished month runs to its end; the current one to today or its latest entry.
  const last = c.end ?? inside.reduce((m, p) => (p.date > m ? p.date : m), today);
  const out = [];
  for (let date = c.start; date <= last; date = shiftDate(date, 1))
    out.push({ date, total: sum(inside.filter(p => p.date === date)) });
  return out;
}

export function categoryTotals(payments) {
  const m = new Map();
  for (const p of payments) m.set(p.category, (m.get(p.category) ?? 0) + p.amount);
  return [...m].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

export const pickCategory = (categories, wanted) =>
  wanted ?? (categories.find(c => !c.hidden) ?? categories.find(c => !c.deleted))?.id ?? 'none';

// The last salary stays, and no payment may end up before the first one.
export function canDeleteSalary(state, date) {
  const rest = state.salaries.filter(s => s.date !== date);
  return rest.length > 0 && [...state.payments, ...(state.incomes ?? [])].every(p => p.date >= rest[0].date);
}

// Returns the new list, or why the change cannot be made.
export function editSalary({ salaries, payments, incomes = [] }, oldDate, next) {
  const rest = salaries.filter(s => s.date !== oldDate);
  if (rest.some(s => s.date === next.date)) return { error: 'salaryTaken' };
  const all = upsertSalary(rest, next);
  return [...payments, ...incomes].every(p => p.date >= all[0].date) ? { salaries: all } : { error: 'salaryLate' };
}

// A form left open past midnight: a date nobody chose follows the calendar.
export const followToday = (value, opened, now, chosen) => (!chosen && value === opened ? now : value);

export const salaryProblem = (amount, date, today) =>
  amount === null ? 'badAmount' : !date || date > today ? 'badSalaryDate' : null;
