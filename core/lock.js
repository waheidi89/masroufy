// A door lock for the app: it keeps others out of the screen, it does not encrypt the data.
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

async function derive(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256));
}

export const isPin = v => /^\d{4}$/.test(v);
export async function makeLock(pin) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derive(pin, salt) };
}
export const checkPin = async (lock, pin) => (await derive(pin, lock.salt)) === lock.hash;
export const waitAfter = fails => (fails > 0 && fails % 5 === 0 ? 30000 : 0);
