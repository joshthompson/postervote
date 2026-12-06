import { httpAction, internalMutation, internalQuery, query } from './_generated/server';
import { internal } from './_generated/api';
import type { Infer } from 'convex/values';
import { v } from 'convex/values';
import { exportFormat } from './schema';

// A finished collection's data, as files people download from its rankings ("Get the data"):
// its votes and posters as CSV, and everything as JSON. `pnpm collections export` builds them
// from the collection's archive (scripts/export-data.mjs) and uploads them here once, through
// `uploadUrl` and `save`; the site asks `available` which there are and links to `download`,
// which hands the stored file out as an attachment. They're kept by slug, so clearing the
// collection leaves them.

type Format = Infer<typeof exportFormat>;

const FILES: Record<Format, { suffix: string; type: string }> = {
  votes_csv: { suffix: '-votes.csv', type: 'text/csv; charset=utf-8' },
  posters_csv: { suffix: '-posters.csv', type: 'text/csv; charset=utf-8' },
  json: { suffix: '.json', type: 'application/json; charset=utf-8' }
};
const isFormat = (f: string | null): f is Format => !!f && f in FILES;

/** Somewhere to upload a file to, for `save`. */
export const uploadUrl = internalMutation({
  args: {},
  handler: (ctx) => ctx.storage.generateUploadUrl()
});

/** Keep an uploaded file as `slug`'s data in `format`, in place of any before it. */
export const save = internalMutation({
  args: { slug: v.string(), format: exportFormat, storageId: v.id('_storage'), bytes: v.number() },
  handler: async (ctx, { slug, format, storageId, bytes }) => {
    const old = await ctx.db
      .query('exports')
      .withIndex('by_slug_format', (q) => q.eq('slug', slug).eq('format', format))
      .unique();
    const row = { slug, format, storageId, bytes, updatedAt: Date.now() };
    if (!old) return void (await ctx.db.insert('exports', row));
    if (old.storageId !== storageId) await ctx.storage.delete(old.storageId);
    await ctx.db.replace(old._id, row);
  }
});

/** Which of `collection`'s files there are to download, and how big. */
export const available = query({
  args: { collection: v.string() },
  handler: async (ctx, { collection }) =>
    (await ctx.db.query('exports').withIndex('by_slug_format', (q) => q.eq('slug', collection)).collect()).map(
      ({ format, bytes, updatedAt }) => ({ format, bytes, updatedAt })
    )
});

export const find = internalQuery({
  args: { slug: v.string(), format: exportFormat },
  handler: (ctx, { slug, format }) =>
    ctx.db
      .query('exports')
      .withIndex('by_slug_format', (q) => q.eq('slug', slug).eq('format', format))
      .unique()
});

/** GET /export?collection=<slug>&format=<format>: the file, to save under its own name. */
export const download = httpAction(async (ctx, request) => {
  const params = new URL(request.url).searchParams;
  const slug = params.get('collection');
  const format = params.get('format');
  const notFound = () => new Response('No such file', { status: 404 });
  if (!slug || !/^[a-z0-9-]+$/.test(slug) || !isFormat(format)) return notFound();
  const row = await ctx.runQuery(internal.exports.find, { slug, format });
  const file = row && (await ctx.storage.get(row.storageId));
  if (!file) return notFound();
  return new Response(file, {
    headers: {
      'Content-Type': FILES[format].type,
      'Content-Disposition': `attachment; filename="${slug}${FILES[format].suffix}"`,
      // Replaced only when the collection is exported again.
      'Cache-Control': 'public, max-age=3600'
    }
  });
});
