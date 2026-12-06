import type { PosterTags } from './vocabulary';

// Each collection's poster tags, from tags/<slug>.json in the repo (bundled with the site, small
// enough to load up front). They're keyed by filename, and a poster's image path names both its
// collection and its file ("posters/<slug>/<file>"), so the image alone finds its tags. The
// filename's extension is ignored, as sync-posters.mjs may have converted the image (a .heic
// becomes a .jpg).

export type { PosterTags };

const files = import.meta.glob<Record<string, PosterTags>>('/tags/*.json', { eager: true, import: 'default' });

const stem = (file: string) => file.replace(/\.[^.]+$/, '');

/** Every collection's tags, by slug and then by filename without its extension. */
const bySlug = new Map(
  Object.entries(files).map(([path, tags]) => [
    stem(path.split('/').pop()!),
    new Map(Object.entries(tags).map(([file, t]) => [stem(file), t]))
  ])
);

/** The tags of the poster whose image is at `image`, if it has any. */
export function tagsOf(image: string): PosterTags | undefined {
  const m = image.match(/(?:^|\/)posters\/([^/]+)\/([^/]+)$/);
  return m ? bySlug.get(m[1])?.get(stem(m[2])) : undefined;
}

/** Whether any of `slug`'s posters are tagged. */
export const hasTags = (slug: string | undefined) => !!slug && !!bySlug.get(slug)?.size;
