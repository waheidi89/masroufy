import { h, money, receipt, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { cycles, localDate, remaining, received, sum } from '../core/ledger.js';
import { tankLevel, greetingKey, displayName } from '../core/pick.js';
import { icon, logo } from '../icons.js';
import { formatNumber } from '../core/money.js';
import { salaryForm } from './salary.js';
import { calm, pour } from '../effects.js';
import { backupDue } from '../core/store.js';
import { exportFile } from './settings.js';

// Counts from the last amount shown to the new one.
function count(els, from, to) {
  if (from == null || from === to || calm()) return;
  const start = performance.now();
  requestAnimationFrame(function step(now) {
    const p = Math.min(1, (now - start) / 600);
    const value = formatNumber(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
    els.forEach(el => { el.textContent = value; });
    if (p < 1) requestAnimationFrame(step);
  });
}

const wave = d => h('svg', { viewBox: '0 0 400 22', preserveAspectRatio: 'none' }, h('path', { d }));

// The amount is written twice: light on the empty part, dark on the liquid.
function tank(ctx, left, salary) {
  const L = ctx.state.lang, level = tankLevel(left, salary), from = ctx.shownLevel ?? 0;
  ctx.shownLevel = level;
  const amounts = [], hidden = !!ctx.state.hide, secret = '✱✱✱✱✱';
  const words = cls => {
    const amount = h('bdi', {}, hidden ? secret : formatNumber(left));
    amounts.push(amount);
    return h('div', { class: cls, 'aria-hidden': cls.includes('dark') ? 'true' : null },
      h('span', {}, t('remaining', L)), h('b', { class: 'num' }, amount),
      h('span', {}, `${t('outOf', L)} ${hidden ? secret : money(salary, ctx)}`));
  };
  const el = h('div', { class: `tank${level ? '' : ' dry'}${left < 0 ? ' over' : ''}`, style: `--to:${(1 - level) * 100}%;--from:${(1 - from) * 100}%` },
    [12, 31, 55, 70, 86].map((x, i) => h('em', { class: 'bub', style: `left:${x}%;animation-delay:${i * 0.7}s` })),
    h('div', { class: 'fill back' }, wave('M0 11Q50 22 100 11T200 11T300 11T400 11V22H0z')),
    h('div', { class: 'fill' }, wave('M0 11Q50 0 100 11T200 11T300 11T400 11V22H0z')),
    words('txt'), words('txt dark'),
    h('button', { type: 'button', class: 'eye', 'aria-pressed': String(hidden), 'aria-label': t(hidden ? 'showAmount' : 'hideAmount', L),
      onclick: () => ctx.update(s => ({ ...s, hide: !hidden })) }, icon(hidden ? 'eyeOff' : 'eye')));
  if (!hidden) count(amounts, ctx.shownLeft, left);
  ctx.shownLeft = left;
  return el;
}

function greeting(ctx) {
  const L = ctx.state.lang, name = displayName(ctx.state);
  return h('button', { class: 'hi', onclick: () => ctx.go('settings') },
    h('i', { 'aria-hidden': 'true' }, logo()),
    h('span', {}, h('small', {}, t(greetingKey(new Date().getHours()), L)),
      h('b', {}, name ? `${t('hello', L)} \u2068${name}\u2069` : t('helloAnon', L)),
      !name && h('small', {}, t('addName', L))));
}

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, today = localDate(new Date());
  const current = cycles(state.salaries).at(-1);
  const list = state.payments.filter(p => p.date === today);
  const income = received(state, current);
  const left = remaining(state.payments, current) + income;
  const due = backupDue(state, today);
  const fresh = list.some(p => p.id === ctx.fresh);
  ctx.fresh = null;
  const spout = h('div', { class: 'spout' }, h('i'));
  root.append(
    due ? h('button', { class: 'banner', onclick: () => exportFile(ctx) }, icon('save'), h('span', {}, h('b', {}, t(due, L)), h('small', {}, t('exportIt', L)))) : '',
    greeting(ctx),
    tank(ctx, left, current.salary + income),
    spout,
    h('div', { class: 'till' },
      h('div', { class: `feed${fresh ? ' printing' : ''}` },
        h('div', { class: 'roll' }, receipt(ctx, list, { title: t('todayReceipt', L), date: dateLabel(today, L), total: money(sum(list), ctx) }, (state.incomes ?? []).filter(x => x.date === today)))),
      fresh && h('span', { class: 'stamp', 'aria-hidden': 'true' }, t('saved', L))),
    h('div', { class: 'actions' },
      h('button', { class: 'primary', onclick: () => ctx.openEntry() }, icon('add'), t('add', L)),
      h('button', { class: 'secondary', onclick: () => ctx.scan() }, icon('camera'), t('scan', L))),
    h('div', { class: 'links' },
      h('button', { class: 'quiet', onclick: () => ctx.openIncome() }, icon('income'), t('incoming', L)),
      h('button', { class: 'quiet', onclick: () => ctx.sheet(close => salaryForm(ctx, close)) }, icon('salary'), t('salaryIn', L))));
  if (fresh) pour(spout);
}
