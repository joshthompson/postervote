<script lang="ts">
  import { untrack } from 'svelte';
  import { goto, pushState, replaceState } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Loader from '$lib/components/ui/Loader.svelte';
  import DataExport from '$lib/features/collections/DataExport.svelte';
  import { isArchived } from '$lib/features/collections/archives.svelte';
  import { useLiveCounts, usePosterDetailAhead, useSnapshot } from '$lib/features/collections/data.svelte';
  import InsightsView from '$lib/features/insights/InsightsView.svelte';
  import { hasTags } from '$lib/features/tags/tags';
  import { i18n } from '$lib/i18n/index.svelte';
  import { track } from '$lib/services/analytics';
  import { usePosters } from '$lib/services/posters.svelte';
  import { devMode } from '$lib/state/devMode.svelte';
  import { posterSrc, preload } from '$lib/utils/images';
  import { visibility } from '$lib/state/visibility.svelte';
  import Disagreements from './Disagreements.svelte';
  import Highlights from './Highlights.svelte';
  import Leaderboard from './Leaderboard.svelte';
  import Note from './Note.svelte';
  import Places from './Places.svelte';
  import Podium from './Podium.svelte';
  import PosterDetail from './PosterDetail.svelte';
  import ResultsHero from './ResultsHero.svelte';
  import StatTiles from './StatTiles.svelte';
  import ViewFilters from './ViewFilters.svelte';
  import { disagreements, overview } from './hydrate';
  import { plainClick, posterHref, posterNames, rankingsHref } from './links';
  import { INSIGHTS_PUBLIC } from './views';
  import type { ShareOutcome } from '$lib/features/share/share.svelte';
  import type { LinkTo, RankedPoster, View } from './types';

  // A collection's results: the active one, or the one named by `slug`, in `view` (each view has
  // its own address, see views.ts). Each view reads its
  // segment's snapshot (rebuilt at most every 15 minutes as votes come in), the live vote counts,
  // and the poster list the snapshots' ids are joined to, from Convex or, for an archived
  // collection, from its archive. Disagreements compares the designers' and non-designers'
  // snapshots, with everyone's kept for the modal; Insights reads all three, with the posters' tags.
  // Under every view, a finished collection's data can be downloaded.

  let { slug, view = 'all' }: { slug?: string; view?: View } = $props();

  // The voter group the rankings are showing (everyone's, behind the disagreements and insights).
  const segment = $derived(view === 'disagree' || view === 'insights' ? 'all' : view);
  // Both groups' snapshots, which those two compare.
  const bothGroups = $derived(view === 'disagree' || view === 'insights');
  // Live queries pause while the tab has been in the background for a while (an archive never changes).
  const live = <A,>(args: A) => (visibility.away && !isArchived(slug) ? ('skip' as const) : args);

  const posterList = usePosters(() => slug);
  const main = useSnapshot(() => live({ segment, collection: slug }), { keepPreviousData: true });
  const counts = useLiveCounts(() => live({ collection: slug }), { keepPreviousData: true });
  const designerSnap = useSnapshot(
    () => (bothGroups ? live({ segment: 'designers' as const, collection: slug }) : 'skip'),
    { keepPreviousData: true }
  );
  const otherSnap = useSnapshot(
    () => (bothGroups ? live({ segment: 'others' as const, collection: slug }) : 'skip'),
    { keepPreviousData: true }
  );

  const t = $derived(i18n.t.results);
  const posters = $derived(posterList.data ?? []);
  const posterById = $derived(new Map(posters.map((p) => [p._id, p])));
  const collection = $derived(main.data?.collection);
  // A draft shows only in dev mode (see devMode.svelte.ts); to anyone else, it isn't there.
  const draft = $derived(!!collection?.draft);
  const archived = $derived(collection?.active === false && !draft);
  const missing = $derived(main.data === null || (draft && !devMode.on));
  const error = $derived(main.error ?? posterList.error ?? counts.error);
  // While a newly picked group loads, the last group's snapshot stays on screen (keepPreviousData),
  // and its live count has to stay with it: mixing them puts "today" off by the groups' difference.
  let shownSegment = $state(untrack(() => segment));
  $effect.pre(() => {
    if (main.data !== undefined && !main.isStale) shownSegment = segment;
  });
  const liveVotes = $derived(counts.data?.[shownSegment]);
  // Votes are in but the first tally hasn't finished yet.
  const tallying = $derived(!!main.data && !main.data.snapshot && (liveVotes ?? 0) > 0);
  const data = $derived(
    main.data && posterList.data && !tallying ? overview(posters, main.data.snapshot, liveVotes) : undefined
  );
  const split = $derived(
    view === 'disagree' &&
      collection &&
      posterList.data &&
      designerSnap.data !== undefined &&
      otherSnap.data !== undefined
      ? disagreements(posters, designerSnap.data?.snapshot ?? null, otherSnap.data?.snapshot ?? null)
      : undefined
  );
  const splitError = $derived(designerSnap.error ?? otherSnap.error);
  // Every group's snapshot, for the insights, once they've all loaded.
  const snapshots = $derived(
    view === 'insights' && main.data !== undefined && designerSnap.data !== undefined && otherSnap.data !== undefined
      ? { all: main.data?.snapshot ?? null, designers: designerSnap.data?.snapshot ?? null, others: otherSnap.data?.snapshot ?? null }
      : undefined
  );

  // Every poster links to its own page. A plain click opens it here in the modal instead, with
  // the page's URL in the address bar to share, and Back closes it (shallow routing). Only
  // shown once the collection has loaded, since the URL names it.
  const names = $derived(posterNames(posters));
  const hrefFor = (p: { _id: RankedPoster['_id'] }) => posterHref(collection!.slug, names.get(p._id)!);
  const linkTo: LinkTo = (p, placement) => {
    const href = hrefFor(p);
    return {
      href,
      onclick: (e) => {
        if (!plainClick(e)) return;
        e.preventDefault();
        pushState(href, { poster: p._id });
        track('poster_details_opened', {
          collection: collection!.slug,
          poster_id: p._id,
          poster_title: posterById.get(p._id)!.title,
          poster_rank: data?.posters.find((r) => r._id === p._id)?.rank,
          view,
          placement
        });
      }
    };
  };

  // The poster open in the modal, looked up in the live list so its numbers keep updating.
  const openPoster = $derived(data?.posters.find((p) => p._id === page.state.poster) ?? null);
  const openHref = $derived(openPoster && collection ? hrefFor(openPoster) : undefined);
  // The modal's arrows step through the posters in the order they're listed: by gap in the
  // disagreements, by rank everywhere else. Each step swaps the address for the new poster's page
  // without adding to the history, so Back still closes the modal.
  const order = $derived((view === 'disagree' && split ? split.posters : (data?.posters ?? [])).map((p) => p._id));
  const openAt = $derived(openPoster ? order.indexOf(openPoster._id) : -1);
  const stepTo = (at: number) =>
    openAt >= 0 && order[at]
      ? (method: 'click' | 'keyboard') => {
          const id = order[at];
          replaceState(hrefFor({ _id: id }), { poster: id });
          track('poster_details_opened', {
            collection: collection!.slug,
            poster_id: id,
            poster_title: posterById.get(id)!.title,
            poster_rank: data?.posters.find((r) => r._id === id)?.rank,
            view,
            placement: 'rankings_modal',
            method,
            direction: at < openAt ? 'previous' : 'next'
          });
        }
      : undefined;
  // The neighbours' images and details load ahead, so a step shows its poster straight away.
  const neighbour = (offset: -1 | 1) => (openAt >= 0 ? order[openAt + offset] : undefined);
  $effect(() => {
    for (const id of [neighbour(-1), neighbour(1)]) {
      const p = id && posterById.get(id);
      if (p) preload(posterSrc(p.image));
    }
  });
  usePosterDetailAhead(() => ({ id: neighbour(-1), segment, collection: slug }));
  usePosterDetailAhead(() => ({ id: neighbour(1), segment, collection: slug }));

  // Closing it goes back to the rankings' URL; after Back, it's already there.
  const onclose = () => page.state.poster && history.back();
  const onshare = (outcome: ShareOutcome) =>
    openPoster &&
    track('poster_shared', {
      collection: collection?.slug,
      poster_id: openPoster._id,
      poster_title: openPoster.title,
      placement: 'rankings_modal',
      outcome
    });

  // Insights need tags; without them, its address shows everyone's votes.
  const insights = $derived(hasTags(collection?.slug));
  $effect(() => {
    if (view === 'insights' && collection && !insights) goto(rankingsHref('all', slug), { replaceState: true, noScroll: true });
  });

  const sub = $derived.by(() => {
    if (missing) return slug ? t.noCollectionHere : t.noCollection;
    if (view === 'disagree') return t.disagreeSub;
    if (!data) return t.tallying;
    if (draft) return t.draftSub;
    return archived ? t.final(data.stats.totalVotes, segment) : t.live(data.stats.totalVotes, segment);
  });

  const stats = $derived.by(() => {
    if (!data) return [];
    const s = data.stats;
    const coverage = s.possiblePairs ? (s.pairsSeen / s.possiblePairs) * 100 : 0;
    return [
      { label: t.stats.votes, value: s.totalVotes },
      { label: t.stats.voters, value: s.voters },
      { label: t.stats.posters, value: s.posterCount },
      // A closed collection has no votes today.
      ...(archived || draft ? [] : [{ label: t.stats.today, value: s.today }]),
      { label: t.stats.explored, value: coverage, decimals: coverage < 10 ? 1 : 0, suffix: '%' }
    ];
  });
</script>

<svelte:head>
  <title>{collection ? `${collection.title} · ` : ''}{t.title} · {i18n.t.brand}</title>
  {#if view === 'insights' && !INSIGHTS_PUBLIC}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

<ResultsHero
  heading={t.heading}
  collection={collection && !missing ? `${collection.title}${draft ? ` · ${t.draft}` : archived ? ` · ${t.archived}` : ''}` : undefined}
  tagline={collection && !missing ? collection.tagline : undefined}
  {sub}
/>

{#if missing}
  <Note><a href={resolve('/results')}>{t.seeCurrent}</a>.</Note>
{:else}
  <ViewFilters
    value={view}
    href={(v) => rankingsHref(v, slug)}
    insights={insights && (INSIGHTS_PUBLIC || view === 'insights')}
    onchange={(v, previous) =>
      track('rankings_view_changed', { collection: collection?.slug, view: v, previous_view: previous })}
  />

  {#if view === 'insights'}
    {#if error ?? splitError}
      <Note>{t.loadError((error ?? splitError)!.message)}</Note>
    {:else if !snapshots || !posterList.data}
      <div class="loading"><Loader /></div>
    {:else}
      <InsightsView posters={posterList.data} {snapshots} collection={collection?.slug} {linkTo} />
    {/if}
  {:else if view === 'disagree'}
    {#if splitError}
      <Note>{t.loadError(splitError.message)}</Note>
    {:else if !split}
      <div class="loading"><Loader /></div>
    {:else if !split.posters.length}
      <Note>{t.notEnough(split.minMatches, split.designerVotes, split.otherVotes)}</Note>
    {:else}
      <Disagreements posters={split.posters} {linkTo} />
    {/if}
  {:else if error}
    <Note>{t.loadError(error.message)}</Note>
  {:else if data}
    <StatTiles {stats} />

    {#if data.stats.totalVotes === 0}
      <Note>
        {#if archived}
          {t.noVotesArchived(segment)}
        {:else if view === 'all' && !draft}
          {t.noVotesYet[0]}<a href={resolve('/')}>{t.noVotesYet[1]}</a>{t.noVotesYet[2]}
        {:else}
          {t.noVotesSegment(segment)}
        {/if}
      </Note>
    {:else}
      <Podium top={data.posters.slice(0, 3)} {linkTo} />
      <Highlights closest={data.closest} lopsided={data.lopsided} />
      <Places places={data.places} {linkTo} />
    {/if}

    <Leaderboard posters={data.posters} {linkTo} />
  {:else}
    <div class="loading"><Loader /></div>
  {/if}

  {#if collection && !draft}<DataExport slug={collection.slug} finished={archived} />{/if}
{/if}

<PosterDetail
  poster={openPoster}
  {segment}
  collection={slug}
  {posterById}
  shareHref={openHref}
  {onshare}
  {onclose}
  previous={stepTo(openAt - 1)}
  next={stepTo(openAt + 1)}
/>

<style>
  .loading {
    padding: 60px 0;
  }
</style>
