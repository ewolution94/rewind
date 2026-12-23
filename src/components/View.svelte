<!-- Two versions on top of each other, the newer one uncovered from the right. Dragging the picture moves
     the edge under the finger. -->
<script lang="ts">
  import { picture, type Screen } from '../lib/pictures.ts';
  import { apps } from '../../shared/apps.mjs';
  import { speedometer } from '../lib/drag.ts';

  let { app, at, screen, sizes, labels, alt, ondrag, ondrop }: {
    app: string; at: number; screen: Screen; sizes: string; labels: string[]; alt: string;
    ondrag: (at: number) => void; ondrop: (speed: number) => void;
  } = $props();

  const versions = $derived(apps[app].versions);
  const from = $derived(Math.min(Math.floor(at), versions.length - 1));
  const part = $derived(at - from);

  let box: HTMLElement;
  let hold: { x: number; at: number } | null = null;
  const speed = speedometer();

  function down(e: PointerEvent) {
    if (e.button) return;
    box.setPointerCapture(e.pointerId);
    hold = { x: e.clientX, at };
    speed.reset(at);
  }
  function move(e: PointerEvent) {
    if (!hold) return;
    const to = hold.at - (e.clientX - hold.x) / box.clientWidth;
    speed.add(to);
    ondrag(to);
  }
  function up(e: PointerEvent) {
    if (!hold) return;
    hold = null;
    ondrop(e.type === 'pointerup' ? speed.read() : 0);
  }
</script>

<!-- The ruler does the same for the keyboard and a screen reader. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="view {screen}" bind:this={box} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
  <!-- All of them stay on the page, oldest at the bottom: swapping one <img>'s picture can flash blank. -->
  {#each versions as v, i (`${app}-${screen}-${v.id}`)}
    <img {...picture(app, v.id, screen)} {sizes} alt={i === Math.round(at) ? alt : ''} decoding="sync" draggable="false" style:clip-path={i <= from ? null : `inset(0 0 0 ${i === from + 1 ? (1 - part) * 100 : 100}%)`} />
  {/each}
  {#if part > 0}
    <i style:left="{(1 - part) * 100}%"></i>
    <span class="old" style:opacity={part < 0.8 ? 1 : 0}>{labels[from]}</span>
    <span class="new" style:opacity={part > 0.2 ? 1 : 0}>{labels[from + 1]}</span>
  {/if}
</div>

<style>
  .view {
    position: relative; justify-self: center; overflow: hidden; border-radius: 12px; background: var(--ewo-fill);
    box-shadow: 0 0 0 1px var(--ewo-line-strong), var(--ewo-shadow);
    cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  .view:active { cursor: grabbing; }
  .d { width: min(100%, 1080px, (100dvh - 205px) * 1.6); aspect-ratio: 1.6; }
  .p { height: min(100dvh - 205px, 844px); aspect-ratio: 390 / 844; border-radius: 26px; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; pointer-events: none; }
  i { position: absolute; inset-block: 0; width: 2px; margin-left: -1px; background: var(--t); box-shadow: 0 0 0 1px rgb(255 255 255 / 0.5); }
  span {
    position: absolute; bottom: 12px; padding: 4px 10px; border-radius: var(--ewo-r-pill); background: rgb(12 12 14 / 0.86); color: #fff;
    font-size: var(--ewo-text-sm); font-weight: 500; line-height: 1.4; pointer-events: none; transition: opacity 120ms;
  }
  .old { left: 12px; }
  .new { right: 12px; }

  @media (max-width: 800px) {
    .view { align-self: start; }
    .d { width: 100%; }
    .p { height: clamp(300px, 100dvh - 392px, 640px); }
  }
</style>
