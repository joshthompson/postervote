import { VIEW_PATHS } from '$lib/features/results/views';
import type { EntryGenerator } from './$types';

// Each view gets a prerendered page, so its link works without the 404.html fallback.
export const entries: EntryGenerator = () => [{}, ...Object.values(VIEW_PATHS).map((view) => ({ view }))];
