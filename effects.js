import { h } from './ui.js';
import { t } from './i18n.js';
import { logo } from './icons.js';
import { displayName } from './core/pick.js';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A drop leaves the spout and coins fly when a payment is saved.
export function pour(spout) {
  if (calm()) return;
  requestAnimationFrame(() => {
    const box = spout.getBoundingClientRect();
    const fly = (cls, x, y, frames, duration) => {
      const el = h('i', { class: cls, 'aria-hidden': 'true', style: `left:${x}px;top:${y}px` });
      document.body.append(el);
      el.animate(frames, { duration, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => el.remove();
    };
    const x = box.left + box.width / 2 - 7, y = box.top;
    fly('drop', x, y - 70, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'translateY(20px)', opacity: 1, offset: 0.3 }, { transform: 'translateY(74px) scale(.8,1.2)', opacity: 0 }], 420);
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16, r = 70 + Math.random() * 90;
      fly('bit', x, y, [{ transform: 'none', opacity: 1 },
        { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 60}px) rotateY(540deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${Math.cos(a) * r * 1.2}px,${Math.sin(a) * r + 150}px) rotateY(900deg)`, opacity: 0 }], 1100);
    }
  });
}

// Once per launch; a tap skips it.
export function welcome(state) {
  if (calm()) return;
  const L = state.lang, name = displayName(state);
  const el = h('div', { class: 'splash', onclick: () => el.remove() },
    h('div', { class: 'coin' }, logo()),
    h('b', {}, name ? `${t('hello', L)} \u2068${name}\u2069` : t('helloAnon', L)),
    h('span', {}, t('letsSee', L)));
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}
