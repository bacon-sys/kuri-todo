// 讓網頁版沒有網路也能開。發布時 VERSION 會換成版本號，手機才會抓新的。
const NAME = 'kuri-todo-VERSION', FILES = ['./', 'style.css', 'core.js', 'kuri.js', 'app.js', 'huninn.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'icon-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('kuri-todo-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) ?? fetch(e.request)));
});
