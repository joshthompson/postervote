<script lang="ts">
  import { fly, slide } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import Meter from '$lib/components/ui/Meter.svelte';
  import Pill from '$lib/components/ui/Pill.svelte';
  import { i18n } from '$lib/i18n/index.svelte';
  import { pct } from '$lib/features/results/format';
  import type { LinkTo } from '$lib/features/results/types';
  import { lensName, valueLabel } from '$lib/features/tags/labels';
  import { SWATCHES, type Color } from '$lib/features/tags/vocabulary';
  import type { InsightsGroup } from '$lib/services/analytics';
  import { posterSrc } from '$lib/utils/images';
  import { buckets, fromHash, LENSES, MIN_POSTERS, ranked, toHash, type Bucket, type InsightPoster, type Lens } from './insights';

  // The posters grouped by a tag of the visitor's choosing, each group with how often it wins
  // with the voters they pick (or designers beside non-designers), best first. A row opens to
  // show its posters, each linking to its details (see `linkTo`). The lens and group are in the
  // address's hash (see `toHash`), so a link opens them. `onlens`, `ongroup` and `onopen` hear
  // each choice.

  let {
    posters,
    linkTo,
    onlens,
    ongroup,
    onopen
  }: {
    posters: InsightPoster[];
    linkTo: LinkTo;
    onlens?: (lens: Lens, previous: Lens) => void;
    ongroup?: (group: InsightsGroup, previous: InsightsGroup) => void;
    onopen?: (lens: Lens, value: string) => void;
  } = $props();

  const SHOWN_THUMBS = 6;
  const GROUP_KEYS: InsightsGroup[] = ['all', 'designers', 'others', 'compare'];

  let lens = $state<Lens>(fromHash(location.hash).lens);
  let group = $state<InsightsGroup>(fromHash(location.hash).group);
  // Swaps the hash without adding to the history, so Back still leaves the tab. (A shallow
  // replaceState doesn't change page.url, so the choice is kept here too.)
  const show = (l: Lens, g: InsightsGroup) => {
    lens = l;
    group = g;
    replaceState(`${location.pathname}${location.search}${toHash(l, g)}`, page.state);
  };
  // A hash typed into the address bar.
  const onhashchange = () => ({ lens, group } = fromHash(location.hash));
  let open = $state<string | null>(null);

  const t = $derived(i18n.t.results.insights.explore);
  const r = $derived(i18n.t.results);
  // Designers' rate less non-designers', in comparing; the chosen group's rate otherwise.
  const score = (b: Bucket) =>
    group === 'compare' ? (b.stats.designers.rate ?? 0) - (b.stats.others.rate ?? 0) : (b.stats[group].rate ?? -1);
  const rows = $derived(buckets(posters, lens).sort((a, b) => score(b) - score(a) || b.posters.length - a.posters.length));
  const order = $derived(group === 'compare' ? 'all' : group);

  function chooseLens(l: Lens) {
    if (l === lens) return;
    onlens?.(l, lens);
    show(l, group);
    open = null;
  }
  function chooseGroup(g: InsightsGroup) {
    if (g === group) return;
    ongroup?.(g, group);
    show(lens, g);
  }
  function toggle(b: Bucket) {
    const key = `${b.lens}:${b.value}`;
    open = open === key ? null : key;
    if (open) onopen?.(b.lens, b.value);
  }

  const rate = (p: InsightPoster, g: 'all' | 'designers' | 'others') => (p.scores[g].matches ? pct(p.scores[g].rate!) : '—');
  const figure = (b: Bucket) => {
    if (group !== 'compare') return b.stats[group].matches ? pct(b.stats[group].rate!) : '—';
    if (!b.stats.designers.matches || !b.stats.others.matches) return '—';
    const gap = Math.round(score(b) * 100);
    return `${gap > 0 ? '+' : gap < 0 ? '−' : '±'}${r.gap(Math.abs(gap))}`;
  };
</script>

<svelte:window {onhashchange} />

<section class="explorer">
  <h2><span class="legible">{t.title}</span></h2>
  <p class="note"><span class="legible">{t.note}</span></p>

  <div class="controls">
    <span class="label">{t.lensLabel}</span>
    <div class="pills" role="group" aria-label={t.lensLabel}>
      {#each LENSES as l (l)}
        <Pill variant={l === lens ? 'ink' : 'outline'} pressed={l === lens} onclick={() => chooseLens(l)}>{lensName(l)}</Pill>
      {/each}
    </div>
    <span class="label">{t.groupLabel}</span>
    <div class="pills" role="group" aria-label={t.groupLabel}>
      {#each GROUP_KEYS as g (g)}
        <Pill variant={g === group ? (g === 'compare' ? 'red' : 'ink') : 'outline'} pressed={g === group} onclick={() => chooseGroup(g)}>
          {t.groups[g]}
        </Pill>
      {/each}
    </div>
  </div>

  {#key lens}
    <ol>
      {#each rows as b, i (b.value)}
        {@const key = `${b.lens}:${b.value}`}
        {@const few = b.posters.length < MIN_POSTERS}
        <li class="row" class:few in:fly={{ y: 20, duration: 450, delay: Math.min(i, 16) * 30, easing: backOut }}>
          <div class="head">
            <div class="name">
              <strong>
                {#if lens === 'colors'}<i class="swatch" style:background={SWATCHES[b.value as Color]}></i>{/if}
                {valueLabel(b.lens, b.value)}
              </strong>
              <span class="count">{t.posters(b.posters.length)}{few ? ` · ${t.few}` : ''}</span>
            </div>
            <span class="figure" class:up={group === 'compare' && score(b) > 0}>{figure(b)}</span>
          </div>

          {#if group === 'compare'}
            <div class="versus">
              <span class="who">{r.designers}</span>
              <Meter value={Math.max(2, (b.stats.designers.rate ?? 0) * 100)} fill="var(--accent)" />
              <span class="val">{b.stats.designers.matches ? pct(b.stats.designers.rate!) : t.noVotes}</span>
              <span class="who">{r.others}</span>
              <Meter value={Math.max(2, (b.stats.others.rate ?? 0) * 100)} fill="var(--ink)" />
              <span class="val">{b.stats.others.matches ? pct(b.stats.others.rate!) : t.noVotes}</span>
            </div>
          {:else}
            <div class="bar">
              <Meter value={Math.max(2, (b.stats[group].rate ?? 0) * 100)} />
              <i class="even" aria-hidden="true"></i>
            </div>
          {/if}

          <div class="foot">
            <div class="thumbs">
              {#each ranked(b.posters, order).slice(0, SHOWN_THUMBS) as p (p._id)}
                <a {...linkTo(p, 'insights')} title={p.title}><img src={posterSrc(p.image)} alt={p.title} loading="lazy" /></a>
              {/each}
            </div>
            <button class="toggle" aria-expanded={open === key} onclick={() => toggle(b)}>
              {open === key ? t.hide : t.show}
            </button>
          </div>

          {#if open === key}
            <ul class="grid" transition:slide={{ duration: 300 }}>
              {#each ranked(b.posters, order) as p (p._id)}
                <li>
                  <a {...linkTo(p, 'insights')}>
                    <img src={posterSrc(p.image)} alt="" loading="lazy" />
                    <span class="title">{p.title}</span>
                    {#if group === 'compare'}
                      <span class="rate">
                        <span class="d" title={r.designers}>{rate(p, 'designers')}</span> ·
                        <span title={r.others}>{rate(p, 'others')}</span>
                      </span>
                    {:else}
                      <span class="rate">{rate(p, group)}</span>
                    {/if}
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ol>
  {/key}
</section>

<style>
  .explorer {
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
  .controls {
    display: grid;
    gap: 8px;
    margin-bottom: 22px;
  }
  .label {
    justify-self: start;
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 12px;
    background: color-mix(in srgb, var(--paper) 80%, transparent);
    border-radius: 99px;
    padding: 2px 8px;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 10px;
  }
  .row {
    display: grid;
    gap: 10px;
    padding: 14px 18px;
    background: var(--glass);
    backdrop-filter: blur(8px);
    border-radius: 18px;
    box-shadow: 0 8px 20px -16px color-mix(in srgb, var(--ink) 50%, transparent);
  }
  .row.few .head,
  .row.few .bar,
  .row.few .versus {
    opacity: 0.6;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }
  .name {
    min-width: 0;
  }
  strong {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
  }
  .count {
    display: block;
    color: var(--muted);
    font-size: 13px;
  }
  .swatch {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ink) 15%, transparent);
  }
  .figure {
    font-weight: 800;
    font-size: 22px;
    letter-spacing: -0.03em;
    white-space: nowrap;
  }
  .figure.up {
    color: var(--accent);
  }
  /* The meter with a mark at even (half the match-ups won). */
  .bar {
    position: relative;
  }
  .even {
    position: absolute;
    left: 50%;
    top: -3px;
    bottom: -3px;
    border-left: 2px dotted var(--muted);
  }
  .versus {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 4px 10px;
    font-size: 13px;
  }
  .who {
    color: var(--muted);
    font-weight: 600;
  }
  .val {
    font-weight: 700;
    white-space: nowrap;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .thumbs {
    display: flex;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
  }
  .thumbs a,
  .grid a {
    border-radius: 5px;
    transition: transform 0.25s var(--spring);
  }
  .thumbs a:hover,
  .grid a:hover {
    transform: translateY(-3px);
  }
  .thumbs a:focus-visible,
  .grid a:focus-visible,
  .toggle:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .thumbs img {
    display: block;
    width: 36px;
    height: 48px;
    object-fit: cover;
    border-radius: 5px;
  }
  .toggle {
    flex-shrink: 0;
    padding: 0.35em 0.9em;
    border: 2px solid var(--ink);
    border-radius: 99px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    font-size: 13px;
    cursor: pointer;
  }
  .toggle:hover,
  .toggle[aria-expanded='true'] {
    background: var(--ink);
    color: var(--paper);
  }
  .grid {
    list-style: none;
    padding: 6px 0 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
    gap: 14px 12px;
  }
  .grid a {
    display: grid;
    gap: 4px;
    color: inherit;
    text-decoration: none;
  }
  .grid img {
    width: 100%;
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border-radius: 6px;
    box-shadow: 0 8px 18px -12px color-mix(in srgb, var(--ink) 60%, transparent);
  }
  .grid .title {
    font-size: 12px;
    font-weight: 600;
    line-height: 1.25;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .grid .rate {
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
  }
  .grid .rate .d {
    color: var(--accent);
  }
  @media (max-width: 560px) {
    .row {
      padding: 12px;
    }
    .thumbs img {
      width: 30px;
      height: 40px;
    }
  }
</style>
