import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

const GIVE_WAY = 'After you. “I got to enjoy my coffee.”';
const pngSize = (bytes: Buffer) => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

test('the page opens offline and recovers', async ({ app, browser, screen }) => {
  await app.open('/en');
  await expect.poll(() => browser.evaluate(async () => Boolean(await caches.match('/en')))).toBe(true);
  await browser.setNetwork('offline');
  await browser.reload();
  await screen.getByRole('button', GIVE_WAY).tap();
  await expect(screen.getByText(/^Could not connect\./)).toBeVisible();
  await browser.setNetwork('online');
  await screen.getByRole('button', 'Try again').tap();
  await expect(screen.getByRole('heading', 'You left 0.50 USDC for a later you.')).toBeVisible();
});

// Amplify は、画面を開く通信（dest が document）だけを新しい版へ移す。Service Worker が代わりに送ると、前の版に留まる
test('reopening an installed page asks for it as a page', async ({ app, browser, screen }) => {
  const asked: unknown[] = [];
  const between = createServer(async (req, res) => {
    if (req.url === '/en') asked.push(req.headers['sec-fetch-dest']);
    const answer = await fetch(new URL(req.url ?? '/', app.baseUrl));
    res.writeHead(answer.status, { 'content-type': answer.headers.get('content-type') ?? '' });
    res.end(Buffer.from(await answer.arrayBuffer()));
  });
  await new Promise<void>((done) => between.listen(0, 'localhost', done));
  try {
    await browser.goto(`http://localhost:${(between.address() as AddressInfo).port}/en`);
    const ready = () => browser.evaluate(async () => Boolean(navigator.serviceWorker.controller));
    await expect.poll(ready).toBe(true);
    await expect.poll(() => browser.evaluate(async () => Boolean(await caches.match('/en')))).toBe(true);
    asked.length = 0;
    await browser.reload();
    await expect(screen.getByRole('button', GIVE_WAY)).toBeVisible();
    expect(asked[0]).toBe('document'); // 続く1回は、オフライン用の保存
  } finally {
    between.closeAllConnections();
    between.close();
  }
});

// 配置用の部品は、画面に max-age=3600 を付ける。そのままだと、新しい版を出しても1時間は古い画面が開く
test('opening a page again asks for the latest version', async ({ app }) => {
  for (const path of ['/ja', '/en', '/ja/offers', '/en/offers']) {
    const { headers } = await fetch(new URL(path, app.baseUrl));
    expect(headers.get('cache-control')).toMatch(/\bmax-age=0\b/);
  }
});

test('opening offline keeps the chosen language', async ({ app, browser, screen }) => {
  const stored = (path: string) =>
    expect.poll(() => browser.evaluate(async (page) => Boolean(await caches.match(page)), path)).toBe(true);
  await app.open('/en');
  await stored('/en');
  await screen.getByRole('link', '日本語').tap();
  await stored('/ja');
  await screen.getByRole('link', 'English').tap();
  await expect(screen.getByRole('link', '日本語')).toBeVisible();
  await browser.setNetwork('offline');
  await app.open('/');
  await expect(screen.getByRole('button', GIVE_WAY)).toBeVisible();
});

test('answers from the server are never stored', async ({ app, browser, screen }) => {
  await app.open('/en');
  await expect.poll(() => browser.evaluate(async () => Boolean(await caches.match('/en')))).toBe(true);
  await browser.reload();
  await screen.getByRole('button', GIVE_WAY).tap();
  await expect(screen.getByRole('button', 'On to a busy day')).toBeVisible();
  const stored = await browser.evaluate(async () => {
    const caches_ = await Promise.all((await caches.keys()).map((name) => caches.open(name)));
    return (await Promise.all(caches_.map((cache) => cache.keys()))).flat().map(({ url }) => new URL(url).pathname);
  });
  expect(stored.length).toBeGreaterThan(1);
  expect(stored.filter((path) => path.startsWith('/api'))).toEqual([]);
});

test('each language has a manifest whose icons exist', async ({ request }) => {
  type Manifest = { lang: string; start_url: string; display: string; icons: { src: string; sizes: string }[] };
  for (const lang of ['ja', 'en']) {
    const manifest = await (await request.get(`/${lang}/manifest.webmanifest`)).json<Manifest>();
    expect(manifest).toMatchObject({ lang, start_url: `/${lang}`, display: 'standalone' });
    for (const { src, sizes } of manifest.icons)
      expect(pngSize(await (await request.get(src)).body()).join('x')).toBe(sizes);
  }
});

test('each language has a 16 by 9 cover', async ({ request }) => {
  for (const lang of ['ja', 'en'])
    expect(pngSize(await (await request.get(`/cover-${lang}.png`)).body())).toEqual([1920, 1080]);
});
