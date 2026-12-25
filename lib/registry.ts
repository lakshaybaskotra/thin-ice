import { bcs } from '@mysten/sui/bcs';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { GRPC_URL, NETWORK, PACKAGE_ID, registryReady } from './config';
import { fingerprint, MIN_WORDS, SAME_SCAM, similarity, wordCount } from './fingerprint';
import type { Link } from './links';
import type { CommunityMatch } from './verdict';

// Field order must match the event structs in move/sources/registry.move.
export const PatternReported = bcs.struct('PatternReported', {
  pattern_id: bcs.byteVector(), sketch: bcs.byteVector(), tactics: bcs.u32(), domain: bcs.string(),
  blob_id: bcs.string(), reporter: bcs.Address, timestamp_ms: bcs.u64(),
});
export const PatternVoted = bcs.struct('PatternVoted', {
  pattern_id: bcs.byteVector(), voter: bcs.Address, is_scam: bcs.bool(), reports: bcs.u64(), disputes: bcs.u64(), timestamp_ms: bcs.u64(),
});

export interface Pattern {
  id: string; sketch: Uint8Array; tactics: number; domain: string; blobId: string;
  reporter: string; createdMs: number; reports: number; disputes: number;
}

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Rebuilds the registry from its events, oldest first. */
export function replay(reported: Uint8Array[], voted: Uint8Array[]): Pattern[] {
  const patterns = new Map<string, Pattern>();
  for (const bytes of reported) {
    const e = PatternReported.parse(bytes);
    const id = toHex(Uint8Array.from(e.pattern_id));
    patterns.set(id, {
      id, sketch: Uint8Array.from(e.sketch), tactics: e.tactics, domain: e.domain, blobId: e.blob_id,
      reporter: e.reporter, createdMs: Number(e.timestamp_ms), reports: 1, disputes: 0,
    });
  }
  for (const bytes of voted) {
    const e = PatternVoted.parse(bytes);
    const p = patterns.get(toHex(Uint8Array.from(e.pattern_id)));
    // Tallies only grow, so the largest one seen is the latest.
    if (p) { p.reports = Math.max(p.reports, Number(e.reports)); p.disputes = Math.max(p.disputes, Number(e.disputes)); }
  }
  return [...patterns.values()].sort((a, b) => b.createdMs - a.createdMs);
}

/** Remembers every event it has seen and only asks Sui for newer ones. */
class Feed {
  events: Uint8Array[] = [];
  private cursor: string | undefined;
  constructor(private name: string) {}
  async catchUp(client: SuiGrpcClient) {
    for (let page = 0; page < 100; page++) {
      const result = await client.listEvents({ filter: { eventType: `${PACKAGE_ID}::registry::${this.name}` }, order: 'ascending', limit: 50, after: this.cursor });
      this.events.push(...result.events.map((e) => e.bcs));
      if (result.endCursor) this.cursor = result.endCursor;
      if (!result.hasNextPage || !result.endCursor) return;
    }
  }
}
const reported = new Feed('PatternReported');
const voted = new Feed('PatternVoted');
let cached: { at: number; patterns: Pattern[] } = { at: 0, patterns: [] };
let loading: Promise<Pattern[]> | null = null;

export async function loadPatterns(maxAgeMs = 20_000): Promise<Pattern[]> {
  if (!registryReady) return [];
  if (Date.now() - cached.at < maxAgeMs) return cached.patterns;
  // Visitors who arrive together share one read.
  loading ??= (async () => {
    const client = new SuiGrpcClient({ network: NETWORK, baseUrl: GRPC_URL });
    await Promise.all([reported.catchUp(client), voted.catchUp(client)]);
    cached = { at: Date.now(), patterns: replay(reported.events, voted.events) };
    return cached.patterns;
  })().finally(() => { loading = null; });
  return loading;
}

export function matchPatterns(message: string, links: Link[], patterns: Pattern[]): CommunityMatch[] {
  const { id, sketch } = fingerprint(message);
  const own = toHex(id);
  const longEnough = wordCount(message) >= MIN_WORDS;
  // An official site is never matched by domain, so nobody can smear one with reports.
  const domains = new Set(links.filter((l) => l.kind !== 'official' && l.kind !== 'open').map((l) => l.domain));
  return patterns
    .map((p) => ({
      patternId: p.id, reports: p.reports, disputes: p.disputes,
      similarity: p.id === own ? 1 : longEnough ? similarity(sketch, p.sketch) : 0,
      sameDomain: p.domain !== '' && domains.has(p.domain),
    }))
    .filter((m) => m.similarity >= SAME_SCAM || m.sameDomain)
    .sort((a, b) => b.similarity - a.similarity || b.reports - a.reports)
    .slice(0, 5);
}

export async function findMatches(message: string, links: Link[]): Promise<CommunityMatch[]> {
  try { return matchPatterns(message, links, await loadPatterns()); }
  catch (error) { console.error('Could not read the registry:', error instanceof Error ? error.message : error); return []; }
}
