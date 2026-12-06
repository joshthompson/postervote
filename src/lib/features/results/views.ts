import type { View } from './types';

// Each rankings view has its own address: /results/non-designers, /collections/<slug>/insights…
// Everyone's votes, the first view, is the bare /results or /collections/<slug>. A view's
// segment is what src/params/view.ts matches, so it can't be a collection's slug.

export const VIEW_PATHS = {
  designers: 'designers',
  others: 'non-designers',
  disagree: 'disagreements',
  insights: 'insights'
} as const satisfies Record<Exclude<View, 'all'>, string>;

/** Whether the rankings show an Insights pill. Off for now: its address still works (for us), but
 * nothing links to it and search engines are asked to skip it, like the /admin pages. */
export const INSIGHTS_PUBLIC = false;

export type ViewPath = (typeof VIEW_PATHS)[keyof typeof VIEW_PATHS];

const PATHS = Object.values(VIEW_PATHS) as string[];
export const isViewPath = (segment: string): segment is ViewPath => PATHS.includes(segment);

/** The view an address segment names; everyone's votes without one. */
export const viewOf = (segment?: string): View =>
  (Object.keys(VIEW_PATHS) as (keyof typeof VIEW_PATHS)[]).find((v) => VIEW_PATHS[v] === segment) ?? 'all';

/** A view's address segment, or none for everyone's votes. */
export const pathOf = (view: View): ViewPath | undefined => (view === 'all' ? undefined : VIEW_PATHS[view]);
