import { h, dayField } from '../ui.js';
import { t } from '../i18n.js';
import { parseAmount } from '../core/money.js';
import { upsertSalary, editSalary, salaryProblem } from '../core/ledger.js';

export function salaryForm(ctx, close, existing) {
  const L = ctx.state.lang;
  const amount = h('input', { inputmode: 'decimal', autocomplete: 'off', value: existing ? (existing.amount / 100).toFixed(2) : '' });
  const { input: date, refresh } = dayField(existing?.date);
  const error = h('p', { class: 'error', role: 'alert' });
  return h('form', { onsubmit: e => {
    e.preventDefault();
    const today = refresh();
    const v = parseAmount(amount.value), problem = salaryProblem(v, date.value, today);
    if (problem) { error.textContent = t(problem, L); return; }
    const next = { date: date.value, amount: v };
    const changed = existing ? editSalary(ctx.state, existing.date, next) : { salaries: upsertSalary(ctx.state.salaries, next) };
    if (changed.error) { error.textContent = t(changed.error, L); return; }
    close?.();
    ctx.update(s => ({ ...s, salaries: changed.salaries }));
  } },
    h('label', {}, t('salary', L), amount), h('label', {}, t('date', L), date), error,
    h('div', { class: 'actions' }, h('button', { class: 'primary' }, t('save', L)),
      close && h('button', { type: 'button', class: 'secondary', onclick: close }, t('cancel', L))));
}
