import { redirect } from '@sveltejs/kit';
import { rankingsHref } from '$lib/features/results/links';
import type { PageLoad } from './$types';

// A collection's results used to be at /results/<slug>; they're at /collections/<slug> now. A
// view's address, e.g. /results/insights, goes to [[view=view]] instead. Old links open through
// the 404.html fallback, so nothing is prerendered here.
export const prerender = false;
export const load: PageLoad = ({ params }) => {
  redirect(308, rankingsHref('all', params.collection));
};
