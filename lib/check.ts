import { askAi, type AiOpinion } from './ai';
import { checkIds, checkLinks, type Lookups } from './blocklist';
import { findMatches } from './registry';
import { runRules, type Finding } from './rules';
import type { TacticId } from './tactics';
import type { Link } from './links';
import { cannedTrial, type Trial } from './court';
import { communityLevel, decide, scoreRules, type CommunityMatch, type Level } from './verdict';

export const MAX_MESSAGE = 4000;

export interface CheckResult {
  level: Level;
  findings: Finding[];
  links: Link[];
  ai: Pick<AiOpinion, 'summary' | 'pretendsToBe'> | null;
  /** The AI answered, but a hard fact or an earlier case decided against it. */
  overruled: boolean;
  community: CommunityMatch[];
  trial: Trial;
  lookups: Lookups;
}

/** A listed token gets the token's script, not the one for a listed website. */
const scriptTactics = (shown: Finding[]): TacticId[] => [...new Set(shown.flatMap((f) =>
  f.tactic === 'blocklisted' && f.quote.startsWith('0x') ? ['scam_token' as const, f.tactic] : [f.tactic]))];

export async function check(message: string): Promise<CheckResult> {
  const { findings: ruled, links } = runRules(message);
  // The scam lists go first, so the AI is told which links and tokens are known scams.
  const [listedLinks, ids] = await Promise.all([checkLinks(message, links), checkIds(message)]);
  const [ai, community] = await Promise.all([askAi(message, links, ids.findings), findMatches(message, links)]);
  const findings = [...ruled, ...listedLinks.findings, ...ids.findings];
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
    lookups: { sites: listedLinks.sites, tokens: ids.tokens, linksChecked: links.filter((l) => l.kind !== 'official').length, idsChecked: ids.checked },
    trial: (agrees && ai.trial) || cannedTrial(message, level, scriptTactics(shown), Boolean(ai)),
    overruled: Boolean(ai && !agrees),
    ai: ai && agrees ? { summary: ai.summary, pretendsToBe: ai.pretendsToBe } : null,
  };
}
