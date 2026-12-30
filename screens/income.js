import { h } from '../ui.js';
import { t } from '../i18n.js';
import { parseAmount } from '../core/money.js';
import { localDate } from '../core/ledger.js';
import { play } from '../sounds.js';
import { icon } from '../icons.js';

export function incomeForm(ctx, close, initial) {
  const { state } = ctx, L = state.lang, today = localDate(new Date()), first = state.salaries[0].date;
  const amount = h('input', { inputmode: 'decimal', autocomplete: 'off', class: 'amount', value: initial ? (initial.amount / 100).toFixed(2) : '' });
  const date = h('input', { type: 'date', value: initial?.date ?? today, min: first, max: today });
  const note = h('input', { value: initial?.note ?? '', maxlength: 60 });
  const error = h('p', { class: 'error', role: 'alert' });
  let armed = false;

  return h('form', { onsubmit: e => {
    e.preventDefault();
    const v = parseAmount(amount.value);
    if (v === null) { error.textContent = t('badAmount', L); return; }
    if (date.value < first || date.value > today) { error.textContent = t('badDate', L); return; }
    const entry = { id: initial?.id ?? `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, date: date.value, amount: v, note: note.value.trim() };
    close();
    play('save');
    ctx.update(s => ({ ...s, incomes: initial ? s.incomes.map(x => (x.id === initial.id ? entry : x)) : [...(s.incomes ?? []), entry] }));
  } },
    h('h2', {}, t('incoming', L)),
    h('label', {}, t('amount', L), amount),
    h('label', {}, t('fromWho', L), note),
    h('label', {}, t('date', L), date),
    error,
    h('div', { class: 'actions' }, h('button', { class: 'primary', 'data-sound': 'none' }, icon('income'), t('save', L)),
      h('button', { type: 'button', class: 'secondary', onclick: close }, t('cancel', L))),
    initial && h('button', { type: 'button', class: 'quiet danger', onclick: e => {
      if (!armed) { armed = true; e.target.textContent = t('confirmDelete', L); return; }
      close();
      play('delete');
      ctx.update(s => ({ ...s, incomes: s.incomes.filter(x => x.id !== initial.id) }));
    } }, t('delete', L)));
}
