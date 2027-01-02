import { type Browser, test } from '@e2e-dev/web';
import { type App, expect, type Screen } from 'e2e';

const press = (screen: Screen, name: string) => screen.getByRole('button', name).tap();
const heading = (screen: Screen, name: string) => expect(screen.getByRole('heading', name)).toBeVisible();
const numbers = (browser: Browser, wait: number, saved: string) =>
  expect(browser.locator('dd')).toHaveText([`${wait} min`, saved]);

const COFFEE = 'After you. “I got to enjoy my coffee.”';
const PAST_SELF = 'The person ahead lets you go first. Your past self pays the thanks.';

async function giveWay(app: App, screen: Screen) {
  await app.open('/en');
  await press(screen, COFFEE);
  await heading(screen, 'You left 0.50 USDC for a later you.');
}

async function meetPastSelf(app: App, screen: Screen) {
  await giveWay(app, screen);
  await press(screen, 'On to a busy day');
  await press(screen, 'I’m in a hurry');
  await heading(screen, PAST_SELF);
}

test('giving up a place saves all the thanks', async ({ app, screen, browser }) => {
  await app.open('/en');
  await expect(screen.getByText(/the thanks are 0\.50 USDC/)).toBeVisible();
  await numbers(browser, 4, '0.00 USDC');
  await press(screen, COFFEE);
  await heading(screen, 'You left 0.50 USDC for a later you.');
  await numbers(browser, 20, '0.50 USDC');
});

test('the first visit ends with the past self paying', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await expect(screen.getByText(/“I got to enjoy my coffee\.”/)).toBeVisible();
  await expect(screen.getByText(/^The 0\.50 USDC you saved by letting someone go first/)).toBeVisible();
  await press(screen, 'Thanks, I’ll go ahead');
  await heading(screen, 'You’ll make it. Your wait went from 10 to 2 minutes.');
  await numbers(browser, 2, '0.00 USDC');
  await expect(screen.getByText(/^Number 2 in line, who was not in a hurry, swapped with you today/)).toBeVisible();
  await press(screen, 'Find someone who can wait, by station or place');
  await expect(browser).toHaveURL('/en/offers');
});

test('the past self pays from outside the line', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await expect(browser.locator('[role="img"] text')).toHaveText(['Lets you go first', 'You']);
  await expect(screen.getByText('Your earlier self: the message you left for a later you')).toBeVisible();
});

test('leaving the story halfway keeps the saved USDC', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await screen.getByRole('link', 'Find someone who can wait, by station or place').tap();
  await screen.getByLabel('Station or place').fill('Ueno Zoo');
  await press(screen, 'Search');
  const offers = browser.locator('li button');
  await expect(offers).toHaveCount(1);
  await offers.tap();
  await expect(screen.getByText('Your earlier self: pays 0.50 USDC.')).toBeVisible();
  await expect(screen.getByRole('button', 'Ask on these terms')).toBeVisible();
});

test('trying again after a lost answer saves the thanks only once', async ({ app, screen, browser }) => {
  await app.open('/en');
  let lost = false;
  await browser.route('**/yield', async (route) => {
    if (lost) return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  await press(screen, COFFEE);
  await press(screen, 'Try again');
  await heading(screen, 'You left 0.50 USDC for a later you.');
  await numbers(browser, 20, '0.50 USDC');
});

test('a crowded start waits and still begins with one press', async ({ app, screen, browser }) => {
  await app.open('/en');
  let refused = 0;
  await browser.route('**/auth/sign-up/email', async (route) => {
    if (route.request.method !== 'POST' || refused === 2) return route.continue();
    refused += 1;
    await route.fulfill({
      status: 429,
      headers: {
        'access-control-allow-origin': new URL(app.baseUrl).origin,
        'access-control-allow-credentials': 'true',
        'access-control-expose-headers': 'retry-after',
        'retry-after': '1',
      },
      json: { code: 'over_request_rate_limit', message: 'Too many password checks are running.' },
    });
  });
  await press(screen, COFFEE);
  await expect(screen.getByRole('heading', 'You left 0.50 USDC for a later you.')).toBeVisible({ timeout: 12_000 });
  expect(refused).toBe(2);
});

test('a long wait to start is explained at once', async ({ app, screen, browser }) => {
  await app.open('/en');
  await browser.route('**/auth/sign-up/email', async (route) => {
    if (route.request.method !== 'POST') return route.continue();
    await route.fulfill({
      status: 429,
      headers: {
        'access-control-allow-origin': new URL(app.baseUrl).origin,
        'access-control-allow-credentials': 'true',
        'access-control-expose-headers': 'retry-after',
        'retry-after': '50',
      },
      json: { code: 'over_request_rate_limit', message: 'Too many requests.' },
    });
  });
  await press(screen, COFFEE);
  await expect(screen.getByRole('button', 'Try again')).toBeVisible();
});

test('topping up is always refused', async ({ app, screen, browser }) => {
  await giveWay(app, screen);
  await press(screen, 'On to a busy day');
  await press(screen, 'Top up USDC');
  await expect(screen.getByText(/^You can’t top up USDC\./)).toBeVisible();
  await numbers(browser, 10, '0.50 USDC');
});

test('waiting after all returns the USDC', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await press(screen, 'I’ll wait after all');
  await heading(screen, 'Another day. Your train leaves in 8 minutes. Five people are ahead of you.');
  await numbers(browser, 10, '0.50 USDC');
});

test('the screen says the other people are simulated', async ({ app, screen }) => {
  await app.open('/en');
  await expect(screen.getByText(/^The other people in this line are simulated\./)).toBeVisible();
});

test('every amount is labelled as trial USDC', async ({ app, screen }) => {
  for (const path of ['/en', '/en/offers']) {
    await app.open(path);
    await expect(screen.getByText('All USDC here is for trial. It is not real money and has no value.')).toBeVisible();
  }
});

test('nothing asks for a name or an email', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await expect(browser.locator('input, form')).toHaveCount(0);
});

test('starting over after a lost answer hides the old USDC', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await browser.route('**/accept', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await press(screen, 'Thanks, I’ll go ahead');
  await press(screen, 'Start over');
  await numbers(browser, 4, '―');
  await press(screen, COFFEE);
  await numbers(browser, 20, '0.50 USDC');
});

test('USDC spent elsewhere leaves a way to earn more', async ({ app, screen, browser }) => {
  await giveWay(app, screen);
  await press(screen, 'On to a busy day');
  await browser.route('**/api/v1/asks', async (route) => {
    const answer = await route.fetch();
    const ask = (await answer.json()) as object;
    await route.fulfill({ status: 201, json: { ...ask, helpers: [], missing: 500_000, yielderPlaceId: null } });
  });
  await press(screen, 'I’m in a hurry');
  await heading(screen, 'You are 0.50 USDC short.');
  await press(screen, 'Start over');
  await expect(screen.getByRole('button', COFFEE)).toBeVisible();
});

test('a request that ended elsewhere offers only a fresh start', async ({ app, screen, browser }) => {
  await meetPastSelf(app, screen);
  await browser.route('**/accept', (route) => route.fulfill({ status: 409, json: { code: 'ASK_CLOSED' } }));
  await press(screen, 'Thanks, I’ll go ahead');
  await expect(screen.getByRole('button', 'Start over')).toBeVisible();
  await expect(screen.getByRole('button', 'Try again')).toHaveCount(0);
});
