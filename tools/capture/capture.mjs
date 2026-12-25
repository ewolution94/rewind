// Rebuilds the versions in recipes.mjs from Git and photographs them, desktop and phone. Needs the apps'
// repos beside this one, so it runs on the Mac only; the pictures are committed.
//   npm run capture                       everything that has no picture yet
//   npm run capture -- planum             one app; planum/3 one version
//   npm run capture -- landing/now -f     again, although there is a picture
//   npm run capture -- --rebuild          throw the old builds away first
//   npm run capture -- pulse --build      only build, no pictures
// JOBS=1 does one version at a time (default 4), when something else needs the Mac.
// Builds go to $REWIND_WORK (default: the system's temp folder); no project folder is written to.
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { apps as texts } from '../../shared/apps.mjs';
import { recipes } from './recipes.mjs';

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, '../..');
const DEV = path.dirname(ROOT);
const WORK = path.resolve(process.env.REWIND_WORK || path.join(os.tmpdir(), 'rewind'));
const OUT = path.join(ROOT, 'src/pictures');
const INDEX = path.join(ROOT, 'shared/pictures.json');
const args = process.argv.slice(2);
const force = args.includes('-f') || args.includes('--force'), rebuild = args.includes('--rebuild'), only = args.includes('--build');
const want = args.filter(a => !a.startsWith('-'));
const SIZES = { d: { width: 1440, height: 900 }, p: { width: 390, height: 844 } };
// Each picture's widths in pixels, the largest at double resolution.
const WIDTHS = { d: [2880, 1440], p: [780] };
// The texts say which versions there are, the recipes how to get them.
const apps = Object.fromEntries(Object.entries(texts).map(([key, { live, versions }]) => {
  const { versions: how, ...recipe } = recipes[key];
  return [key, { key, live, recipe, versions: versions.map(({ id }) => ({ id, ...recipe, ...how[id] })) }];
}));
// Old code gets a bare environment: no tokens from the shell.
const ENV = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: os.tmpdir(), CI: '1' };

for (const w of want) {
  const [a, v] = w.split('/');
  if (!apps[a] || (v && !apps[a].versions.some(x => x.id === v))) { console.error(`There is no ${w} in shared/apps.mjs.`); process.exit(2); }
}

const git = (repo, ...a) => execFileSync('git', ['-C', path.join(DEV, repo), ...a], { maxBuffer: 1 << 30 });

function unpack(repo, commit, to, only) {
  fs.mkdirSync(to, { recursive: true });
  execFileSync('tar', ['-x', '-C', to], { input: git(repo, 'archive', commit, ...(only ? ['--', only] : [])), maxBuffer: 1 << 30 });
}

async function sh(cwd, log, ...cmd) {
  const fd = fs.openSync(log, 'a');
  const child = spawn(cmd[0], cmd.slice(1), { cwd, env: ENV, stdio: ['ignore', fd, fd] });
  const [code] = await once(child, 'exit');
  fs.closeSync(fd);
  return code === 0;
}

// Unpacks and builds one version. A finished build leaves `.built` and is used again.
async function build(app, r) {
  const sha = git(r.repo, 'rev-parse', r.commit).toString().trim();
  const dir = path.join(WORK, `${app.key}-${r.id}`), done = path.join(dir, '.built'), log = `${dir}.log`;
  const stamp = JSON.stringify([sha, r.into, r.remove, r.borrow, r.build]);
  if (rebuild || !fs.existsSync(done) || fs.readFileSync(done, 'utf8') !== stamp) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(log, { force: true });
    unpack(r.repo, sha, path.join(dir, r.into ?? '.'));
    for (const f of r.remove ?? []) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
    if (r.borrow) for (const f of r.borrow.files) unpack(r.repo, r.borrow.commit, dir, f);
    for (const sub of r.build ?? []) {
      const at = path.join(dir, sub), flags = ['--ignore-scripts', '--no-audit', '--no-fund', '--legacy-peer-deps'];
      const ok = (await sh(at, log, 'npm', 'ci', ...flags) || await sh(at, log, 'npm', 'install', ...flags)) && await sh(at, log, 'npm', 'run', 'build');
      if (!ok) throw new Error(`the build failed, see ${log}`);
    }
  }
  if (r.seed) { // fresh on every run: the old servers write into it
    const tmp = path.join(dir, '.seed');
    for (const f of [...r.remove, '.seed']) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
    unpack(r.repo, r.seed.ref, tmp, r.seed.from);
    fs.renameSync(path.join(tmp, r.seed.from), path.join(dir, r.seed.to));
  }
  fs.writeFileSync(done, stamp);
  return { dir, sha };
}

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', json: 'application/json' };
const freePort = () => new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

async function serve(dir, r) {
  const port = await freePort(), url = `http://127.0.0.1:${port}`;
  if (r.serve === 'static') {
    const root = path.join(dir, r.root);
    const s = http.createServer((q, a) => {
      let f = path.join(root, decodeURIComponent(new URL(q.url, url).pathname));
      if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); return a.end(); }
      a.setHeader('content-type', TYPES[f.split('.').pop()] ?? 'application/octet-stream');
      fs.createReadStream(f).pipe(a);
    }).listen(port, '127.0.0.1');
    await once(s, 'listening');
    return { url, stop: () => { s.closeAllConnections(); s.close(); } };
  }
  const run = r.serve === 'worker' ? [path.join(HERE, 'worker.mjs'), dir] : r.args;
  const ready = await r.prepare?.(dir); // data of our own, before the server looks for it
  const fd = fs.openSync(`${dir}.log`, 'a');
  const child = spawn(process.execPath, ['-r', path.join(HERE, 'bind.cjs'), ...run], { cwd: path.join(dir, r.cwd ?? '.'), env: { ...ENV, ...r.env, ...ready?.env, TM_PORT: port, PORT: port }, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  const stop = () => { child.kill('SIGKILL'); ready?.stop(); };
  let dead = false;
  child.on('error', () => { dead = true; }).on('exit', () => { dead = true; });
  for (let i = 0; i < 75; i++) {
    if (dead) break;
    try { await fetch(url); return { url, stop }; } catch { await new Promise(ok => setTimeout(ok, 200)); }
  }
  stop();
  throw new Error(`the server didn't start, see ${dir}.log`);
}

// WebP at every width, made by the browser itself.
async function shrink(browser, png, widths) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([src, widths]) => {
      const img = await createImageBitmap(await (await fetch(src)).blob());
      const out = [];
      for (const w of widths) {
        const c = new OffscreenCanvas(w, Math.round(img.height * w / img.width)), x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, 0, 0, c.width, c.height);
        out.push([w, new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer()).toBase64()]);
      }
      return out;
    }, [`data:image/png;base64,${png.toString('base64')}`, widths]);
  } finally { await page.close(); }
}

async function photograph(browser, app, v, url, size) {
  const context = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 2, isMobile: size === 'p', hasTouch: size === 'p', serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/Berlin' });
  try {
    await context.addInitScript(() => { try { localStorage.setItem('ewo:lang', 'en'); } catch {} });
    // Look, don't touch: nothing but GET (Axioma's scrapers start on a POST), and no visit for Census. A game
    // rebuilt here (`posts`) may open a table on its own server, never on the live site.
    await context.route('**/*', route => {
      const q = route.request();
      const { origin, pathname } = new URL(q.url());
      const own = v.posts && v.commit && origin === url;
      return (q.method() !== 'GET' && !own) || /\/_[ef](\.js)?$/.test(pathname) ? route.abort() : route.continue();
    });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message.slice(0, 120)));
    const res = await page.goto(url, { waitUntil: 'load', timeout: 20000 });
    if (!res.ok()) throw new Error(`HTTP ${res.status()}`);
    await page.waitForTimeout(v.wait ?? 2500);
    for (const text of v.clicks ?? []) {
      const at = page.getByText(text, { exact: true }).first();
      if (await at.isVisible()) { await at.click({ timeout: 3000 }); await page.waitForTimeout(1500); }
    }
    if (v.steps) await v.steps(page);
    await page.waitForTimeout(1000);
    const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth && i.getBoundingClientRect().top < innerHeight && i.getBoundingClientRect().width).length);
    const png = await page.screenshot();
    for (const [w, data] of await shrink(browser, png, WIDTHS[size])) fs.writeFileSync(path.join(OUT, `${app.key}-${v.id}-${size}-${w}.webp`), Buffer.from(data, 'base64'));
    return { warn: [...errors.slice(0, 2), broken && `${broken} pictures missing`].filter(Boolean).join('; ') };
  } finally { await context.close(); }
}

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });
const index = fs.existsSync(INDEX) ? JSON.parse(fs.readFileSync(INDEX, 'utf8')) : {};
const jobs = [];
for (const [key, app] of Object.entries(apps)) for (const v of app.versions) {
  if (want.length && !want.includes(key) && !want.includes(`${key}/${v.id}`)) continue;
  const have = index[`${key}/${v.id}`] && Object.entries(WIDTHS).every(([s, all]) => all.every(w => fs.existsSync(path.join(OUT, `${key}-${v.id}-${s}-${w}.webp`))));
  if (force || rebuild || only || !have) jobs.push([app, v]);
}
if (!jobs.length) { console.log('Every version has its pictures. -f takes them again.'); process.exit(); }

const browser = await chromium.launch();
const stops = new Set();
process.on('exit', () => stops.forEach(s => s()));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130));
let failed = 0;
const order = Object.entries(apps).flatMap(([k, a]) => a.versions.map(v => `${k}/${v.id}`));
const save = () => fs.writeFileSync(INDEX, JSON.stringify(Object.fromEntries(order.filter(k => index[k]).map(k => [k, index[k]])), null, 2) + '\n');
async function job([app, v]) {
  const name = `${app.key}/${v.id}`;
  let site;
  try {
    let date = new Date().toISOString().slice(0, 10), commit;
    if (v.commit) {
      const b = await build(app, v);
      if (only) return console.log(`✓ ${name} built in ${b.dir}`);
      commit = b.sha.slice(0, 7);
      if (v.id !== 'now') date = git(v.repo, 'show', '-s', '--format=%cs', b.sha).toString().trim();
      site = await serve(b.dir, v);
      stops.add(site.stop);
    }
    const warns = [];
    for (const s of Object.keys(SIZES)) { const p = await photograph(browser, app, v, site?.url ?? app.live, s); if (p.warn) warns.push(`${s}: ${p.warn}`); }
    index[name] = { date, ...(commit && { commit }) };
    save();
    console.log(`✓ ${name} ${date} ${commit ?? 'live'}${warns.length ? `  (${warns.join(' | ')})` : ''}`);
  } catch (e) { failed++; console.log(`✗ ${name}: ${e.message.split('\n')[0]}`); }
  finally { if (site) { site.stop(); stops.delete(site.stop); } }
}
await Promise.all(Array.from({ length: Number(process.env.JOBS) || 4 }, async () => { while (jobs.length) await job(jobs.shift()); }));
await browser.close();
process.exit(failed ? 1 : 0);
