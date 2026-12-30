import { h, money, receipt, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { cycles, dayTotals, localDate, sum } from '../core/ledger.js';
import { sumDays } from '../core/pick.js';

export function render(root, ctx) {
  const { state } = ctx, L = state.lang, today = localDate(new Date());
  ctx.picked ??= new Set();
  const picking = !!ctx.picking;
  const locale = L === 'ar' ? 'ar-QA-u-nu-latn-ca-gregory' : 'en-GB';
  const part = (date, options) => new Intl.DateTimeFormat(locale, options).format(new Date(`${date}T12:00:00`));

  const amount = h('b', { class: 'num' }), info = h('span', {});
  const update = () => {
    const r = sumDays(state, ctx.picked);
    amount.textContent = money(r.total, ctx);
    info.textContent = !r.count ? t('pickHint', L)
      : [`${t('pickedDays', L)} ${r.count}`, r.share === null ? '' : `\u2066${r.share}%\u2069 ${t('ofSalary', L)} ${money(r.salary, ctx)}`].filter(Boolean).join(' - ');
  };

  root.append(h('div', { class: 'head' }, h('h1', {}, t('myDays', L)),
    h('button', { class: picking ? 'primary' : 'secondary', 'aria-pressed': String(picking),
      onclick: () => { ctx.picking = !picking; ctx.picked.clear(); ctx.render(); } }, t(picking ? 'done' : 'addUp', L))));

  let n = 0;
  for (const c of cycles(state.salaries).reverse()) {
    const days = dayTotals(state.payments, c, today).reverse();
    const max = Math.max(1, ...days.map(d => d.total));
    root.append(h('h2', {}, `${dateLabel(c.start, L)} - ${dateLabel(c.end ?? today, L)}`));
    for (const d of days) {
      const more = h('div', {});
      const stub = h('div', { class: 'stub', style: `animation-delay:${Math.min(n++, 8) * 45}ms` });
      const incomes = (state.incomes ?? []).filter(x => x.date === d.date);
      const fill = () => { if (!more.firstChild) more.append(receipt(ctx, state.payments.filter(p => p.date === d.date), undefined, incomes)); };
      const open = !picking && ctx.openDay === d.date;
      if (open) { fill(); stub.classList.add('open'); }
      const head = h('button', { class: 'stub-head', [picking ? 'aria-pressed' : 'aria-expanded']: String(picking ? ctx.picked.has(d.date) : open),
        onclick: () => {
          if (picking) {
            if (!ctx.picked.delete(d.date)) ctx.picked.add(d.date);
            head.setAttribute('aria-pressed', String(ctx.picked.has(d.date)));
            update();
            return;
          }
          fill();
          const now = stub.classList.toggle('open');
          head.setAttribute('aria-expanded', String(now));
          ctx.openDay = now ? d.date : null;
        } },
        h('span', { class: 'date' }, h('em', { style: `height:${(d.total / max) * 100}%` }),
          h('span', {}, h('b', {}, part(d.date, { day: 'numeric' })), part(d.date, { weekday: 'short' }))),
        h('span', { class: 'sum' }, h('b', { class: 'num' }, money(d.total, ctx)), h('small', {}, part(d.date, { month: 'long' }), incomes.length > 0 && h('b', { class: 'plus' }, ` +${money(sum(incomes), ctx)}`))),
        picking && h('span', { class: 'tick', 'aria-hidden': 'true' }));
      stub.append(head, h('div', { class: 'more' }, more));
      root.append(stub);
    }
  }
  if (picking) {
    update();
    root.append(h('div', { class: 'tally', role: 'status' }, amount, info), h('div', { class: 'tally-space' }));
  }
}
