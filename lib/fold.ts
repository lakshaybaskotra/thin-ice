// Scam text often hides words from filters with look-alike letters and
// invisible characters. `fold` undoes that and remembers where each character
// came from, so a match can still be highlighted in the original message.

const LOOKALIKES: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ј: 'j', ѕ: 's', һ: 'h', ԁ: 'd', ӏ: 'l', к: 'k', м: 'm', т: 't', в: 'b', н: 'h',
  α: 'a', ο: 'o', ν: 'v', ρ: 'p', ι: 'i', κ: 'k', τ: 't', υ: 'u', ε: 'e',
  ı: 'i', ł: 'l', ø: 'o', đ: 'd', ɡ: 'g',
};
const INVISIBLE = /[\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/;
const QUOTES: Record<string, string> = { '\u2019': "'", '\u2018': "'", '\u201C': '"', '\u201D': '"' };

export interface Folded { text: string; map: number[]; }

/** True when a word mixes Latin letters with Cyrillic or Greek ones. */
export function mixesScripts(word: string): boolean {
  return /\p{Script=Latin}/u.test(word) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(word);
}

export function fold(input: string): Folded {
  let text = '';
  const map: number[] = [];
  // Genuine Russian or Greek must stay untouched, so look-alikes are only
  // swapped inside words that mix scripts.
  for (const chunk of input.matchAll(/\s+|\S+/g)) {
    const swap = mixesScripts(chunk[0]);
    let at = chunk.index;
    for (const ch of chunk[0]) {
      if (!INVISIBLE.test(ch)) {
        let out = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        out = QUOTES[out] ?? out;
        if (swap) out = LOOKALIKES[out] ?? out;
        for (const c of out.split('')) { text += c; map.push(at); }
      }
      at += ch.length;
    }
  }
  map.push(input.length);
  return { text, map };
}

/** Convert a [start, end) range in folded text to the original message. */
export function unfold(folded: Folded, start: number, end: number): [number, number] {
  return [folded.map[start], end > start ? folded.map[end - 1] + 1 : folded.map[start]];
}
