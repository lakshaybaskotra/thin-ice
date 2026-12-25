import { wordlist } from '@scure/bip39/wordlists/english.js';

const WORDS = new Set(wordlist);

/**
 * Catches someone pasting their own recovery phrase or private key. Runs in the
 * browser before anything is sent, and again on the server.
 */
export function containsSecret(text: string): boolean {
  if (/suiprivkey1[a-z0-9]{20,}/i.test(text)) return true;
  let run = 0;
  for (const word of text.toLowerCase().split(/[^a-z]+/).filter(Boolean)) {
    run = WORDS.has(word) ? run + 1 : 0;
    if (run >= 12) return true;
  }
  return false;
}
