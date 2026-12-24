// How each version is rebuilt from Git and what happens before its picture. The ids are those in
// shared/apps.mjs. A version without a commit is photographed on the app's own site.

// Axioma's old commits hold a real collection. It is deleted before anything starts, and the demo data
// from the deploy branch takes its place. Never photograph Axioma without this.
const demoData = {
  remove: ['data', 'backups', 'export.csv', 'manifests', 'scratch'],
  seed: { ref: 'origin/main', from: 'webapp/mock_seed', to: 'data' },
};

import { beat } from './beat.mjs';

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
};
