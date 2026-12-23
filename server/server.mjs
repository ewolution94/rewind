// Production server: the built page on Folio's shared server (vendor/ewo/server), which brings the headers,
// the health check, the Census and feedback forwarders and Dashboard's defaults. Rewind has no routes of
// its own. No dependencies.
//
//   PORT=8080 HOST=0.0.0.0 node server/server.mjs

import { serve } from '../vendor/ewo/server/serve.mjs';

await serve({ name: 'Rewind', slug: 'rewind', root: new URL('..', import.meta.url), census: process.env.REWIND_CENSUS });
