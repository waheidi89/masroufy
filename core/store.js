import { shiftDate } from './ledger.js';

const KEY = 'masrouf';
const CATEGORIES = [['food','أكل','Food'],['coffee','قهوة','Coffee'],['transport','مواصلات','Transport'],
  ['bills','فواتير','Bills'],['shopping','مشتريات','Shopping'],['health','صحة','Health'],['other','تاني','Other']];

export const defaultState = () => ({
  version: 1, lang: 'ar',
  categories: CATEGORIES.map(([id, ar, en]) => ({ id, ar, en, hidden: false })),
  salaries: [], payments: [], lastBackup: null,
});

const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isAmount = v => Number.isSafeInteger(v) && v > 0;
const isId = v => typeof v === 'string' && /^[\w-]+$/.test(v);

function valid(s) {
  return !!s && s.version === 1 && ['ar', 'en'].includes(s.lang)
    && Array.isArray(s.categories) && s.categories.every(c => c && isId(c.id) && typeof c.ar === 'string' && typeof c.en === 'string' && typeof c.hidden === 'boolean'
      && (c.icon === undefined || isId(c.icon)) && (c.deleted === undefined || typeof c.deleted === 'boolean'))
    && Array.isArray(s.salaries) && s.salaries.every(x => x && isDate(x.date) && isAmount(x.amount))
    && Array.isArray(s.payments) && s.payments.every(p => p && isId(p.id) && isDate(p.date) && isAmount(p.amount)
      && isId(p.category) && ['cash', 'card', 'transfer'].includes(p.method) && typeof p.note === 'string'
      && (p.details === undefined || typeof p.details === 'string'))
    && (s.incomes === undefined || (Array.isArray(s.incomes) && s.incomes.every(x => x && isId(x.id) && isDate(x.date) && isAmount(x.amount) && typeof x.note === 'string')))
    && (s.lastBackup === null || isDate(s.lastBackup))
    && ['name', 'nameAr', 'nameEn'].every(k => s[k] === undefined || typeof s[k] === 'string')
    && ['sound', 'hide'].every(k => s[k] === undefined || typeof s[k] === 'boolean')
    && (s.lock === undefined || (!!s.lock && typeof s.lock.salt === 'string' && typeof s.lock.hash === 'string'
      && (s.lock.face === undefined || typeof s.lock.face === 'string')));
}

export function importBackup(text) {
  let s;
  try { s = JSON.parse(text); } catch { throw new Error('invalid-backup'); }
  if (!valid(s)) throw new Error('invalid-backup');
  return s;
}

// The lock belongs to this phone, so it stays out of backups.
export const exportBackup = ({ lock, ...state }) => JSON.stringify(state);
export function save(storage, state) {
  if (!valid(state)) throw new Error('invalid-state');
  storage.setItem(KEY, JSON.stringify(state));
}

export function load(storage) {
  const text = storage.getItem(KEY);
  if (text === null) return defaultState();
  try { return importBackup(text); } catch {
    storage.setItem(KEY + '.corrupt', text);
    return defaultState();
  }
}

// The message to show when a backup is more than a week overdue, or null.
export function backupDue({ payments, incomes = [], lastBackup }, today) {
  const dates = [...payments, ...incomes].map(x => x.date).sort();
  if (!dates.length || (lastBackup ?? dates[0]) >= shiftDate(today, -7)) return null;
  return lastBackup ? 'backupDue' : 'backupNever';
}
