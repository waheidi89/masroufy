import { h } from '../ui.js';
import { t } from '../i18n.js';
import { formatNumber } from '../core/money.js';
import { localDate } from '../core/ledger.js';
import { extractAmounts, extractDate } from '../core/extract.js';
import { entryForm } from './entry.js';

const base = new URL('../vendor/tesseract/', import.meta.url).href;

async function readText(file) {
  if (!window.Tesseract) await new Promise((ok, fail) => {
    document.head.append(h('script', { src: base + 'tesseract.min.js', onload: ok, onerror: e => { e.target.remove(); fail(e); } }));
  });
  const worker = await window.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + 'tesseract-core-simd-lstm.wasm.js', langPath: base, workerBlobURL: false });
  try { return (await worker.recognize(file)).data.text; } finally { await worker.terminate(); }
}

export function scan(ctx) {
  const L = ctx.state.lang;
  const picker = h('input', { type: 'file', accept: 'image/*', onchange: async () => {
    const file = picker.files[0];
    if (!file) return;
    let closed = false;
    ctx.sheet(close => h('div', {}, h('p', { class: 'reading' }, t('reading', L)),
      h('button', { class: 'secondary', onclick: () => { closed = true; close(); } }, t('cancel', L))), { dismissed: () => { closed = true; } });
    let text = '', failed = false;
    try { text = await readText(file); } catch { failed = true; }
    if (closed) return;
    const found = extractAmounts(text), date = extractDate(text), today = localDate(new Date());
    const initial = { method: 'card', amount: found[0], ...(date && date <= today && date >= ctx.state.salaries[0].date ? { date } : {}) };
    ctx.sheet(close => {
      const message = failed ? t('scanFailed', L) : found.length === 0 ? t('noAmount', L) : null;
      let form;
      const chips = found.length > 1 && h('div', { class: 'others' }, h('small', {}, t('others', L)),
        found.map(v => h('button', { type: 'button', class: 'secondary num', onclick: () => { form.querySelector('.amount').value = (v / 100).toFixed(2); } }, formatNumber(v))));
      form = entryForm(ctx, close, initial, [message && h('p', { class: 'error' }, message), chips].filter(Boolean));
      return form;
    }, { draft: 'entry', touched: true });
  } });
  picker.click();
}
