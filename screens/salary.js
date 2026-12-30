import { h } from '../ui.js';
import { t } from '../i18n.js';
import { parseAmount } from '../core/money.js';
import { localDate, upsertSalary, editSalary } from '../core/ledger.js';

export function salaryForm(ctx, close, existing) {
  const L = ctx.state.lang, today = localDate(new Date());
  const amount = h('input', { inputmode: 'decimal', autocomplete: 'off', value: existing ? (existing.amount / 100).toFixed(2) : '' });
  const date = h('input', { type: 'date', value: existing?.date ?? today, max: today });
  const error = h('p', { class: 'error', role: 'alert' });
  return h('form', { onsubmit: e => {
    e.preventDefault();
    const v = parseAmount(amount.value);
    if (v === null || !date.value || date.value > today) { error.textContent = t('badAmount', L); return; }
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
