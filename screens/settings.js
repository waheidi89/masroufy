import { h, money, dateLabel, catName } from '../ui.js';
import { t } from '../i18n.js';
import { localDate, canDeleteSalary } from '../core/ledger.js';
import { exportBackup, importBackup } from '../core/store.js';
import { displayName } from '../core/pick.js';
import { icon, logo, CHOICES } from '../icons.js';
import { removeCategories } from '../core/categories.js';
import { salaryForm } from './salary.js';
import { pinScreen, faceAvailable, registerFace } from '../lockscreen.js';

export async function exportFile(ctx) {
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
      h('button', { class: 'primary', onclick: () => { close(); ctx.notice = t('restored', next.lang); ctx.update(({ lock }) => ({ ...next, lock })); } }, t('restore', L)),
      h('button', { class: 'secondary', onclick: close }, t('cancel', L)))));
  } });
  const button = h('button', { type: 'button', class: 'secondary', onclick: () => picker.click() }, icon('restore'), t('restore', L));
  return { picker, button };
}

// Both names are typed once, then locked until "edit" is pressed.
function profile(ctx) {
  const { state } = ctx, L = state.lang;
  const saved = state.nameAr || state.nameEn;
  if (saved && !ctx.editName) {
    return h('section', { class: 'card person' }, h('i', {}, logo()),
      h('p', {}, h('b', { dir: 'auto' }, displayName(state)), h('small', { dir: 'auto' }, (L === 'ar' ? state.nameEn : state.nameAr) ?? '')),
      h('button', { class: 'secondary', onclick: () => { ctx.editName = true; ctx.render(); } }, icon('edit'), t('editIt', L)));
  }
  const ar = h('input', { value: state.nameAr ?? state.name ?? '', maxlength: 30, dir: 'rtl' });
  const en = h('input', { value: state.nameEn ?? '', maxlength: 30, dir: 'ltr' });
  return h('form', { class: 'card', onsubmit: e => {
    e.preventDefault();
    ctx.editName = false;
    ctx.update(({ name, ...s }) => ({ ...s, nameAr: ar.value.trim(), nameEn: en.value.trim() }));
  } },
    h('label', {}, t('nameInArabic', L), ar), h('label', {}, t('nameInEnglish', L), en),
    h('button', { class: 'primary wide gap', 'data-sound': 'save' }, t('save', L)));
}

function security(ctx, status) {
  const { lock } = ctx.state, L = ctx.state.lang;
  const save = next => ctx.update(({ lock: old, ...s }) => (next ? { ...s, lock: next } : s));
  const setPin = async () => { const made = await pinScreen(ctx, 'set'); if (made) save({ ...made, face: lock?.face }); };
  const change = async then => { if (await pinScreen(ctx, 'check')) then(); };
  const faceButton = h('button', { class: 'secondary wide gap', hidden: true, onclick: async () => {
    if (lock.face) return save({ ...lock, face: undefined });
    try { save({ ...lock, face: await registerFace() }); } catch { status.textContent = t('faceFailed', L); }
  } }, icon('face'), t(lock?.face ? 'faceOff' : 'faceOn', L));
  if (lock) faceAvailable().then(ok => { faceButton.hidden = !ok && !lock.face; });
  return h('section', { class: 'card' }, h('h2', {}, t('appLock', L)),
    lock ? [h('div', { class: 'actions' },
      h('button', { class: 'secondary', onclick: () => change(setPin) }, icon('edit'), t('changePin', L)),
      h('button', { class: 'secondary', onclick: () => change(() => save(null)) }, t('lockOff', L))), faceButton, status]
      : [h('p', { class: 'sub' }, t('lockAbout', L)), h('button', { class: 'primary wide', onclick: setPin }, icon('lock'), t('lockOn', L))]);
}

// A card that opens, and stays open while the screen redraws.
function fold(ctx, key, name, ...kids) {
  ctx.folds ??= new Set();
  return h('details', { class: 'card', open: ctx.folds.has(key), ontoggle: e => { ctx.folds[e.target.open ? 'add' : 'delete'](key); } },
    h('summary', {}, icon(name), h('b', {}, t(key, ctx.state.lang))), ...kids);
}

// The first press asks, the second one does it.
function sure(ctx, attrs, label, action) {
  let armed = false;
  return h('button', { type: 'button', ...attrs, onclick: e => {
    if (armed) return action();
    armed = true;
    e.currentTarget.classList.add('armed');
    e.currentTarget.replaceChildren(t('confirmDelete', ctx.state.lang));
  } }, label);
}

const iconGrid = (ctx, picked, onPick) => h('div', { class: 'icons' }, CHOICES.map((name, i) =>
  h('button', { type: 'button', 'aria-pressed': String(name === picked), 'aria-label': `${t('chooseIcon', ctx.state.lang)} ${i + 1}`,
    onclick: e => {
      e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      onPick(name);
    } }, icon(name))));

function categories(ctx, setCategory, nameInput) {
  const { state } = ctx, L = state.lang, list = state.categories.filter(c => !c.deleted);
  const remove = ids => ctx.update(s => ({ ...s, categories: removeCategories(s, ids) }));
  const newAr = h('input', { placeholder: t('nameAr', L), 'aria-label': t('nameAr', L), dir: 'rtl' });
  const newEn = h('input', { placeholder: t('nameEn', L), 'aria-label': t('nameEn', L), dir: 'ltr' });
  let newIcon = 'star';
  const changeIcon = c => ctx.sheet(close => h('div', {}, h('p', {}, `${t('chooseIcon', L)}: ${catName(c.id, ctx)}`),
    iconGrid(ctx, c.icon ?? c.id, name => { close(); setCategory(c.id, { icon: name }); }),
    h('button', { type: 'button', class: 'secondary wide gap', onclick: close }, t('cancel', L))));

  return fold(ctx, 'categories', 'shopping',
    list.map(c => h('div', { class: `edit${c.hidden ? ' off' : ''}` },
      h('button', { type: 'button', class: 'badge', 'aria-label': `${t('chooseIcon', L)}: ${c[L]}`, onclick: () => changeIcon(c) }, icon(c.icon ?? c.id)),
      nameInput(c, 'ar'), nameInput(c, 'en'),
      sure(ctx, { class: 'quiet danger', 'aria-label': `${t('delete', L)} ${c[L]}` }, icon('trash'), () => remove([c.id])),
      c.hidden && h('button', { class: 'quiet unhide', onclick: () => setCategory(c.id, { hidden: false }) }, t('show', L)))),
    list.length ? sure(ctx, { class: 'secondary wide danger' }, t('deleteAll', L), () => remove(list.map(c => c.id))) : h('p', { class: 'sub' }, t('noCategories', L)),
    h('form', { class: 'add-category', onsubmit: e => {
      e.preventDefault();
      const ar = newAr.value.trim(), en = newEn.value.trim();
      if (!ar && !en) { newAr.focus(); return; }
      ctx.update(s => ({ ...s, categories: [...s.categories, { id: `c${Date.now().toString(36)}`, ar: ar || en, en: en || ar, hidden: false, icon: newIcon }] }));
    } }, h('h2', {}, t('newCategory', L)), newAr, newEn, iconGrid(ctx, newIcon, name => { newIcon = name; }),
      h('button', { class: 'primary' }, icon('add'), t('addCategory', L))));
}

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, other = L === 'ar' ? 'en' : 'ar', sound = state.sound !== false;
  const status = h('p', { class: 'error', role: 'status' }, ctx.notice ?? '');
  ctx.notice = null;

  const { picker, button } = restoreControl(ctx, status);

  const setCategory = (id, patch, redraw) => ctx.update(s => ({ ...s, categories: s.categories.map(c => (c.id === id ? { ...c, ...patch } : c)) }), redraw);
  // Saved without a redraw: replacing the fields would close the keyboard on the way to the next one.
  const nameInput = (c, l) => h('input', { value: c[l], 'aria-label': t(l === 'ar' ? 'nameAr' : 'nameEn', L), dir: l === 'ar' ? 'rtl' : 'ltr',
    onchange: e => {
      const v = e.target.value.trim();
      if (!v) { e.target.value = c[l]; return; }
      c = { ...c, [l]: v };
      setCategory(c.id, { [l]: v }, false);
    } });

  root.append(
    h('div', { class: 'head' }, h('h1', {}, t('settings', L)),
      h('button', { class: 'pill', lang: other, onclick: () => ctx.update(s => ({ ...s, lang: other })) }, icon('language'), other === 'en' ? 'English' : 'العربية')),
    profile(ctx),
    security(ctx, h('p', { class: 'error', role: 'status' })),
    h('button', { class: 'card switch', role: 'switch', 'aria-checked': String(sound), onclick: () => ctx.update(s => ({ ...s, sound: !sound })) },
      icon('sound'), h('b', {}, t('sounds', L)), h('i')),
    categories(ctx, setCategory, nameInput),
    fold(ctx, 'salaries', 'salary', state.salaries.map(x => {
      let armed = false;
      return h('div', { class: 'row' }, h('span', {}, dateLabel(x.date, L)), h('b', { class: 'num' }, money(x.amount, ctx)),
        h('button', { class: 'quiet', 'aria-label': `${t('editIt', L)} ${dateLabel(x.date, L)}`, onclick: () => ctx.sheet(close => salaryForm(ctx, close, x)) }, icon('edit'), t('editIt', L)),
        canDeleteSalary(state, x.date) && h('button', { class: 'quiet danger', onclick: e => {
          if (!armed) { armed = true; e.target.textContent = t('confirmDelete', L); return; }
          ctx.update(s => ({ ...s, salaries: s.salaries.filter(y => y.date !== x.date) }));
        } }, t('delete', L)));
    })),
    h('section', { class: 'card' }, h('h2', {}, t('backup', L)),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => exportFile(ctx) }, icon('save'), t('exportIt', L)), button),
      picker, status),
    fold(ctx, 'reminder', 'bell', h('p', { class: 'sub' }, t('reminderSteps', L))));
}
