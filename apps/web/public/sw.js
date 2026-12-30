// 電波がなくても画面を開けるようにする。順番と分は必ず API に聞くので、/api は決して保存しない
const CACHE = 'after-you-v1';
const MOST_FILES = 200;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  ),
);

async function keep(request, response) {
  if (!response.ok || response.redirected) return;
  const copy = response.clone();
  const cache = await caches.open(CACHE);
  await cache.put(request, copy);
  const files = (await cache.keys()).filter(({ url }) => new URL(url).pathname.startsWith('/_next/static/'));
  await Promise.all(files.slice(0, Math.max(0, files.length - MOST_FILES)).map((old) => cache.delete(old)));
}

async function page(event) {
  try {
    const response = await fetch(event.request);
    event.waitUntil(keep(event.request, response.clone()));
    return response;
  } catch {
    const options = { ignoreSearch: true };
    return (
      (await caches.match(event.request, options)) ??
      (await caches.match('/ja')) ??
      (await caches.match('/en')) ??
      Response.error()
    );
  }
}

async function file(event) {
  const known = await caches.match(event.request);
  if (known) return known;
  const response = await fetch(event.request);
  event.waitUntil(keep(event.request, response.clone()));
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(event));
  else if (pathname.startsWith('/_next/static/') || pathname.startsWith('/icons/')) event.respondWith(file(event));
});
