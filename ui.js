import { t } from './i18n.js';
import { formatAmount, formatNumber } from './core/money.js';
import { sum, localDate, followToday } from './core/ledger.js';
import { icon } from './icons.js';

export function h(tag, attrs = {}, ...kids) {
  const svg = ['svg', 'path', 'circle', 'line'].includes(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (tag === 'select' && 'value' in attrs) queueMicrotask(() => { el.value = attrs.value; });
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}

export const money = (v, ctx) => formatAmount(v, ctx.state.lang);
export const catName = (id, ctx) => ctx.state.categories.find(c => c.id === id)?.[ctx.state.lang] ?? (id === 'none' ? t('noCategory', ctx.state.lang) : id);
export const catIcon = (id, ctx) => icon(ctx.state.categories.find(c => c.id === id)?.icon ?? id);
export const dateLabel = (date, lang) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-QA-u-nu-latn-ca-gregory' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d));
};

// A date field that starts on today; refresh() keeps it right after midnight and returns today.
export function dayField(value, min) {
  let day = localDate(new Date()), chosen = value != null;
  const input = h('input', { type: 'date', value: value ?? day, min, max: day, onchange: () => { chosen = true; } });
  const refresh = () => {
    const now = localDate(new Date());
    input.max = now;
    input.value = followToday(input.value, day, now, chosen);
    return day = now;
  };
  input.addEventListener('newday', refresh);
  return { input, refresh };
}

export function receipt(ctx, payments, head, incomes = []) {
  const L = ctx.state.lang;
  return h('div', { class: 'paper' },
    head && h('p', { class: 'paper-head' }, h('b', {}, head.title), h('small', {}, head.date)),
    incomes.length > 0 && h('ul', {}, incomes.map(x => h('li', {},
      h('button', { class: 'line in', onclick: () => ctx.openIncome(x) },
        h('i', { class: 'badge' }, icon('income')),
        h('span', {}, h('b', {}, t('incoming', L)), x.note && h('small', { dir: 'auto' }, x.note)),
        h('span', { class: 'num' }, `+${formatNumber(x.amount)}`))))),
    payments.length === 0 ? incomes.length === 0 && h('p', { class: 'empty' }, t('emptyDay', L)) : h('ul', {}, payments.map(p =>
      h('li', {},
        h('button', { class: 'line', onclick: () => ctx.openEntry(p) },
          h('i', { class: 'badge' }, catIcon(p.category, ctx)),
          h('span', {}, h('b', {}, catName(p.category, ctx)), h('small', {}, [t(p.method, L), p.note].filter(Boolean).join(' - ')),
            p.details && h('small', { class: 'details', dir: 'auto' }, p.details)),
          h('span', { class: 'num' }, formatNumber(p.amount)))))),
    (head ? payments.length > 0 : payments.length > 1) && h('p', { class: 'total' }, h('span', {}, t('total', L)), h('b', { class: 'num' }, head?.total ?? money(sum(payments), ctx))),
    head && h('div', { class: 'barcode', 'aria-hidden': 'true' }));
}

export function bars(rows, ctx) {
  const max = Math.max(1, ...rows.flatMap(r => r.values));
  return h('div', { class: 'cats' }, rows.map(r => h('div', { class: 'cat' },
    h('span', {}, r.label),
    h('div', {}, r.values.map((v, i) => h('div', { class: 'track' },
      h('i', { class: `s${i}`, style: `width:${(v / max) * 100}%` }), h('b', { class: 'num' }, formatNumber(v))))))));
}
