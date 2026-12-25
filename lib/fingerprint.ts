import { sha256 } from '@noble/hashes/sha2.js';
import { fold } from './fold';
import { findLinks } from './links';

// A sketch is a MinHash of the message's word pairs: 32 hashes, 2 bytes each.
// Two sketches agree in roughly the share of word pairs the messages have in
// common, so reworded copies of a scam still match. The format is stored
// on-chain, so changing anything here breaks matching with older reports.
const HASHES = 32;
export const SKETCH_BYTES = HASHES * 2;
export const SAME_SCAM = 0.45;
export const MIN_WORDS = 6;

/** The message without the parts scammers swap out: links, names, numbers. */
export function canonical(message: string): string {
  let text = message;
  for (const link of findLinks(message).sort((a, b) => b.span[0] - a.span[0]))
    text = `${text.slice(0, link.span[0])} linkhere ${text.slice(link.span[1])}`;
  return fold(text).text
    .replace(/0x[0-9a-f]{6,}/g, ' addresshere ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' emailhere ')
    .replace(/@\w+/g, ' handlehere ')
    .replace(/\d[\d.,]*/g, ' 0 ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export const wordCount = (message: string) => canonical(message).split(' ').filter(Boolean).length;

function hash(value: string, seed: number): number {
  let h = 0x811c9dc5 ^ Math.imul(seed + 1, 0x9e3779b1);
  for (const byte of new TextEncoder().encode(value)) h = Math.imul(h ^ byte, 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function fingerprint(message: string): { id: Uint8Array; sketch: Uint8Array } {
  const text = canonical(message);
  const words = text.split(' ').filter(Boolean);
  const pairs = new Set(words.length > 1 ? words.slice(1).map((w, i) => `${words[i]} ${w}`) : [text]);
  const sketch = new Uint8Array(SKETCH_BYTES);
  for (let i = 0; i < HASHES; i++) {
    let min = 0xffffffff;
    for (const pair of pairs) min = Math.min(min, hash(pair, i));
    sketch[i * 2] = (min >>> 8) & 0xff;
    sketch[i * 2 + 1] = min & 0xff;
  }
  return { id: sha256(new TextEncoder().encode(text)), sketch };
}

export function similarity(a: Uint8Array, b: Uint8Array): number {
  if (a.length !== SKETCH_BYTES || b.length !== SKETCH_BYTES) return 0;
  let same = 0;
  for (let i = 0; i < SKETCH_BYTES; i += 2) if (a[i] === b[i] && a[i + 1] === b[i + 1]) same++;
  return same / HASHES;
}
