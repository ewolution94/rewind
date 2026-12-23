// Applies the theme before first paint so there's no flash of the wrong one: as saved on this device, else
// Dashboard's default (#ewo-config, which the server puts first in <head>), else the system's. Mirrors
// src/lib/theme.svelte.ts and src/lib/defaults.ts; keep them in step.
try {
  var theme;
  try {
    theme = localStorage.getItem('ewo:theme');
  } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    var config = document.getElementById('ewo-config');
    theme = config ? JSON.parse(config.textContent).theme : '';
  }
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].content = theme === 'dark' ? '#09090b' : '#f5f4f1';
  }
} catch (e) {}
