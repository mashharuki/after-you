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
        thanks: 500_000,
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

async function sendOffer(app: App, screen: Screen, place: string, line: string, chooseThanks: () => Promise<void>) {
  await app.open('/en/offers');
  await press(screen, 'I can wait: post an offer');
  await screen.getByLabel('Place').selectOption(place);
  await screen.getByLabel('Kind of line').selectOption('Platforms');
  await screen.getByLabel(/^Which line/).fill(line);
  await screen.getByLabel(/^How far ahead/).fill('12');
  await chooseThanks();
  await screen.getByLabel('How long you stay in line').selectOption('30 minutes from now');
  await screen.getByLabel('Where to meet').selectOption('Entrance');
  await screen.getByLabel('Clothing or item').selectOption('Hat');
  await screen.getByLabel('Passphrase').selectOption('Melon (メロン)');
  await press(screen, 'Post this offer');
}

async function postOffer(app: App, screen: Screen, place: string, chooseThanks: () => Promise<void>) {
  await sendOffer(app, screen, place, 'Platform 2, car 3', chooseThanks);
  await heading(screen, 'Your offer is up.');
}

test('a person who can wait posts an offer', async ({ app, screen }) => {
  await postOffer(app, screen, 'Sapporo Station', () => screen.getByLabel(/^Thanks you want/).fill('0.70'));
  await expect(screen.getByText(/Platform 2, car 3/)).toBeVisible();
  await expect(screen.getByText('0.70 USDC')).toBeVisible();
  await (await someoneElse(app)).takeAt('Sapporo');
  await press(screen, 'Check for news');
  await heading(screen, 'It’s a match.');
  await expect(screen.getByText('Lighthouse (灯台)')).toBeVisible();
});

test('a station name finds open offers soonest first', async ({ app, screen, browser }) => {
  await (await someoneElse(app)).offer({ spot: 'sendai', minutesSooner: 5 });
  await (await someoneElse(app)).offer({ spot: 'sendai', minutesSooner: 25 });
  await search(app, screen, 'sendai');
  await expect(cards(browser)).toHaveText([/25 min sooner.*Thanks: 0\.50 USDC.*Until/s, /5 min sooner/]);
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
  await search(app, screen, 'Skytree');
  await expect(cards(browser)).toHaveText([/Simulated/]);
  await cards(browser).tap();
  await heading(screen, 'You get in 15 minutes sooner.');
  await expect(
    screen.getByRole('img', /^A line of people\. Only you and the other person change places/),
  ).toBeVisible();
  await expect(browser.locator('dd')).toHaveText(['15 min', '1.00 USDC', /\d:\d\d/]);
  await expect(screen.getByText('The trial USDC from the app pays 1.00 USDC.')).toBeVisible();
  await expect(screen.getByText(/^We never ask why you are in a hurry/)).toBeVisible();
  await app.back();
  await heading(screen, 'Find someone who can wait.');
});

test('a yielder can ask for nothing', async ({ app, screen, browser }) => {
  await (await someoneElse(app)).offer({ spot: 'yokohama', thanks: 0 });
  await (await someoneElse(app)).offer({ spot: 'yokohama', minutesSooner: 30 });
  await search(app, screen, 'Yokohama');
  await expect(cards(browser)).toHaveCount(2);
  await press(screen, 'Free only');
  await expect(cards(browser)).toHaveText([/No thanks needed/]);
  await cards(browser).tap();
  await expect(screen.getByText('They ask for nothing in return.')).toBeVisible();
  await app.open('/en/offers');
  await press(screen, 'I can wait: post an offer');
  await press(screen, 'None');
  await expect(screen.getByLabel(/^Thanks you want/)).toHaveValue('0');
});

test('past self pays in the market with the message left behind', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'After you. “You can do this, me.”');
  await heading(screen, 'You left 0.50 USDC for a later you.');
  await search(app, screen, 'Ueno Zoo');
  await expect(cards(browser)).toHaveCount(1); // 前に来た人には、探す前から全部の条件が並んでいる
  await cards(browser).tap();
  await expect(screen.getByText('Your earlier self: pays 0.50 USDC.')).toBeVisible();
  await expect(screen.getByText('The trial USDC from the app pays 1.00 USDC.')).toBeVisible();
  await expect(screen.getByText(/“You can do this, me\.”/)).toBeVisible();
});

test('a short wallet leads to free offers and to yielding', async ({ app, screen, browser }) => {
  await search(app, screen, 'Ueno Zoo');
  await cards(browser).tap();
  await heading(screen, 'You are 0.50 USDC short.');
  await expect(screen.getByRole('button', 'Ask on these terms')).toHaveCount(0);
  await expect(screen.getByRole('link', 'Try the story and give up a place')).toBeVisible();
  await press(screen, 'See offers that ask for nothing');
  await heading(screen, 'Find someone who can wait.');
  await expect(screen.getByRole('button', 'Free only')).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(browser).first()).toHaveText(/No thanks needed/);
});

test('a yielder leaves a word after the thanks arrive', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Nagoya Station', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  await other.takeAt('Nagoya');
  await other.met();
  await press(screen, 'Check for news');
  await press(screen, 'We met and swapped');
  await expect(screen.getByText('You received 0.50 USDC as thanks.')).toBeVisible();
  await press(screen, '“I got to enjoy my coffee.”');
  await expect(screen.getByText(/That is waiting for a later you\.$/)).toBeVisible();
  await expect(browser.locator('dd')).toHaveText(['12 min', '0.50 USDC', /\d:\d\d/, '0.50 USDC', '1.00 USDC']);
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
    '0.50 USDC',
    /\d:\d\d/,
  ]);
  await press(screen, 'We met and swapped');
  await expect(screen.getByText('You pressed it. Waiting for the other person.')).toBeVisible();
  expect(await other.deal()).toMatchObject({ status: 'matched', wallet: { saved: 0, trial: 1_000_000 } });
  expect(await other.met()).toMatchObject({ status: 'done', wallet: { saved: 500_000, trial: 1_000_000 } });
  await press(screen, 'Check for news');
  await heading(screen, 'You swapped places.');
  await expect(browser.locator('dd')).toHaveText(['10 min', '0.50 USDC', /\d:\d\d/, '0.00 USDC', '0.50 USDC']);
});

test('cancelling a match returns the USDC', async ({ app, screen, browser }) => {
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
  await expect(screen.getByText('The trial USDC from the app pays 1.00 USDC.')).toBeVisible();
  await askWithSigns(screen);
  await press(screen, 'We met and swapped');
  await heading(screen, 'You swapped places.');
});

test('the payer cannot take the thanks back after the other person pressed', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'usj' });
  await search(app, screen, 'usj');
  await cards(browser).tap();
  await askWithSigns(screen);
  await expect(screen.getByRole('button', 'Cancel')).toBeVisible();
  await other.met();
  // まだ相手の「会えた」を知らない画面から取り消す
  await press(screen, 'Cancel');
  await expect(screen.getByText(/^Someone already pressed “We met”/)).toBeVisible();
  await expect(screen.getByText(/^The other person pressed “We met”/)).toBeVisible();
  await expect(screen.getByRole('button', 'Cancel')).toHaveCount(0);
  await press(screen, 'We met and swapped');
  await heading(screen, 'You swapped places.');
});

test('taking an offer down never drops an unseen match', async ({ app, screen }) => {
  await postOffer(app, screen, 'Tokyo Dome', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  await other.takeAt('Tokyo Dome');
  await press(screen, 'Take the offer down');
  await heading(screen, 'It’s a match.');
  await expect(screen.getByText(/^Things changed before you pressed/)).toBeVisible();
  expect(await other.deal()).toMatchObject({ status: 'matched' });
  await press(screen, 'Cancel');
  await heading(screen, 'This swap is off.');
});

test('thanks that arrive while the app is closed are still shown', async ({ app, screen }) => {
  await postOffer(app, screen, 'Makuhari Messe', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  await other.takeAt('Makuhari');
  await press(screen, 'Check for news');
  await press(screen, 'We met and swapped');
  await expect(screen.getByText('You pressed it. Waiting for the other person.')).toBeVisible();
  await other.met();
  await app.open('/en/offers');
  await press(screen, 'See how your last swap ended');
  await expect(screen.getByText('You received 0.50 USDC as thanks.')).toBeVisible();
  await press(screen, '“You can do this, me.”');
  await expect(screen.getByText(/That is waiting for a later you\.$/)).toBeVisible();
});

test('a refused form brings the reason into view', async ({ app, screen, browser }) => {
  await sendOffer(app, screen, 'Shinagawa Station', '500円', () => press(screen, '0.50'));
  await expect(screen.getByText('Something in that request was not right.')).toBeVisible();
  const seen = await browser.evaluate(() => {
    const note = [...document.querySelectorAll('p')].find((p) =>
      p.textContent?.startsWith('Something in that request'),
    );
    const { top, bottom } = note?.getBoundingClientRect() ?? { top: -1, bottom: -1 };
    return top >= 0 && bottom <= innerHeight;
  });
  expect(seen).toBe(true);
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

/** 取り消しの返事が遅いときに、待たずに「戻る」まで押す */
async function cancelAndGoBack(app: App, screen: Screen, browser: Browser, answer: 'slow' | 'lost') {
  await search(app, screen, 'Skytree');
  await cards(browser).tap();
  await askWithSigns(screen);
  await heading(screen, 'It’s a match.');
  await browser.route('**/api/v1/offers/*/cancel', async (route) => {
    await new Promise((done) => setTimeout(done, 1_000));
    await (answer === 'slow' ? route.continue() : route.abort());
  });
  await browser.evaluate(async () => {
    for (const label of ['Cancel', 'Back to search']) {
      [...document.querySelectorAll('button')].find((button) => button.textContent === label)?.click();
      await new Promise((done) => setTimeout(done, 200));
    }
    return null;
  });
}

test('going back counts while the screen waits for an answer', async ({ app, screen, browser }) => {
  await cancelAndGoBack(app, screen, browser, 'slow');
  await heading(screen, 'Find someone who can wait.');
  await expect(screen.getByRole('button', 'See how your last swap ended')).toBeVisible();
});

test('going back does not hide a failed cancellation', async ({ app, screen, browser }) => {
  await cancelAndGoBack(app, screen, browser, 'lost');
  await expect(screen.getByRole('button', 'Try again')).toBeVisible();
  await heading(screen, 'It’s a match.');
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
