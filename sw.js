/* Unterrichtsmanager: hält die App offline verfügbar */
const CACHE = 'unterrichtsmanager-v81';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './pptx.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== 'um-erinnerung').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* Erst das Netz (damit Aktualisierungen ankommen), ohne Netz die gespeicherte Fassung */
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
});
/* Tägliche Erinnerung: Der Versand schickt keinen Inhalt, die Stunden des Tages hat die App im Speicher hinterlegt */
async function erinnern() {
  const d = new Date(), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let L = []; try { const r = await (await caches.open('um-erinnerung')).match('plan'); L = (r && (await r.json())[iso]) || []; } catch (e) { /* dann ohne Stunden */ }
  return self.registration.showNotification('Noten und Beobachtungen eintragen', { body: L.length ? 'Heute: ' + L.join(' · ') : 'Was war heute wichtig?', tag: 'eintragen', lang: 'de', icon: './icon-192.png' });
}
self.addEventListener('push', (e) => { e.waitUntil(erinnern()); });
self.addEventListener('message', (e) => { if (e.data && e.data.erinnerung) e.waitUntil(erinnern()); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    await (await caches.open('um-erinnerung')).put('offen', new Response(String(Date.now())));
    const L = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), w = L.find((c) => !c.url.includes('abstimmen'));
    if (!w) return self.clients.openWindow('./index.html');
    try { await w.focus(); } catch (err) { /* App ist schon vorn */ }
    w.postMessage({ eintragen: 1 });
  })());
});
