import { askAi, type AiOpinion } from './ai';
import { findMatches } from './registry';
import { runRules, type Finding } from './rules';
import type { Link } from './links';
import { cannedTrial, type Lang, type Trial } from './court';
import { communityLevel, decide, scoreRules, type CommunityMatch, type Level } from './verdict';

export const MAX_MESSAGE = 4000;

export interface CheckResult {
  level: Level;
  findings: Finding[];
  links: Link[];
  ai: Pick<AiOpinion, 'summary' | 'pretendsToBe'> | null;
  community: CommunityMatch[];
  trial: Trial;
}

export async function check(message: string, lang: Lang = 'english'): Promise<CheckResult> {
  const { findings, links } = runRules(message);
  const [ai, community] = await Promise.all([askAi(message, links, lang), findMatches(message, links)]);
  const rules = scoreRules(findings, links);
  const level = decide(rules, ai?.level ?? null, communityLevel(community));

  const merged = [...findings];
  for (const f of ai?.findings ?? []) {
    const same = merged.find((m) => m.tactic === f.tactic);
    if (!same) merged.push(f);
  }
  const shown = level === 'clear' ? [] : merged.sort((a, b) => a.span[0] - b.span[0]);

  // If the final verdict is not the AI's own, its joke may praise a scam as harmless.
  const agrees = ai && (ai.level === 'clear') === (level === 'clear');
  return {
    level, links, community, findings: shown,
    trial: (agrees && ai.trial) || cannedTrial(message, level, [...new Set(shown.map((f) => f.tactic))], lang, Boolean(ai)),
    ai: ai && agrees ? { summary: ai.summary, pretendsToBe: ai.pretendsToBe } : null,
  };
}
