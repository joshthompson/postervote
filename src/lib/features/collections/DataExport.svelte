<script lang="ts">
  import { useQuery } from 'convex-svelte';
  import { api } from '$convex/api';
  import Pill from '$lib/components/ui/Pill.svelte';
  import Tooltip from '$lib/components/ui/Tooltip.svelte';
  import { i18n } from '$lib/i18n/index.svelte';
  import { track } from '$lib/services/analytics';
  import { downloadUrl, FORMATS, type ExportFormat } from './export';

  // Downloads of a finished collection's votes and posters, from the files stored in Convex when
  // it was archived (see convex/exports.ts). Until they're there (a collection still open, or one
  // not exported yet), the buttons show but are disabled, with a tooltip saying why.

  let { slug, finished }: { slug: string; finished: boolean } = $props();

  // How long the tooltip stays after tapping a disabled button (touch screens have no hover).
  const TAP_MS = 2500;

  const t = $derived(i18n.t.results.export);
  const files = useQuery(api.exports.available, () => ({ collection: slug }));
  const ready = $derived(new Set(files.data?.map((f) => f.format) ?? []));
  const none = $derived(ready.size === 0);
  const why = $derived(finished ? t.soon : t.pending);
  const label = (f: ExportFormat) => (f === 'votes_csv' ? t.votes : f === 'posters_csv' ? t.posters : t.json);

  let tapped = $state(false);
  let tapTimer: ReturnType<typeof setTimeout> | undefined;
  function tap() {
    if (!none) return;
    tapped = true;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (tapped = false), TAP_MS);
  }
</script>

<section class="export">
  <h2>{t.title}</h2>
  <p class="note">{t.note}</p>
  {#snippet buttons()}
    <!-- Taps on the disabled buttons land here, to show why they're disabled. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="buttons" onclick={tap}>
      {#each FORMATS as f (f)}
        {#if ready.has(f)}
          <Pill variant="ink" href={downloadUrl(slug, f)} onclick={() => track('collection_data_exported', { collection: slug, format: f })}>
            {label(f)}
          </Pill>
        {:else}
          <Pill variant="ink" disabled describedby="export-why">{label(f)}</Pill>
        {/if}
      {/each}
    </div>
  {/snippet}
  {#if none}
    <Tooltip text={why} side="bottom" open={tapped}>{@render buttons()}</Tooltip>
    <span id="export-why" class="hidden">{why}</span>
  {:else}
    {@render buttons()}
  {/if}
</section>

<style>
  .export {
    display: grid;
    justify-items: center;
    gap: 10px;
    max-width: 640px;
    margin: 1rem auto 3rem;
    padding: 24px;
    text-align: center;
    background: var(--glass);
    backdrop-filter: var(--glass-blur);
    border-radius: 26px;
    box-shadow: var(--shadow-card);
  }
  h2 {
    margin: 0;
    font-size: 24px;
    letter-spacing: -0.03em;
  }
  .note {
    margin: 0 0 6px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.5;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
