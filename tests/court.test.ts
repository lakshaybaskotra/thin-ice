import { describe, expect, it } from 'vitest';
import { cannedTrial } from '../lib/court';
import { dayNumber, PER_DAY, ROUNDS, roundsFor } from '../lib/rounds';
import { runRules } from '../lib/rules';
import { TACTICS } from '../lib/tactics';
import { scoreRules } from '../lib/verdict';

describe('court', () => {
  it('has a script for every tactic, in both languages', () => {
    for (const lang of ['english', 'hinglish'] as const) {
      const judges = TACTICS.map((t) => cannedTrial('x', 'danger', [t.id], lang).judge);
      expect(new Set(judges).size).toBe(TACTICS.length);
    }
  });
});

describe('jury duty', () => {
  it('uses every case once before repeating', () => {
    const days = ROUNDS.length / PER_DAY;
    expect(Number.isInteger(days)).toBe(true);
    for (const first of [1, 1 + days, 1 + days * 7]) {
      const seen = Array.from({ length: days }, (_, i) => roundsFor(first + i)).flat();
      expect(new Set(seen).size).toBe(ROUNDS.length);
    }
  });
  it('mixes scams and honest messages every day', () => {
    for (let d = 1; d <= 40; d++) { const n = roundsFor(d).filter((r) => r.scam).length; expect(n, `day ${d}`).toBeGreaterThan(0); expect(n, `day ${d}`).toBeLessThan(PER_DAY); }
  });
  it('starts on December 25 and moves on at local midnight', () => {
    expect(dayNumber(new Date(2026, 11, 25, 23, 59))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 26, 0, 1))).toBe(2);
  });
  it('never calls an honest message guilty in the checker itself', () => {
    for (const r of ROUNDS.filter((x) => !x.scam)) { const { findings, links } = runRules(r.text); expect(scoreRules(findings, links).level, r.text).not.toBe('danger'); }
  });
});
