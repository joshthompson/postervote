import { PUBLIC_CONVEX_URL } from '$env/static/public';

// Links to a finished collection's data, stored in Convex by `pnpm collections export` and handed
// out by its HTTP route (convex/exports.ts), which saves each file under its own name.

export type ExportFormat = 'votes_csv' | 'posters_csv' | 'json';
export const FORMATS: ExportFormat[] = ['votes_csv', 'posters_csv', 'json'];

/**
 * The deployment's HTTP address: its .convex.site beside the client's .convex.cloud, or for a
 * local backend (`pnpm dev`) the port after the client's.
 */
function httpBase() {
  const url = new URL(PUBLIC_CONVEX_URL || 'http://127.0.0.1:3210');
  if (url.hostname.endsWith('.convex.cloud')) url.hostname = url.hostname.replace(/\.convex\.cloud$/, '.convex.site');
  else if (url.port) url.port = String(Number(url.port) + 1);
  return url.origin;
}

/** Where `slug`'s data in `format` downloads from. */
export const downloadUrl = (slug: string, format: ExportFormat) =>
  `${httpBase()}/export?collection=${encodeURIComponent(slug)}&format=${format}`;
