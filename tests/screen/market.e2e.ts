import { type Browser, test } from '@e2e-dev/web';
import { type App, expect, type Screen } from 'e2e';

const BACKEND = 'http://127.0.0.1:3101';
const SIGNS = { wear: 'yellow_bag', word: 'lighthouse' };

type Card = { offerId: string; simulated: boolean };
type Terms = { spot: string; kind?: string; line?: string; minutesSooner?: number; thanks?: number };

/** 別のスマホを持つ、もう1人。画面と同じ API だけを使う */
async function someoneElse(app: App) {
  const signUp = await fetch(`${BACKEND}/auth/sign-up/email`, {
    method: 'POST',
    body: JSON.stringify({ email: `guest-${crypto.randomUUID()}@example.com`, name: 'Guest' }),
  });
  const { token: session } = (await signUp.json()) as { token: string };
  const signedIn = await fetch(`${BACKEND}/auth/token`, { headers: { 'x-amplifygen3-session': session } });
  const { token } = (await signedIn.json()) as { token: string };
  const call = async (method: string, path: string, body?: object) => {
    const answer = await fetch(`${app.baseUrl}/api/v1${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
    });
    expect(answer.status).toBeLessThan(300);
    return answer.json();
  };
  return {
    offer: (terms: Terms) =>
      call('POST', '/offers', {
        kind: 'platform',
        line: 'Car 3',
        minutesSooner: 10,
        thanks: 8,
        stayMinutes: 30,
        meet: 'line_front',
        signs: SIGNS,
        ...terms,
      }),
    takeAt: async (query: string) => {
      const { offers } = (await call('POST', '/offers/search', { query })) as { offers: Card[] };
      const [offer] = offers.filter(({ simulated }) => !simulated);
      return call('POST', `/offers/${offer?.offerId}/ask`, { signs: SIGNS });
    },
    deal: () => call('GET', '/deal') as Promise<{ status: string; wallet: object; match: { matchId: string } | null }>,
    met: async () => {
      const deal = (await call('GET', '/deal')) as { match: { matchId: string } };
      return call('POST', `/matches/${deal.match.matchId}/met`);
    },
  };
}

const press = (screen: Screen, name: string) => screen.getByRole('button', name).tap();
const heading = (screen: Screen, name: string) => expect(screen.getByRole('heading', name)).toBeVisible();
const cards = (browser: Browser) => browser.locator('li button');

async function search(app: App, screen: Screen, place: string) {
  await app.open('/en/offers');
  await screen.getByLabel('Station or place').fill(place);
  await press(screen, 'Search');
}

async function askWithSigns(screen: Screen) {
  await screen.getByLabel('Clothing or item').selectOption('Red top');
  await screen.getByLabel('Passphrase').selectOption('Penguin (ペンギン)');
  await press(screen, 'Ask on these terms');
}

test('a person who can wait posts an offer', async ({ app, screen }) => {
  await app.open('/en/offers');
  await press(screen, 'I can wait: post an offer');
  await screen.getByLabel('Place').selectOption('Sapporo Station');
  await screen.getByLabel('Kind of line').selectOption('Platforms');
  await screen.getByLabel(/^Which line/).fill('Platform 2, car 3');
  await screen.getByLabel(/^How far ahead/).fill('12');
  await screen.getByLabel(/^Thanks you want/).fill('7');
  await screen.getByLabel('How long you stay in line').selectOption('30 minutes from now');
  await screen.getByLabel('Where to meet').selectOption('Entrance');
  await screen.getByLabel('Clothing or item').selectOption('Hat');
  await screen.getByLabel('Passphrase').selectOption('Melon (メロン)');
  await press(screen, 'Post this offer');
  await heading(screen, 'Your offer is up.');
  await expect(screen.getByText(/Platform 2, car 3/)).toBeVisible();
  await (await someoneElse(app)).takeAt('Sapporo');
  await press(screen, 'Check for news');
  await heading(screen, 'It’s a match.');
  await expect(screen.getByText('Lighthouse (灯台)')).toBeVisible();
});

test('a station name finds open offers soonest first', async ({ app, screen, browser }) => {
  await (await someoneElse(app)).offer({ spot: 'sendai', minutesSooner: 5 });
  await (await someoneElse(app)).offer({ spot: 'sendai', minutesSooner: 25 });
  await search(app, screen, 'sendai');
  await expect(cards(browser)).toHaveText([/25 min sooner.*Thanks: 8 min.*Until/s, /5 min sooner/]);
  await browser.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (found) =>
      found({ coords: { latitude: 38.26, longitude: 140.87 } } as GeolocationPosition);
    return null;
  });
  await press(screen, 'Show distance from here');
  await expect(cards(browser)).toHaveText([/About 1\.0km/, /About 1\.0km/]);
});

test('one tap narrows the offers by kind', async ({ app, screen, browser }) => {
  await (await someoneElse(app)).offer({ spot: 'narita', kind: 'counter', line: 'Bakery' });
  await (await someoneElse(app)).offer({ spot: 'narita', kind: 'facility', line: 'Security' });
  await search(app, screen, 'Narita');
  await expect(cards(browser)).toHaveCount(2);
  await press(screen, 'Shops');
  await expect(cards(browser)).toHaveText([/Bakery/]);
  await press(screen, 'All');
  await expect(cards(browser)).toHaveCount(2);
});

test('an offer shows the swap before asking', async ({ app, screen, browser }) => {
  await search(app, screen, 'Ueno Zoo');
  await expect(cards(browser)).toHaveText([/Simulated/]);
  await cards(browser).tap();
  await heading(screen, 'You get in 20 minutes sooner.');
  await expect(
    screen.getByRole('img', /^A line of people\. Only you and the other person change places/),
  ).toBeVisible();
  await expect(browser.locator('dd')).toHaveText(['20 min', '15 min', /\d:\d\d/]);
  await expect(screen.getByText('Future you lends 15 min of the thanks.')).toBeVisible();
  await expect(screen.getByText(/^We never ask why you are in a hurry/)).toBeVisible();
  await app.back();
  await heading(screen, 'Find someone who can wait.');
});

test('two people meet by their signs and then the thanks move', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'hakata' });
  await search(app, screen, 'Hakata');
  await cards(browser).tap();
  await askWithSigns(screen);
  await heading(screen, 'It’s a match.');
  await expect(browser.locator('dd')).toHaveText([
    'Front of the line',
    /Yellow bag.*Lighthouse/s,
    /Red top.*Penguin/s,
    '10 min',
    '8 min',
    /\d:\d\d/,
  ]);
  await press(screen, 'We met and swapped');
  await expect(screen.getByText('You pressed it. Waiting for the other person.')).toBeVisible();
  expect(await other.deal()).toMatchObject({ status: 'matched', wallet: { saved: 0, owed: 0 } });
  expect(await other.met()).toMatchObject({ status: 'done', wallet: { saved: 8, owed: 0 } });
  await press(screen, 'Check for news');
  await heading(screen, 'You swapped places.');
  await expect(browser.locator('dd')).toHaveText(['10 min', '8 min', /\d:\d\d/, '0 min', '8 min']);
});

test('cancelling a match returns the minutes', async ({ app, screen, browser }) => {
  await search(app, screen, 'Skytree');
  await cards(browser).tap();
  await askWithSigns(screen);
  await heading(screen, 'It’s a match.');
  await browser.reload();
  await heading(screen, 'It’s a match.');
  await press(screen, 'Cancel');
  await heading(screen, 'This swap is off.');
  await press(screen, 'Back to search');
  await screen.getByRole('button', /Skytree/).tap();
  await expect(screen.getByText('Future you lends 12 min of the thanks.')).toBeVisible();
  await askWithSigns(screen);
  await press(screen, 'We met and swapped');
  await heading(screen, 'You swapped places.');
});

test('a press counts while the screen checks for news', async ({ app, screen, browser }) => {
  await search(app, screen, 'Skytree');
  await cards(browser).tap();
  await askWithSigns(screen);
  await heading(screen, 'It’s a match.');
  await browser.route('**/api/v1/deal', async (route) => {
    await new Promise((done) => setTimeout(done, 1_500));
    await route.continue();
  });
  // スマホを開き直した直後に押す。tap() はボタンが空くまで待ってしまうので、人の指のように待たずに押す
  await browser.evaluate(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((done) => setTimeout(done, 200));
    const met = [...document.querySelectorAll('button')].find((button) => button.textContent === 'We met and swapped');
    met?.click();
    return null;
  });
  await heading(screen, 'You swapped places.');
});

test('the market fits a phone in both languages', async ({ app, screen, browser }) => {
  const fits = async () =>
    expect(await browser.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const all = {
    ja: {
      go: '探す',
      wear: ['服装・持ち物', '赤い上着'],
      word: ['合言葉', 'ペンギン（Penguin）'],
      ask: 'この条件でお願いする',
      met: '会えた・入れ替わった',
      cancel: '取り消す',
      back: '探す画面に戻る',
      post: '待てるので、条件を出す',
    },
    en: {
      go: 'Search',
      wear: ['Clothing or item', 'Red top'],
      word: ['Passphrase', 'Penguin (ペンギン)'],
      ask: 'Ask on these terms',
      met: 'We met and swapped',
      cancel: 'Cancel',
      back: 'Back to search',
      post: 'I can wait: post an offer',
    },
  } as const;
  for (const lang of ['ja', 'en'] as const) {
    const words = all[lang];
    await app.open(`/${lang}/offers`);
    await press(screen, words.go);
    await cards(browser).first().waitFor();
    await fits();
    await cards(browser).first().tap();
    await screen.getByLabel(words.wear[0]).selectOption(words.wear[1]);
    await screen.getByLabel(words.word[0]).selectOption(words.word[1]);
    await fits();
    await press(screen, words.ask);
    await screen.getByRole('button', words.met).waitFor();
    await fits();
    await press(screen, words.cancel);
    await press(screen, words.back);
    await press(screen, words.post);
    await screen.getByLabel(words.wear[0]).waitFor();
    await fits();
  }
});
