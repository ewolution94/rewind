<!-- Settings, the family's way: Folio's sheet with language and theme, then what this is, privacy, feedback. -->
<script lang="ts">
  import type { Language, Theme } from '../lib/defaults.ts';
  import { language, setLanguage, t } from '../lib/i18n.svelte.ts';
  import { theme } from '../lib/theme.svelte.ts';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  // The content stays until the sheet's `close`, which fires after its exit animation.
  let shown = $state(false);
  $effect(() => {
    if (open) shown = true;
  });
</script>

<ewo-sheet {open} label={t('settings.title')} oncancel={() => (open = false)} onclose={() => ((shown = false), (open = false))}>
  <span slot="heading">{t('settings.title')}</span>
  {#if shown}
    <section>
      <ewo-settings-basics
        language={language()}
        theme={theme.preference}
        onlanguage-change={(e) => setLanguage(e.detail.value as Language)}
        ontheme-change={(e) => theme.set(e.detail.value as Theme)}
      ></ewo-settings-basics>
    </section>
    <section><h3>{t('settings.about')}</h3><p>{t('settings.aboutText')}</p></section>
    <section><h3>{t('settings.privacy')}</h3><p>{t('settings.privacyText')}</p></section>
    <!-- Bugs and ideas, to Dashboard; shows nothing until /_f has defined it. -->
    <section class="feedback"><ewo-feedback></ewo-feedback></section>
  {/if}
</ewo-sheet>

<style>
  section { display: grid; gap: 0.5rem; padding-block: 0.25rem 1.1rem; }
  section + section { padding-top: 1.1rem; border-top: 1px solid var(--ewo-line); }
  .feedback:has(:global(ewo-feedback:not(:defined))) { display: none; }
  h3 { font-size: var(--ewo-text-md); font-weight: 600; }
  p { color: var(--ewo-fg-2); line-height: 1.55; }
</style>
