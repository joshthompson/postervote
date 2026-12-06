import { summaries } from '$lib/features/collections/archives.svelte';
import { VIEW_PATHS } from '$lib/features/results/views';
import { hasTags } from '$lib/features/tags/tags';
import type { EntryGenerator } from './$types';

// Every archived collection gets a prerendered page for each view, so its links work without
// the 404.html fallback (which is how `pnpm collections clear` sees it's deployed); Insights only
// with tags. Collections still in Convex open through the fallback, like posters synced since the
// build.
export const prerender = 'auto';
export const entries: EntryGenerator = () =>
  summaries.flatMap((s) => [
    { collection: s.slug },
    ...Object.values(VIEW_PATHS)
      .filter((view) => view !== VIEW_PATHS.insights || hasTags(s.slug))
      .map((view) => ({ collection: s.slug, view }))
  ]);
