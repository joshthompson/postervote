import type { PosterInfo, Snapshot } from '$lib/features/results/hydrate';
import { tagsOf } from '$lib/features/tags/tags';
import { COLORS, FACETS, MISC_TAGS, type Lens, type PosterTags } from '$lib/features/tags/vocabulary';
import type { InsightsGroup } from '$lib/services/analytics';

export type { Lens };

// The trends on the rankings' Insights tab: posters grouped by their tags, with how often each
// group wins for each group of voters. A group's win rate pools its posters' match-ups (wins over
// matches), so a poster that has played more counts for more. Each visitor meets the posters in
// a random order, so every group faces much the same opponents and the rates compare fairly.

export type Group = 'all' | 'designers' | 'others';
export const GROUPS: Group[] = ['all', 'designers', 'others'];

/** In the order the explorer offers them. */
export const LENSES: Lens[] = [
  'medium',
  'category',
  'colors',
  'density',
  'type_style',
  'image_subject',
  'text_amount',
  'tone',
  'palette',
  'saturation',
  'issuer',
  'language',
  'tags'
];

/** A group needs this many posters for a trend to be drawn from it. */
export const MIN_POSTERS = 3;
/** And this many match-ups from each group of voters to compare them. */
const MIN_MATCHES = 30;

type Record_ = { wins: number; losses: number; matches: number; rate: number | null };
export type InsightPoster = PosterInfo & { tags: PosterTags; scores: Record<Group, Record_> };
export type Stats = { wins: number; matches: number; rate: number | null };
export type Bucket = { lens: Lens; value: string; posters: InsightPoster[]; stats: Record<Group, Stats> };

/** The tagged posters, each with its record with every group of voters. */
export function tagged(posters: PosterInfo[], snaps: Record<Group, Snapshot | null>): InsightPoster[] {
  const byId = (g: Group) => new Map<string, { wins: number; losses: number }>((snaps[g]?.scores ?? []).map((s) => [s.id, s]));
  const scores = { all: byId('all'), designers: byId('designers'), others: byId('others') };
  return posters.flatMap((p) => {
    const tags = tagsOf(p.image);
    if (!tags) return [];
    const record = (g: Group): Record_ => {
      const { wins = 0, losses = 0 } = scores[g].get(p._id) ?? {};
      const matches = wins + losses;
      return { wins, losses, matches, rate: matches ? wins / matches : null };
    };
    return [{ ...p, tags, scores: { all: record('all'), designers: record('designers'), others: record('others') } }];
  });
}

/** The values a poster has under `lens`: one for a facet, any number of colours or tags. */
const valuesOf = (p: InsightPoster, lens: Lens): readonly string[] =>
  lens === 'colors' ? p.tags.primary_colors : lens === 'tags' ? p.tags.tags : [p.tags[lens]];

/** Every value `lens` can have, in the vocabulary's order. */
export const valuesFor = (lens: Lens): readonly string[] =>
  lens === 'colors' ? COLORS : lens === 'tags' ? MISC_TAGS : FACETS[lens];

const pool = (posters: InsightPoster[], g: Group): Stats => {
  const wins = posters.reduce((n, p) => n + p.scores[g].wins, 0);
  const matches = posters.reduce((n, p) => n + p.scores[g].matches, 0);
  return { wins, matches, rate: matches ? wins / matches : null };
};

/** The posters under each value of `lens` that any poster has, with each group's pooled record. */
export function buckets(posters: InsightPoster[], lens: Lens): Bucket[] {
  return valuesFor(lens).flatMap((value) => {
    const these = posters.filter((p) => valuesOf(p, lens).includes(value));
    if (!these.length) return [];
    return [{ lens, value, posters: these, stats: { all: pool(these, 'all'), designers: pool(these, 'designers'), others: pool(these, 'others') } }];
  });
}

/** A group's posters, best first with `group`'s voters (unplayed ones last). */
export const ranked = (posters: InsightPoster[], group: Group) =>
  [...posters].sort((a, b) => (b.scores[group].rate ?? -1) - (a.scores[group].rate ?? -1) || b.scores[group].matches - a.scores[group].matches);

const big = (b: Bucket) => b.posters.length >= MIN_POSTERS && b.stats.all.matches >= MIN_MATCHES;
const comparable = (b: Bucket) =>
  b.posters.length >= MIN_POSTERS && b.stats.designers.matches >= MIN_MATCHES && b.stats.others.matches >= MIN_MATCHES;

/** One of the headline trends above the explorer. */
export type Fact =
  /** The value of `lens` that wins most often with everyone. */
  | { kind: 'best'; bucket: Bucket }
  /** Two values of `lens` side by side. */
  | { kind: 'versus'; a: Bucket; b: Bucket }
  /** The value one group of voters likes most more than the other does. */
  | { kind: 'lean'; group: 'designers' | 'others'; bucket: Bucket; gap: number };

/** The trends worth a card, as far as there are enough votes and posters to tell. */
export function facts(posters: InsightPoster[]): Fact[] {
  const out: Fact[] = [];
  const best = (lens: Lens) => {
    const top = buckets(posters, lens)
      .filter(big)
      .sort((a, b) => b.stats.all.rate! - a.stats.all.rate!)[0];
    if (top) out.push({ kind: 'best', bucket: top });
  };
  best('medium');
  best('colors');

  // Less is more? The emptiest posters against the busiest.
  const density = buckets(posters, 'density');
  const minimal = density.find((b) => b.value === 'minimal');
  const busy = density.find((b) => b.value === 'busy');
  if (minimal && busy && big(minimal) && big(busy)) out.push({ kind: 'versus', a: minimal, b: busy });

  best('category');

  // Where designers and everyone else part ways most, over the facets that describe the look.
  const looks: Lens[] = ['medium', 'density', 'type_style', 'image_subject', 'text_amount', 'tone', 'palette', 'saturation', 'tags'];
  const leans = looks
    .flatMap((lens) => buckets(posters, lens))
    .filter(comparable)
    .map((bucket) => ({ bucket, gap: bucket.stats.designers.rate! - bucket.stats.others.rate! }))
    .sort((a, b) => b.gap - a.gap);
  const designers = leans[0];
  const others = leans.at(-1);
  if (designers && designers.gap > 0) out.push({ kind: 'lean', group: 'designers', ...designers });
  if (others && others.gap < 0 && others !== designers) out.push({ kind: 'lean', group: 'others', ...others });
  return out;
}

// The explorer's choices are in the address's hash, so a link opens them: the lens's English
// name, then whose votes when it isn't everyone's, e.g. #lettering_compare or #style_designers.
// The first lens with everyone's votes has none. Never change a word once links with it are out.
const LENS_HASH: Record<Lens, string> = {
  medium: 'style',
  category: 'kind',
  colors: 'main_colour',
  density: 'how_busy',
  type_style: 'lettering',
  image_subject: 'subject',
  text_amount: 'amount_of_text',
  tone: 'background',
  palette: 'colours_used',
  saturation: 'saturation',
  issuer: 'made_for',
  language: 'language',
  tags: 'details'
};
const GROUP_HASH: Record<Exclude<InsightsGroup, 'all'>, string> = {
  designers: 'designers',
  others: 'non_designers',
  compare: 'compare'
};

/** The hash for a lens and group of voters, '' for the first lens with everyone's votes. */
export function toHash(lens: Lens, group: InsightsGroup) {
  if (lens === LENSES[0] && group === 'all') return '';
  return `#${LENS_HASH[lens]}${group === 'all' ? '' : `_${GROUP_HASH[group]}`}`;
}

/** The lens and group a hash names; the first lens and everyone's votes for anything else. */
export function fromHash(hash: string): { lens: Lens; group: InsightsGroup } {
  let rest = decodeURIComponent(hash.replace(/^#/, '')).toLowerCase();
  let group: InsightsGroup = 'all';
  // The longest first, so "_non_designers" isn't read as "_designers".
  for (const [g, word] of Object.entries(GROUP_HASH).sort((a, b) => b[1].length - a[1].length)) {
    if (rest.endsWith(`_${word}`)) {
      group = g as InsightsGroup;
      rest = rest.slice(0, -word.length - 1);
      break;
    }
  }
  const lens = LENSES.find((l) => LENS_HASH[l] === rest);
  return lens ? { lens, group } : { lens: LENSES[0], group: 'all' };
}
