import { type Browser, test } from '@e2e-dev/web';
import { type App, expect, type Screen } from 'e2e';

const BACKEND = 'http://127.0.0.1:3101';
const WEAR = 'yellow_bag';

type Card = { offerId: string; simulated: boolean };
type Deal = {
  status: string;
  offer: { offerId: string };
  wallet: object;
  match: { matchId: string; code: string | null } | null;
};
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
        wear: WEAR,
        ...terms,
      }),
    takeAt: async (query: string) => {
      const { offers } = (await call('POST', '/offers/search', { query })) as { offers: Card[] };
      const [offer] = offers.filter(({ simulated }) => !simulated);
      return call('POST', `/offers/${offer?.offerId}/ask`, { wear: WEAR });
    },
    deal: () => call('GET', '/deal') as Promise<Deal>,
    cancel: async () => {
      const { offer, match } = (await call('GET', '/deal')) as Deal;
      return call('POST', `/offers/${offer.offerId}/cancel`, { matchId: match?.matchId ?? null });
    },
    /** 相手の画面で見た番号を入力する */
    enter: async (code: string) => {
      const { match } = (await call('GET', '/deal')) as Deal;
      return call('POST', `/matches/${match?.matchId}/code`, { code });
    },
  };
}

const press = (screen: Screen, name: string) => screen.getByRole('button', name).tap();
const heading = (screen: Screen, name: string) => expect(screen.getByRole('heading', name)).toBeVisible();
/** 払う人の画面に大きく出ている番号 */
async function shownCode(screen: Screen, browser: Browser) {
  await expect(screen.getByRole('status', 'Your number')).toHaveText(/^\d{4}$/);
  return browser.evaluate(() => document.querySelector('output')?.textContent ?? '');
}
const wrong = (code: string) => String((Number(code) + 1) % 10_000).padStart(4, '0');
async function enterCode(screen: Screen, code: string) {
  await screen.getByLabel(/^The 4-digit number/).fill(code);
  await press(screen, 'Confirm the swap');
}
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** 押さずに待つ。画面は数秒おきに様子を見に行く */
const newsArrives = (screen: Screen, name: string) =>
  expect(screen.getByRole('heading', name)).toBeVisible({ timeout: 12_000 });
const cards = (browser: Browser) => browser.locator('li button');

async function search(app: App, screen: Screen, place: string) {
  await app.open('/en/offers');
  await screen.getByLabel('Station or place').fill(place);
  await press(screen, 'Search');
}

async function askOnTerms(screen: Screen) {
  await screen.getByLabel('Clothing or item').selectOption('Red top');
  await press(screen, 'Ask on these terms');
}

async function sendOffer(app: App, screen: Screen, place: string, line: string, chooseThanks: () => Promise<void>) {
  await app.open('/en/offers');
  await fillOffer(screen, place, line, chooseThanks);
}

async function fillOffer(screen: Screen, place: string, line: string, chooseThanks: () => Promise<void>) {
  await press(screen, 'I can wait: post an offer');
  await screen.getByLabel('Place').selectOption(place);
  await screen.getByLabel('Kind of line').selectOption('Platforms');
  await screen.getByLabel(/^Which line/).fill(line);
  await screen.getByLabel(/^How far ahead/).fill('12');
  await chooseThanks();
  await screen.getByLabel('How long you stay in line').selectOption('30 minutes from now');
  await screen.getByLabel('Where to meet').selectOption('Entrance');
  await screen.getByLabel('Clothing or item').selectOption('Hat');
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
  await expect(screen.getByText('Yellow bag')).toBeVisible();
});

/** 本当に鳴り始めた音の数を、画面に覚えさせる。断られた音は数えない */
const countSounds = (browser: Browser) =>
  browser.evaluate(() => {
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this);
      document.body.dataset.sounds = String(Number(document.body.dataset.sounds ?? 0) + 1);
    };
    return null;
  });
const sounds = (browser: Browser) => browser.evaluate(() => Number(document.body.dataset.sounds ?? 0));

test('a match shows up with a sound and no press', async ({ app, screen, browser }) => {
  await app.open('/en/offers');
  await countSounds(browser);
  await fillOffer(screen, 'Ikebukuro Station', 'Car 1', () => press(screen, '0.50'));
  await heading(screen, 'Your offer is up.');
  expect(await sounds(browser)).toBe(0);
  await browser.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    return null;
  });
  await (await someoneElse(app)).takeAt('Ikebukuro');
  await newsArrives(screen, 'It’s a match.');
  await expect.poll(() => sounds(browser)).toBeGreaterThan(0);
  expect(await browser.evaluate(() => scrollY)).toBe(0);
});

test('the screen checks only while someone is looking and time is left', async ({ app, screen, browser }) => {
  let checks = 0;
  let until: string | undefined;
  await browser.route('**/api/v1/deal', async (route) => {
    checks += 1;
    if (!until) return route.continue();
    const answer = await route.fetch();
    const deal = (await answer.json()) as { offer: object };
    // 期限の直前に聞いた返事は、期限のあとに「待っている」と届く
    const status = checks === 1 ? 'waiting' : 'expired';
    await route.fulfill({ status: 200, json: { ...deal, status, offer: { ...deal.offer, until } } });
  });
  await browser.route('**/api/v1/offers', async (route) => {
    if (!until) return route.continue();
    const answer = await route.fetch();
    const deal = (await answer.json()) as { offer: object };
    await route.fulfill({ status: 201, json: { ...deal, offer: { ...deal.offer, until } } });
  });
  const look = (state: string) =>
    browser.evaluate((now) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => now });
      document.dispatchEvent(new Event('visibilitychange'));
      return null;
    }, state);
  await postOffer(app, screen, 'Shinjuku Station', () => press(screen, '0.50'));
  await look('hidden');
  await pause(500);
  checks = 0;
  await pause(7_000);
  expect(checks).toBe(0);
  await look('visible');
  await expect.poll(() => checks).toBeGreaterThan(0);
  await press(screen, 'Take the offer down');
  await heading(screen, 'This swap is off.');

  await press(screen, 'Back to search');
  checks = 0;
  until = new Date(Date.now() - 1_000).toISOString();
  await fillOffer(screen, 'Shinjuku Station', 'Car 1', () => press(screen, '0.50'));
  await expect(screen.getByRole('heading', 'Time ran out.')).toBeVisible({ timeout: 20_000 });
  const asked = checks;
  await pause(7_000);
  expect(checks).toBe(asked);
});

/** 画面に届く約束の期限だけを、過ぎたことにする */
async function pretendTimeIsUp(browser: Browser) {
  const until = new Date(Date.now() - 1_000).toISOString();
  await browser.route(/\/api\/v1\/(deal|offers\/[^/]+\/ask)$/, async (route) => {
    const answer = await route.fetch();
    const deal = (await answer.json()) as { offer: object } | null;
    await route.fulfill({ status: answer.status, json: deal && { ...deal, offer: { ...deal.offer, until } } });
  });
}

test('a match keeps checking after the offer runs out', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'haneda' });
  await search(app, screen, 'Haneda');
  await pretendTimeIsUp(browser);
  await cards(browser).tap();
  await askOnTerms(screen);
  await other.enter(await shownCode(screen, browser));
  await newsArrives(screen, 'The swap is confirmed.');
});

test('a new person in the same match is announced', async ({ app, screen, browser }) => {
  await app.open('/en/offers');
  await countSounds(browser);
  await fillOffer(screen, 'Akihabara Station', 'Car 1', () => press(screen, '0.50'));
  await heading(screen, 'Your offer is up.');
  const first = await someoneElse(app);
  await first.takeAt('Akihabara');
  await newsArrives(screen, 'It’s a match.');
  await screen.getByLabel(/^The 4-digit number/).fill('12');
  const before = await sounds(browser);
  await browser.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    return null;
  });
  // 画面が見に行く前に、相手が入れ替わる
  await browser.route('**/api/v1/deal', (route) => route.abort());
  await first.cancel();
  await (await someoneElse(app)).takeAt('Akihabara');
  await browser.unroute('**/api/v1/deal');
  await expect.poll(() => sounds(browser), { timeout: 12_000 }).toBeGreaterThan(before);
  await expect(screen.getByLabel(/^The 4-digit number/)).toHaveValue('');
  expect(await browser.evaluate(() => scrollY)).toBe(0);
});

test('news pops up on top of the screen and leaves by itself', async ({ app, screen }) => {
  const quick = { timeout: 12_000 };
  const news = screen.getByRole('region', 'News');
  const found = news.getByText('It’s a match! Go to the meeting point.');
  const off = news.getByText('The match is off. Waiting for the next person.');
  await postOffer(app, screen, 'Sendai Station', () => press(screen, '0.50'));
  await expect(found).toBeHidden();
  const other = await someoneElse(app);
  await other.takeAt('Sendai');
  await expect(found).toBeVisible(quick);
  await expect(found).toBeHidden(quick);
  await other.cancel();
  await expect(off).toBeVisible(quick);
  await press(screen, 'Close this news');
  await expect(off).toBeHidden();
  await heading(screen, 'Your offer is up.');
  await press(screen, 'Take the offer down');
});

/** 出した側にも、申し込んだ側にも、同じ2つの知らせが出る */
const popsUp = (screen: Screen, text: string) =>
  expect(screen.getByRole('region', 'News').getByText(text)).toBeVisible({ timeout: 12_000 });
const MATCHED = 'It’s a match! Go to the meeting point.';
const DONE = 'The number is right. You have a swap!';

test('the person who asks sees both the match and the swap pop up', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'usj' });
  await search(app, screen, 'Universal Studios');
  await cards(browser).tap();
  await askOnTerms(screen);
  await popsUp(screen, MATCHED);
  await other.enter(await shownCode(screen, browser));
  await popsUp(screen, DONE);
});

test('the person who posts sees both the match and the swap pop up', async ({ app, screen }) => {
  await postOffer(app, screen, 'Sendai Station', () => press(screen, '0.50'));
  const { match } = (await (await someoneElse(app)).takeAt('Sendai')) as Deal;
  await popsUp(screen, MATCHED);
  await enterCode(screen, match?.code ?? '');
  await popsUp(screen, DONE);
});

test('a reopened waiting screen makes a sound after any press', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Shin-Osaka Station', () => press(screen, '0.50'));
  await browser.reload();
  await heading(screen, 'Your offer is up.');
  await countSounds(browser);
  await screen.getByRole('heading', 'Your offer is up.').tap();
  await (await someoneElse(app)).takeAt('Shin-Osaka');
  await newsArrives(screen, 'It’s a match.');
  await expect.poll(() => sounds(browser)).toBeGreaterThan(0);
});

test('a person who waits can try the sound first', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Shibuya Station', () => press(screen, '0.50'));
  await browser.reload();
  await heading(screen, 'Your offer is up.');
  await countSounds(browser);
  await press(screen, 'Try the sound');
  await expect.poll(() => sounds(browser)).toBe(1);
  await expect(screen.getByText(/silent mode and the volume/)).toBeVisible();
});

test('a quick search still shows the swap in progress', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Tokyo Disneyland', () => press(screen, '0.50'));
  for (const slow of ['**/auth/get-session*', '**/api/v1/deal']) {
    let first = true;
    await browser.route(slow, async (route) => {
      const late = first;
      first = false;
      if (late) await pause(1_500);
      await route.continue();
    });
    await search(app, screen, 'Ueno Zoo');
    await expect(screen.getByRole('button', 'See your swap in progress')).toBeVisible();
    await expect(cards(browser)).toHaveCount(1);
    await browser.unroute(slow);
  }
});

test('leaving with the phone’s back button is not undone by a late answer', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Osaka Station', () => press(screen, '0.50'));
  await browser.route('**/api/v1/deal', async (route) => {
    await pause(1_500);
    await route.continue();
  });
  await browser.evaluate(async () => {
    [...document.querySelectorAll('button')].find((button) => button.textContent === 'Check for news')?.click();
    await new Promise((done) => setTimeout(done, 200));
    history.back();
    return null;
  });
  await heading(screen, 'Find someone who can wait.');
  await pause(2_500);
  await heading(screen, 'Find someone who can wait.');
  await expect(screen.getByRole('button', 'See your swap in progress')).toBeVisible();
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

test('a quick search is not replaced by the opening list', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'After you. “You can do this, me.”');
  await heading(screen, 'You left 0.50 USDC for a later you.');
  // 前に来た人かどうかの確認だけを遅らせ、その前に「探す」を押す
  let first = true;
  await browser.route('**/auth/get-session*', async (route) => {
    const slow = first;
    first = false;
    if (slow) await new Promise((done) => setTimeout(done, 1_500));
    await route.continue();
  });
  await search(app, screen, 'Ueno Zoo');
  await expect(cards(browser)).toHaveCount(1);
  await new Promise((done) => setTimeout(done, 2_500)); // 遅れた一覧が届いても、変わらない
  await expect(cards(browser)).toHaveCount(1);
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
  const { match } = (await other.takeAt('Nagoya')) as Deal;
  await press(screen, 'Check for news');
  await expect(browser.locator('output')).toHaveCount(0);
  // 日本語の入力のまま打っても通じる
  await enterCode(
    screen,
    (match?.code ?? '').replace(/\d/g, (n) => String.fromCharCode(n.charCodeAt(0) + 0xfee0)),
  );
  await heading(screen, 'The swap is confirmed.');
  await expect(screen.getByText('You received 0.50 USDC as thanks.')).toBeVisible();
  await press(screen, '“I got to enjoy my coffee.”');
  await expect(screen.getByText(/That is waiting for a later you\.$/)).toBeVisible();
  await expect(browser.locator('dd')).toHaveText(['12 min', '0.50 USDC', /\d:\d\d/, '0.50 USDC', '1.00 USDC']);
});

test('the payer shows a number and the thanks move when it is entered', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'hakata' });
  await search(app, screen, 'Hakata');
  await cards(browser).tap();
  await askOnTerms(screen);
  await heading(screen, 'It’s a match.');
  await expect(browser.locator('dd')).toHaveText([
    'Front of the line',
    'Yellow bag',
    'Red top',
    '10 min',
    '0.50 USDC',
    /\d:\d\d/,
  ]);
  const code = await shownCode(screen, browser);
  expect(await other.deal()).toMatchObject({ status: 'matched', wallet: { saved: 0 }, match: { code: null } });
  expect(await other.enter(code)).toMatchObject({ status: 'done', wallet: { saved: 500_000, trial: 1_000_000 } });
  await newsArrives(screen, 'The swap is confirmed.');
  await expect(browser.locator('dd')).toHaveText(['10 min', '0.50 USDC', /\d:\d\d/, '0.00 USDC', '0.50 USDC']);
});

test('a wrong number moves nothing and tells how many tries are left', async ({ app, screen }) => {
  await postOffer(app, screen, 'Kyoto Station', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  const { match } = (await other.takeAt('Kyoto')) as Deal;
  await press(screen, 'Check for news');
  await enterCode(screen, wrong(match?.code ?? ''));
  await expect(screen.getByText(/^That number did not work/)).toBeVisible();
  await expect(screen.getByText('4 tries left with this number.')).toBeVisible();
  await expect(screen.getByLabel(/^The 4-digit number/)).toHaveValue('');
  await screen.getByLabel(/^The 4-digit number/).fill('12');
  await pause(7_000); // 裏で様子を見に行っても、注意書きと打ちかけの番号は消えない
  await expect(screen.getByText(/^That number did not work/)).toBeVisible();
  await expect(screen.getByLabel(/^The 4-digit number/)).toHaveValue('12');
  expect(await other.deal()).toMatchObject({ status: 'matched' });
  await enterCode(screen, match?.code ?? '');
  await heading(screen, 'The swap is confirmed.');
});

test('the payer makes a new number after too many wrong tries', async ({ app, screen, browser }) => {
  const other = await someoneElse(app);
  await other.offer({ spot: 'usj' });
  await search(app, screen, 'usj');
  await cards(browser).tap();
  await askOnTerms(screen);
  const old = await shownCode(screen, browser);
  for (let n = 0; n < 5; n += 1) await other.enter(wrong(old));
  await press(screen, 'Check for news');
  await expect(screen.getByText(/^This number stopped working/)).toBeVisible();
  await press(screen, 'Show a new number');
  expect(await other.enter(await shownCode(screen, browser))).toMatchObject({ status: 'done' });
});

test('cancelling a match returns the USDC', async ({ app, screen, browser }) => {
  await search(app, screen, 'Skytree');
  await cards(browser).tap();
  await askOnTerms(screen);
  await heading(screen, 'It’s a match.');
  await browser.reload();
  await heading(screen, 'It’s a match.');
  await press(screen, 'Cancel');
  await heading(screen, 'This swap is off.');
  await press(screen, 'Back to search');
  await screen.getByRole('button', /Skytree/).tap();
  await expect(screen.getByText('The trial USDC from the app pays 1.00 USDC.')).toBeVisible();
  await askOnTerms(screen);
  await press(screen, 'I showed the number');
  await heading(screen, 'The swap is confirmed.');
});

test('taking an offer down never drops an unseen match', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Tokyo Dome', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  let unseen = true;
  await browser.route('**/api/v1/deal', (route) => (unseen ? route.abort() : route.continue()));
  await other.takeAt('Tokyo Dome');
  unseen = false;
  await press(screen, 'Take the offer down');
  await heading(screen, 'It’s a match.');
  await expect(screen.getByText(/^Things changed before you pressed/)).toBeVisible();
  expect(await other.deal()).toMatchObject({ status: 'matched' });
  await press(screen, 'Cancel');
  await heading(screen, 'This swap is off.');
});

test('thanks that arrive while the app is closed are still shown', async ({ app, screen, browser }) => {
  await postOffer(app, screen, 'Makuhari Messe', () => press(screen, '0.50'));
  const other = await someoneElse(app);
  const { match } = (await other.takeAt('Makuhari')) as Deal;
  await press(screen, 'Check for news');
  // 番号は届いたのに、返事だけが届かない
  await browser.route('**/api/v1/matches/*/code', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await enterCode(screen, match?.code ?? '');
  await expect(screen.getByRole('button', 'Try again')).toBeVisible();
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
  await askOnTerms(screen);
  await heading(screen, 'It’s a match.');
  await browser.route('**/api/v1/deal', async (route) => {
    await new Promise((done) => setTimeout(done, 1_500));
    await route.continue();
  });
  // スマホを開き直した直後に押す。tap() はボタンが空くまで待ってしまうので、人の指のように待たずに押す
  await browser.evaluate(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((done) => setTimeout(done, 200));
    const shown = [...document.querySelectorAll('button')].find((b) => b.textContent === 'I showed the number');
    shown?.click();
    return null;
  });
  await heading(screen, 'The swap is confirmed.');
});

/** 取り消しの返事が遅いときに、待たずに「戻る」まで押す */
async function cancelAndGoBack(app: App, screen: Screen, browser: Browser, answer: 'slow' | 'lost') {
  await search(app, screen, 'Skytree');
  await cards(browser).tap();
  await askOnTerms(screen);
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
      ask: 'この条件でお願いする',
      shown: '番号を見せた',
      cancel: '取り消す',
      back: '探す画面に戻る',
      post: '待てるので、条件を出す',
    },
    en: {
      go: 'Search',
      wear: ['Clothing or item', 'Red top'],
      ask: 'Ask on these terms',
      shown: 'I showed the number',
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
    await screen.getByRole('button', /Observation deck/).tap(); // 番号を見せたことにできるのは、模擬の相手だけ
    await screen.getByLabel(words.wear[0]).selectOption(words.wear[1]);
    await fits();
    await press(screen, words.ask);
    await screen.getByRole('button', words.shown).waitFor();
    await fits();
    await press(screen, words.cancel);
    await press(screen, words.back);
    await press(screen, words.post);
    await screen.getByLabel(words.wear[0]).waitFor();
    await fits();
  }
});
