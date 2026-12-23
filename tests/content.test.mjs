import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { apps } from '../shared/apps.mjs';
import { recipes } from '../tools/capture/recipes.mjs';
import { strings } from '../src/lib/strings.ts';
import { checkManifest } from '../vendor/ewo/elements/config-core.js';

const at = (path) => new URL(`../${path}`, import.meta.url);
const dates = JSON.parse(readFileSync(at('shared/pictures.json'), 'utf8'));
const all = Object.entries(apps).flatMap(([key, app]) => app.versions.map((v) => ({ key, app, v })));

test('every version has its texts in both languages, a date, a recipe and its pictures', () => {
  const files = [];
  for (const { key, app, v } of all) {
    for (const words of [v.title, v.caption, app.about, v.note ?? app.note ?? { en: '-', de: '-' }]) for (const l of ['en', 'de']) assert.ok(words[l]?.trim(), `${key}/${v.id}`);
    assert.match(dates[`${key}/${v.id}`].date, /^2026-\d\d-\d\d$/);
    assert.ok(recipes[key].versions[v.id], `${key}/${v.id}`);
    files.push(...['d-1440', 'd-2880', 'p-780'].map((s) => `${key}-${v.id}-${s}.webp`));
  }
  for (const f of files) assert.ok(existsSync(at(`src/pictures/${f}`)), f);
  assert.deepEqual(readdirSync(at('src/pictures')).filter((f) => f.endsWith('.webp')).sort(), files.sort(), 'no picture without a version');
});

test('the versions are in order, today last', () => {
  for (const [key, app] of Object.entries(apps)) {
    const d = app.versions.map((v) => dates[`${key}/${v.id}`].date);
    assert.deepEqual(d, d.toSorted());
    assert.equal(app.versions.at(-1).id, 'now');
  }
});

test('Axioma only ever starts on its demo data', () => {
  assert.ok(recipes.axioma.remove.includes('data'));
  assert.equal(recipes.axioma.seed.from, 'webapp/mock_seed');
  assert.equal(recipes.axioma.env.MOCK_MODE, 'true');
  for (const v of Object.values(recipes.axioma.versions)) assert.ok(v.commit && !('remove' in v) && !('seed' in v));
});

test('the page says the same things in both languages, and Dashboard takes its manifest', () => {
  assert.deepEqual(Object.keys(strings.en), Object.keys(strings.de));
  assert.deepEqual(checkManifest(JSON.parse(readFileSync(at('public/ewo.config.json'), 'utf8'))).problems, []);
});
