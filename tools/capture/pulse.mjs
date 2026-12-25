// Eight made-up services with ninety made-up days for Pulse's pictures: its real list names what runs at home.
// The checks go to a small server of our own, which always answers.
import http from 'node:http';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const SERVICES = [['homepage', 'Homepage', 'Web'], ['notes', 'Notes', 'Web'], ['photos', 'Photo library', 'Web'], ['recipes', 'Recipes', 'Web'], ['music', 'Music', 'Media'], ['films', 'Films', 'Media'], ['backup', 'Backup', 'Home'], ['heating', 'Heating', 'Home']];

export async function pulse(dir) {
  const stub = http.createServer((q, a) => a.end('ok')).listen(0, '127.0.0.1');
  await once(stub, 'listening');
  const data = path.join(dir, 'data');
  fs.rmSync(data, { recursive: true, force: true });
  fs.mkdirSync(data, { recursive: true });
  const { port } = stub.address(), now = Date.now(), history = {};
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  SERVICES.forEach(([id], n) => {
    const usual = 30 + n * 22, days = [];
    for (let d = 89; d >= 0; d--) {
      const checks = d ? 1440 : 600, down = random() < 0.035 ? Math.floor(20 + random() * 300) : 0;
      days.push({ date: new Date(now - d * 864e5).toISOString().slice(0, 10), checks, upChecks: checks - down, responseTimeSum: checks * (usual + random() * 20), responseTimeSamples: checks });
    }
    history[id] = { recent: Array.from({ length: 60 }, (_, i) => ({ timestamp: now - (60 - i) * 6e4, ok: true, httpStatus: 200, responseTimeMs: Math.round(usual + random() * 25), error: null })), days };
  });
  fs.writeFileSync(path.join(data, 'services.json'), JSON.stringify(SERVICES.map(([id, name, group]) => ({ id, name, group, url: `http://127.0.0.1:${port}/${id}`, link: `https://${id}.example.com` }))));
  fs.writeFileSync(path.join(data, 'history.json'), JSON.stringify(history));
  return { env: { PULSE_DATA_DIR: data }, stop: () => { stub.closeAllConnections(); stub.close(); } };
}
