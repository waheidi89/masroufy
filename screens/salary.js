import { h } from '../ui.js';
import { t } from '../i18n.js';
import { parseAmount } from '../core/money.js';
import { localDate, upsertSalary } from '../core/ledger.js';

export function salaryForm(ctx, close) {
  const L = ctx.state.lang, today = localDate(new Date());
  const amount = h('input', { inputmode: 'decimal', autocomplete: 'off' });
  const date = h('input', { type: 'date', value: today, max: today });
  const error = h('p', { class: 'error', role: 'alert' });
  return h('form', { onsubmit: e => {
    e.preventDefault();
    const v = parseAmount(amount.value);
    if (v === null || !date.value || date.value > today) { error.textContent = t('badAmount', L); return; }
    close?.();
    ctx.update(s => ({ ...s, salaries: upsertSalary(s.salaries, { date: date.value, amount: v }) }));
  } },
    h('label', {}, t('salary', L), amount), h('label', {}, t('date', L), date), error,
    h('div', { class: 'actions' }, h('button', { class: 'primary' }, t('save', L)),
      close && h('button', { type: 'button', class: 'secondary', onclick: close }, t('cancel', L))));
}
