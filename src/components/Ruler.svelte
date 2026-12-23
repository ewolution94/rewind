<!-- The ruler: a mark for every week, a longer one for every month, and the versions at their dates. -->
<script lang="ts">
  import { speedometer } from '../lib/drag.ts';
  import { t } from '../lib/i18n.svelte.ts';
  import { fromSpot, marks, spots, toSpot } from '../lib/time.ts';

  let { at, dates, labels, text, ondrag, ondrop, onpick }: {
    at: number; dates: string[]; labels: string[]; text: string;
    ondrag: (at: number) => void; ondrop: (speed: number) => void; onpick: (i: number) => void;
  } = $props();

  let width = $state(1000);
  // Far enough apart to read the labels, or on a phone to tap.
  const spot = $derived(spots(dates, 64 / width));
  const near = $derived(Math.round(at));

  let box: HTMLElement;
  let holding = false;
  let moved = false;
  let x0 = 0;
  const speed = speedometer();
  const place = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    return fromSpot(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), spot);
  };

  function down(e: PointerEvent) {
    if (e.button) return;
    box.setPointerCapture(e.pointerId);
    holding = true;
    moved = false;
    x0 = e.clientX;
    speed.reset(place(e));
  }
  function move(e: PointerEvent) {
    if (!holding || (!moved && Math.abs(e.clientX - x0) < 4)) return;
    moved = true;
    const to = place(e);
    speed.add(to);
    ondrag(to);
  }
  function up(e: PointerEvent) {
    if (!holding) return;
    holding = false;
    if (moved) ondrop(e.type === 'pointerup' ? speed.read() : 0);
    else if (e.type === 'pointerup') onpick(Math.round(place(e))); // a tap goes to the nearest version
  }
</script>

<div
  class="ruler" role="slider" tabindex="0" aria-label={t('ruler.label')} aria-valuemin={0} aria-valuemax={dates.length - 1} aria-valuenow={near} aria-valuetext={text}
  bind:this={box} bind:clientWidth={width} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}
>
  {#each marks(dates, spot) as m, i (i)}<i class={{ month: m.month }} style:left="{m.x * 100}%"></i>{/each}
  {#each labels as label, i (i)}
    <i class="version" style:left="{spot[i] * 100}%"></i>
    <span class={{ on: i === near }} style:left="{spot[i] * 100}%">{label}</span>
  {/each}
  <b style:left="{toSpot(at, spot) * 100}%"></b>
</div>

<style>
  .ruler { position: relative; height: 68px; margin-inline: 26px; border-radius: 4px; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  /* The focus shows on the handle: around the strip it would cut through the dates. */
  .ruler:focus-visible { outline: none; }
  .ruler:focus-visible b { outline: var(--ewo-focus); outline-offset: 4px; }
  .ruler:active { cursor: grabbing; }
  /* The whole strip under the finger, past the first and last mark too. */
  .ruler::before { content: ''; position: absolute; inset: -12px -26px; }
  i { position: absolute; top: 0; width: 1px; height: 9px; background: var(--ewo-line-strong); }
  .month { height: 16px; background: var(--ewo-fg-4); }
  .version { width: 2px; height: 28px; margin-left: -1px; background: var(--ewo-fg); }
  span { position: absolute; top: 38px; translate: -50% 0; color: var(--ewo-fg-3); font-size: var(--ewo-text-sm); font-weight: 500; line-height: 1.4; white-space: nowrap; }
  .on { color: var(--ewo-fg); font-weight: 600; }
  b { position: absolute; top: -8px; width: 22px; height: 44px; margin-left: -11px; border-radius: 11px; background: var(--t); box-shadow: 0 0 0 3px var(--ewo-bg), 0 6px 14px -4px rgb(0 0 0 / 0.4); }
</style>
