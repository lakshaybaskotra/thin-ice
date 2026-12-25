import { askAi, type AiOpinion } from './ai';
import { findMatches } from './registry';
import { runRules, type Finding } from './rules';
import type { Link } from './links';
import { communityLevel, decide, scoreRules, type CommunityMatch, type Level } from './verdict';

export const MAX_MESSAGE = 4000;

export interface CheckResult {
  level: Level;
  findings: Finding[];
  links: Link[];
  ai: Pick<AiOpinion, 'summary' | 'pretendsToBe'> | null;
  community: CommunityMatch[];
}

export async function check(message: string): Promise<CheckResult> {
  const { findings, links } = runRules(message);
  const [ai, community] = await Promise.all([askAi(message, links), findMatches(message, links)]);
  const rules = scoreRules(findings, links);
  const level = decide(rules, ai?.level ?? null, communityLevel(community));

  const merged = [...findings];
  for (const f of ai?.findings ?? []) {
    const same = merged.find((m) => m.tactic === f.tactic);
    if (!same) merged.push(f);
  }
  return {
    level, links, community,
    findings: level === 'clear' ? [] : merged.sort((a, b) => a.span[0] - b.span[0]),
    ai: ai && { summary: ai.summary, pretendsToBe: ai.pretendsToBe },
  };
}
