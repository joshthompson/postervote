<script lang="ts">
  import Pill from '$lib/components/ui/Pill.svelte';
  import { i18n } from '$lib/i18n/index.svelte';
  import { plainClick } from './links';
  import type { View } from './types';

  // Links to each view of the rankings: whose votes to show, the disagreements (lit up red) and,
  // for a collection whose posters are tagged, `insights`. Each view has its own address (`href`),
  // and switching keeps the page where it is. `onchange` hears each click to another view.

  let {
    value,
    href,
    insights = false,
    onchange
  }: {
    value: View;
    href: (view: View) => string;
    insights?: boolean;
    onchange?: (view: View, previous: View) => void;
  } = $props();

  const VIEWS = $derived<View[]>(['all', 'designers', 'others', 'disagree', ...(insights ? (['insights'] as const) : [])]);

  const variant = (v: View) => (value !== v ? 'outline' : v === 'disagree' ? 'red' : 'ink');

  const choose = (v: View) => (e: MouseEvent) => {
    if (v !== value && plainClick(e)) onchange?.(v, value);
  };
</script>

<nav class="filters" aria-label={i18n.t.results.viewsLabel}>
  {#each VIEWS as v (v)}
    <Pill variant={variant(v)} href={href(v)} pressed={value === v} inplace onclick={choose(v)}>
      {i18n.t.results.views[v]}
    </Pill>
  {/each}
</nav>

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 0 0 3rem;
    animation: rise 0.8s var(--smooth) 0.4s both;
  }
  @media (max-width: 560px) {
    .filters {
      gap: 6px;
    }
  }
</style>
