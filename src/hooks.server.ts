import type { Handle } from '@sveltejs/kit';
import { building } from '$app/environment';
import { ogImageFor } from '$lib/server/og';
import { posterPreview, withPreview, withSiteImage } from '$lib/server/previews';

// Only runs while building (the site is static). Gives each prerendered poster page a link preview
// with the poster's own title and image, and every other page the site's preview image in its
// colours and with its name: its collection's, or else the live collection's.
export const handle: Handle = async ({ event, resolve }) => {
  if (!building) return resolve(event);
  const preview =
    event.route.id === '/poster/[collection]/[name]' ? await posterPreview(event.params.collection, event.params.name) : undefined;
  if (preview) return resolve(event, { transformPageChunk: ({ html }) => withPreview(html, event.url.pathname, preview) });
  const image = await ogImageFor(event.params.collection);
  return resolve(event, { transformPageChunk: ({ html }) => withSiteImage(html, image) });
};
