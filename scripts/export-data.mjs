// A finished collection's data, as people can download it from its rankings ("Get the data"): its
// votes and posters as CSV, and everything as JSON. Built from its archive (archives/<slug>/) and
// tags (tags/<slug>.json) by `pnpm collections export`, which stores the files in Convex.
//
// Votes leave out who voted and when: no voter number, no time, and the rows are sorted by poster,
// so their order says nothing about either.

import { START_RATING } from '../convex/shared.ts';
import { FACET_KEYS } from '../src/lib/features/tags/vocabulary.ts';

export const FORMATS = ['votes_csv', 'posters_csv', 'json'];
const SEGMENTS = ['all', 'designers', 'others'];

/** Each format's file name and content type. */
export const fileFor = (slug, format) =>
  ({
    votes_csv: { name: `${slug}-votes.csv`, type: 'text/csv; charset=utf-8' },
    posters_csv: { name: `${slug}-posters.csv`, type: 'text/csv; charset=utf-8' },
    json: { name: `${slug}.json`, type: 'application/json; charset=utf-8' }
  })[format];

const stem = (file) => file.replace(/\.[^.]+$/, '');
const fileOf = (image) => image.split('/').pop() ?? image;
const round = (n, places = 4) => (n === null ? null : Math.round(n * 10 ** places) / 10 ** places);

const cell = (v) => {
  const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join('|') : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** Rows as CSV, with a byte-order mark so spreadsheets read å, ä and ö right. */
const csv = (header, rows) => '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';

const TAG_COLUMNS = [...FACET_KEYS, 'primary_colors', 'secondary_colors', 'campaign', 'tags'];

/**
 * The three files for a collection, as strings by format.
 * `results` and `votes` are archives/<slug>/results.json and votes.json.gz (unzipped), `tags`
 * is tags/<slug>.json (or {}), and `site` is where the images are, e.g. https://postervote.com.
 */
export function buildExports({ results, votes, tags, site }) {
  const tagsByStem = new Map(Object.entries(tags).map(([file, t]) => [stem(file), t]));
  const tagsOf = (image) => tagsByStem.get(stem(fileOf(image))) ?? null;
  const imageUrl = (image) => (/^https?:\/\//.test(image) ? image : new URL(image, `${site}/`).href);

  // Every poster's place and record with each group of voters, as the rankings show them.
  const ranked = Object.fromEntries(
    SEGMENTS.map((segment) => {
      const scores = new Map((results.snapshots[segment]?.scores ?? []).map((s) => [s.id, s]));
      const rows = results.posters
        .map((p) => {
          const s = scores.get(p._id) ?? { rating: START_RATING, wins: 0, losses: 0 };
          const matches = s.wins + s.losses;
          return { id: p._id, rating: s.rating, wins: s.wins, losses: s.losses, win_rate: matches ? round(s.wins / matches) : null };
        })
        .sort((a, b) => b.rating - a.rating)
        .map((s, i) => ({ rank: i + 1, ...s }));
      return [segment, new Map(rows.map((r) => [r.id, r]))];
    })
  );
  const posters = [...ranked.all.values()].map(({ id }) => {
    const p = results.posters.find((x) => x._id === id);
    const score = (segment) => {
      const { rank, rating, wins, losses, win_rate } = ranked[segment].get(id);
      return { rank, rating, wins, losses, win_rate };
    };
    return {
      id,
      title: p.title,
      file: fileOf(p.image),
      image_url: imageUrl(p.image),
      all: score('all'),
      designers: score('designers'),
      others: score('others'),
      tags: tagsOf(p.image)
    };
  });

  const byId = new Map(votes.posters.map((p) => [p._id, p]));
  const name = (id) => byId.get(id)?.title ?? '';
  const voteRows = votes.votes
    .map((v) => ({
      is_designer: v.designer ?? null,
      winner_id: v.winnerId,
      winner_title: byId.get(v.winnerId)?.title ?? null,
      winner_file: byId.has(v.winnerId) ? fileOf(byId.get(v.winnerId).image) : null,
      loser_id: v.loserId,
      loser_title: byId.get(v.loserId)?.title ?? null,
      loser_file: byId.has(v.loserId) ? fileOf(byId.get(v.loserId).image) : null,
      country: v.country ?? null,
      city: v.city ?? null
    }))
    // By poster, not in the order they were cast.
    .sort(
      (a, b) =>
        name(a.winner_id).localeCompare(name(b.winner_id)) ||
        name(a.loser_id).localeCompare(name(b.loser_id)) ||
        String(a.is_designer).localeCompare(String(b.is_designer)) ||
        String(a.country).localeCompare(String(b.country)) ||
        String(a.city).localeCompare(String(b.city))
    );

  const groupColumns = (g) => ['rank', 'rating', 'wins', 'losses', 'win_rate'].map((c) => (g === 'all' ? c : `${g}_${c}`));
  const postersCsv = csv(
    ['id', 'title', 'file', 'image_url', ...SEGMENTS.flatMap(groupColumns), ...TAG_COLUMNS],
    posters.map((p) => [
      p.id,
      p.title,
      p.file,
      p.image_url,
      ...SEGMENTS.flatMap((g) => [p[g].rank, p[g].rating, p[g].wins, p[g].losses, p[g].win_rate]),
      ...TAG_COLUMNS.map((c) => (p.tags ? p.tags[c] : null))
    ])
  );
  const voteHeader = Object.keys(voteRows[0] ?? { is_designer: 0, winner_id: 0, winner_title: 0, winner_file: 0, loser_id: 0, loser_title: 0, loser_file: 0, country: 0, city: 0 });
  const votesCsv = csv(voteHeader, voteRows.map((r) => voteHeader.map((h) => r[h])));
  const json = JSON.stringify(
    {
      collection: results.collection,
      source: site,
      notes: {
        win_rate: 'wins / (wins + losses); null when a poster has no votes from that group',
        is_designer: 'whether the voter said they are a designer; null on votes from before we asked',
        votes: 'one row per vote, sorted by poster; who voted and when are left out'
      },
      posters,
      votes: voteRows
    },
    null,
    2
  );
  return { votes_csv: votesCsv, posters_csv: postersCsv, json };
}
