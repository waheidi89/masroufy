import { h, catName, dateLabel } from '../ui.js';
import { t } from '../i18n.js';
import { formatAmount, formatNumber } from '../core/money.js';
import { localDate } from '../core/ledger.js';
import { reportData } from '../core/report.js';
import { makePdf } from '../core/pdf.js';
import { icon } from '../icons.js';

const W = 1240, H = 1754, M = 80;
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const INK = '#14161c', MUTE = '#5c6173', NAVY = '#0c1030', YELLOW = '#ffd93d', RULE = '#d9dce6';

export function drawReport(state, today) {
  const L = state.lang, rtl = L === 'ar', r = reportData(state, today), ctx = { state };
  const money = v => formatAmount(v, L), pages = [];
  let g, y;
  // Keeps the percent sign after the number in right-to-left lines.
  const percent = n => `\u2066${n}%\u2069`;

  // x is measured from the reading side, so one layout serves both directions.
  const X = x => (rtl ? W - x : x);
  const text = (s, x, at, { size = 26, weight = 400, color = INK, end = false } = {}) => {
    g.font = `${weight} ${size}px -apple-system, "SF Arabic", "Geeza Pro", system-ui, sans-serif`;
    g.fillStyle = color;
    g.textAlign = end ? 'end' : 'start';
    g.fillText(s, X(x), at);
  };
  const box = (x, at, w, hh, color) => { g.fillStyle = color; g.fillRect(rtl ? W - x - w : x, at, w, hh); };
  const page = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    // Attached so that the canvas inherits the text direction.
    canvas.dir = rtl ? 'rtl' : 'ltr';
    g = canvas.getContext('2d');
    g.direction = canvas.dir;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    pages.push(canvas);
    y = M;
  };
  const room = need => { if (y + need > H - M) { page(); return true; } return false; };
  const heading = s => { room(170); y += 72; text(s, M, y, { size: 34, weight: 700 }); y += 24; };
  const wrap = (s, width, size) => {
    g.font = `400 ${size}px -apple-system, "SF Arabic", system-ui, sans-serif`;
    const lines = [];
    for (const part of s.split('\n')) {
      let line = '';
      for (let word of part.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (g.measureText(next).width <= width) { line = next; continue; }
        if (line) lines.push(line);
        while (word.length > 1 && g.measureText(word).width > width) {
          let n = word.length;
          while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--;
          lines.push(word.slice(0, n));
          word = word.slice(n);
        }
        line = word;
      }
      if (line) lines.push(line);
    }
    return lines;
  };

  page();
  box(0, 0, W, 190, NAVY);
  text(t('reportTitle', L), M, 92, { size: 52, weight: 800, color: YELLOW });
  text(`${dateLabel(r.start, L)} - ${dateLabel(r.end, L)}`, M, 146, { color: '#fff' });
  y = 260;
  [['salary', r.salary], ['spent', r.spent], ['left', r.remaining]].forEach(([key, value], i) => {
    const x = M + i * ((W - 2 * M) / 3);
    text(t(key, L), x, y, { color: MUTE });
    text(money(value), x, y + 52, { size: 38, weight: 800, color: value < 0 ? '#b3261e' : INK });
  });
  y += 100;

  const sentences = [`${t('rSpent', L)} ${money(r.spent)} ${t('rOf', L)} ${money(r.salary)}. ${t('rCount', L)} ${r.payments.length}.`];
  if (r.topDay) {
    sentences.push(`${t('rTopCategory', L)} ${catName(r.categories[0].category, ctx)} (${percent(r.categories[0].share)}).`);
    sentences.push(`${t('rTopDay', L)} ${dateLabel(r.topDay.date, L)}: ${money(r.topDay.total)}.`);
    sentences.push(`${t('rMethods', L)} ${r.methods.map(m => `${t(m.method, L)} ${money(m.total)}`).join(L === 'ar' ? '، ' : ', ')}.`);
  } else sentences.push(t('rNothing', L));
  if (r.income) sentences.push(`${t('incomingTotal', L)}: ${money(r.income)} (${r.incomes.map(x => [dateLabel(x.date, L), x.note, money(x.amount)].filter(Boolean).join(' ')).join(L === 'ar' ? '، ' : ', ')}).`);
  for (const line of sentences.flatMap(s => wrap(s, W - 2 * M, 28))) { y += 44; text(line, M, y, { size: 28 }); }

  if (r.categories.length) {
    heading(t('whereTo', L));
    // Past eight colours the smallest categories are drawn as one.
    const top = r.categories.length > 8 ? r.categories.slice(0, 7) : r.categories;
    const rest = r.categories.slice(top.length);
    const slices = [...top.map(c => ({ ...c, label: catName(c.category, ctx) })),
      ...(rest.length ? [{ label: t('rRest', L), total: rest.reduce((a, c) => a + c.total, 0), share: rest.reduce((a, c) => a + c.share, 0) }] : [])];
    const cx = X(M + 170), cy = y + 190;
    let angle = -Math.PI / 2;
    slices.forEach((s, i) => {
      const next = angle + (s.total / r.spent) * Math.PI * 2;
      g.beginPath(); g.arc(cx, cy, 160, angle, next); g.arc(cx, cy, 92, next, angle, true); g.closePath();
      g.fillStyle = COLORS[i]; g.fill();
      if (slices.length > 1) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); }
      angle = next;
    });
    slices.forEach((s, i) => {
      const at = y + 56 + i * 42;
      box(M + 400, at - 20, 22, 22, COLORS[i]);
      text(s.label.slice(0, 24), M + 436, at);
      text(`${money(s.total)} - ${percent(s.share)}`, W - M, at, { end: true, weight: 700 });
    });
    y += Math.max(380, 56 + slices.length * 42);

    heading(t('rDaily', L));
    room(330);
    const max = Math.max(...r.days.map(d => d.total)), step = (W - 2 * M) / r.days.length;
    text(money(max), M, y + 30, { size: 22, color: MUTE });
    r.days.forEach((d, i) => {
      const tall = (d.total / max) * 220;
      box(M + i * step + 2, y + 270 - tall, Math.max(2, step - 4), tall, '#257de0');
      if (i % Math.ceil(r.days.length / 12) === 0) text(d.date.slice(8), M + i * step + 2, y + 300, { size: 20, color: MUTE });
    });
    box(M, y + 270, W - 2 * M, 2, RULE);
    y += 320;

    heading(t('rAll', L));
    let day = null;
    for (const p of r.payments) {
      const extra = [p.note, p.details].filter(Boolean).flatMap(s => wrap(s, W - 2 * M - 40, 23));
      // A payment and its details stay on one page when they can.
      if (room(Math.min(100 + extra.length * 32, H - 2 * M))) day = null;
      if (p.date !== day) {
        day = p.date;
        y += 46;
        text(dateLabel(day, L), M, y, { weight: 700, color: MUTE });
        box(M, y + 12, W - 2 * M, 2, RULE);
        y += 14;
      }
      y += 40;
      text(`${catName(p.category, ctx)} - ${t(p.method, L)}`, M, y);
      text(formatNumber(p.amount), W - M, y, { end: true, weight: 700 });
      for (const line of extra) {
        if (room(34)) y += 20;
        y += 32;
        text(line, M + 40, y, { size: 23, color: MUTE });
      }
    }
  }
  return pages;
}

export function reportFile(state, today = localDate(new Date())) {
  const jpegs = drawReport(state, today).map(canvas => Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]), c => c.charCodeAt(0)));
  return new File([makePdf(jpegs, W, H)], `masrouf-report-${today}.pdf`, { type: 'application/pdf' });
}

export const reportButton = ctx => h('button', { class: 'primary wide', onclick: () => ctx.share(reportFile(ctx.state)) }, icon('report'), t('report', ctx.state.lang));
