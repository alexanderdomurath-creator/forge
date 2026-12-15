const SHELL_CACHE = 'forge-shell-v20261215-004';
const SHELL = ['./', 'index.html', 'app.js', 'drive-sync.js', 'gemini-coach.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/supabase\.co|googleapis\.com|accounts\.google\.com/.test(u.host)) return;
  e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(SHELL_CACHE).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r)));
});
