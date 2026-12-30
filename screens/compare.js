import { icon } from '../icons.js';
import { h, money, bars, catName, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { cycles, dayTotals, paymentsIn, localDate, sum } from '../core/ledger.js';
import { compareSets } from '../core/compare.js';

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, today = localDate(new Date()), all = cycles(state.salaries);
  const v = (ctx.cmp ??= { mode: 'days', month: null, picked: [] });
  const month = Math.min(v.month ?? all.length - 1, all.length - 1);
  root.append(h('div', { class: 'seg' }, [['days', 'byDays'], ['months', 'byMonths']].map(([m, k]) =>
    h('button', { 'aria-pressed': String(v.mode === m), onclick: () => { ctx.cmp = { mode: m, month: v.month, picked: [] }; ctx.render(); } }, t(k, L)))));

  let items;
  if (v.mode === 'days') {
    root.append(h('label', {}, t('month', L), h('select', { value: String(month), onchange: e => { v.month = Number(e.target.value); v.picked = []; ctx.render(); } },
      all.map((c, i) => h('option', { value: i }, dateLabel(c.start, L))))));
    items = dayTotals(state.payments, all[month], today).map(d => ({ key: d.date, total: d.total, label: dateLabel(d.date, L), short: d.date.slice(8), list: () => state.payments.filter(p => p.date === d.date) }));
  } else {
    items = all.map(c => ({ key: c.start, total: sum(paymentsIn(state.payments, c)), label: dateLabel(c.start, L), short: c.start.slice(5, 7), list: () => paymentsIn(state.payments, c) }));
  }
  if (items.length < 2) { root.append(h('p', { class: 'sub' }, t('needTwo', L))); return; }

  const max = Math.max(1, ...items.map(x => x.total));
  const columns = h('div', { class: 'columns', onscroll: e => { v.scroll = e.target.scrollLeft; } }, items.map(x => h('button', {
    'aria-pressed': String(v.picked.includes(x.key)), 'aria-label': `${x.label}: ${money(x.total, ctx)}`,
    onclick: () => { v.picked = v.picked.includes(x.key) ? v.picked.filter(k => k !== x.key) : [...v.picked, x.key].slice(-2); ctx.render(); },
  }, h('i', { style: `height:${(x.total / max) * 120}px` }), h('small', { class: 'num' }, x.short))));
  root.append(columns);
  columns.scrollLeft = v.scroll ?? 0;

  const chosen = v.picked.map(k => items.find(x => x.key === k)).filter(Boolean).sort((a, b) => a.key.localeCompare(b.key));
  if (chosen.length < 2) {
    root.append(h('p', { class: 'sub' }, chosen.length ? `${chosen[0].label}: ${money(chosen[0].total, ctx)}. ${t('pickTwo', L)}` : t('pickTwo', L)));
    return;
  }
  const r = compareSets(chosen[0].list(), chosen[1].list());
  root.append(
    h('div', { class: 'pair' }, chosen.map((x, i) => h('p', {}, h('i', { class: `key s${i}` }), x.label, h('b', { class: 'num' }, money(x.total, ctx))))),
    h('p', {}, `${t('difference', L)}: ${money(Math.abs(r.diff), ctx)}`),
    bars(r.byCategory.map(c => ({ label: [icon(c.category), catName(c.category, ctx)], values: [c.a, c.b] })), ctx));
}
