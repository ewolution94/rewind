// How each version is rebuilt from Git and what happens before its picture. The ids are those in
// shared/apps.mjs. A version without a commit is photographed on the app's own site.

// Axioma's old commits hold a real collection. It is deleted before anything starts, and the demo data
// from the deploy branch takes its place. Never photograph Axioma without this.
const demoData = {
  remove: ['data', 'backups', 'export.csv', 'manifests', 'scratch'],
  seed: { ref: 'origin/main', from: 'webapp/mock_seed', to: 'data' },
};

import { beat } from './beat.mjs';
import { pulse } from './pulse.mjs';

const node = { serve: 'node', args: ['server/server.mjs'], build: ['.'] };
// The first visit's guide, when a version has one.
async function skip(page) {
  for (const name of ['Skip', 'Close']) {
    const at = page.getByText(name, { exact: true }).first();
    if (await at.isVisible()) { await at.click(); await page.waitForTimeout(800); }
  }
}
/** Four at a table, three of them bots, and the first hand dealt. */
async function deal(page) {
  await skip(page);
  await page.getByRole('textbox').first().fill('Eva');
  await page.getByText(/new table/i).first().click();
  for (let i = 0; i < 3; i++) { await page.getByText('Add a bot').first().click(); await page.waitForTimeout(700); }
  await page.getByRole('button', { name: 'Deal', exact: true }).click();
  await page.waitForTimeout(7000);
}
async function track(page) {
  await page.locator('input[type=file]').first().setInputFiles({ name: 'Demo beat.wav', mimeType: 'audio/wav', buffer: beat() });
  await page.waitForTimeout(7000);
}
/** The case the start screen offers first. */
async function openCase(page) {
  await skip(page);
  // "Case of the day" was a heading before it became the button.
  const link = page.getByText(/open the case/i).first();
  await (await link.isVisible() ? link : page.getByText(/case of the day|first case/i).first()).click();
  await page.waitForTimeout(1500);
  await skip(page);
}
const wall = async (page) => { await page.getByText(/^\s*wall\s*$/i).first().click(); await page.waitForTimeout(800); };

const button = (page, name) => page.getByRole('button', { name }).first();
/** The name typed and the room opened. */
async function room(page, open) {
  await skip(page);
  await page.locator('input').first().fill('Eva');
  await button(page, open).click();
  await page.waitForTimeout(1500);
}
async function bots(page, n) {
  for (let i = 0; i < n; i++) { await page.getByText(/add a bot/i).first().click(); await page.waitForTimeout(700); }
}
async function roll(page) {
  await skip(page);
  await page.locator('input').first().fill('Eva');
  await page.locator('.home .btn.primary').first().click();
  const go = page.locator('.throw[aria-disabled="false"]');
  await go.waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
  await go.click();
  await page.waitForTimeout(5000);
}
async function practice(page) {
  await button(page, 'Try a practice run').click();
  await page.getByLabel('Your name').first().fill('Eva');
  await button(page, 'Start the practice run').click();
  await page.waitForTimeout(12000);
}
/** Eva's own turn, with a word everybody can draw. */
async function draw(page) {
  await room(page, /new game/i);
  await bots(page, 3);
  await button(page, /more settings/i).click();
  await page.locator('textarea').first().fill('House, Little house, Big house, Old house, New house, Country house, Family house, Holiday house, Summer house, Garden house');
  await page.waitForTimeout(1500);
  await page.locator('ewo-switch[aria-label="Only your own words"]').click();
  await page.waitForTimeout(800);
  await button(page, /start the game/i).click();
  await page.locator('button.choice').first().click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  const box = await page.locator('canvas').first().boundingBox();
  const lines = [
    [[0.32, 0.8], [0.32, 0.48], [0.62, 0.48], [0.62, 0.8], [0.32, 0.8]], [[0.28, 0.5], [0.47, 0.22], [0.66, 0.5]],
    [[0.42, 0.8], [0.42, 0.62], [0.5, 0.62], [0.5, 0.8]], [[0.54, 0.56], [0.59, 0.56], [0.59, 0.64], [0.54, 0.64], [0.54, 0.56]],
    [[0.12, 0.8], [0.32, 0.8]], [[0.62, 0.8], [0.9, 0.8]], [[0.78, 0.8], [0.78, 0.6]],
    Array.from({ length: 13 }, (_, i) => [0.78 + 0.07 * Math.cos(i * Math.PI / 6), 0.5 + 0.11 * Math.sin(i * Math.PI / 6)]),
  ];
  for (const [first, ...rest] of lines) {
    const at = ([x, y]) => [box.x + box.width * x, box.y + box.height * y];
    await page.mouse.move(...at(first));
    await page.mouse.down();
    for (const p of rest) await page.mouse.move(...at(p), { steps: 6 });
    await page.mouse.up();
  }
}
async function spin(page) {
  await page.getByPlaceholder(/names/i).fill('Eva, Ben, Carla, David, Elif, Finn, Greta, Jonas');
  await button(page, /^add$/i).click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  await button(page, /^spin/i).click();
  await page.waitForTimeout(14000);
}
/** English words, two teams of two, and the board as the spymaster sees it. */
async function board(page) {
  await room(page, /new game/i);
  await page.getByText('English', { exact: true }).last().click();
  await bots(page, 3);
  const go = button(page, /start game/i);
  for (let i = 0; i < 20 && !(await go.isEnabled()); i++) { await button(page, /shuffle/i).click(); await page.waitForTimeout(500); }
  await go.click();
  await page.waitForTimeout(4000);
}
async function alone(page, start) {
  await room(page, start);
  await page.waitForTimeout(5000);
}
async function example(page) {
  await button(page, /start from an example/i).click();
  await page.waitForTimeout(3500);
}
async function doppelkopf(page) {
  await room(page, /new table/i);
  await button(page, /doppelkopf/i).click();
  await page.waitForTimeout(900);
  await skip(page);
  await bots(page, 3);
  await button(page, /^deal$/i).click();
  await page.waitForTimeout(8000);
}
/** Nine cards drawn here, so no real card is copied. */
async function sheet(page) {
  const cards = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 9; i++) {
      const c = new OffscreenCanvas(630, 880), x = c.getContext('2d'), h = i * 40 + 10;
      x.fillStyle = `hsl(${h} 70% 62%)`; x.fillRect(0, 0, 630, 880);
      x.fillStyle = '#fffdf6'; x.beginPath(); x.roundRect(34, 34, 562, 812, 26); x.fill();
      x.fillStyle = `hsl(${h} 60% 84%)`; x.fillRect(66, 126, 498, 356);
      x.fillStyle = `hsl(${h} 65% 48%)`; x.beginPath();
      for (let k = 0; k < 10 + i; k++) { const a = k * 2 * Math.PI / (10 + i), r = k % 2 ? 70 : 140; x.lineTo(315 + r * Math.cos(a), 304 + r * Math.sin(a)); }
      x.fill();
      x.fillStyle = '#26262b'; x.font = '600 50px sans-serif'; x.fillText(`Demo card ${i + 1}`, 66, 100);
      x.fillStyle = '#d9d6cc'; for (let k = 0; k < 5; k++) x.fillRect(66, 540 + k * 52, k === 4 ? 280 : 498, 20);
      out.push(new Uint8Array(await (await c.convertToBlob()).arrayBuffer()).toBase64());
    }
    return out;
  });
  const colour = page.getByRole('radio', { name: 'Colour', exact: true }).first();
  const small = !(await colour.isVisible()); // on a phone the sheet's setup is behind a button
  if (small) await page.locator('header button').first().click();
  await colour.click();
  if (small) { await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
  await page.locator('[data-slot="0"]').click();
  await page.waitForTimeout(600);
  await page.getByRole('radio', { name: 'Upload' }).click();
  await page.waitForTimeout(500);
  await page.locator('input[type=file][multiple]').first().setInputFiles(cards.map((c, i) => ({ name: `demo-${i + 1}.png`, mimeType: 'image/png', buffer: Buffer.from(c, 'base64') })));
  await page.waitForTimeout(2500);
  await page.keyboard.press('Escape');
}
async function lunch(page) {
  await page.getByText('Bistro Boulevard', { exact: true }).locator('visible=true').first().click();
  await page.waitForTimeout(800);
  await page.getByText('22', { exact: true }).locator('visible=true').first().click();
  await page.waitForTimeout(3500);
}

export const recipes = {
  planum: {
    repo: 'room-play-space', serve: 'worker', build: ['.'],
    clicks: ['From example', 'Skip', 'No thanks', 'Not now'],
    versions: {
      // Only a bun.lock back then, and one of its packages is gone: June's lockfile builds it.
      1: { commit: 'ffe8c14', borrow: { commit: '5de3db2', files: ['package.json', 'package-lock.json', 'vite.config.ts'] } },
      2: { commit: '5de3db2' }, 3: { commit: 'dcb348c' }, 4: { commit: '9208f05' }, 5: { commit: '94d1108' }, now: {},
    },
  },
  landing: {
    repo: 'landing', serve: 'static', root: 'site',
    versions: { 1: { commit: '14fa408' }, 2: { commit: '9c5ca81' }, 3: { commit: '7b60ec4' }, 4: { commit: '7c0be0f' }, now: {} },
  },
  clinch: {
    repo: 'clinch', serve: 'node', cwd: 'server', args: ['dist/index.js'], build: ['client', 'server'], wait: 5000,
    versions: { 1: { commit: '2dc1cba' }, 2: { commit: '37535b8' }, now: {} },
  },
  axioma: {
    repo: 'pokemon-scrapper', serve: 'node', cwd: 'webapp', args: ['server.js'], build: ['webapp'], env: { MOCK_MODE: 'true' }, wait: 4000,
    ...demoData,
    clicks: ['output-main.csv', 'All Cards Overview', 'All Overview'], // the start screens are nearly empty, the card list isn't
    versions: {
      1: { commit: 'c92d799', into: 'webapp', build: [] }, // the repo held only the web app then
      2: { commit: 'a60c32f' }, 3: { commit: '41505bc' }, 4: { commit: 'd2d1be6' }, now: { commit: 'origin/main' },
    },
  },
  atrium: {
    repo: 'atrium', ...node, wait: 5000,
    versions: { 1: { commit: '523ec4f' }, 2: { commit: '344c926' }, 3: { commit: '2d229b6' }, now: {} },
  },
  stichle: {
    repo: 'stichle', ...node, posts: true, steps: deal,
    versions: { 1: { commit: 'b36c6f2' }, 2: { commit: '24dfcb1' }, 3: { commit: '1129bed' }, now: { commit: 'origin/release' } },
  },
  pitcher: {
    repo: 'pitcher', ...node, steps: track,
    versions: { 1: { commit: 'd549210' }, 2: { commit: '60481d1' }, now: { commit: 'origin/release' } },
  },
  fundus: {
    repo: 'fundus', ...node, steps: wall,
    versions: { 1: { commit: '1e5013a', steps: undefined }, 2: { commit: '6663462' }, 3: { commit: 'c6d6e93' }, now: { commit: 'origin/release' } },
  },
  taeterle: {
    repo: 'taeterle', ...node, steps: openCase,
    versions: { 1: { commit: 'abc29b4' }, 2: { commit: 'a0265dc' }, 3: { commit: '0db68f9' }, now: { commit: 'origin/release' } },
  },
  wuerfle: {
    repo: 'wuerfle', ...node, steps: roll,
    versions: { 1: { commit: '4bf1913' }, 2: { commit: 'b15aada' }, now: { commit: 'origin/release' } },
  },
  curveextreme: {
    repo: 'curveextreme', ...node, steps: skip,
    versions: { 1: { commit: 'bfaa4ce' }, 2: { commit: '240387d' }, 3: { commit: '550c7d3' }, now: { commit: 'origin/release' } },
  },
  wichtle: {
    // The practice group: nine made-up colleagues, sixty times faster than for a person.
    repo: 'wichtle', ...node, posts: true, env: { WICHTLE_PRACTICE_PACE: '60' }, steps: practice,
    versions: { 1: { commit: 'a02c15b' }, 2: { commit: '9bd2edd' }, now: { commit: 'origin/release' } },
  },
  pulse: {
    repo: 'pulse', serve: 'node', cwd: 'server', args: ['dist/index.js'], build: ['client', 'server'], prepare: pulse, wait: 4000,
    versions: { 1: { commit: 'a5c2589' }, 2: { commit: '8b690f9' }, now: { commit: 'origin/release' } },
  },
  'aale-spiele': {
    repo: 'aale-spiele', ...node,
    versions: { 1: { commit: 'dfc96da' }, now: { commit: 'origin/release' } },
  },
  kritzle: {
    repo: 'kritzle', ...node, posts: true, steps: draw,
    versions: { 1: { commit: 'ce229cc' }, 2: { commit: 'a57ff6b' }, now: { commit: 'origin/release' } },
  },
  schaetzle: {
    // The lobby, not a round: a round shows photos from other people's listings.
    repo: 'schaetzle', ...node, posts: true, steps: (page) => room(page, /new game/i),
    versions: { 1: { commit: '939b1bc' }, 2: { commit: 'ab671f6' }, now: { commit: 'origin/release' } },
  },
  randomiser: {
    repo: 'randomiser', ...node, steps: spin,
    versions: { 1: { commit: '7a04e1b' }, 2: { commit: '594ea70' }, now: { commit: 'origin/release' } },
  },
  cdnms: {
    repo: 'cdnms', ...node, posts: true, steps: board,
    versions: { 1: { commit: '89efe2c' }, 2: { commit: '163fc90' }, now: { commit: 'origin/release' } },
  },
  stammtisch: {
    repo: 'stammtisch', ...node, posts: true, steps: doppelkopf,
    versions: { 1: { commit: 'ffa9af3' }, 2: { commit: '02a4e9c' }, now: { commit: 'origin/release' } },
  },
  skibbo: {
    repo: 'skibbo', ...node, steps: (page) => alone(page, /play alone/i),
    versions: { 1: { commit: '72f3974' }, now: { commit: 'origin/release' } },
  },
  yksi: {
    repo: 'yksi', ...node, steps: (page) => alone(page, /play against bots/i),
    versions: { 1: { commit: '8c7adba' }, now: { commit: 'origin/release' } },
  },
  linea: {
    repo: 'linea', ...node, posts: true, steps: example,
    versions: { 1: { commit: 'fb9d76e' }, now: { commit: 'origin/release' } },
  },
  pokeproxy: {
    repo: 'pokeproxy', ...node, steps: sheet,
    versions: { 1: { commit: 'a0888b5' }, now: { commit: 'origin/release' } },
  },
  cantina: {
    // The canteen's own menu, live. Christmas week: the Bistro cooked until the 22nd. Another day needs another date here.
    repo: 'cantina', ...node, wait: 5000, steps: lunch,
    versions: { 1: { commit: 'f9578e9' }, 2: { commit: '160823b' }, now: { commit: 'origin/release' } },
  },
};
