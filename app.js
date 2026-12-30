import { h } from './ui.js';
import { t } from './i18n.js';
import { load, save } from './core/store.js';
import { localDate } from './core/ledger.js';
import * as today from './screens/today.js';
import * as days from './screens/days.js';
import * as compare from './screens/compare.js';
import * as summary from './screens/summary.js';
import * as settings from './screens/settings.js';
import { salaryForm } from './screens/salary.js';
import { entryForm } from './screens/entry.js';
import { incomeForm } from './screens/income.js';
import { scan } from './screens/scan.js';
import { welcome } from './effects.js';
import { pinScreen } from './lockscreen.js';
import { icon } from './icons.js';
import { isOutside, sameSetup } from './core/pick.js';
import { play, setSound } from './sounds.js';

const screens = { today, days, compare, summary, settings };
const view = document.getElementById('view'), nav = document.getElementById('tabs'), dialog = document.getElementById('sheet');
let screen = 'today';
let sheet = {}, pressedOutside = false;
const drafts = {};

function reopen(name) {
  const kept = drafts[name];
  delete drafts[name];
  if (!kept || !sameSetup(kept.state, ctx.state)) return false;
  ctx.sheet(() => kept.form, { draft: name, touched: true });
  kept.form.querySelector('input[type=date]').dispatchEvent(new Event('newday'));
  return true;
}
// A tap outside closes the window. It has to start and end outside, so a drag from a field does not count,
// and the second half of a double tap on the button that opened it is ignored.
const outside = e => e.target === dialog && isOutside(dialog.getBoundingClientRect(), e.clientX, e.clientY);
dialog.addEventListener('pointerdown', e => { pressedOutside = outside(e) && Date.now() - sheet.openedAt > 400; });
dialog.addEventListener('input', () => { sheet.touched = true; });
dialog.addEventListener('click', e => {
  if (!pressedOutside || !outside(e)) return;
  pressedOutside = false;
  if (sheet.draft && sheet.touched) drafts[sheet.draft] = { form: dialog.firstElementChild, state: sheet.state };
  sheet.dismissed?.();
  dialog.close();
});

const ctx = {
  state: load(localStorage),
  update(fn, redraw = true) { ctx.state = fn(ctx.state); save(localStorage, ctx.state); if (redraw) ctx.render(); },
  go(name) {
    ctx.picking = false;
    ctx.sumPicked?.clear();
    ctx.shownLevel = 0;
    screen = name;
    ctx.render();
    scrollTo(0, 0);
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
  },
  // draft: a name under which a half-filled form is kept when a tap outside closes it.
  // dismissed: runs when a tap outside closes the window.
  sheet(build, { draft, touched = false, dismissed } = {}) {
    dialog.setAttribute('autofocus', '');
    dialog.tabIndex = -1;
    sheet = { draft, touched, dismissed, state: ctx.state, openedAt: Date.now() };
    dialog.replaceChildren(build(() => dialog.close()));
    // Focus the panel, not the first field, so the keyboard waits for a tap.
    if (!dialog.open) { dialog.showModal(); dialog.focus(); dialog.scrollTop = 0; }
  },
  openEntry(initial) { if (initial || !reopen('entry')) ctx.sheet(close => entryForm(ctx, close, initial), { draft: !initial && 'entry' }); },
  openIncome(initial) { if (initial || !reopen('income')) ctx.sheet(close => incomeForm(ctx, close, initial), { draft: !initial && 'income' }); },
  scan() { scan(ctx); },
  // Resolves to false when the person closes the share sheet.
  async share(file) {
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  },
  render() {
    const L = ctx.state.lang, ready = ctx.state.salaries.length > 0;
    setSound(ctx.state.sound !== false);
    document.documentElement.lang = L;
    document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
    view.replaceChildren();
    nav.hidden = !ready;
    if (!ready) { const status = h('p', { class: 'error', role: 'status' });
      const { picker, button } = settings.restoreControl(ctx, status);
      view.append(h('p', { class: 'welcome' }, t('welcome', L)), salaryForm(ctx), h('div', { class: 'actions' }, button), picker, status);
      addLanguage(); return; }
    screens[screen].render(view, ctx);
    nav.replaceChildren(...Object.keys(screens).map(k => h('button', { 'aria-current': k === screen ? 'page' : null, 'data-sound': 'nav', onclick: () => ctx.go(k) }, icon(k), h('span', {}, t(k, L)))));
  },
};
function addLanguage() {
  const other = ctx.state.lang === 'ar' ? 'en' : 'ar';
  view.append(h('button', { class: 'quiet', onclick: () => ctx.update(s => ({ ...s, lang: other })) }, other === 'en' ? 'English' : 'العربية'));
}

// A phone keeps the page alive overnight; refresh "today" when it comes back.
// An open form keeps what was typed: only its date moves, and the page behind it waits.
let shown = localDate(new Date());
function newDay() {
  if (document.hidden || localDate(new Date()) === shown) return;
  if (dialog.open) { dialog.querySelector('input[type=date]')?.dispatchEvent(new Event('newday')); return; }
  shown = localDate(new Date());
  ctx.render();
}
document.addEventListener('visibilitychange', newDay);
dialog.addEventListener('close', newDay);
// One place gives every button its sound; data-sound picks a different one.
document.addEventListener('click', e => {
  const button = e.target.closest('button, summary, label.chip, .splash');
  if (button && e.target.tagName !== 'INPUT') play(button.dataset.sound ?? (button.classList.contains('splash') ? 'welcome' : 'tap'));
}, true);
// iPhone reports a pinch as a gesture; cancelling it keeps the page at its size.
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault(), { passive: false });
navigator.storage?.persist?.();
// Locked at launch, and again after a minute away (a quick trip for a screenshot stays open).
let locked = false, leftAt = 0;
async function guard() {
  if (locked || !ctx.state.lock) return;
  locked = true;
  await pinScreen(ctx, 'open');
  locked = false;
}
const start = async () => { await guard(); if (ctx.state.salaries.length) welcome(ctx.state); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leftAt = Date.now();
  else if (leftAt && Date.now() - leftAt > 60000) guard();
});
if ('serviceWorker' in navigator) {
  // Show a new version right away, unless something is being typed.
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && !dialog.open) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
ctx.render();
start();
