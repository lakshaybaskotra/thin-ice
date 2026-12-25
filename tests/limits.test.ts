import { describe, expect, it } from 'vitest';
import { cannedTrial } from '../lib/court';
import { allowed, refusal } from '../lib/limit';

const req = (headers: Record<string, string>) => new Request('https://thin.example/api/check', { method: 'POST', headers });
describe('API protection', () => {
  it('refuses other websites and huge bodies', () => {
    expect(refusal(req({ host: 'thin.example', origin: 'https://thin.example' }))).toBeNull();
    expect(refusal(req({ host: 'thin.example', origin: 'https://evil.example' }))!.status).toBe(403);
    expect(refusal(req({ host: 'thin.example', origin: 'null' }))!.status).toBe(403);
    expect(refusal(req({ host: 'thin.example', 'content-length': '900000' }))!.status).toBe(413);
  });
  it('counts per visitor', () => {
    expect([1, 2, 3].map(() => allowed('a', 2))).toEqual([true, true, false]);
    expect(allowed('b', 2)).toBe(true);
  });
  it('never dismisses a case the AI did not hear', () =>
    expect(cannedTrial('x', 'clear', [], 'english', false).judge).toContain('nobody has properly judged'));
});
