import { h } from './ui.js';
import { t } from './i18n.js';
import { icon, logo } from './icons.js';
import { isPin, makeLock, checkPin, waitAfter } from './core/lock.js';
import { play } from './sounds.js';

const toBytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const toText = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const random = () => crypto.getRandomValues(new Uint8Array(32));

export const faceAvailable = async () => !!(await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().catch(() => false));

// Face ID goes through a passkey kept on the phone; resolves to its id.
export async function registerFace() {
  const made = await navigator.credentials.create({ publicKey: {
    challenge: random(), rp: { name: 'مصروفي' },
    user: { id: random(), name: 'masrouf', displayName: 'مصروفي' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
  } });
  return toText(made.rawId);
}

async function askFace(id) {
  try {
    return !!(await navigator.credentials.get({ publicKey: {
      challenge: random(), userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: toBytes(id), transports: ['internal'] }],
    } }));
  } catch { return false; }
}

// Full screen keypad. mode "open" unlocks, "check" confirms the current PIN, "set" asks for a new one twice.
// Resolves to true (open, check), the new lock (set), or null when cancelled.
export function pinScreen(ctx, mode) {
  const L = ctx.state.lang, lock = ctx.state.lock;
  return new Promise(done => {
    let typed = '', first = null, busy = false;
    const title = h('h1', {}, t(mode === 'set' ? 'newPin' : mode === 'check' ? 'oldPin' : 'enterPin', L));
    const note = h('p', { class: 'error', role: 'alert' });
    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => h('i')));
    const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < typed.length));
    const finish = result => { clearInterval(timer); el.close(); el.remove(); done(result); };
    const wrong = key => {
      note.textContent = t(key, L);
      dots.classList.remove('shake');
      void dots.offsetWidth;
      dots.classList.add('shake');
      play('delete');
    };
    const waiting = () => Math.ceil(((Number(localStorage.getItem('masrouf.wait')) || 0) - Date.now()) / 1000);
    const timer = setInterval(() => {
      const s = waiting();
      if (s > 0) note.textContent = `${t('waitPin', L)} ${s}`;
      else if (note.textContent.startsWith(t('waitPin', L))) note.textContent = '';
    }, 500);

    async function submit() {
      busy = true;
      if (mode === 'set') {
        if (first === null) { first = typed; title.textContent = t('againPin', L); note.textContent = ''; }
        else if (typed === first) return finish(await makeLock(typed));
        else { first = null; title.textContent = t('newPin', L); wrong('pinMismatch'); }
      } else if (await checkPin(lock, typed)) {
        localStorage.removeItem('masrouf.fails');
        return finish(true);
      } else {
        const fails = (Number(localStorage.getItem('masrouf.fails')) || 0) + 1;
        localStorage.setItem('masrouf.fails', fails);
        if (waitAfter(fails)) localStorage.setItem('masrouf.wait', Date.now() + waitAfter(fails));
        wrong('wrongPin');
      }
      typed = '';
      paint();
      busy = false;
    }
    const press = digit => {
      if (busy || (mode !== 'set' && waiting() > 0)) return;
      typed += digit;
      paint();
      if (isPin(typed)) submit();
    };
    const face = async () => { if (await askFace(lock.face)) finish(true); };
    const hasFace = mode === 'open' && lock?.face;

    const el = h('dialog', { class: 'lock', 'aria-label': title.textContent, oncancel: e => e.preventDefault(),
      onkeydown: e => {
        if (/^\d$/.test(e.key)) press(e.key);
        if (e.key === 'Backspace') { typed = typed.slice(0, -1); paint(); }
      } },
      h('div', { class: 'mark' }, logo()), title, dots, note,
      h('div', { class: 'pad', dir: 'ltr' },
        ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => h('button', { type: 'button', onclick: () => press(d) }, d)),
        hasFace ? h('button', { type: 'button', class: 'plain', 'aria-label': t('faceId', L), onclick: face }, icon('face')) : h('span'),
        h('button', { type: 'button', onclick: () => press('0') }, '0'),
        h('button', { type: 'button', class: 'plain', 'aria-label': t('delete', L), onclick: () => { typed = typed.slice(0, -1); paint(); } }, icon('erase'))),
      mode === 'open' ? '' : h('button', { type: 'button', class: 'quiet', onclick: () => finish(null) }, t('cancel', L)));
    el.setAttribute('autofocus', '');
    el.tabIndex = -1;
    document.body.append(el);
    el.showModal();
    el.focus();
    // Try Face ID at once; if the phone wants a tap first, the face button does it.
    if (hasFace) face();
  });
}
