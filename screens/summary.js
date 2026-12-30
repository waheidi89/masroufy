import { icon } from '../icons.js';
import { h, money, bars, catName, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { cycles, localDate } from '../core/ledger.js';
import { summarize } from '../core/summary.js';
import { reportButton } from './report.js';

function line(balance, salary, ctx) {
  const rtl = ctx.state.lang === 'ar', W = 300, H = 140;
  const top = Math.max(salary, 0), low = Math.min(0, ...balance.map(d => d.value));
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

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, today = localDate(new Date()), all = cycles(state.salaries);
  const i = Math.min(ctx.month ?? all.length - 1, all.length - 1);
  const s = summarize(state, i, today);
  const versus = s.vsPrevious === null ? '' : s.vsPrevious === 0 ? t('same', L)
    : `${t(s.vsPrevious > 0 ? 'more' : 'less', L)} ${money(Math.abs(s.vsPrevious), ctx)}`;
  root.append(
    reportButton(ctx),
    h('label', {}, t('month', L), h('select', { value: String(i), onchange: e => { ctx.month = Number(e.target.value); ctx.render(); } },
      all.map((c, k) => h('option', { value: k }, dateLabel(c.start, L))))),
    h('p', {}, t('spent', L)), h('p', { class: 'big num' }, h('bdi', {}, money(s.spent, ctx))),
    h('p', { class: `sub${s.remaining < 0 ? ' negative' : ''}` }, `${t('remaining', L)}: ${money(s.remaining, ctx)}`),
    versus ? h('p', {}, `${versus}${all[i].end === null ? ' ' + t('sameSpan', L) : ''}`) : '',
    h('h2', {}, t('whereTo', L)),
    bars(s.categories.map(c => ({ label: [icon(c.category), catName(c.category, ctx)], values: [c.total] })), ctx),
    h('h2', {}, t('balanceByDay', L)), ...line(s.balance, all[i].salary, ctx));
}
