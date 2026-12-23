import './app.css';
// Folio's shared elements (vendor/ewo, from `npm run vendor -- rewind` in Folio); each defines itself once.
import '../vendor/ewo/elements/segmented.js';
import '../vendor/ewo/elements/settings-basics.js';
import '../vendor/ewo/elements/settings-button.js';
import '../vendor/ewo/elements/sheet.js';

import { mount } from 'svelte';
import App from './App.svelte';
import { loadCensus } from './lib/census.ts';

function start() {
  mount(App, { target: document.getElementById('app')! });
  requestAnimationFrame(() => dispatchEvent(new Event('splash:ready')));
  loadCensus();
}

// Over plain http there's no offline shell: off to https. The server's HSTS header keeps the browser there.
if (location.protocol === 'http:' && location.hostname.endsWith('.ewolution.cloud')) {
  location.replace(location.href.replace('http:', 'https:'));
} else if (document.documentElement.classList.contains('splash')) {
  // Installed, the app opens on the splash screen (index.html, switched on by public/boot.js; written by
  // development/plans/splash-rollout). It has to be on screen before the first render takes the main
  // thread, so the app mounts a frame later.
  let started = false;
  const once = () => {
    if (started) return;
    started = true;
    start();
  };
  requestAnimationFrame(() => setTimeout(once));
  setTimeout(once, 100);
} else {
  start();
}

// The offline shell (public/sw.js). Production only: a worker in front of the dev server would cache
// the modules Vite is trying to hot-replace.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
