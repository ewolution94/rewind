# Rewind

How the ewolution apps looked on their way to today: real old versions, rebuilt from each app's Git history
and photographed, on a ruler of real dates. Drag the ruler or the picture; stop between two versions to
compare them.

## How it works

- `shared/apps.mjs`: the apps, their milestones and the texts in English and German.
- `/apps` (`src/components/Apps.svelte`): all the apps on one ruler, the way to change the app. An app's icon is
  `src/icons/<app>.svg`, copied from Atrium's `public/apps`.
- `tools/capture/`: `npm run capture` rebuilds what has no picture yet and photographs it at 1440×900 and
  390×844 into `src/pictures/`; the dates go to `shared/pictures.json`. It needs the apps' repos beside this
  one. `recipes.mjs` has the commit and the build of each version, and the steps to the screen worth showing
  (`steps`: a table with bots, a loaded track, an open case). `posts` lets a game rebuilt here open a table on
  its own server; the live sites only ever get GETs.
- `src/lib/time.ts`: the ruler's arithmetic. `src/components/Ruler.svelte` and `View.svelte` draw it.
- `server/server.mjs`: the built page on Folio's shared server (`vendor/ewo/server`).
- An address names a version: `/clinch/2`.

To add a version: its texts in `shared/apps.mjs`, its commit in `recipes.mjs`, then `npm run capture`.

## Run it

```bash
npm install
npm run dev         # http://localhost:8320
npm run check && npm test
npm run build && npm run test:e2e   # Chromium and WebKit, desktop and phone
```

## Deploy (NAS)

A push to `release` builds `ghcr.io/ewolution94/rewind:latest` (CI first), and Watchtower pulls it into the
stack from `deploy/portainer-stack.yml`. The capture tool needs the apps' repos, so new pictures are taken on
the Mac and committed.

| Variable | Default | |
|---|---|---|
| `PORT` | `8080` | The NAS stack sets its own from the port registry |
| `HOST` | `0.0.0.0` | |
| `REWIND_CENSUS` | – | Census's ingest address; without it nothing is counted |
| `DASHBOARD_URL` | – | Dashboard's port for the apps: the family's defaults and the feedback button |
