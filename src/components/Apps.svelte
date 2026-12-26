<!--
  All the apps on one ruler, oldest first: a line from an app's first version to today, a dot for every
  version. On a computer the app under the pointer (or the focus) shows its first version on the left.
-->
<script lang="ts">
  import { apps } from '../../shared/apps.mjs';
  import { locale, t } from '../lib/i18n.svelte.ts';
  import { dateOf, icon, picture } from '../lib/pictures.ts';
  import { apart, calendar } from '../lib/time.ts';

  let { current, onpick }: { current: string; onpick: (id: string) => void } = $props();

  const rows = Object.entries(apps)
    .map(([id, app]) => ({ id, app, dates: app.versions.map((v) => dateOf(id, v.id)) }))
    .sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
  const { place, months } = calendar(rows.flatMap((r) => r.dates));

  // svelte-ignore state_referenced_locally
  let shown = $state(current);
  let list: HTMLElement;
  let width = $state(800);
  /** Every version's dot, countable even when two are from the same day; today is the ruler's end for all. */
  const lines = $derived(rows.map((r) => ({ ...r, spot: apart([...r.dates.slice(0, -1).map(place), 1], 12 / width) })));
  const app = $derived(apps[shown]);
  const shot = $derived(picture(shown, app.versions[0].id, 'd'));
  const tongue = $derived(locale() === 'de' ? 'de-DE' : 'en-GB');
  const month = $derived(new Intl.DateTimeFormat(tongue, { month: 'short', timeZone: 'UTC' }));
  const long = $derived(new Intl.DateTimeFormat(tongue, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }));
  const since = (id: string) => t('apps.since', { n: apps[id].versions.length, date: long.format(new Date(dateOf(id, apps[id].versions[0].id))) });

  $effect(() => {
    const here = list.querySelector<HTMLElement>('[aria-current]');
    here?.focus({ preventScroll: true });
    here?.scrollIntoView({ block: 'nearest' });
  });

  function pick(e: MouseEvent, id: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; // a new tab, as with any link
    e.preventDefault();
    onpick(id);
  }
  function keys(e: KeyboardEvent) {
    const all = [...list.querySelectorAll('a')], i = all.indexOf(document.activeElement as HTMLAnchorElement);
    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault();
    all[to]?.focus();
  }
</script>

<div class="apps">
  <div class="side" style:--t={app.tint}>
    <h1>{t('apps.title', { n: rows.length })}</h1>
    <div class="shown" aria-hidden="true">
      <img class="shot" src={shot.src} alt="" width="1440" height="900" />
      <p class="name">{app.name}</p>
      <p class="about">{app.about[locale()]}</p>
      <p class="since">{since(shown)}</p>
    </div>
  </div>

  <div class="table">
    <div class="axis" aria-hidden="true">
      <div bind:clientWidth={width}>{#each months as m (m.date)}<span style:left="{m.x * 100}%">{month.format(new Date(m.date))}</span>{/each}</div>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <ol bind:this={list} onkeydown={keys}>
      {#each lines as r (r.id)}
        <li>
          <a
            href="/{r.id}" style:--t={r.app.tint} aria-current={r.id === current ? 'true' : undefined}
            aria-label="{r.app.name}. {r.app.about[locale()]}. {since(r.id)}"
            onclick={(e) => pick(e, r.id)} onpointerenter={() => (shown = r.id)} onfocus={() => (shown = r.id)}
          >
            <img src={icon(r.id)} alt="" width="24" height="24" />
            <span class="name">{r.app.name}</span>
            <span class="line">
              {#each months as m (m.date)}<i style:left="{m.x * 100}%"></i>{/each}
              <b style:left="{r.spot[0] * 100}%"></b>
              {#each r.spot as x, i (i)}<u style:left="{x * 100}%"></u>{/each}
            </span>
          </a>
        </li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .apps { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 48px; align-items: start; padding-bottom: calc(1.4rem + env(safe-area-inset-bottom)); }
  .side { position: sticky; top: 0; padding-top: 0.4rem; }
  h1 { margin-bottom: 1.8rem; font-size: 2.4rem; font-weight: 600; line-height: 1.05; letter-spacing: -0.035em; text-wrap: balance; }
  .shot { display: block; width: 100%; height: auto; margin-bottom: 1rem; border-radius: 8px; box-shadow: 0 0 0 1px var(--ewo-line), 0 14px 30px -18px rgb(0 0 0 / 0.45); }
  .shown .name { font-size: 1.25rem; font-weight: 600; letter-spacing: -0.01em; }
  .about { color: var(--ewo-fg-2); }
  .since { margin-top: 0.4rem; color: var(--ewo-fg-3); font-size: var(--ewo-text-sm); }

  /* The rows and the axis share their columns, so the months stand over the lines. */
  .axis, a { display: grid; grid-template-columns: 24px 132px minmax(0, 1fr); column-gap: 12px; padding-inline: 10px 22px; }
  .axis { position: sticky; top: 0; z-index: 1; padding-block: 0.3rem; background: var(--ewo-bg); }
  .axis div { position: relative; grid-column: 3; height: 1.4em; font-size: var(--ewo-text-sm); }
  .axis span { position: absolute; color: var(--ewo-fg-3); line-height: 1.4; translate: 5px 0; }
  ol { margin: 0; padding: 0; list-style: none; }
  /* What takes the focus scrolls clear of the sticky axis (tabbing backwards put it underneath). */
  ol a { scroll-margin-top: 3rem; }
  a { align-items: center; height: max(30px, min(38px, (100dvh - 9rem) / 24)); border-radius: 8px; color: inherit; text-decoration: none; }
  a img { display: block; border-radius: 6px; }
  a .name { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  a:focus-visible { outline: var(--ewo-focus); outline-offset: -2px; }
  [aria-current] { background: var(--ewo-bg-raised); box-shadow: inset 0 0 0 1px var(--ewo-line-strong); }
  [aria-current] .name { font-weight: 600; }
  @media (hover: hover) { a:hover { background: var(--ewo-bg-sunk); } }
  .line { position: relative; align-self: stretch; }
  i { position: absolute; inset-block: 0; width: 1px; background: var(--ewo-line); }
  b { position: absolute; top: calc(50% - 1.5px); right: 0; height: 3px; border-radius: 2px; background: color-mix(in oklab, var(--t) 45%, var(--ewo-bg)); }
  u { position: absolute; top: calc(50% - 5.5px); width: 11px; height: 11px; margin-left: -5.5px; border-radius: 50%; background: var(--t); box-shadow: 0 0 0 1.5px var(--ewo-bg); }

  @media (max-width: 800px) {
    .apps { grid-template-columns: minmax(0, 1fr); gap: 0.4rem; }
    .side { position: static; }
    h1 { margin-bottom: 0.4rem; font-size: 1.6rem; }
    .shown { display: none; }
    .axis, a { grid-template-columns: 30px 104px minmax(0, 1fr); column-gap: 10px; padding-inline: 6px 12px; margin-inline: -6px; }
    a { height: 46px; }
    a img { width: 30px; height: 30px; border-radius: 7px; }
    .axis { font-size: 0.75rem; }
    .axis span { translate: 3px 0; font-size: 0.75rem; }
    /* Every second month has room for its name. */
    .axis span:nth-child(even) { display: none; }
  }
</style>
