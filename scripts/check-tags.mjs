#!/usr/bin/env node
// Checks every collection's tags in tags/<slug>.json against the vocabulary in
// src/lib/features/tags/vocabulary.ts, and that each tagged file is one of the collection's posters
// in static/posters/<slug>/ (and the other way round, so a poster isn't left untagged).
//
//   pnpm tags:check

import fs from 'node:fs/promises';
import path from 'node:path';
import { problems } from '../src/lib/features/tags/vocabulary.ts';

const root = path.resolve(import.meta.dirname, '..');
const stem = (file) => file.replace(/\.[^.]+$/, '');
let failed = false;
const fail = (message) => {
  failed = true;
  console.error(message);
};

for (const file of (await fs.readdir(path.join(root, 'tags'))).filter((f) => f.endsWith('.json')).sort()) {
  const slug = stem(file);
  const tags = JSON.parse(await fs.readFile(path.join(root, 'tags', file), 'utf8'));
  for (const [key, value] of Object.entries(tags)) for (const p of problems(value)) fail(`${slug} ${key}: ${p}`);

  const images = await fs.readdir(path.join(root, 'static/posters', slug)).catch(() => null);
  if (!images) {
    fail(`${slug}: no static/posters/${slug}/ to check the filenames against`);
    continue;
  }
  const posters = new Set(images.filter((f) => !f.startsWith('.')).map(stem));
  const tagged = new Set(Object.keys(tags).map(stem));
  for (const key of Object.keys(tags)) if (!posters.has(stem(key))) fail(`${slug} ${key}: no such poster`);
  const untagged = [...posters].filter((p) => !tagged.has(p));
  if (untagged.length) console.warn(`${slug}: ${untagged.length} poster(s) without tags: ${untagged.join(', ')} (fine if they've been taken out)`);
  console.log(`${slug}: ${Object.keys(tags).length} posters tagged`);
}

if (failed) process.exit(1);
