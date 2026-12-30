import { h, money, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { localDate, canDeleteSalary } from '../core/ledger.js';
import { exportBackup, importBackup } from '../core/store.js';

async function exportFile(ctx) {
  const today = localDate(new Date());
  const file = new File([exportBackup({ ...ctx.state, lastBackup: today })], `masrouf-${today}.json`, { type: 'application/json' });
  if (!(await ctx.share(file))) return;
  ctx.update(s => ({ ...s, lastBackup: today }));
}

export function restoreControl(ctx, status) {
  const L = ctx.state.lang;
  const picker = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const file = picker.files[0];
    if (!file) return;
    const text = await file.text();
    picker.value = '';
    let next;
    try { next = importBackup(text); } catch { status.textContent = t('badBackup', L); return; }
    ctx.sheet(close => h('div', {}, h('p', {}, t('restoreAsk', L)), h('div', { class: 'actions' },
      h('button', { class: 'primary', onclick: () => { close(); ctx.notice = t('restored', next.lang); ctx.update(() => next); } }, t('restore', L)),
      h('button', { class: 'secondary', onclick: close }, t('cancel', L)))));
  } });
  const button = h('button', { type: 'button', class: 'secondary', onclick: () => picker.click() }, t('restore', L));
  return { picker, button };
}

export function render(root, ctx) {
  const { state } = ctx, L = state.lang;
  const status = h('p', { class: 'error', role: 'status' }, ctx.notice ?? '');
  ctx.notice = null;

  const { picker, button } = restoreControl(ctx, status);

  const setCategory = (id, patch) => ctx.update(s => ({ ...s, categories: s.categories.map(c => (c.id === id ? { ...c, ...patch } : c)) }));
  const nameInput = (c, l) => h('input', { value: c[l], 'aria-label': t(l === 'ar' ? 'nameAr' : 'nameEn', L), dir: l === 'ar' ? 'rtl' : 'ltr',
    onchange: e => { const v = e.target.value.trim(); if (v) setCategory(c.id, { [l]: v }); else e.target.value = c[l]; } });
  const newAr = h('input', { placeholder: t('nameAr', L), 'aria-label': t('nameAr', L), dir: 'rtl' });
  const newEn = h('input', { placeholder: t('nameEn', L), 'aria-label': t('nameEn', L), dir: 'ltr' });

  root.append(
    h('h2', {}, t('yourName', L)),
    h('input', { value: state.name ?? '', 'aria-label': t('yourName', L), maxlength: '30', dir: 'auto',
      onchange: e => ctx.update(s => ({ ...s, name: e.target.value.trim() })) }),
    h('h2', {}, t('language', L)),
    h('div', { class: 'seg' }, [['ar', 'العربية'], ['en', 'English']].map(([l, name]) =>
      h('button', { 'aria-pressed': String(L === l), onclick: () => ctx.update(s => ({ ...s, lang: l })) }, name))),
    h('h2', {}, t('categories', L)),
    ...state.categories.map(c => h('div', { class: `edit${c.hidden ? ' off' : ''}` }, nameInput(c, 'ar'), nameInput(c, 'en'),
      h('button', { class: 'secondary', onclick: () => setCategory(c.id, { hidden: !c.hidden }) }, t(c.hidden ? 'show' : 'hide', L)))),
    h('form', { class: 'edit', onsubmit: e => {
      e.preventDefault();
      const ar = newAr.value.trim(), en = newEn.value.trim();
      if (!ar && !en) return;
      ctx.update(s => ({ ...s, categories: [...s.categories, { id: `c${Date.now().toString(36)}`, ar: ar || en, en: en || ar, hidden: false }] }));
    } }, newAr, newEn, h('button', { class: 'secondary' }, t('addCategory', L))),
    h('h2', {}, t('salaries', L)),
    ...state.salaries.map(x => {
      let armed = false;
      return h('div', { class: 'row' }, h('span', {}, dateLabel(x.date, L)), h('b', { class: 'num' }, money(x.amount, ctx)),
        canDeleteSalary(state, x.date) && h('button', { class: 'quiet danger', onclick: e => {
          if (!armed) { armed = true; e.target.textContent = t('confirmDelete', L); return; }
          ctx.update(s => ({ ...s, salaries: s.salaries.filter(y => y.date !== x.date) }));
        } }, t('delete', L)));
    }),
    h('h2', {}, t('backup', L)),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => exportFile(ctx) }, t('exportIt', L)),
      button),
    picker, status,
    h('h2', {}, t('reminder', L)), h('p', { class: 'sub' }, t('reminderSteps', L)));
}
