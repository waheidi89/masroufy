import { h, money, bars, catName, catIcon, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { cycles, dayTotals, localDate } from '../core/ledger.js';
import { summarize } from '../core/summary.js';
import { reportButton } from './report.js';
import { sumDays } from '../core/pick.js';
import { formatNumber } from '../core/money.js';

function line(balance, salary, ctx) {
  const rtl = ctx.state.lang === 'ar', W = 300, H = 140;
  const top = Math.max(salary, ...balance.map(d => d.value)), low = Math.min(0, ...balance.map(d => d.value));
  const x = i => { const f = (i / balance.length) * W; return rtl ? W - f : f; };
  const y = v => ((top - v) / (top - low || 1)) * H;
  let d = `M${x(0)} ${y(salary)}`;
  balance.forEach((p, i) => { d += `V${y(p.value)}H${x(i + 1)}`; });
  const readout = h('p', { class: 'sub' }, `${dateLabel(balance.at(-1).date, ctx.state.lang)}: ${money(balance.at(-1).value, ctx)}`);
  const cross = h('line', { class: 'cross', y1: 0, y2: H, x1: 0, x2: 0, visibility: 'hidden' });
  const point = e => {
    const box = e.currentTarget.getBoundingClientRect();
    let f = (e.clientX - box.left) / box.width;
    if (rtl) f = 1 - f;
    const i = Math.max(0, Math.min(balance.length - 1, Math.floor(f * balance.length)));
    const mid = (x(i) + x(i + 1)) / 2;
    cross.setAttribute('visibility', 'visible'); cross.setAttribute('x1', mid); cross.setAttribute('x2', mid);
    readout.textContent = `${dateLabel(balance[i].date, ctx.state.lang)}: ${money(balance[i].value, ctx)}`;
  };
  return [h('p', { class: 'sub scale' }, `${t('salary', ctx.state.lang)}: ${money(salary, ctx)}`), h('svg', { viewBox: `0 -4 ${W} ${H + 8}`, class: 'chart', role: 'img', 'aria-label': t('balanceByDay', ctx.state.lang), onpointerdown: point, onpointermove: point },
    h('line', { class: 'axis', x1: 0, x2: W, y1: y(0), y2: y(0) }), cross,
    h('path', { d, pathLength: 1, class: 'draw' })), h('p', { class: 'sub scale' }, money(low, ctx)), readout];
}

// Tap several days of the month to see what they cost together.
function dayPicker(ctx, days) {
  const L = ctx.state.lang;
  const picked = (ctx.sumPicked ??= new Set());
  const amount = h('b', { class: 'num' }), info = h('span', {});
  const clear = h('button', { class: 'quiet', onclick: () => {
    picked.clear();
    grid.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
    update();
  } }, t('clearPick', L));
  function update() {
    const r = sumDays(ctx.state, picked);
    amount.textContent = money(r.total, ctx);
    info.textContent = !r.count ? t('pickHint', L)
      : `${t('pickedDays', L)} ${r.count}${r.share === null ? '' : ` - \u2066${r.share}%\u2069 ${t('ofSalary', L)} ${money(r.salary, ctx)}`}`;
    clear.hidden = !r.count;
  }
  const grid = h('div', { class: 'daygrid' }, days.map(d => {
    const button = h('button', { 'aria-pressed': String(picked.has(d.date)), 'aria-label': `${dateLabel(d.date, L)}: ${money(d.total, ctx)}`,
      onclick: () => {
        if (!picked.delete(d.date)) picked.add(d.date);
        button.setAttribute('aria-pressed', String(picked.has(d.date)));
        update();
      } }, h('b', {}, String(Number(d.date.slice(8)))), h('small', { class: 'num' }, d.total ? formatNumber(d.total).replace(/\.00$/, '') : '-'));
    return button;
  }));
  update();
  return h('section', { class: 'card' }, h('h2', {}, t('addUp', L)), grid,
    h('div', { class: 'picktotal', role: 'status' }, amount, info), clear);
}

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, today = localDate(new Date()), all = cycles(state.salaries);
  const i = Math.min(ctx.month ?? all.length - 1, all.length - 1);
  const s = summarize(state, i, today);
  const versus = s.vsPrevious === null ? '' : s.vsPrevious === 0 ? t('same', L)
    : `${t(s.vsPrevious > 0 ? 'more' : 'less', L)} ${money(Math.abs(s.vsPrevious), ctx)}`;
  root.append(
    reportButton(ctx),
    h('label', {}, t('month', L), h('select', { value: String(i), onchange: e => { ctx.month = Number(e.target.value); ctx.sumPicked?.clear(); ctx.render(); } },
      all.map((c, k) => h('option', { value: k }, dateLabel(c.start, L))))),
    h('p', {}, t('spent', L)), h('p', { class: 'big num' }, h('bdi', {}, money(s.spent, ctx))),
    h('p', { class: `sub${s.remaining < 0 ? ' negative' : ''}` }, `${t('remaining', L)}: ${money(s.remaining, ctx)}`),
    s.income ? h('p', { class: 'sub' }, `${t('incomingTotal', L)}: ${money(s.income, ctx)}`) : '',
    versus ? h('p', {}, `${versus}${all[i].end === null ? ' ' + t('sameSpan', L) : ''}`) : '',
    dayPicker(ctx, dayTotals(state.payments, all[i], today)),
    h('h2', {}, t('whereTo', L)),
    bars(s.categories.map(c => ({ label: [catIcon(c.category, ctx), catName(c.category, ctx)], values: [c.total] })), ctx),
    h('h2', {}, t('balanceByDay', L)), ...line(s.balance, all[i].salary, ctx));
}
