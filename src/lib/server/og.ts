import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ConvexHttpClient } from 'convex/browser';
import { PNG } from 'pngjs';
import { PUBLIC_CONVEX_URL } from '$env/static/public';
import { api } from '$convex/api';
import { DEFAULT_PALETTE, paletteFor, type Palette } from '$lib/features/collections/palettes';
import { collectionTitles } from './previews';

// The site's link-preview image: "Poster Vote!" and a collection's name in Remi Pop on the polka
// dots, in the collection's colours. The build draws one for each collection that's archived or in
// Convex (not drafts, whose names stay out of the built site), and one with no name in the first
// collection's colours, from the same drawings as the site (routes/og/[image]). So a new
// collection's name and colours reach link previews with no image to make by hand. Each is named
// after a fingerprint of its bytes, so a changed image gets a new address and apps that cache
// previews by address fetch it again. `hooks.server.ts` points each page's preview tags at the image
// for its collection, or else the live one, as CollectionTheme.svelte picks its colours.

export const WIDTH = 2400;
export const HEIGHT = 1260;
/** Image pixels per art pixel, for the dots and the letters alike: as PolkaDots.svelte works it out for a field this size. */
const PX = Math.max(2, Math.round(Math.min(WIDTH, HEIGHT) / 300));
const NAME = 'Poster Vote!';
/** Image pixels per art pixel of the site's name, 1.5 times the collection's and the dots'. */
const NAME_PX = PX * 1.5;
/** Image pixels between the bottom of the site's name and the top of the collection's. */
const LEADING = 14 * PX;
/** Art pixels after each letter, and the advance of a space, as in scripts/build-font.mjs. */
const GAP = 1;
const SPACE = 7;

const ASSETS = path.resolve('src/lib/assets');
const readPng = (file: string) => PNG.sync.read(fs.readFileSync(file));

type Bitmap = { width: number; height: number; on: (x: number, y: number) => boolean };
/** A letter drawing, and how many of its rows hang below the line. */
type Glyph = Bitmap & { descent: number };

/** Every opaque pixel of a dot drawing. */
const dot = (png: PNG): Bitmap => ({ width: png.width, height: png.height, on: (x, y) => png.data[(y * png.width + x) * 4 + 3] >= 128 });

let glyphs: Map<string, Glyph> | undefined;

/**
 * The letter drawings by the character they draw, capitals only, as the site's font has them (see
 * scripts/build-font.mjs): a dark, opaque pixel is ink, and a red one marks the baseline.
 */
function letterDrawings() {
  if (glyphs) return glyphs;
  const dir = path.join(ASSETS, 'chars');
  const named: Record<string, string> = JSON.parse(fs.readFileSync(path.join(dir, 'names.json'), 'utf8'));
  glyphs = new Map();
  for (const file of fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.png'))) {
    const name = path.basename(file, '.png').normalize('NFC');
    if (name.startsWith('lower_')) continue;
    const char = name.startsWith('upper_') ? name.slice(6).toUpperCase() : (named[name] ?? name);
    const png = readPng(path.join(dir, file));
    const d = png.data;
    const marker = (i: number) => d[i + 3] >= 128 && d[i] >= 128 && d[i + 1] < 100 && d[i + 2] < 100;
    let descent = 0;
    for (let i = 0; i < d.length; i += 4) if (marker(i)) descent = png.height - 1 - Math.floor(i / 4 / png.width);
    glyphs.set(char, {
      width: png.width,
      height: png.height,
      descent,
      on: (x, y) => {
        const i = (y * png.width + x) * 4;
        return d[i + 3] >= 128 && d[i] + d[i + 1] + d[i + 2] < 384 && !marker(i);
      }
    });
  }
  return glyphs;
}

/** A line of text as letter drawings, or undefined if a character of it isn't drawn. */
function lettersOf(text: string) {
  const drawings = letterDrawings();
  const letters = [...text.toUpperCase()].map((c) => (c === ' ' ? null : drawings.get(c)));
  return letters.includes(undefined) ? undefined : (letters as (Glyph | null)[]);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A seeded random number generator (mulberry32), so the same palette always draws the same image. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The image in a palette's colours, with a collection's name under the site's if given, as PNG bytes. */
export function renderOgImage(palette: Palette, title?: string): Buffer {
  const png = new PNG({ width: WIDTH, height: HEIGHT, colorType: 2 });
  const out = png.data;
  const paper = rgb(palette.paper);
  for (let i = 0; i < out.length; i += 4) {
    [out[i], out[i + 1], out[i + 2]] = paper;
    out[i + 3] = 255;
  }
  /** Mixes a colour into the square of image pixels `size` across from (left, top). */
  const square = (left: number, top: number, size: number, color: number[], alpha: number) => {
    for (let py = top; py < top + size; py++) {
      for (let px = left; px < left + size; px++) {
        if (px < 0 || py < 0 || px >= WIDTH || py >= HEIGHT) continue;
        const i = (py * WIDTH + px) * 4;
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(out[i + c] + (color[c] - out[i + c]) * alpha);
      }
    }
  };
  /** Mixes a colour into art pixel (x, y) of the dots. */
  const fill = (x: number, y: number, color: number[], alpha: number) => square(x * PX, y * PX, PX, color, alpha);

  // The polka dots, laid out as PolkaDots.svelte lays them out, caught at a random moment of their fades.
  const rand = random(1);
  const between = (min: number, max: number) => min + rand() * (max - min);
  const dots = fs
    .readdirSync(path.join(ASSETS, 'dots'))
    .filter((f) => f.endsWith('.png'))
    .sort()
    .map((f) => dot(readPng(path.join(ASSETS, 'dots', f))));
  const colors = palette.dots.map(rgb);
  const cw = Math.ceil(WIDTH / PX);
  const ch = Math.ceil(HEIGHT / PX);
  const spacing = Math.max(16, Math.min(30, Math.min(cw, ch) / 11));
  for (let row = -1, y = 0; y < ch + spacing; row++, y = row * spacing * 0.866) {
    for (let x = row % 2 ? -spacing / 2 : 0; x < cw + spacing; x += spacing) {
      const big = rand() < 0.07;
      const jx = between(-0.12, 0.12);
      const jy = between(-0.12, 0.12);
      const scale = big ? between(0.95, 1.15) : between(0.3, 0.72);
      const sprite = dots[Math.floor(rand() * dots.length)];
      const color = colors[Math.floor(rand() * colors.length)];
      const flip = Math.floor(rand() * 4);
      const peak = between(0.4, 0.72);
      const on = between(0.55, 0.85);
      const f = rand();
      const life = f < on ? Math.sin((Math.PI * f) / on) ** 1.4 : 0;
      const alpha = peak * life;
      if (alpha < 0.02) continue;

      const w = Math.max(2, Math.round(scale * spacing * (0.85 + 0.15 * life)));
      const h = Math.round((w * sprite.height) / sprite.width);
      const left = Math.round(x + jx * spacing - w / 2);
      const top = Math.round(y + jy * spacing - h / 2);
      for (let v = 0; v < h; v++) {
        for (let u = 0; u < w; u++) {
          let sx = Math.floor(((u + 0.5) * sprite.width) / w);
          let sy = Math.floor(((v + 0.5) * sprite.height) / h);
          if (flip & 1) sx = sprite.width - 1 - sx;
          if (flip & 2) sy = sprite.height - 1 - sy;
          if (sprite.on(sx, sy)) fill(left + u, top + v, color, alpha);
        }
      }
    }
  }

  // The site's name, and the collection's under it in the accent colour, smaller, centred as a
  // block. Each line's letters stand on one baseline, and its height is its tallest letter above the line.
  const lines = [{ letters: lettersOf(NAME)!, color: rgb(palette.ink), size: NAME_PX }];
  const named = title && lettersOf(title);
  if (title && !named) console.warn(`The link preview for "${title}" leaves its name out: a character of it isn't drawn.`);
  if (named) lines.push({ letters: named, color: rgb(palette.accent), size: PX });
  const advance = (g: Glyph | null) => (g ? g.width : SPACE) + GAP;
  const sized = lines.map((line) => ({
    ...line,
    width: line.letters.reduce((sum, g) => sum + advance(g), 0) - GAP,
    height: Math.max(...line.letters.map((g) => (g ? g.height - g.descent : 0)))
  }));
  const block = sized.reduce((sum, line) => sum + line.height * line.size, 0) + LEADING * (sized.length - 1);
  let top = Math.round((HEIGHT - block) / 2);
  for (const { letters, color, size, width, height } of sized) {
    const baseline = top + height * size;
    let left = Math.round((WIDTH - width * size) / 2);
    for (const g of letters) {
      if (g) {
        const y0 = baseline + (g.descent - g.height) * size;
        for (let y = 0; y < g.height; y++) {
          for (let x = 0; x < g.width; x++) if (g.on(x, y)) square(left + x * size, y0 + y * size, size, color, 1);
        }
      }
      left += advance(g) * size;
    }
    top = baseline + LEADING;
  }

  return PNG.sync.write(png, { colorType: 2 });
}

type OgImage = { file: string; collection?: string; title?: string; png: Buffer };

let images: Promise<OgImage[]> | undefined;

const named = (png: Buffer, collection?: string, title?: string): OgImage => ({
  file: `${crypto.createHash('sha256').update(png).digest('hex').slice(0, 10)}.png`,
  collection,
  title,
  png
});

/** The image for every collection, and one with no name, each named after a fingerprint of its bytes. Drawn once per build. */
export const ogImages = () =>
  (images ??= collectionTitles().then((titles) => [
    named(renderOgImage(DEFAULT_PALETTE)),
    ...[...titles].map(([slug, title]) => named(renderOgImage(paletteFor(slug), title), slug, title))
  ]));

let live: Promise<string | null> | undefined;

/** The live collection's slug, asked of Convex once per build. */
const liveSlug = () =>
  (live ??= PUBLIC_CONVEX_URL
    ? new ConvexHttpClient(PUBLIC_CONVEX_URL).query(api.collections.live, {}).catch((e) => {
        console.warn(`Link previews leave out the live collection: couldn't ask Convex for it: ${e instanceof Error ? e.message : e}`);
        return null;
      })
    : Promise.resolve(null));

/** The image for a page about this collection, or else the live one, or else the one with no name: its path and alt text. */
export async function ogImageFor(collection: string | undefined) {
  const slug = collection ?? (await liveSlug());
  const all = await ogImages();
  const image = all.find((image) => image.collection === slug) ?? all[0];
  const alt = `Poster Vote!${image.title ? ` ${image.title}` : ''} in pixel lettering on a polka-dot background`;
  return { path: `/og/${image.file}`, alt };
}
