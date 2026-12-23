// Production server: the built page on Folio's shared server (vendor/ewo/server), which brings the headers,
// the health check, the Census and feedback forwarders and Dashboard's defaults. Rewind has no routes of
// its own. No dependencies.
//
//   PORT=8080 HOST=0.0.0.0 node server/server.mjs
//
// The environment variables are in the README.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { serve } from '../vendor/ewo/server/serve.mjs';

// The build writes the pre-paint script (public/boot.js) into the page; the policy names it by its hash.
const page = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);

await serve({
  name: 'Rewind',
  slug: 'rewind',
  root: new URL('..', import.meta.url),
  census: process.env.REWIND_CENSUS,
  csp: { 'script-src': inline },
});
