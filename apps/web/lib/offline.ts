/**
 * 最初に開いたときは Service Worker がまだ無いので、いま使っているページとファイルをここで保存する
 */
export async function readyForOffline() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  const files = performance
    .getEntriesByType('resource')
    .map(({ name }) => name)
    .filter((name) => name.startsWith(`${location.origin}/_next/static/`));
  const cache = await caches.open('after-you-v1');
  await cache.addAll([...new Set([location.pathname, ...files])]);
}
