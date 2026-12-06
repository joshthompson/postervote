<script lang="ts">
  import { i18n } from '$lib/i18n/index.svelte';
  import type { PosterInfo, Snapshot } from '$lib/features/results/hydrate';
  import Note from '$lib/features/results/Note.svelte';
  import type { LinkTo } from '$lib/features/results/types';
  import { track } from '$lib/services/analytics';
  import Explorer from './Explorer.svelte';
  import FactCard from './FactCard.svelte';
  import { facts, tagged, type Group } from './insights';

  // The rankings' Insights tab: a few headline trends from the posters' tags, then an explorer to
  // group the posters by any tag. Reads every group's snapshot.

  let {
    posters,
    snapshots,
    collection,
    linkTo
  }: {
    posters: PosterInfo[];
    snapshots: Record<Group, Snapshot | null>;
    /** The collection's slug, for analytics. */
    collection?: string;
    linkTo: LinkTo;
  } = $props();

  const t = $derived(i18n.t.results.insights);
  const withTags = $derived(tagged(posters, snapshots));
  const trends = $derived(facts(withTags));
</script>

{#if !withTags.length}
  <Note>{t.untagged}</Note>
{:else}
  <section class="trends">
    <h2><span class="legible">{t.title}</span></h2>
    <p class="note"><span class="legible">{trends.length ? t.note : t.fewVotes}</span></p>
    {#if trends.length}
      <div class="cards">
        {#each trends as fact, i (i)}
          <FactCard {fact} {linkTo} index={i} />
        {/each}
      </div>
    {/if}
  </section>

  <Explorer
    posters={withTags}
    {linkTo}
    onlens={(lens, previous) => track('insights_lens_changed', { collection, lens, previous_lens: previous })}
    ongroup={(group, previous) => track('insights_group_changed', { collection, group, previous_group: previous })}
    onopen={(lens, value) => track('insights_row_opened', { collection, lens, value })}
  />
{/if}

<style>
  .trends {
    margin-bottom: 3rem;
  }
  h2 {
    font-size: clamp(30px, 4.4vw, 52px);
    letter-spacing: -0.04em;
    margin: 0 0 20px;
  }
  h2 .legible {
    padding: 0.05em 0.4em 0.12em;
    border-radius: 0.3em;
  }
  .note {
    margin: -8px 0 20px;
    color: var(--muted);
    line-height: 2;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 18px;
  }
</style>
