<!--
  Rewind, one page: an app's versions on a ruler of real dates. `at` is the place in time (lib/time.ts):
  the picture shows the version before it, with the next one sliding in from the right.
-->
<script lang="ts">
  import { apps } from '../shared/apps.mjs';
  import Ruler from './components/Ruler.svelte';
  import Settings from './components/Settings.svelte';
  import View from './components/View.svelte';
  import { locale, t } from './lib/i18n.svelte.ts';
  import { dateOf, type Screen } from './lib/pictures.ts';
  import { dayAt, rest } from './lib/time.ts';

  const ids = Object.keys(apps);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** /planum/3 is Planum's third version, /planum its first. */
  function read() {
    const [, id, version] = location.pathname.split('/');
    const app = ids.includes(id) ? id : ids[0];
    return { app, at: Math.max(0, apps[app].versions.findIndex((v) => v.id === version)) };
  }

  const start = read();
  let id = $state(start.app);
  let at = $state(start.at);
  let screen = $state<Screen>(innerWidth < 700 ? 'p' : 'd');
  let settings = $state(false);
  let row = $state<HTMLElement>();
  let hidden = $state({ before: false, after: false });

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
    document.title = `${app.name} · Rewind`;
  });

  function measure() {
    if (!row) return;
    const rest = row.scrollWidth - row.clientWidth;
    hidden = { before: row.scrollLeft > 2, after: row.scrollLeft < rest - 2 };
  }
  $effect(() => {
    if (!row) return;
    const size = new ResizeObserver(measure);
    size.observe(row);
    size.observe(row.firstElementChild!);
    return () => size.disconnect();
  });
  // The segments are Folio's, equally wide or not: the chosen one says itself where it is.
  $effect(() => {
    const i = ids.indexOf(id), el = row;
    if (!el) return;
    requestAnimationFrame(() => {
      const chip = el.firstElementChild?.shadowRoot?.querySelectorAll<HTMLElement>('[role=radio]')[i]?.getBoundingClientRect();
      if (!chip) return;
      const box = el.getBoundingClientRect();
      el.scrollTo({ left: el.scrollLeft + chip.left + chip.width / 2 - box.left - box.width / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    });
  });

  let frame = 0;
  function settle(to: number) {
    at = to;
    if (to !== Math.round(to)) return;
    const path = to === 0 ? `/${id}` : `/${id}/${app.versions[to].id}`;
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

  function show(next: string) {
    cancelAnimationFrame(frame);
    id = next;
    settle(0);
  }

  // The arrows work from anywhere on the page, except where they already mean something.
  function keys(e: KeyboardEvent) {
    if (settings || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.('ewo-segmented, ewo-sheet')) return;
    const to = { ArrowLeft: Math.ceil(at) - 1, ArrowRight: Math.floor(at) + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    glide(to);
  }
</script>

<svelte:window
  onkeydown={keys}
  onpopstate={() => {
    cancelAnimationFrame(frame);
    ({ app: id, at } = read());
  }}
/>

<div class="page" style:--t={app.tint}>
  <header>
    <b>Rewind</b>
    <!-- More apps than fit: the row scrolls sideways, and the one in view stays in sight. -->
    <div class={['apps', hidden]} bind:this={row} onscroll={measure}>
      <ewo-segmented label={t('nav.app')} value={id} onchange={(e: Event) => show((e.currentTarget as HTMLElement & { value: string }).value)}>
        {#each ids as key (key)}<option value={key}>{apps[key].name}</option>{/each}
      </ewo-segmented>
    </div>
    {#key locale()}
      <ewo-segmented label={t('nav.screen')} value={screen} onchange={(e: Event) => (screen = (e.currentTarget as HTMLElement & { value: Screen }).value)}>
        <option value="d">{t('nav.desktop')}</option><option value="p">{t('nav.phone')}</option>
      </ewo-segmented>
    {/key}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <ewo-settings-button onclick={() => (settings = true)}></ewo-settings-button>
  </header>

  <main>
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
</div>

<Settings bind:open={settings} />

<style>
  .page { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); height: 100dvh; min-height: 560px; }
  header, main, footer { padding-inline: max(var(--gutter), (100% - var(--page-w)) / 2); }
  header { display: flex; align-items: center; gap: 1rem; padding-block: calc(1rem + env(safe-area-inset-top)) 1rem; }
  header b { margin-right: auto; font-size: 1.2rem; font-weight: 600; letter-spacing: -0.02em; }
  /* Its own padding would push the icon off the column's edge. */
  ewo-settings-button { margin-right: -10px; }
  .apps { min-width: 0; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; --l: 0px; --r: 0px; mask-image: linear-gradient(to right, transparent, #000 var(--l), #000 calc(100% - var(--r)), transparent); }
  .apps::-webkit-scrollbar { display: none; }
  .apps.before { --l: 28px; }
  .apps.after { --r: 28px; }
  .apps ewo-segmented { width: max-content; min-width: 100%; }
  main { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 36px; align-items: center; }
  .when { font-variant-numeric: tabular-nums; }
  .when span { display: block; }
  .when span:first-child { margin-left: -0.04em; font-size: 6.5rem; font-weight: 600; line-height: 0.86; letter-spacing: -0.06em; }
  .when span:last-child { margin: 0.6rem 0 1.6rem; font-size: 1.65rem; font-weight: 500; line-height: 1.2; letter-spacing: -0.02em; }
  h1 { margin-bottom: 0.5rem; font-size: 1.25rem; font-weight: 600; line-height: 1.2; letter-spacing: -0.01em; }
  .caption { color: var(--ewo-fg-2); font-size: 1rem; }
  .note { margin-top: 0.6rem; color: var(--ewo-fg-3); font-size: var(--ewo-text-sm); }
  .words { min-height: 13rem; }
  a { display: inline-block; margin-top: 0.8rem; padding-block: 0.4rem; color: inherit; font-weight: 500; text-decoration-color: var(--t); text-decoration-thickness: 2px; text-underline-offset: 0.3em; }
  footer { padding-block: 1rem calc(1.4rem + env(safe-area-inset-bottom)); }

  @media (max-width: 800px) {
    .page { height: auto; min-height: 100dvh; }
    header { flex-wrap: wrap; gap: 0.6rem; padding-bottom: 0.75rem; }
    .apps { order: 1; flex: 1 0 100%; width: 100%; }
    main { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); gap: 0.75rem; }
    .when { display: flex; align-items: baseline; gap: 0.4rem; margin-bottom: 0.4rem; }
    .when span:first-child { font-size: 2.6rem; line-height: 1; }
    .when span:last-child { margin: 0; font-size: 1.25rem; }
    h1 { margin-bottom: 0.15rem; font-size: 1.05rem; }
    .caption { font-size: 0.95rem; line-height: 1.4; }
    .note { margin-top: 0.2rem; }
    /* The longest text's height, so the picture under it never moves. */
    .words { min-height: 6.9rem; }
    .text { position: relative; }
    a { position: absolute; top: 0; right: 0; margin: 0; padding-block: 0.6rem; font-size: 0.95rem; }
  }
</style>
