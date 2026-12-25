import type { Finding } from './rules';
import type { Link } from './links';
import { HARD, tactic, type TacticId } from './tactics';

export type Level = 'clear' | 'caution' | 'danger';
const RANK: Record<Level, number> = { clear: 0, caution: 1, danger: 2 };
export const worst = (...levels: Level[]) => levels.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'clear' as Level);

export interface CommunityMatch { patternId: string; similarity: number; sameDomain: boolean; reports: number; disputes: number; }

/** Three separate reporters more than disputers, so one person cannot condemn a message. */
export const COMMUNITY_THRESHOLD = 3;

export function scoreRules(findings: Finding[], links: Link[]): { score: number; level: Level; hard: boolean } {
  const kinds = new Set(findings.filter((f) => f.by === 'rules').map((f) => f.tactic));
  const hard = [...kinds].some((id) => HARD.has(id));
  let score = [...kinds].reduce((sum, id: TacticId) => sum + tactic(id).weight, 0);
  const onlyOfficial = links.length > 0 && links.every((l) => l.kind === 'official');
  if (onlyOfficial && !hard) score = Math.max(0, score - 2);
  // One soft hint is normal conversation. It takes two to be worth a warning.
  return { score, hard, level: hard || score >= 5 ? 'danger' : score >= 3 ? 'caution' : 'clear' };
}

export function communityLevel(matches: CommunityMatch[]): Level {
  return matches.some((m) => m.reports - m.disputes >= COMMUNITY_THRESHOLD) ? 'caution' : 'clear';
}

/**
 * The AI reads meaning, so it decides everything the rules can only hint at.
 * It cannot overrule a hard fact, and if the soft hints pile up to "danger" it
 * can lower that one step at most. Without the AI, the rules decide alone.
 */
export function decide(rules: { level: Level; hard: boolean }, ai: Level | null, community: Level): Level {
  if (rules.hard) return 'danger';
  if (ai === null) return worst(rules.level, community);
  return worst(ai, community, rules.level === 'danger' ? 'caution' : 'clear');
}
