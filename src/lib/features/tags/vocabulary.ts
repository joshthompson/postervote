// Every tag a poster can have, in one place: the site, `pnpm tags:check` and the locales' labels
// (typed against these lists) all read them from here. Each collection's tags are in
// tags/<slug>.json, keyed by the poster's filename (see README.md, "Tags").
//
// A facet sorts every poster into exactly one of its values. Colours and `tags` are lists.
// Add a value at the end of its list, and give it a label in every locale.
// Plain TypeScript with no imports, so scripts/check-tags.mjs can load it with Node.

export const FACETS = {
  /** What does most of the work. */
  medium: ['text', 'graphic', 'photo', 'illustration', 'collage'],
  /** What the poster is for. */
  category: [
    'concert',
    'club_night',
    'festival',
    'release',
    'event',
    'film',
    'film_festival',
    'television',
    'theatre',
    'opera_dance',
    'comedy',
    'exhibition',
    'fair_market',
    'venue_programme',
    'campaign',
    'commercial'
  ],
  /** How much is going on. */
  density: ['minimal', 'balanced', 'busy'],
  /** The main lettering. */
  type_style: ['clean_sans', 'bold_condensed', 'classic_serif', 'decorative', 'handwritten', 'experimental'],
  /** What the main image shows. */
  image_subject: ['portrait', 'group', 'figure', 'object', 'place', 'abstract', 'none'],
  /** How much there is to read. */
  text_amount: ['headline', 'headline_details', 'listing'],
  /** How light the background is. */
  tone: ['light', 'mid', 'dark'],
  /** How many colours. */
  palette: ['mono', 'duotone', 'limited', 'full'],
  saturation: ['muted', 'vivid'],
  /** Who put it up. */
  issuer: ['promoter', 'independent', 'institution', 'brand'],
  language: ['swedish', 'english', 'mixed']
} as const;

/** Colour words, for `primary_colors` (one or two, by area) and `secondary_colors` (up to three). */
export const COLORS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'brown',
  'beige',
  'black',
  'white',
  'grey'
] as const;

/** Anything else worth knowing, as many as apply. */
export const MISC_TAGS = [
  'single_idea',
  'visual_pun',
  'humour',
  'playful',
  'dramatic',
  'nostalgic',
  'retro',
  'modernist',
  'psychedelic',
  'punk_diy',
  'hand_drawn',
  'halftone',
  'b_and_w_photo',
  'gradient',
  'render_3d',
  'cut_out',
  'texture',
  'neon_glow',
  'full_bleed',
  'white_space',
  'grid',
  'big_date',
  'lineup',
  'face_close_up',
  'eye_contact',
  'child',
  'animal',
  'nature',
  'food',
  'architecture',
  'stockholm_landmark',
  'skull',
  'qr_code'
] as const;

export type Facet = keyof typeof FACETS;
export type FacetValue<F extends Facet> = (typeof FACETS)[F][number];
export type Color = (typeof COLORS)[number];
export type MiscTag = (typeof MISC_TAGS)[number];

/** One poster's tags, as tags/<slug>.json holds them. */
export type PosterTags = { [F in Facet]: FacetValue<F> } & {
  primary_colors: Color[];
  secondary_colors: Color[];
  /** Shared by posters of the same campaign (variants), e.g. "adg7". */
  campaign?: string;
  tags: MiscTag[];
};

export const FACET_KEYS = Object.keys(FACETS) as Facet[];

/** What posters can be grouped by: a facet, their main colours, or the other tags. */
export type Lens = Facet | 'colors' | 'tags';

/**
 * What each colour word looks like, for the swatches beside them. Data, not the site's palette,
 * so it doesn't follow the collection's colours.
 */
export const SWATCHES: Record<Color, string> = {
  red: '#e0312b',
  orange: '#f28a1c',
  yellow: '#f6cf2a',
  green: '#3f9b4f',
  blue: '#2f63c9',
  purple: '#7b4bb8',
  pink: '#f07fb0',
  brown: '#8a5a36',
  beige: '#e3d3b4',
  black: '#1d1b1f',
  white: '#ffffff',
  grey: '#9a979e'
};

/** What's wrong with `value` as a poster's tags: nothing, if it's an empty list. */
export function problems(value: unknown): string[] {
  if (!value || typeof value !== 'object') return ['not an object'];
  const t = value as Record<string, unknown>;
  const out: string[] = [];
  for (const facet of FACET_KEYS) {
    const allowed: readonly string[] = FACETS[facet];
    if (!allowed.includes(t[facet] as string)) out.push(`${facet}: "${t[facet]}" isn't one of ${allowed.join(', ')}`);
  }
  const list = (key: string, allowed: readonly string[], min: number, max: number) => {
    const v = t[key];
    if (!Array.isArray(v)) return out.push(`${key}: not a list`);
    if (v.length < min || v.length > max) out.push(`${key}: needs ${min}–${max}, has ${v.length}`);
    for (const x of v) if (!allowed.includes(x)) out.push(`${key}: "${x}" isn't one of ${allowed.join(', ')}`);
    if (new Set(v).size !== v.length) out.push(`${key}: has a repeat`);
  };
  list('primary_colors', COLORS, 1, 2);
  list('secondary_colors', COLORS, 0, 3);
  list('tags', MISC_TAGS, 0, MISC_TAGS.length);
  const colors = [...((t.primary_colors as string[]) ?? []), ...((t.secondary_colors as string[]) ?? [])];
  if (new Set(colors).size !== colors.length) out.push('a colour is both primary and secondary');
  if (t.campaign !== undefined && (typeof t.campaign !== 'string' || !/^[a-z0-9_]+$/.test(t.campaign)))
    out.push(`campaign: "${t.campaign}" should be lowercase snake_case`);
  const known = new Set<string>([...FACET_KEYS, 'primary_colors', 'secondary_colors', 'campaign', 'tags']);
  for (const key of Object.keys(t)) if (!known.has(key)) out.push(`unknown field "${key}"`);
  return out;
}
