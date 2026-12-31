import { type Browser, test } from '@e2e-dev/web';
import { type App, expect, type Screen } from 'e2e';

const press = (screen: Screen, name: string) => screen.getByRole('button', name).tap();
const heading = (screen: Screen, name: string) => expect(screen.getByRole('heading', name)).toBeVisible();
const numbers = (browser: Browser, wait: number, saved: number, owed: number) =>
  expect(browser.locator('dd')).toHaveText([`${wait} min`, `${saved} min`, `${owed} min`]);

async function borrowAndArrive(app: App, screen: Screen) {
  await app.open('/en');
  await press(screen, 'I’m in a hurry');
  await heading(screen, 'The person ahead of you was future you.');
  await press(screen, 'Thanks, I’ll go ahead');
  await heading(screen, 'You’ll make it. Your wait went from 10 to 2 minutes.');
}

async function giveUpAPlace(app: App, screen: Screen) {
  await borrowAndArrive(app, screen);
  await press(screen, 'Now let someone else go first');
  await press(screen, '“I got to enjoy my coffee.”');
  await heading(screen, 'You paid back 8 minutes and saved up 8.');
}

test('future self lets a first visitor go first', async ({ app, screen, browser }) => {
  await borrowAndArrive(app, screen);
  await numbers(browser, 2, 0, 8);
  await expect(screen.getByText(/^Number 2 in line, who was not in a hurry, swapped with you today\./)).toBeVisible();
});

test('giving up a place pays the loan and saves the rest', async ({ app, screen, browser }) => {
  await giveUpAPlace(app, screen);
  await numbers(browser, 20, 8, 0);
});

test('past self returns with the message left behind', async ({ app, screen, browser }) => {
  await giveUpAPlace(app, screen);
  await press(screen, 'Back to a busy day');
  await heading(screen, 'The person ahead of you was you, just now.');
  await expect(screen.getByText(/“I got to enjoy my coffee\.”/)).toBeVisible();
  await press(screen, 'Thanks, I’ll go ahead');
  await numbers(browser, 2, 0, 0);
});

test('money never buys a place', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'Pay to skip ahead');
  await expect(screen.getByText(/^Time is not for sale\./)).toBeVisible();
  await numbers(browser, 10, 0, 0);
});

test('waiting after all returns the borrowed minutes', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'I’m in a hurry');
  await press(screen, 'I’ll wait after all');
  await heading(screen, 'Your train leaves in 8 minutes. Five people are ahead of you.');
  await numbers(browser, 10, 0, 0);
});

test('the screen says the other people are simulated', async ({ app, screen }) => {
  await app.open('/en');
  await expect(screen.getByText(/^The other people in this line are simulated\./)).toBeVisible();
});

test('nothing asks for a name or an email', async ({ app, screen, browser }) => {
  await borrowAndArrive(app, screen);
  await expect(browser.locator('input, form')).toHaveCount(0);
});

test('starting over after a lost answer hides the old minutes', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'I’m in a hurry');
  await heading(screen, 'The person ahead of you was future you.');
  await browser.route('**/accept', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await press(screen, 'Thanks, I’ll go ahead');
  await press(screen, 'Start over');
  await expect(browser.locator('dd')).toHaveText(['10 min', '―', '―']);
  await press(screen, 'I’m in a hurry');
  await numbers(browser, 10, 0, 8);
});

test('a request that ended elsewhere offers only a fresh start', async ({ app, screen, browser }) => {
  await app.open('/en');
  await press(screen, 'I’m in a hurry');
  await heading(screen, 'The person ahead of you was future you.');
  await browser.route('**/accept', (route) => route.fulfill({ status: 409, json: { code: 'ASK_CLOSED' } }));
  await press(screen, 'Thanks, I’ll go ahead');
  await expect(screen.getByRole('button', 'Start over')).toBeVisible();
  await expect(screen.getByRole('button', 'Try again')).toHaveCount(0);
});
