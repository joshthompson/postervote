<script lang="ts">
  import Meter from '$lib/components/ui/Meter.svelte';
  import { i18n } from '$lib/i18n/index.svelte';
  import { pct } from '$lib/features/results/format';
  import type { LinkTo } from '$lib/features/results/types';
  import { lensName, valueLabel } from '$lib/features/tags/labels';
  import { SWATCHES, type Color } from '$lib/features/tags/vocabulary';
  import { posterSrc } from '$lib/utils/images';
  import { ranked, type Bucket, type Fact, type Group } from './insights';

  // One headline trend: the winning value of a tag, two values head to head, or what one group
  // of voters likes more than the other. Its best posters link to their details (see `linkTo`).

  let { fact, linkTo, index = 0 }: { fact: Fact; linkTo: LinkTo; index?: number } = $props();

  const t = $derived(i18n.t.results.insights);
  const groups = $derived(i18n.t.results);
  const label = (b: Bucket) => valueLabel(b.lens, b.value);
  const swatch = (b: Bucket) => (b.lens === 'colors' ? SWATCHES[b.value as Color] : undefined);
  const top = (b: Bucket, group: Group, n: number) => ranked(b.posters, group).slice(0, n);
  const sample = (b: Bucket, group: Group = 'all') => t.sample(b.posters.length, b.stats[group].matches);
</script>

{#snippet thumbs(b: Bucket, group: Group, n: number)}
  <div class="thumbs">
    {#each top(b, group, n) as p (p._id)}
      <a {...linkTo(p, 'insights')} title={p.title}><img src={posterSrc(p.image)} alt={p.title} loading="lazy" /></a>
    {/each}
  </div>
{/snippet}

{#snippet name(b: Bucket)}
  {#if swatch(b)}<i class="swatch" style:background={swatch(b)}></i>{/if}{label(b)}
{/snippet}

<article class="fact" style="--i:{index}">
  {#if fact.kind === 'best'}
    {@const b = fact.bucket}
    <h3>{t.best[b.lens as keyof typeof t.best] ?? lensName(b.lens)}</h3>
    <p class="headline">{@render name(b)}</p>
    <p class="stat"><strong>{pct(b.stats.all.rate ?? 0)}</strong> {t.won}</p>
    <p class="sample">{sample(b)}</p>
    {@render thumbs(b, 'all', 4)}
  {:else if fact.kind === 'versus'}
    <h3>{t.versusTitle}</h3>
    <div class="versus">
      {#each [fact.a, fact.b] as b, i (b.value)}
        <div class="side" class:win={(b.stats.all.rate ?? 0) >= ((i ? fact.a : fact.b).stats.all.rate ?? 0)}>
          <p class="headline small">{@render name(b)}</p>
          <p class="stat"><strong>{pct(b.stats.all.rate ?? 0)}</strong></p>
          <p class="sample">{sample(b)}</p>
          {@render thumbs(b, 'all', 2)}
        </div>
      {/each}
    </div>
  {:else}
    {@const b = fact.bucket}
    <h3>{t.lean[fact.group]}</h3>
    <p class="headline"><span class="lens">{lensName(b.lens)}</span>{@render name(b)}</p>
    <div class="groups">
      <span class="who">{groups.designers}</span>
      <Meter value={Math.max(2, (b.stats.designers.rate ?? 0) * 100)} fill="var(--accent)" />
      <span class="val">{pct(b.stats.designers.rate ?? 0)}</span>
      <span class="who">{groups.others}</span>
      <Meter value={Math.max(2, (b.stats.others.rate ?? 0) * 100)} fill="var(--ink)" />
      <span class="val">{pct(b.stats.others.rate ?? 0)}</span>
    </div>
    <p class="sample">{t.sample(b.posters.length, b.stats.designers.matches + b.stats.others.matches)}</p>
    {@render thumbs(b, fact.group, 4)}
  {/if}
</article>

<style>
  .fact {
    display: flex;
    flex-direction: column;
    gap: 6px;
    background: var(--glass);
    backdrop-filter: var(--glass-blur);
    border-radius: 26px;
    padding: 22px;
    box-shadow: var(--shadow-card);
    animation: rise 0.8s var(--spring) both;
    animation-delay: calc(0.2s + var(--i) * 0.1s);
    transition:
      transform 0.35s var(--spring),
      box-shadow 0.35s;
  }
  /* Lift by whole pixels only: rotating or scaling text resamples it and it blurs. */
  .fact:hover {
    transform: translateY(-5px);
    box-shadow: 0 24px 44px -20px color-mix(in srgb, var(--ink) 50%, transparent);
  }
  h3 {
    margin: 0 0 4px;
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 13px;
  }
  .headline {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 8px;
    margin: 0;
    font-size: clamp(26px, 3.4vw, 34px);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.1;
  }
  .headline.small {
    font-size: 22px;
  }
  .lens {
    flex-basis: 100%;
    color: var(--accent);
    font-size: 14px;
    letter-spacing: 0;
  }
  .swatch {
    flex-shrink: 0;
    width: 0.8em;
    height: 0.8em;
    border-radius: 50%;
    box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ink) 15%, transparent);
  }
  .stat {
    margin: 0;
    font-size: 15px;
  }
  .stat strong {
    font-size: 22px;
    letter-spacing: -0.02em;
    color: var(--accent);
  }
  .sample {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
  }
  .versus {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .side:not(.win) .stat strong {
    color: var(--ink);
  }
  .groups {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 6px 10px;
    margin: 6px 0 2px;
    font-size: 13px;
  }
  .who {
    color: var(--muted);
    font-weight: 600;
  }
  .val {
    font-weight: 700;
  }
  .thumbs {
    display: flex;
    gap: 8px;
    margin-top: auto;
    padding-top: 12px;
  }
  .thumbs a {
    flex: 0 1 64px;
    min-width: 0;
    border-radius: 6px;
    transition: transform 0.25s var(--spring);
  }
  .thumbs a:hover {
    transform: translateY(-3px);
  }
  .thumbs a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .thumbs img {
    display: block;
    width: 100%;
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border-radius: 6px;
    box-shadow: 0 8px 18px -12px color-mix(in srgb, var(--ink) 60%, transparent);
  }
</style>
