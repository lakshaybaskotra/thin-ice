import { BRANDS, OFFICIAL, OPEN_HOSTS, REAL_WORDS, SHORTENERS } from './domains';
import { fold, mixesScripts, unfold, type Folded } from './fold';

export type LinkKind = 'official' | 'open' | 'fake' | 'borrowed' | 'hidden' | 'unknown';
export interface Link { raw: string; host: string; domain: string; kind: LinkKind; why: string; span: [number, number]; }

const TWO_PART = /\.(?:co|com|org|net|gov|ac)\.[a-z]{2}$/;
const ACTIONS = /(claim|migrat|verif|support|wallet|airdrop|login|connect|secur|help|reward|bonus|valid|restor|recover|sync|gift|event|app|dapp|swap|mint|official)/;
const URL_PATTERN = /(?:https?:\/\/)?(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+(?:xn--[a-z0-9-]+|\p{L}{2,24})(?::\d{2,5})?(?:[/?#][^\s<>"')\]]*)?|https?:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?(?:\/[^\s<>"')\]]*)?/giu;
// Without http:// in front, only treat a dotted word as a link if it ends like one.
const COMMON_TLD = /\.(?:com|net|org|io|app|xyz|dev|finance|fi|fun|site|online|top|live|link|info|pro|cc|me|gg|co|ru|cn|in|ai|to|ly|click|shop|store|zone|tech|network|world|vip|icu|space|website|wallet|help|support|cam|lol|gd|gy|at|gle|so|us|uk|eu|de)$/;

export function registrable(host: string): string {
  const parts = host.split('.');
  return parts.slice(TWO_PART.test(host) ? -3 : -2).join('.');
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  let before: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row; row = next;
  }
  return row[b.length];
}

const digitsAsLetters = (s: string) => s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/4/g, 'a').replace(/rn/g, 'm').replace(/vv/g, 'w');

export function classify(rawHost: string, host: string): { kind: LinkKind; why: string } {
  const domain = registrable(host);
  if (OFFICIAL[domain] && !mixesScripts(rawHost)) return { kind: 'official', why: `This is ${OFFICIAL[domain]}'s own site.` };
  if (mixesScripts(rawHost) || host.split('.').some((p) => p.startsWith('xn--')))
    return { kind: 'fake', why: 'The address uses look-alike letters from another alphabet to pass as a different site.' };
  if (OPEN_HOSTS.has(host) || OPEN_HOSTS.has(domain))
    return { kind: 'open', why: 'Anyone can create a page here, so the address does not show who is behind it.' };
  if (SHORTENERS.has(host) || SHORTENERS.has(domain)) return { kind: 'hidden', why: 'A shortened link hides where it really goes.' };
  if (/^\d+(\.\d+){3}$/.test(host)) return { kind: 'hidden', why: 'The link is a bare number instead of a named site.' };

  const label = domain.split('.')[0];
  for (const [brand, name] of Object.entries(BRANDS)) {
    const tokens = host.split(/[.-]/);
    const spelled = brand.length >= 5 && label !== brand && !REAL_WORDS.has(label)
      && (editDistance(label, brand) === 1 || digitsAsLetters(label) === brand);
    if (spelled) return { kind: 'fake', why: `“${label}” is a misspelling of ${name}.` };
    const glued = tokens.some((t) => t !== brand && t.includes(brand) && brand.length >= 5 && ACTIONS.test(t.replace(brand, '')));
    if (tokens.includes(brand) || glued) {
      const rest = host.replace(brand, '');
      if (glued || ACTIONS.test(rest) || Object.keys(OFFICIAL).some((o) => host.startsWith(`${o}.`) || host.includes(`.${o}.`)))
        return { kind: 'fake', why: `It uses ${name}'s name but is not ${name}'s site.` };
      if (label.includes(brand)) return { kind: 'borrowed', why: `It has ${name} in the name, but it is not on the list of official sites.` };
    }
  }
  return { kind: 'unknown', why: 'Not on the list of official sites.' };
}

// The part of a web address that can hide where it goes: https://slush.app@scam.top opens scam.top.
const FULL_ADDRESS = /https?:\/\/([^\s<>"'/?#\\]+)(?:[/?#\\][^\s<>"')\]]*)?/g;

/** Links that show one site but open another. The host comes from the same parser browsers use. */
function findDisguised(folded: Folded, message: string): Link[] {
  const links: Link[] = [];
  for (const match of folded.text.matchAll(FULL_ADDRESS)) {
    const named = match[1].includes('@');
    if (!named && !/%[0-9a-f]{2}|\u3002[a-z0-9-]/.test(match[1])) continue;
    const value = match[0].replace(/[.,;:!?)\]]+$/, '');
    let host: string;
    try { host = new URL(value).hostname; } catch { continue; }
    // A full stop in Chinese or Japanese text can simply end the sentence.
    if (!named && !COMMON_TLD.test(host)) continue;
    const span = unfold(folded, match.index, match.index + value.length);
    links.push({ raw: message.slice(...span), host, domain: registrable(host), span, kind: 'fake', why: `The address is written to hide where it goes. It really opens ${host}.` });
  }
  return links;
}

/** Finds links, including ones written as hxxps:// or example[.]com. Never opens them. */
export function findLinks(message: string): Link[] {
  const opened = message
    .replace(/h(xx|tt)p(s?):\/\//gi, (_m, _x, s) => `http${s}://`)
    .replace(/\[\.\]|\(\.\)|\{\.\}/g, '\u2060.\u2060'); // same length, so positions still line up
  const folded = fold(opened);
  const links = findDisguised(folded, message);
  const disguised = [...links];
  const seen = new Set(links.map((l) => l.host));
  for (const match of folded.text.matchAll(URL_PATTERN)) {
    const at = folded.map[match.index];
    if (disguised.some((l) => l.span[0] <= at && at < l.span[1])) continue;
    const value = match[0].replace(/[.,;:!?]+$/, '');
    if (folded.text[match.index - 1] === '@') continue; // an email address
    const hasScheme = /^https?:\/\//.test(value);
    const host = value.replace(/^https?:\/\//, '').split(/[/?#:]/)[0];
    if (!hasScheme && !COMMON_TLD.test(host)) continue;
    const span = unfold(folded, match.index, match.index + value.length);
    const raw = message.slice(...span);
    if (seen.has(host)) continue;
    seen.add(host);
    const rawHost = raw.replace(/^\w+:\/\//, '').split(/[/?#:]/)[0].toLowerCase();
    links.push({ raw, host, domain: registrable(host), span, ...classify(rawHost, host) });
  }
  return links.sort((a, b) => a.span[0] - b.span[0]);
}
