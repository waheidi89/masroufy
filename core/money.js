const toWestern = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/٫/g, '.').replace(/٬/g, ',');

// Amounts are integer dirhams (1 QAR = 100).
export function parseAmount(text) {
  let s = toWestern(String(text)).trim();
  if (/^(\d+,\d{0,2}|,\d{1,2})$/.test(s)) s = s.replace(',', '.');
  // ".50" and "12." are how a hurried hand types 0.50 and 12.
  s = s.replace(/^\.(?=\d)/, '0.').replace(/^([\d,]+)\.$/, '$1');
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(s)) return null;
  const v = Math.round(Number(s.replace(/,/g, '')) * 100);
  return v > 0 && v <= 1e11 ? v : null;
}

const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatNumber = d => number.format(d / 100);
// Without the isolate, right-to-left text shows the minus sign after the number.
export const formatAmount = (d, lang) => {
  const n = d < 0 && lang === 'ar' ? `\u2066${formatNumber(d)}\u2069` : formatNumber(d);
  return `${n} ${lang === 'ar' ? 'ر.ق' : 'QAR'}`;
};
