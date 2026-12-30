import { h } from '../ui.js';
import { t } from '../i18n.js';
import { parseAmount } from '../core/money.js';
import { localDate, pickCategory } from '../core/ledger.js';
import { play } from '../sounds.js';

export function entryForm(ctx, close, initial = {}, extra = []) {
  const { state } = ctx, L = state.lang, today = localDate(new Date()), first = state.salaries[0].date;
  const amount = h('input', { inputmode: 'decimal', autocomplete: 'off', class: 'amount', value: initial.amount ? (initial.amount / 100).toFixed(2) : '' });
  const chosen = pickCategory(state.categories, initial.category);
  const options = state.categories.filter(c => !c.hidden || c.id === chosen);
  const category = h('select', { value: chosen },
    (options.some(c => c.id === chosen) ? options : [{ id: chosen, [L]: t('noCategory', L) }, ...options]).map(c => h('option', { value: c.id }, c[L])));
  const methods = ['cash', 'card', 'transfer'].map(m => h('label', { class: 'chip' },
    h('input', { type: 'radio', name: 'method', value: m, checked: m === (initial.method ?? 'cash') }), h('span', {}, t(m, L))));
  const date = h('input', { type: 'date', value: initial.date ?? today, min: first, max: today });
  const note = h('input', { value: initial.note ?? '', maxlength: 60 });
  const details = h('textarea', { rows: 3, maxlength: 500 });
  details.value = initial.details ?? '';
  const error = h('p', { class: 'error', role: 'alert' });
  let armed = false;

  return h('form', { onsubmit: e => {
    e.preventDefault();
    const v = parseAmount(amount.value);
    if (v === null) { error.textContent = t('badAmount', L); return; }
    if (date.value < first || date.value > today) { error.textContent = t('badDate', L); return; }
    const payment = { id: initial.id ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      date: date.value, amount: v, category: category.value, method: e.target.elements.method.value, note: note.value.trim(), details: details.value.trim() };
    close();
    play('save');
    ctx.fresh = payment.id;
    ctx.update(s => ({ ...s, payments: initial.id ? s.payments.map(p => (p.id === initial.id ? payment : p)) : [...s.payments, payment] }));
    ctx.fresh = null;
  } },
    extra,
    h('label', {}, t('amount', L), amount),
    h('label', {}, t('category', L), category),
    h('fieldset', {}, h('legend', {}, t('method', L)), methods),
    h('label', {}, t('date', L), date),
    h('label', {}, t('note', L), note),
    h('label', {}, t('details', L), details),
    error,
    h('div', { class: 'actions' }, h('button', { class: 'primary', 'data-sound': 'none' }, t('save', L)),
      h('button', { type: 'button', class: 'secondary', onclick: close }, t('cancel', L))),
    initial.id && h('button', { type: 'button', class: 'quiet danger', onclick: e => {
      if (!armed) { armed = true; e.target.textContent = t('confirmDelete', L); return; }
      close();
      play('delete');
      ctx.update(s => ({ ...s, payments: s.payments.filter(p => p.id !== initial.id) }));
    } }, t('delete', L)));
}
