<!--
  Rewind: all the apps on one ruler at /apps, and a page for each: an app's versions on a ruler of real dates. `at` is the place in time (lib/time.ts):
  the picture shows the version before it, with the next one sliding in from the right.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { apps } from '../shared/apps.mjs';
  import Apps from './components/Apps.svelte';
  import Ruler from './components/Ruler.svelte';
  import Settings from './components/Settings.svelte';
  import View from './components/View.svelte';
  import { locale, t } from './lib/i18n.svelte.ts';
  import { dateOf, icon, type Screen } from './lib/pictures.ts';
  import { dayAt, rest } from './lib/time.ts';

  const ids = Object.keys(apps);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** /planum/3 is Planum's third version, /planum its first. */
  function read() {
    const [, id, version] = location.pathname.split('/');
    const app = ids.includes(id) ? id : ids[0];
    return { app, at: Math.max(0, apps[app].versions.findIndex((v) => v.id === version)), list: id === 'apps' };
  }

  const start = read();
  let id = $state(start.app);
  let at = $state(start.at);
  let screen = $state<Screen>(innerWidth < 700 ? 'p' : 'd');
  let list = $state(start.list);
  let settings = $state(false);
  let button = $state<HTMLElement>();

  const app = $derived(apps[id]);
  const last = $derived(app.versions.length - 1);
  const dates = $derived(app.versions.map((v) => dateOf(id, v.id)));
  const near = $derived(Math.round(at));
  const version = $derived(app.versions[near]);
  const note = $derived(version.note ?? app.note);
  const day = $derived(dayAt(at, dates));
  /** British dates in English: 18 July, not July 18. */
  const tongue = $derived(locale() === 'de' ? 'de-DE' : 'en-GB');
  const words = $derived(new Intl.DateTimeFormat(tongue, { month: 'long', year: 'numeric', timeZone: 'UTC' }));
  const long = $derived(new Intl.DateTimeFormat(tongue, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }));
  const short = $derived(new Intl.DateTimeFormat(tongue, { day: 'numeric', month: 'short', timeZone: 'UTC' }));
  const labels = $derived(app.versions.map((v, i) => (v.id === 'now' ? t('ruler.today') : short.format(new Date(dates[i])))));

  const sizes = $derived(screen === 'd' ? '(max-width: 800px) 100vw, 1080px' : '390px');

  $effect(() => {
    document.title = list ? 'Rewind' : `${app.name} · Rewind`;
  });

  let frame = 0;
  const address = () => (at === 0 ? `/${id}` : `/${id}/${app.versions[Math.round(at)].id}`);
  function settle(to: number) {
    at = to;
    if (to !== Math.round(to)) return;
    const path = address();
    if (path !== location.pathname) history.replaceState(null, '', path);
  }
  function glide(to: number, ms = 650) {
    cancelAnimationFrame(frame);
    to = Math.min(last, Math.max(0, to));
    const from = at;
    if (calm.matches || from === to) return settle(to);
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      if (k === 1) return settle(to);
      at = from + (to - from) * (1 - (1 - k) ** 3);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  function drag(to: number) {
    cancelAnimationFrame(frame);
    at = Math.min(last, Math.max(0, to));
  }
  const drop = (speed: number) => glide(rest(at, speed, last), 300);

  /** To another page of Rewind; the browser's Back comes back from it. */
  async function go(path: string) {
    cancelAnimationFrame(frame);
    history.pushState(null, '', path);
    open();
    scrollTo(0, 0);
    await tick();
    if (!list) button?.focus({ preventScroll: true });
  }
  /** What the address says. The list keeps the app one came from. */
  function open() {
    cancelAnimationFrame(frame);
    const to = read();
    list = to.list;
    if (!list) ({ app: id, at } = to);
  }
  function toList(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    void go(list ? address() : '/apps');
  }

  // The arrows work from anywhere on the page, except where they already mean something.
  function keys(e: KeyboardEvent) {
    if (settings || e.altKey || e.ctrlKey || e.metaKey) return;
    if (list) return void (e.key === 'Escape' && go(address()));
    if ((e.target as Element).closest?.('ewo-segmented, ewo-sheet')) return;
    const to = { ArrowLeft: Math.ceil(at) - 1, ArrowRight: Math.floor(at) + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    glide(to);
  }
</script>

<svelte:window
  onkeydown={keys}
  onpopstate={open}
/>

<div class={['page', { list }]} style:--t={app.tint}>
  <header>
    <b>Rewind</b>
    <a class="app" href={list ? address() : '/apps'} aria-label={t(list ? 'nav.back' : 'nav.apps', { app: app.name })} bind:this={button} onclick={toList}>
      {#if list}<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>{:else}<img src={icon(id)} alt="" width="26" height="26" />{/if}
      <span>{app.name}</span>
      {#if !list}<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>{/if}
    </a>
    {#if !list}
    {#key locale()}
      <ewo-segmented label={t('nav.screen')} value={screen} onchange={(e: Event) => (screen = (e.currentTarget as HTMLElement & { value: Screen }).value)}>
        <option value="d">{t('nav.desktop')}</option><option value="p">{t('nav.phone')}</option>
      </ewo-segmented>
    {/key}
    {/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <ewo-settings-button onclick={() => (settings = true)}></ewo-settings-button>
  </header>

  {#if list}<main><Apps current={id} onpick={(next) => go(`/${next}`)} /></main>{:else}
  <main class="one">
    <div class="text">
      <p class="when"><span>{day.getUTCDate()}</span> <span>{words.format(day)}</span></p>
      <div class="words">
      <div aria-live="polite" aria-atomic="true">
        <h1>{version.title[locale()]}</h1>
        <p class="caption">{version.caption[locale()]}</p>
        {#if note}<p class="note">{note[locale()]}</p>{/if}
      </div>
      {#if app.live}<a href={app.live} target="_blank" rel="noopener">{t('view.open', { app: app.name })}</a>{/if}
      </div>
    </div>
    <View app={id} {at} {screen} {sizes} {labels} alt={t('view.alt', { app: app.name, date: long.format(new Date(dates[near])), title: version.title[locale()] })} ondrag={drag} ondrop={drop} />
  </main>

  <footer>
    <Ruler {at} {dates} {labels} text={`${long.format(new Date(dates[near]))}, ${version.title[locale()]}`} ondrag={drag} ondrop={drop} onpick={(i) => glide(i)} />
  </footer>
  {/if}
</div>

<Settings bind:open={settings} />

<style>
  .page { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); height: 100dvh; min-height: 560px; }
  header, main, footer { padding-inline: max(var(--gutter), (100% - var(--page-w)) / 2); }
  header { display: flex; align-items: center; gap: 1rem; padding-block: calc(1rem + env(safe-area-inset-top)) 1rem; }
  header b { font-size: 1.2rem; font-weight: 600; letter-spacing: -0.02em; }
  /* Its own padding would push the icon off the column's edge. */
  ewo-settings-button { margin-right: -10px; }
  .app { display: flex; align-items: center; gap: 0.6rem; min-width: 0; height: 42px; margin-right: auto; padding-inline: 8px 10px; border: 1px solid var(--ewo-line-strong); border-radius: 11px; background: var(--ewo-bg-raised); color: inherit; font-weight: 600; text-decoration: none; }
  .app img { display: block; border-radius: 7px; }
  .app svg { flex: none; }
  .app svg:last-child { color: var(--ewo-fg-3); }
  .list .app { padding-right: 14px; }
  @media (hover: hover) { .app:hover { border-color: var(--ewo-fg-4); } }
  /* The list is as long as it is; the header stays with it. */
  .page.list { height: auto; min-height: 100dvh; }
  main.one { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 36px; align-items: center; }
  .when { font-variant-numeric: tabular-nums; }
  .when span { display: block; }
  .when span:first-child { margin-left: -0.04em; font-size: 6.5rem; font-weight: 600; line-height: 0.86; letter-spacing: -0.06em; }
  .when span:last-child { margin: 0.6rem 0 1.6rem; font-size: 1.65rem; font-weight: 500; line-height: 1.2; letter-spacing: -0.02em; }
  h1 { margin-bottom: 0.5rem; font-size: 1.25rem; font-weight: 600; line-height: 1.2; letter-spacing: -0.01em; }
  .caption { color: var(--ewo-fg-2); font-size: 1rem; }
  .note { margin-top: 0.6rem; color: var(--ewo-fg-3); font-size: var(--ewo-text-sm); }
  .words { min-height: 13rem; }
  .words a { display: inline-block; margin-top: 0.8rem; padding-block: 0.4rem; color: inherit; font-weight: 500; text-decoration-color: var(--t); text-decoration-thickness: 2px; text-underline-offset: 0.3em; }
  footer { padding-block: 1rem calc(1.4rem + env(safe-area-inset-bottom)); }

  @media (max-width: 800px) {
    .page { height: auto; min-height: 100dvh; }
    header { flex-wrap: wrap; gap: 0.6rem; padding-bottom: 0.75rem; }
    header b { margin-right: auto; }
    .app { order: 1; flex: 1 0 100%; height: 40px; }
    .app svg:last-child { margin-left: auto; }
    .list .app { flex: none; order: 0; margin: 0; height: 42px; }
    .list .app svg { margin: 0; }
    main.one { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); gap: 0.75rem; }
    .when { display: flex; align-items: baseline; gap: 0.4rem; margin-bottom: 0.4rem; }
    .when span:first-child { font-size: 2.6rem; line-height: 1; }
    .when span:last-child { margin: 0; font-size: 1.25rem; }
    h1 { margin-bottom: 0.15rem; font-size: 1.05rem; }
    .caption { font-size: 0.95rem; line-height: 1.4; }
    .note { margin-top: 0.2rem; }
    /* The longest text's height, so the picture under it never moves. */
    .words { min-height: 6.9rem; }
    .text { position: relative; }
    .words a { position: absolute; top: 0; right: 0; margin: 0; padding-block: 0.6rem; font-size: 0.95rem; }
  }
</style>
