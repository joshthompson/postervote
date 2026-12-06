import { i18n } from '$lib/i18n/index.svelte';
import type { Color, Lens, MiscTag } from './vocabulary';

// Tags in the visitor's language (the labels are in the locales' `tags` section).

/** What `lens` is called, e.g. "Lettering". */
export const lensName = (lens: Lens) => i18n.t.tags.facets[lens];

/** What `value` under `lens` is called, e.g. "Classic serif"; the value itself if it has no label. */
export function valueLabel(lens: Lens, value: string): string {
  const t = i18n.t.tags;
  if (lens === 'colors') return t.colors[value as Color] ?? value;
  if (lens === 'tags') return t.misc[value as MiscTag] ?? value;
  return (t.values[lens] as Record<string, string>)[value] ?? value;
}
