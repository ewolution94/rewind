// The built page in two real browsers, desktop and phone: `npm run build && npm run test:e2e`. Local only.
// SHOTS=<folder> keeps a picture of each state.
import { apps } from '../../shared/apps.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium, webkit } from 'playwright';

const root = path.resolve(import.meta.dirname, '../..');
const port = 8330 + Math.floor(Math.random() * 60);
const url = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['server/server.mjs'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: 'ignore' });
process.on('exit', () => child.kill());
for (let i = 0; i < 100 && !(await fetch(`${url}/healthz`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 50));

const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
let failed = 0;

async function run(name, browser, size) {
  const phone = size === 'phone';
  const context = await browser.newContext({ viewport: SIZES[size], hasTouch: phone, locale: 'en-GB', deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  const shot = (what) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}-${size}-${what}.png` });
  const h1 = () => page.locator('h1').innerText();
  const still = async (path) => { await page.waitForURL(url + path); await page.waitForTimeout(80); };
  const step = async (what, fn) => { try { await fn(); } catch (e) { failed++; console.log(`✗ ${name} ${size}: ${what}\n  ${e.message.split('\n').slice(0, 6).join('\n  ')}`); } };
  const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the screen');
  const loaded = () => page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
  const slider = page.getByRole('slider');

  await page.goto(url);
  await loaded();
  await step('opens on Planum, its first version', async () => {
    assert.equal(await h1(), 'One room, two rectangles');
    assert.match(await page.locator('.when').innerText(), /18\s+May 2026/);
    await noOverflow();
    await shot('start');
  });
  await step('the picture is really painted, not blank', async () => {
    const box = await page.locator('.view').boundingBox();
    const png = await page.screenshot({ clip: box });
    const blank = await context.newPage(); // the app's own page may not read data: addresses
    const colours = await blank.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
      c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, img.width, img.height).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 404) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
      return seen.size;
    }, png.toString('base64'));
    await blank.close();
    assert.ok(colours > 8, `${colours} colours`);
  });
  await step('fits the screen without scrolling', async () => {
    const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(over <= 0, `${over}px too tall`);
  });
  await step('the arrow keys go version by version', async () => {
    await page.keyboard.press('ArrowRight');
    await still('/planum/2');
    assert.equal(await h1(), 'A catalogue and an inspector');
    await page.keyboard.press('End');
    await still('/planum/now');
    await page.keyboard.press('Home');
    await still('/planum');
  });
  await step('a slow drag stops between two versions', async () => {
    const r = await slider.boundingBox();
    await page.mouse.move(r.x + 2, r.y + 10);
    await page.mouse.down();
    const x = await page.evaluate(() => { const v = [...document.querySelectorAll('.version')].map((i) => i.getBoundingClientRect().x); return (v[2] + v[3]) / 2; });
    await page.mouse.move(x, r.y + 10, { steps: 8 });
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.view .old').innerText(), '18 Jul');
    assert.equal(await page.locator('.view .new').innerText(), '26 Aug');
    await loaded();
    await shot('between');
    await page.keyboard.press('ArrowRight');
    await still('/planum/4');
    assert.equal(await page.locator('.view .old').count(), 0);
  });
  await step('a flick on the picture goes to the next version', async () => {
    const r = await page.locator('.view').boundingBox();
    await page.mouse.move(r.x + r.width * 0.7, r.y + 100);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.4, r.y + 100, { steps: 3 });
    await page.mouse.up();
    await still('/planum/5');
  });
  await step('a tap on every date goes there', async () => {
    for (const [i, to] of [[1, '/planum/2'], [5, '/planum/now'], [0, '/planum']]) {
      const b = await page.locator('.ruler span').nth(i).boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await still(to);
    }
  });
  await step('all the apps on one ruler', async () => {
    await page.keyboard.press('End');
    await still('/planum/now');
    await page.locator('a.app').click();
    await still('/apps');
    await loaded();
    await noOverflow();
    const rows = page.locator('ol a');
    assert.equal(await rows.count(), Object.keys(apps).length);
    assert.equal(await rows.first().getAttribute('aria-current'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '/planum');
    // Every dot can be told from its neighbour, and none leaves the screen.
    const dots = await page.locator('.line').evaluateAll((all) => all.map((l) => [...l.querySelectorAll('u')].map((u) => { const r = u.getBoundingClientRect(); return [r.left, r.right]; })));
    dots.forEach((d, n) => { d.forEach(([l, r], i) => assert.ok(l >= 0 && r <= SIZES[size].width && (!i || l - d[i - 1][0] >= 11.5), `row ${n}: ${JSON.stringify(d)}`)); });
    assert.equal(dots.flat().length, Object.values(apps).reduce((n, a) => n + a.versions.length, 0));
    const cut = await page.locator('ol .name').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
    assert.deepEqual(cut, [], 'names cut off');
    await shot('apps');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await still('/axioma');
    await page.goBack();
    await still('/apps');
    assert.equal(await rows.nth(1).getAttribute('aria-current'), 'true');
    await page.keyboard.press('Escape');
    await still('/axioma');
    await page.goto(`${url}/apps`);
    assert.equal(await rows.count(), Object.keys(apps).length);
    await rows.first().click();
    await still('/planum');
  });
  await step('the labels on the ruler keep apart and stay on the page', async () => {
    for (const [key, { name: app }] of Object.entries(apps)) {
      await page.locator('a.app').click();
      await still('/apps');
      await page.locator(`ol a[href="/${key}"]`).click();
      await still(`/${key}`);
      assert.equal(await page.locator('a.app').innerText(), app);
      await loaded();
      const boxes = await page.locator('.ruler span').evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
      boxes.forEach(([l, r], i) => assert.ok(l >= 0 && r <= SIZES[size].width && (!i || l >= boxes[i - 1][1] + 2), `${app}: ${JSON.stringify(boxes)}`));
      const top = [];
      const n = boxes.length;
      for (let i = 0; i < n; i++) { top.push(await page.locator('.view').evaluate((e) => Math.round(e.getBoundingClientRect().top))); if (i < n - 1) { await page.keyboard.press('Escape'); await slider.focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(750); } }
      assert.equal(new Set(top).size, 1, `${app}: the picture moves with the text, ${top}`);
      await noOverflow();
      await shot(key);
    }
  });
  await step('the other screen', async () => {
    await page.getByRole('radio', { name: phone ? 'Desktop' : 'Phone' }).click();
    await loaded();
    await noOverflow();
    await shot('other');
  });
  await step('German and dark, from the settings', async () => {
    await page.locator('ewo-settings-button').click();
    await page.getByRole('radio', { name: 'Deutsch' }).click();
    await page.getByRole('radio', { name: /Dunkel|Dark/ }).click();
    await page.waitForTimeout(700);
    await shot('settings');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.documentElement.lang + document.documentElement.dataset.theme), 'dedark');
    await noOverflow();
    await shot('german-dark');
  });
  await step('a link to a version, and one to nothing', async () => {
    await page.goto(`${url}/clinch/2`);
    assert.equal(await h1(), 'Clinch, vier Tage später');
    await page.goto(`${url}/nope/9`);
    assert.equal(await h1(), 'Ein Raum, zwei Rechtecke');
  });
  if (!phone) await step('the header lines up with the content, however wide', async () => {
    for (const width of [1024, 1440, 2560, 3440]) {
      await page.setViewportSize({ width, height: 1000 });
      const x = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const pad = (s) => { const e = document.querySelector(s), c = getComputedStyle(e); return [e.getBoundingClientRect().left + parseFloat(c.paddingLeft), e.getBoundingClientRect().right - parseFloat(c.paddingRight)]; };
        return { logo: r('header b').left, main: pad('main'), header: pad('header') };
      });
      assert.equal(x.logo, x.main[0]);
      assert.deepEqual(x.header, x.main);
      await noOverflow();
      if (width === 2560) await shot('wide');
    }
  });
  await step('no errors', async () => assert.deepEqual(errors, []));
  await context.close();
}

const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
await Promise.all(Object.entries(browsers).flatMap(([n, b]) => Object.keys(SIZES).map((s) => run(n, b, s))));
await Promise.all(Object.values(browsers).map((b) => b.close()));
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
