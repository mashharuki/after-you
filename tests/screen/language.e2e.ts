import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test('the front page follows the browser language', async ({ request }) => {
  const sentTo = async (language: string) =>
    (await request.get('/', { redirect: 'manual', headers: { 'accept-language': language } })).headers.location;
  expect(await sentTo('ja,en;q=0.9')).toBe('/ja');
  expect(await sentTo('en-US,en;q=0.9')).toBe('/en');
  expect(await sentTo('fr')).toBe('/en');
});

test('the language picked last wins', async ({ app, browser, screen }) => {
  await app.open('/');
  await expect(browser).toHaveURL('/en');
  await screen.getByRole('link', '日本語').tap();
  await expect(browser).toHaveURL('/ja');
  await app.open('/');
  await expect(browser).toHaveURL('/ja');
});

test('the whole story works in Japanese', async ({ app, screen }) => {
  const press = (name: string) => screen.getByRole('button', name).tap();
  const heading = (name: string) => expect(screen.getByRole('heading', name)).toBeVisible();
  await app.open('/ja');
  await press('お先にどうぞ 「がんばれ、わたし」');
  await heading('0.50 USDC を、いつかの自分に残しました。');
  await press('急いでいる日へ');
  await press('急いでいます');
  await heading('前の人がゆずります。お礼を払うのは、あの日のあなた。');
  await press('ありがとう、先に行く');
  await heading('間に合います。待ち時間は10分から2分に。');
});

test('neither language scrolls sideways on a phone', async ({ app, browser }) => {
  for (const lang of ['ja', 'en']) {
    await app.open(`/${lang}`);
    expect(await browser.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});
