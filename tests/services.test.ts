import { createServer, type Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { bcs } from '@mysten/sui/bcs';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { askAi, firstAnswer, models, readOpinion } from '../lib/ai';
import { check } from '../lib/check';
import { fingerprint } from '../lib/fingerprint';
import { findLinks } from '../lib/links';
import { matchPatterns, PatternReported, PatternVoted, replay, toHex } from '../lib/registry';
import { publishTx, reportTx } from '../lib/transactions';
import { SCAMS } from './messages';

// A stand-in for the AI service. It checks our side of the conversation, not the model's judgement.
let server: Server; let reply = ''; let status = 200; let seen: any; let calls: string[] = []; let usedUp = '';
beforeAll(async () => {
  server = createServer((req, res) => {
    let body = ''; req.on('data', (d) => (body += d));
    req.on('end', () => { seen = { auth: req.headers.authorization, ...JSON.parse(body) }; calls.push(seen.model); res.statusCode = seen.model === usedUp ? 429 : status; res.end(JSON.stringify({ choices: [{ message: { content: reply } }] })); });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  vi.stubEnv('AI_BASE_URL', `http://127.0.0.1:${(server.address() as any).port}`); vi.stubEnv('AI_API_KEY', 'test-key');
});
afterAll(() => { server.close(); vi.unstubAllEnvs(); });
const say = (o: object) => { reply = JSON.stringify(o); status = 200; };

describe('AI', () => {
  it('sends the message as data, with link findings', async () => {
    say({ level: 'clear', summary: 'ok', tactics: [] });
    await askAi('see slush-migrate.app', findLinks('see slush-migrate.app'));
    expect(seen.auth).toBe('Bearer test-key');
    const sent = JSON.parse(seen.messages[1].content);
    expect(sent.message).toBe('see slush-migrate.app');
    expect(sent.links[0].finding).toContain('Slush');
  });
  it('asks the second model when the first is used up, and remembers the answer', async () => {
    say({ level: 'caution', summary: 'from the second', tactics: [] }); calls = []; usedUp = 'openai/gpt-oss-120b';
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await askAi('a brand new message', []))!.summary).toBe('from the second');
    expect((await askAi('a brand new message', []))!.summary).toBe('from the second');
    quiet.mockRestore(); usedUp = '';
    expect(calls).toEqual(['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
  });
  it('does not wait for a slow model', async () => {
    const after = (ms: number, v: string | null) => (stop: AbortSignal) => new Promise<string | null>((r) => { const t = setTimeout(() => r(v), ms); stop.addEventListener('abort', () => { clearTimeout(t); r(null); }); });
    expect(await firstAnswer([after(5000, 'slow'), after(5, 'fast')], 20)).toBe('fast');
    expect(await firstAnswer([after(1, null), after(1, null)], 1000)).toBeNull();
    expect(await firstAnswer([after(40, 'first'), after(500, 'second')], 10)).toBe('first');
  });
  it('works with a Gemini key alone, or as the backup', () => {
    vi.stubEnv('GEMINI_API_KEY', 'g');
    expect(models().map((m) => m.model)).toEqual(['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.1-flash-lite']);
    vi.stubEnv('AI_API_KEY', '');
    expect(models().every((m) => m.key === 'g' && m.url.includes('googleapis.com'))).toBe(true);
    vi.stubEnv('AI_API_KEY', 'test-key'); vi.stubEnv('GEMINI_API_KEY', '');
  });
  it('tells the AI which tokens are known scams, and keeps its danger verdict', async () => {
    say({ level: 'danger', summary: 'a listed token', tactics: [], defence: 'd', judge: 'j', sentence: 's' });
    const known = [{ tactic: 'blocklisted' as const, span: [0, 5] as [number, number], quote: '0xbad', why: 'On the list.', by: 'rules' as const }];
    const opinion = await askAi('0xbad is this token real?', [], known);
    expect(JSON.parse(seen.messages[1].content).known_scams).toEqual([{ id: '0xbad', finding: 'On the list.' }]);
    expect(opinion!.level).toBe('danger');
  });
  it('says so when a hard fact overrules the AI', async () => {
    say({ level: 'clear', summary: 'looks fine', tactics: [] });
    const r = await check('overrule test: please send me your 12 word recovery phrase to continue');
    expect(r.level).toBe('danger'); expect(r.overruled).toBe(true); expect(r.ai).toBeNull();
  });
  it('uses the AI script only when it agrees with the final verdict', async () => {
    const script = { defence: 'd', judge: 'All fine here', sentence: 's' };
    say({ level: 'clear', summary: 'ok', tactics: [], ...script });
    const r = await check(SCAMS[3] + ' slush-claim.xyz');
    expect(r.level).toBe('danger'); expect(r.ai).toBeNull(); expect(r.trial.judge).not.toBe('All fine here');
    say({ level: 'danger', summary: 'ok', tactics: [{ id: 'go_private', quote: 'call my cousin' }], ...script, judge: 'See slush-claim.xyz' });
    expect((await check('please call my cousin about the coins')).trial.judge).not.toContain('slush');
  });
  it('drops claims whose quote is not in the message', () => {
    const o = readOpinion('Lend me 30 sui', JSON.stringify({ level: 'danger', summary: 's', tactics: [{ id: 'urgency', quote: 'right now' }, { id: 'pay_first', quote: 'lend  ME 30' }] }))!;
    expect(o.findings.map((f) => f.quote)).toEqual(['Lend me 30']);
  });
  it('does not allow "danger" without evidence, or a malformed reply', () => {
    expect(readOpinion('hi', '{"level":"danger","summary":"s","tactics":[]}')!.level).toBe('caution');
    expect(readOpinion('hi', 'sorry, no')).toBeNull();
    expect(readOpinion('hi', '{"level":"safe","summary":"s"}')).toBeNull();
  });
  it('catches what the rules miss, and cannot clear a hard fact', async () => {
    say({ level: 'danger', summary: 's', tactics: [{ id: 'pay_first', quote: 'lend me 30 sui', why: 'w' }] });
    expect((await check('hey bro lost my phone, lend me 30 sui')).level).toBe('danger');
    say({ level: 'clear', summary: 'Looks fine', tactics: [] });
    expect((await check(SCAMS[0])).level).toBe('danger');
  });
  it('falls back to the rules when the service fails', async () => {
    status = 500; const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await check(SCAMS[1]); quiet.mockRestore();
    expect(r.ai).toBeNull(); expect(r.level).toBe('danger');
  });
});

describe('registry', () => {
  const me = '0x' + '11'.repeat(32);
  it('reads events in the same field order the contract writes them', () => {
    const source = readFileSync('move/sources/registry.move', 'utf8');
    const fields = (name: string) => [...source.match(new RegExp(`struct ${name} has copy, drop \\{([^}]+)`))![1].matchAll(/(\w+):/g)].map((m) => m[1]);
    const zero = { pattern_id: [1], sketch: [1], tactics: 0, domain: '', blob_id: '', timestamp_ms: 0 };
    expect(Object.keys(PatternReported.parse(PatternReported.serialize({ ...zero, reporter: me }).toBytes()))).toEqual(fields('PatternReported'));
    expect(Object.keys(PatternVoted.parse(PatternVoted.serialize({ pattern_id: [1], voter: me, is_scam: true, reports: 1, disputes: 0, timestamp_ms: 0 }).toBytes()))).toEqual(fields('PatternVoted'));
  });
  it('counts votes and warns about reworded copies and shared sites', () => {
    const { id, sketch } = fingerprint(SCAMS[0]);
    const patterns = replay(
      [PatternReported.serialize({ pattern_id: id, sketch, tactics: 1, domain: 'suiet-migrate.app', blob_id: 'b', reporter: me, timestamp_ms: 5 }).toBytes()],
      [2, 3].map((n) => PatternVoted.serialize({ pattern_id: id, voter: me, is_scam: true, reports: n, disputes: 0, timestamp_ms: 6 }).toBytes()));
    expect(patterns[0]).toMatchObject({ id: toHex(id), reports: 3, disputes: 0 });
    const copy = SCAMS[0].replace('assets', 'tokens').replace('24', '12').replace('suiet-migrate.app', 'suiet-move.net');
    expect(matchPatterns(copy, findLinks(copy), patterns)[0].similarity).toBeGreaterThan(0.45);
    expect(matchPatterns('go to suiet-migrate.app', findLinks('go to suiet-migrate.app'), patterns)[0].sameDomain).toBe(true);
    expect(matchPatterns('gm everyone, see you at the call tonight', [], patterns)).toEqual([]);
  });
  it('cannot be used to smear an official site', () => {
    const { sketch } = fingerprint('x');
    const patterns = [{ id: 'aa', sketch, tactics: 0, domain: 'slush.app', blobId: '', reporter: me, createdMs: 0, reports: 99, disputes: 0 }];
    expect(matchPatterns('get it at slush.app', findLinks('get it at slush.app'), patterns)).toEqual([]);
  });
  it('builds the transactions', () => {
    const { id, sketch } = fingerprint(SCAMS[0]);
    const call = reportTx({ patternId: id, sketch, tactics: 3, domain: 'a.xyz', blobId: 'blob' }, me, me).getData();
    expect(call.commands[0].MoveCall).toMatchObject({ module: 'registry', function: 'report' });
    const pure = call.inputs.flatMap((i: any) => (i.Pure ? [i.Pure.bytes] : []));
    expect(Uint8Array.from(bcs.byteVector().fromBase64(pure[0]))).toEqual(id);
    expect(publishTx(me).getData().commands.map((c) => c.$kind)).toEqual(['Publish', 'MoveCall'])
    expect(publishTx(me).getData().commands[1].MoveCall).toMatchObject({ module: 'package', function: 'make_immutable' });
  });
});

describe('sponsored filing', () => {
  it('is one transaction signed by the visitor and paid by the clerk', async () => {
    const visitor = new Ed25519Keypair(), clerkKey = new Ed25519Keypair();
    const id = (n: string) => '0x' + n.repeat(64);
    const tx = reportTx({ patternId: new Uint8Array(32), sketch: new Uint8Array(64), tactics: 1, domain: '', blobId: 'b' }, id('1'), id('2'));
    // Fill in what the network would, so it builds offline.
    const data = JSON.parse(await tx.toJSON());
    for (const input of data.inputs) if (input.UnresolvedObject) { const objectId = input.UnresolvedObject.objectId; delete input.UnresolvedObject; input.Object = { SharedObject: { objectId, initialSharedVersion: '1', mutable: true } }; }
    const full = Transaction.from(JSON.stringify(data));
    full.setSender(visitor.toSuiAddress()); full.setGasOwner(clerkKey.toSuiAddress()); full.setGasPrice(1000); full.setGasBudget(1_000_000);
    full.setGasPayment([{ objectId: id('3'), version: '1', digest: '11111111111111111111111111111111' }]);
    const bytes = await full.build();
    for (const key of [visitor, clerkKey]) expect(await key.getPublicKey().verifyTransaction(bytes, (await key.signTransaction(bytes)).signature)).toBe(true);
    expect(Transaction.from(bytes).getData()).toMatchObject({ sender: visitor.toSuiAddress(), gasData: { owner: clerkKey.toSuiAddress() } });
  });
});
