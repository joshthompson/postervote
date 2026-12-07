import { error } from '@sveltejs/kit';
import { ogImages } from '$lib/server/og';
import type { EntryGenerator, RequestHandler } from './$types';

// The link-preview image for each collection, written into the build as /og/<fingerprint>.png.
export const prerender = true;

export const entries: EntryGenerator = async () => (await ogImages()).map(({ file }) => ({ image: file }));

export const GET: RequestHandler = async ({ params }) => {
  const image = (await ogImages()).find(({ file }) => file === params.image);
  if (!image) error(404);
  return new Response(new Uint8Array(image.png), { headers: { 'content-type': 'image/png' } });
};
