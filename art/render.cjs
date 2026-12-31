// アイコンとカバー画像を作り直す。Playwright が要る：node art/render.cjs
const { writeFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const out = path.join(__dirname, '../apps/web/public');
const ICONS = [
  ['icons/icon-192.png', 192, 96, 3.7],
  ['icons/icon-512.png', 512, 96, 3.7],
  ['icons/icon-maskable-512.png', 512, 0, 2.9],
  ['icons/apple-touch-icon.png', 180, 0, 3.4],
];

(async () => {
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`file://${path.join(__dirname, 'art.html')}`);
  const draw = (make, args) =>
    page.evaluate(
      ([name, given]) => {
        document.body.innerHTML = art[name](...given);
        return document.body.innerHTML;
      },
      [make, args],
    );

  const icon = await page.evaluate(() => art.icon(96, 3.7));
  writeFileSync(path.join(out, 'icons/icon.svg'), `${icon.replace('>', '><title>After You</title>')}\n`);
  for (const [file, size, radius, scale] of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    await draw('icon', [radius, scale]);
    await page.screenshot({ path: path.join(out, file), omitBackground: true });
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const lang of ['en', 'ja']) {
    await draw('cover', [lang]);
    const fonts = await page.evaluate(async () => {
      const text = document.querySelector('#cover').textContent;
      return (await document.fonts.load('900 60px "Zen Maru Gothic"', text)).length;
    });
    if (fonts === 0) throw new Error('font did not load');
    await page.screenshot({ path: path.join(out, `cover-${lang}.png`) });
  }
  await browser.close();
})();
