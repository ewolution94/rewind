import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import net from 'node:net';
// The production server on the built page: its headers, and that it answers for nothing it shouldn't.
// Needs `npm run build` first (CI builds before it tests); skipped without one.
const root = new URL('..', import.meta.url).pathname;
const built = existsSync(`${root}dist/index.html`);
/** A port nobody has, from the system: a random one could be taken, by a server that isn't ours. */
const port = await new Promise((resolve, reject) => {
  const probe = net.createServer().once('error', reject).listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});
const url = `http://127.0.0.1:${port}`;
let child;

before(async () => {
  if (!built) return;
  child = spawn(process.execPath, ['server/server.mjs', '--port', String(port)], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'ignore', 'inherit'] });
  let gone;
  child.once('exit', (code, signal) => (gone = `the server stopped (${code ?? signal})`));
  for (let i = 0; i < 100; i++) {
    if (gone) throw new Error(gone);
    if (await fetch(`${url}/healthz`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('the server did not start');
});
after(() => child?.kill());

test('the page, on every address the app has', { skip: !built }, async () => {
  for (const path of ['/', '/planum', '/clinch/2', '/axioma/now']) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /<div id="app">/);
  }
});

test('its content policy: our own origin and nobody else', { skip: !built }, async () => {
  const csp = (await fetch(url)).headers.get('content-security-policy');
  assert.match(csp, /default-src 'self'/);
  assert.doesNotMatch(csp, /https?:/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-(inline|eval)'/);
});

test('the pre-paint script is in the page, and the policy lets exactly that one run', { skip: !built }, async () => {
  const res = await fetch(url);
  const scripts = [...(await res.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.ok(res.headers.get('content-security-policy').includes(`'sha256-${createHash('sha256').update(scripts[0][1]).digest('base64')}'`));
});

test('a file that is not there is a 404, not the page', { skip: !built }, async () => {
  assert.equal((await fetch(`${url}/assets/nope.js`)).status, 404);
});
