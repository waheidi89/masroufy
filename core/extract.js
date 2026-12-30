import { parseAmount } from './money.js';

// A currency mark, not the start of another word such as رقم.
const MARK = /(?:QAR|QR|ر\.?\s?ق|ريال)(?![A-Za-zء-ي])/gi;
const NUM = '[0-9٠-٩](?:[0-9٠-٩,.٫٬]*[0-9٠-٩])?';
// Pieces of dates, times and masked card numbers are not amounts.
const AFTER = new RegExp(`^\\s*:?\\s*(${NUM})(?![0-9٠-٩/:*-])`);
const BEFORE = new RegExp(`(?<![0-9٠-٩/:*.,-])(${NUM})\\s*$`);
const BALANCE = /balance|\bbal\b|رصيد/gi;
const SPENT = /debit|purchase|paid|spent|خصم|شراء|دفع/i;

function isBalance(before) {
  const last = [...before.matchAll(BALANCE)].at(-1);
  if (!last) return false;
  const between = before.slice(last.index + last[0].length);
  return between.length <= 40 && !SPENT.test(between) && !between.match(MARK);
}

// Only the number beside a currency mark counts, preferring the one after it.
export function extractAmounts(text) {
  const s = text.replace(/\s+/g, ' ');
  const found = [];
  for (const mark of s.matchAll(MARK)) {
    let start = mark.index, raw = s.slice(mark.index + mark[0].length).match(AFTER)?.[1];
    if (!raw) {
      const m = s.slice(0, mark.index).match(BEFORE);
      if (!m) continue;
      raw = m[1];
      start = m.index;
    }
    const v = parseAmount(raw);
    if (v !== null && !isBalance(s.slice(0, start)) && !found.includes(v)) found.push(v);
  }
  return found;
}

export function extractDate(text) {
  const m = text.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const real = new Date(y, mo - 1, d);
  return real.getMonth() === mo - 1 && real.getDate() === d ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
