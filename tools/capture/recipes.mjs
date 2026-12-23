// How each version is rebuilt from Git and what happens before its picture. The ids are those in
// shared/apps.mjs. A version without a commit is photographed on the app's own site.

// Axioma's old commits hold a real collection. It is deleted before anything starts, and the demo data
// from the deploy branch takes its place. Never photograph Axioma without this.
const demoData = {
  remove: ['data', 'backups', 'export.csv', 'manifests', 'scratch'],
  seed: { ref: 'origin/main', from: 'webapp/mock_seed', to: 'data' },
};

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
};
