// Only manage assets for this installation, including on shared Pages origins.
const root = self.registration.scope;
const index = new URL('index.html', root).href;
const prefix = 'nienie:' + root + ':';
const name = prefix + 'v6';
const icons = ['manifest.webmanifest', 'icon-48.png', 'icon-72.png', 'icon-96.png',
               'icon-144.png', 'icon-192.png', 'icon-512.png'].map(path => new URL(path, root).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    // The document already contains all audio, artwork and rendering code.
    // An unavailable optional icon should not prevent offline play.
    await cache.add(new Request(index, {cache:'reload'}));
    await Promise.all(icons.map(url => cache.add(new Request(url, {cache:'reload'})).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      if (key === 'nienie-classic-v1' || key === 'nienie-classic-v2') {
        // Older caches did not include the app scope. Leave other paths alone.
        const old = await caches.open(key);
        for (const request of await old.keys()) {
          const url = request.url;
          if (url === index || url === root || icons.includes(url)) await old.delete(request);
        }
        if (!(await old.keys()).length) await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const page = url.href === root || url.href === index;
  if (!page && !icons.includes(url.href)) return;

  const key = page ? index : url.href;
  const cache = caches.open(name);
  // Serve navigations from the network when available. Keep the cache write
  // alive without delaying first paint or returning HTML for missing images.
  const result = (async () => {
    if (!page) {
      const fresh = await cache.then(c => c.match(key)).catch(() => null);
      if (fresh) return {response:fresh};
    }
    let response;
    try {
      response = await fetch(request, {cache:'no-store'});
      if (response.ok && !response.redirected && response.status === 200 &&
          (!page || response.headers.get('Content-Type')?.includes('text/html'))) {
        const copy = response.clone();
        return {response, write:cache.then(c => c.put(key, copy)).catch(() => {})};
      }
    } catch (_) {}
    const saved = await cache.then(c => c.match(key)).catch(() => null);
    return {response:saved || response || Response.error()};
  })();
  event.respondWith(result.then(r => r.response));
  event.waitUntil(result.then(r => r.write));
});
