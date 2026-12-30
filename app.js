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
import { scan } from './screens/scan.js';
import { welcome } from './effects.js';

const screens = { today, days, compare, summary, settings };
const view = document.getElementById('view'), nav = document.getElementById('tabs'), dialog = document.getElementById('sheet');
let screen = 'today';

const ctx = {
  state: load(localStorage),
  update(fn) { ctx.state = fn(ctx.state); save(localStorage, ctx.state); ctx.render(); },
  go(name) {
    ctx.picking = false;
    ctx.shownLevel = 0;
    screen = name;
    ctx.render();
    scrollTo(0, 0);
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
  },
  sheet(build) { dialog.replaceChildren(build(() => dialog.close())); if (!dialog.open) dialog.showModal(); },
  openEntry(initial) { ctx.sheet(close => entryForm(ctx, close, initial)); },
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
    document.documentElement.lang = L;
    document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
    view.replaceChildren();
    nav.hidden = !ready;
    if (!ready) { const status = h('p', { class: 'error', role: 'status' });
      const { picker, button } = settings.restoreControl(ctx, status);
      view.append(h('p', { class: 'welcome' }, t('welcome', L)), salaryForm(ctx), h('div', { class: 'actions' }, button), picker, status);
      addLanguage(); return; }
    screens[screen].render(view, ctx);
    nav.replaceChildren(...Object.keys(screens).map(k => h('button', { 'aria-current': k === screen ? 'page' : null, onclick: () => ctx.go(k) }, t(k, L))));
  },
};
function addLanguage() {
  const other = ctx.state.lang === 'ar' ? 'en' : 'ar';
  view.append(h('button', { class: 'quiet', onclick: () => ctx.update(s => ({ ...s, lang: other })) }, other === 'en' ? 'English' : 'العربية'));
}

// A phone keeps the page alive overnight; refresh "today" when it comes back.
let shown = localDate(new Date());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !dialog.open && localDate(new Date()) !== shown) { shown = localDate(new Date()); ctx.render(); }
});
navigator.storage?.persist?.();
if (ctx.state.salaries.length) welcome(ctx.state);
if ('serviceWorker' in navigator) {
  // Show a new version right away, unless something is being typed.
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && !dialog.open) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
ctx.render();
