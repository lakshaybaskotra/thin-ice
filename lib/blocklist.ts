// Real scam data. Mysten Labs, the team behind Sui and the Slush wallet, keeps a
// public list of scam sites, tokens, NFTs and packages that Sui wallets use to
// warn people. Thin Ice reads it at run time, so it is as fresh as the list.
// Server only: the lists are several megabytes.
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { findLinks, registrable, type Link } from './links';
import type { Finding } from './rules';
import { findSuiIds, type SuiId } from './suiids';

const SOURCE = 'https://raw.githubusercontent.com/MystenLabs/wallet_blocklist/refs/heads/main/blocklists';
type ListName = 'domain' | 'coin' | 'package' | 'object';
interface List { blocked: Set<string>; allowed: Set<string>; at: number; }

const FRESH_MS = 6 * 3600_000;
const cache = new Map<ListName, List>();
const loading = new Map<ListName, Promise<List | null>>();

async function download(name: ListName): Promise<List | null> {
  try {
    const response = await fetch(`${SOURCE}/${name}-list.json`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data?.blocklist)) return null;
    const clean = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()) : []);
    const lower = name === 'domain' || name === 'package';
    const set = (v: unknown) => new Set(clean(v).map((x) => (lower ? x.toLowerCase() : x)));
    return { blocked: set(data.blocklist), allowed: set(data.allowlist), at: Date.now() };
  } catch {
    return null;
  }
}

/** The list, from memory when fresh. If a download fails, an older copy is still used. */
export async function getList(name: ListName): Promise<List | null> {
  const held = cache.get(name);
  if (held && Date.now() - held.at < FRESH_MS) return held;
  if (!loading.has(name)) loading.set(name, download(name).then((list) => {
    loading.delete(name);
    if (list) cache.set(name, list);
    return list ?? held ?? null;
  }));
  return loading.get(name)!;
}

/** For tests. */
export const forgetLists = () => { cache.clear(); loading.clear(); };

/** The listed entry that covers this host: the host itself or a site it belongs to. */
export function listedHost(list: List, host: string): string | null {
  const parts = host.toLowerCase().replace(/\.$/, '').split('.');
  for (let i = 0; i <= parts.length - 2; i++) {
    const candidate = parts.slice(i).join('.');
    if (list.allowed.has(candidate)) return null;
    if (list.blocked.has(candidate)) return candidate;
  }
  return null;
}

export interface TokenInfo { name: string; symbol: string; description: string; }
export type TokenReader = (type: string) => Promise<TokenInfo | null>;

let mainnet: SuiGrpcClient | null = null;
/** Scam tokens live in real wallets, so their details are read from mainnet whatever network the court uses. */
const readToken: TokenReader = async (type) => {
  try {
    mainnet ??= new SuiGrpcClient({ network: 'mainnet', baseUrl: 'https://fullnode.mainnet.sui.io:443' });
    const { coinMetadata: m } = await Promise.race([
      mainnet.getCoinMetadata({ coinType: type }),
      new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 4000)),
    ]);
    return m ? { name: m.name ?? '', symbol: m.symbol ?? '', description: m.description ?? '' } : null;
  } catch {
    return null;
  }
};

const ADVERTISES = /\b(?:www|https?)\b|\.(?:com|io|xyz|app|top|site|fun|net|org|vip|live|online|pro|cc|link|click|claims?)\b|\bvisit\b|\bclaim\b/i;
const BAIT = /\b(?:claim|airdrop|reward|bonus|eligible|redeem|voucher|won|winner|free|gift|visit|allocation)\w*/i;

/**
 * What the token says about itself. A web address in a token's name or symbol is
 * the classic Sui airdrop scam. A description may name the project's real site,
 * so there it takes a bad site, or an unknown one plus bait words.
 */
export async function judgeToken(info: TokenInfo, domains: List | null): Promise<string | null> {
  const label = `${info.name} ${info.symbol}`;
  if (ADVERTISES.test(label) || findLinks(label).length) return 'Its name or symbol carries a web address or a “claim” call. Real tokens never do that.';
  for (const link of findLinks(info.description)) {
    if (link.kind === 'official' || link.kind === 'open') continue;
    if (link.kind === 'fake') return 'Its description sends you to a copycat site.';
    if (domains && listedHost(domains, link.host)) return 'Its description sends you to a known scam site.';
    if (BAIT.test(`${label} ${info.description}`)) return 'Its description sends you to an unknown site to claim something.';
  }
  return null;
}

export interface Lookups {
  /** How many entries the lists held, or null if the list could not be read. */
  sites: number | null;
  tokens: number | null;
  linksChecked: number;
  idsChecked: number;
}

const LOOSE_HOST = /(?<![@\w.\/-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?![\w-])/gi;

/** Dotted words that the link finder passed over. Only kept if the scam list knows them. */
function looseHosts(message: string, links: Link[]): Link[] {
  const taken = new Set(links.map((l) => l.host));
  const found: Link[] = [];
  for (const m of message.matchAll(LOOSE_HOST)) {
    const host = m[0].toLowerCase();
    if (taken.has(host) || links.some((l) => l.span[0] <= m.index && m.index < l.span[1])) continue;
    taken.add(host);
    found.push({ raw: m[0], host, domain: registrable(host), kind: 'unknown', why: '', span: [m.index, m.index + m[0].length] });
  }
  return found;
}

const LISTED_SITE = 'It is on Sui’s list of known scam sites, kept by Mysten Labs. Sui wallets block it too.';

/**
 * Checks each link against the scam site list. Links found on it are marked as
 * fake, so that the AI is told before it judges the message.
 */
export async function checkLinks(message: string, links: Link[]): Promise<{ findings: Finding[]; sites: number | null }> {
  const loose = looseHosts(message, links);
  const looked = links.filter((l) => l.kind !== 'official');
  if (!looked.length && !loose.length) return { findings: [], sites: null };
  const list = await getList('domain');
  if (!list) return { findings: [], sites: null };
  // Scam sites love odd endings like .bar or .baby, which the link finder skips
  // without http:// in front. Here a match is a known scam, so nothing is guessed.
  for (const extra of loose) if (listedHost(list, extra.host)) { links.push(extra); looked.push(extra); }
  const findings: Finding[] = [];
  for (const link of looked) {
    if (!listedHost(list, link.host)) continue;
    link.kind = 'fake';
    link.why = LISTED_SITE;
    findings.push({ tactic: 'blocklisted', span: link.span, quote: message.slice(...link.span), why: LISTED_SITE, by: 'rules' });
  }
  return { findings, sites: list.blocked.size };
}

/** Checks coin types, NFT types and package ids against the token lists, then asks the chain what unknown coins call themselves. */
export async function checkIds(message: string, read: TokenReader = readToken, ids: SuiId[] = findSuiIds(message)): Promise<{ findings: Finding[]; tokens: number | null; checked: number }> {
  const picked = ids.slice(0, 5);
  if (!picked.length) return { findings: [], tokens: null, checked: 0 };
  const [coins, objects, packages, domains] = await Promise.all([getList('coin'), getList('object'), getList('package'), getList('domain')]);
  const findings: Finding[] = [];
  const add = (id: SuiId, why: string, tactic: 'blocklisted' | 'scam_token' = 'blocklisted') =>
    findings.push({ tactic, span: id.span, quote: id.raw, why, by: 'rules' });

  const unknown: SuiId[] = [];
  for (const id of picked) {
    const pkgAllowed = packages?.allowed.has(id.address);
    if (id.type) {
      if (coins?.allowed.has(id.type) || objects?.allowed.has(id.type) || pkgAllowed) continue;
      if (coins?.blocked.has(id.type)) add(id, 'This token is on Sui’s list of known scam tokens, kept by Mysten Labs. Do not open any site it points to.');
      else if (objects?.blocked.has(id.type)) add(id, 'This NFT is on Sui’s list of known scam NFTs, kept by Mysten Labs. They are sent to wallets as bait. Do not visit the site it shows.');
      else if (packages?.blocked.has(id.address)) add(id, 'The code behind this token is on Sui’s list of known scam packages, kept by Mysten Labs.');
      else unknown.push(id);
    } else if (!pkgAllowed && packages?.blocked.has(id.address)) {
      add(id, 'This is on Sui’s list of known scam packages, kept by Mysten Labs. Do not sign anything that calls it.');
    }
  }
  for (const id of unknown.slice(0, 3)) {
    const info = await read(id.type!);
    const why = info && (await judgeToken(info, domains));
    if (why) add(id, why, 'scam_token');
  }
  const sizes = [coins, objects].filter(Boolean).map((l) => l!.blocked.size);
  return { findings, tokens: sizes.length ? sizes.reduce((a, b) => a + b, 0) : null, checked: picked.length };
}
