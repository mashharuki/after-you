import { type Browser, test } from '@e2e-dev/web';
import { type App, expect, type Screen } from 'e2e';

const SPOTS = {
  tokyo: { ja: '東京駅', en: 'Tokyo Station', lat: 35.681, lng: 139.767 },
  shinjuku: { ja: '新宿駅', en: 'Shinjuku Station', lat: 35.691, lng: 139.7 },
  ueno: { ja: '上野駅', en: 'Ueno Station', lat: 35.714, lng: 139.777 },
  zoo: { ja: '上野動物園', en: 'Ueno Zoo', lat: 35.718, lng: 139.771 },
  kyoto: { ja: '京都駅', en: 'Kyoto Station', lat: 34.985, lng: 135.758 },
};
type Terms = { spot: keyof typeof SPOTS; sooner: number; kind?: string; thanks?: number; simulated?: boolean };
type Found = { kind: string; thanks: number };

/** 検索の返事だけを決まった条件に差し替える。ほかのテストが出した条件に左右されずに、ピンを数えるため */
async function findsOnly(browser: Browser, terms: Terms[]) {
  const offers = terms.map(({ spot, sooner, kind = 'platform', thanks = 500_000, simulated = false }, n) => ({
    offerId: `00000000-0000-4000-8000-00000000000${n}`,
    spot: SPOTS[spot],
    kind,
    line: `Line ${n}`,
    minutesSooner: sooner,
    thanks,
    until: new Date(Date.now() + 1_800_000).toISOString(),
    simulated,
    pay: { missing: 0, helpers: [] },
  }));
  await browser.route('**/api/v1/offers/search', async (route) => {
    const { kind, free } = JSON.parse(route.request.postData ?? '{}') as { kind?: string | null; free?: boolean };
    const answer = await route.fetch();
    const real = (await answer.json()) as object;
    const match = (offer: Found) => (!kind || offer.kind === kind) && (!free || offer.thanks === 0);
    await route.fulfill({ status: answer.status, json: { ...real, offers: offers.filter(match) } });
  });
}

const cards = (browser: Browser) => browser.locator('li button');
const press = (screen: Screen, name: string) => screen.getByRole('button', name).tap();
const map = (screen: Screen) => screen.getByRole('region', 'Map of open offers');
const pin = (screen: Screen, place: RegExp) => map(screen).getByRole('button', place);

async function searchAll(app: App, screen: Screen) {
  await app.open('/en/offers');
  await press(screen, 'Search');
}

test('a pin narrows the cards to its place', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'tokyo', sooner: 12 },
    { spot: 'shinjuku', sooner: 8, kind: 'counter' },
    { spot: 'tokyo', sooner: 5, kind: 'counter', thanks: 0 },
  ]);
  await app.open('/en/offers');
  await expect(map(screen)).toBeHidden();
  await press(screen, 'Search');
  await expect(pin(screen, /Shinjuku Station/)).toHaveText(/8 min.*0\.50 USDC/s);
  await expect(pin(screen, /Tokyo Station/)).toHaveText(/2 offers.*up to 12 min/s);
  await pin(screen, /Tokyo Station/).tap();
  await expect(cards(browser)).toHaveText([/12 min sooner/, /5 min sooner/]);
  await expect(screen.getByText('Tokyo Station: 2 offers, most time gained first')).toBeVisible();
  await press(screen, 'Shops');
  await expect(cards(browser)).toHaveText([/5 min sooner/]);
  await expect(pin(screen, /Tokyo Station/)).toHaveText(/5 min/);
  await pin(screen, /Tokyo Station/).tap();
  await expect(cards(browser)).toHaveText([/8 min sooner/, /5 min sooner/]);
  await pin(screen, /Shinjuku Station/).tap();
  await expect(cards(browser)).toHaveCount(1);
  await press(screen, 'Show every place again');
  await expect(cards(browser)).toHaveCount(2);
});

test('pins never pass simulated people off as real', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'tokyo', sooner: 12 },
    { spot: 'tokyo', sooner: 6, simulated: true },
    { spot: 'shinjuku', sooner: 8, simulated: true },
    { spot: 'ueno', sooner: 9 },
  ]);
  await searchAll(app, screen);
  await expect(pin(screen, /Shinjuku Station/)).toHaveText(/Simulated/);
  await expect(pin(screen, /Tokyo Station/)).toHaveText(/1 simulated/);
  await expect(pin(screen, /Ueno Station/)).not.toHaveText(/simulated/i);
});

test('places too close to press apart share one pin', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'zoo', sooner: 20 },
    { spot: 'shinjuku', sooner: 8 },
    { spot: 'ueno', sooner: 7 },
  ]);
  await searchAll(app, screen);
  await expect(map(screen).getByRole('button', /min/)).toHaveCount(2);
  await pin(screen, /Ueno Zoo, Ueno Station/).tap();
  await expect(cards(browser)).toHaveText([/Ueno Zoo/, /Ueno Station/]);
});

test('the map opens on Tokyo and can show every place', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'kyoto', sooner: 15 },
    { spot: 'tokyo', sooner: 12 },
    { spot: 'shinjuku', sooner: 8 },
  ]);
  await searchAll(app, screen);
  await expect(pin(screen, /Tokyo Station/)).toBeVisible();
  await expect(pin(screen, /Kyoto Station/)).toBeHidden();
  await press(screen, 'See every place on the map');
  await expect(pin(screen, /Kyoto Station/)).toBeVisible();
});

test('the nearest offers come first and the location stays on the phone', async ({ app, screen, browser }) => {
  const sent: string[] = [];
  await browser.route('**/*', (route) => {
    sent.push(`${route.request.url} ${route.request.postData ?? ''}`);
    return route.continue();
  });
  await findsOnly(browser, [
    { spot: 'ueno', sooner: 20 },
    { spot: 'tokyo', sooner: 12 },
    { spot: 'shinjuku', sooner: 8 },
  ]);
  await searchAll(app, screen);
  await expect(pin(screen, /Tokyo Station/)).toBeVisible();
  await browser.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (found) =>
      found({ coords: { latitude: 35.6912345, longitude: 139.7054321 } } as GeolocationPosition);
    return null;
  });
  await press(screen, 'Show distance from here');
  await expect(cards(browser)).toHaveText([/Shinjuku/, /Tokyo/, /Ueno/]);
  await expect(screen.getByText('3 offers, nearest first')).toBeVisible();
  await expect(map(screen).getByRole('img', 'You are here')).toBeVisible();
  await press(screen, 'All');
  await expect(cards(browser)).toHaveText([/Shinjuku/, /Tokyo/, /Ueno/]);
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.filter((request) => /35\.69123|139\.70543/.test(request))).toEqual([]);
});

test('the cards still work when the map does not load', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'tokyo', sooner: 12 },
    { spot: 'shinjuku', sooner: 8 },
  ]);
  const withoutStyle = () => browser.route('**/map/style.json', (route) => route.abort());
  const withoutWebGl = () =>
    browser.evaluate(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
      return null;
    });
  // Service Worker が前に保存したものを返さないように消し、あとから読む部品だけを届かなくする
  const withoutParts = async () => {
    await browser.evaluate(async () => {
      for (const name of await caches.keys()) await caches.delete(name);
      return null;
    });
    await browser.route('**/_next/static/**', (route) => route.abort());
  };
  for (const lose of [withoutStyle, withoutWebGl, withoutParts]) {
    await app.open('/en/offers');
    await lose();
    await press(screen, 'Search');
    await expect(cards(browser)).toHaveCount(2);
    await new Promise((done) => setTimeout(done, 1_000)); // 遅れて地図が出ないことも見る
    await expect(map(screen)).toBeHidden();
    await expect(screen.getByText(/Moving the map/)).toBeHidden();
    await cards(browser).first().tap();
    await expect(screen.getByRole('button', 'Ask on these terms')).toBeVisible();
    await browser.unroute('**/map/style.json');
  }
});

test('the map fits a phone in both languages', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'shinjuku', sooner: 60, thanks: 5_000_000, simulated: true },
    { spot: 'zoo', sooner: 20, simulated: true },
    { spot: 'ueno', sooner: 7 },
    { spot: 'kyoto', sooner: 7 },
  ]);
  for (const [lang, go, name] of [
    ['ja', '探す', '待てる人の地図'],
    ['en', 'Search', 'Map of open offers'],
  ] as const) {
    await app.open(`/${lang}/offers`);
    await press(screen, go);
    await expect(screen.getByRole('region', name).getByRole('button', /Ueno|上野/)).toBeVisible();
    expect(await browser.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test('the map speaks the language of the screen', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'tokyo', sooner: 12 },
    { spot: 'shinjuku', sooner: 8 },
  ]);
  // 漢字は端末の書体で描き、英字の書体だけを取りに行く
  let latin = 0;
  await browser.route('**/map/glyphs/**', (route) => {
    if (route.request.url.includes('/0-255.pbf')) latin += 1;
    return route.fulfill({ status: 200, body: '' });
  });
  await app.open('/ja/offers');
  await press(screen, '探す');
  await expect(screen.getByRole('region', '待てる人の地図').getByRole('button', /東京駅/)).toBeVisible();
  await new Promise((done) => setTimeout(done, 1_500));
  expect(latin).toBe(0);
  await searchAll(app, screen);
  await expect.poll(() => latin).toBeGreaterThan(0);
});

test('the zoom buttons never cover a pin', async ({ app, screen, browser }) => {
  await findsOnly(browser, [
    { spot: 'zoo', sooner: 20 },
    { spot: 'shinjuku', sooner: 8 },
    { spot: 'tokyo', sooner: 5 },
  ]);
  await searchAll(app, screen);
  await expect(pin(screen, /Ueno Zoo/)).toBeVisible();
  const covered = await browser.evaluate(() => {
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
    const zoom = boxes('.maplibregl-ctrl-group');
    return boxes('.maplibregl-marker').filter((a) =>
      zoom.some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
    ).length;
  });
  expect(covered).toBe(0);
});
