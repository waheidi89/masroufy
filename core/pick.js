import { cycles, paymentsIn, sum } from './ledger.js';

// Total of the chosen days; a share of salary only when they fall in one salary month.
export function sumDays(state, dates) {
  const chosen = new Set(dates);
  const total = sum(state.payments.filter(p => chosen.has(p.date)));
  const days = [...chosen].map(date => ({ date }));
  const cycle = days.length ? cycles(state.salaries).find(c => paymentsIn(days, c).length === days.length) : undefined;
  return { count: chosen.size, total, salary: cycle?.salary ?? null, share: cycle ? Math.round((total / cycle.salary) * 100) : null };
}

export const tankLevel = (left, salary) => Math.min(1, Math.max(0, left / salary));
export const greetingKey = hour => (hour >= 4 && hour < 12 ? 'morning' : 'evening');

export function displayName({ lang, nameAr, nameEn, name }) {
  const order = lang === 'ar' ? [nameAr, nameEn, name] : [nameEn, nameAr, name];
  return order.map(n => n?.trim()).find(Boolean) ?? '';
}

// Whether a tap landed beyond a window's edges.
export const isOutside = (box, x, y) => x < box.left || x > box.right || y < box.top || y > box.bottom;

// A form drawn for one state still fits another when nothing it shows has changed.
export const sameSetup = (a, b) => ['lang', 'categories', 'salaries'].every(k => a[k] === b[k]);
