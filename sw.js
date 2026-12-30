const CACHE = 'masrouf-c06320e8';
const ASSETS = ['./',
  './app.js',
  './core/categories.js',
  './core/compare.js',
  './core/extract.js',
  './core/ledger.js',
  './core/lock.js',
  './core/money.js',
  './core/pdf.js',
  './core/pick.js',
  './core/report.js',
  './core/store.js',
  './core/summary.js',
  './effects.js',
  './i18n.js',
  './icons.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './lockscreen.js',
  './manifest.webmanifest',
  './screens/compare.js',
  './screens/days.js',
  './screens/entry.js',
  './screens/income.js',
  './screens/report.js',
  './screens/salary.js',
  './screens/scan.js',
  './screens/settings.js',
  './screens/summary.js',
  './screens/today.js',
  './sounds.js',
  './styles.css',
  './ui.js',
  './vendor/tesseract/eng.traineddata.gz',
  './vendor/tesseract/tesseract-core-simd-lstm.wasm.js',
  './vendor/tesseract/tesseract.min.js',
  './vendor/tesseract/worker.min.js',
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Other sites on this domain keep their caches here too; remove only our old ones.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('masrouf-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit ?? fetch(e.request)));
});
