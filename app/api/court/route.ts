import { SuiGrpcClient } from '@mysten/sui/grpc';
import { isValidSuiAddress } from '@mysten/sui/utils';
import { clerk, sponsor, storeEvidence } from '@/lib/clerk';
import { GRPC_URL, NETWORK, registryReady } from '@/lib/config';
import { allowed, DAY, refusal, visitor } from '@/lib/limit';
import { containsSecret } from '@/lib/secrets';
import { reportTx, voteTx } from '@/lib/transactions';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const refuse = (error: string, status: number) => Response.json({ error }, { status });
const bytes = (value: unknown, length: number) =>
  typeof value === 'string' && new RegExp(`^[0-9a-f]{${length * 2}}$`).test(value) ? Uint8Array.from(value.match(/../g)!, (b) => parseInt(b, 16)) : null;

let health: { at: number; body: object } | null = null;

/** Is the office open, how much is left for fees, and what does one filing cost right now? */
export async function GET() {
  if (!registryReady) return Response.json({ open: false, works: false });
  const key = clerk();
  if (health && Date.now() - health.at < 30_000) return Response.json(health.body);
  const client = new SuiGrpcClient({ network: NETWORK, baseUrl: GRPC_URL });
  const nobody = `0x${'7'.repeat(64)}`;
  const filing = reportTx({ patternId: crypto.getRandomValues(new Uint8Array(32)), sketch: new Uint8Array(64), tactics: 1, domain: 'example.com', blobId: 'x'.repeat(43) });
  filing.setSender(nobody);
  try {
    const [rehearsal, funds] = await Promise.all([
      client.simulateTransaction({ transaction: filing, include: { effects: true } }),
      key ? client.getBalance({ owner: key.toSuiAddress() }) : null,
    ]);
    const done = rehearsal.Transaction ?? rehearsal.FailedTransaction!;
    const g = done.effects.gasUsed;
    const body = { open: Boolean(key), works: done.status.success, fee: String(BigInt(g.computationCost) + BigInt(g.storageCost) - BigInt(g.storageRebate)), clerk: key?.toSuiAddress() ?? null, balance: funds?.balance.balance ?? null };
    health = { at: Date.now(), body };
    return Response.json(body);
  } catch (error) {
    console.error('Court health check failed:', error instanceof Error ? error.message : error);
    return Response.json({ open: Boolean(key), works: false }, { status: 502 });
  }
}

/** Prepares a filing or a vote and signs it as the payer. The visitor's browser signs it too, then sends it. */
export async function POST(request: Request) {
  const no = refusal(request);
  if (no) return no;
  const key = clerk();
  if (!key) return refuse('The court office is not open yet.', 503);
  const body = await request.json().catch(() => null);
  const patternId = bytes(body?.patternId, 32);
  if (!patternId || typeof body.sender !== 'string' || !isValidSuiAddress(body.sender)) return refuse('That filing is incomplete. Reload the page and try again.', 400);

  const who = visitor(request);
  if (!allowed(`court:${who}`, 6)) return refuse('That was a lot of paperwork. Wait a minute and try again.', 429);
  if (!allowed(`court-day:${who}`, 40, DAY) || !allowed('court-all', Number(process.env.COURT_DAILY_FILINGS) || 300, DAY)) return refuse('The clerk has gone home for today. Come back tomorrow.', 429);

  try {
    if (body.action === 'vote') return Response.json(await sponsor(voteTx(patternId, body.guilty === true), body.sender, key));

    const sketch = bytes(body.sketch, 64);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (body.action !== 'file' || !sketch || !Number.isInteger(body.tactics) || body.tactics < 0 || body.tactics > 0xffffffff) return refuse('That filing is incomplete. Reload the page and try again.', 400);
    if (!text || text.length > 4000) return refuse('The evidence is empty or too long.', 400);
    if (containsSecret(text)) return refuse('This contains a recovery phrase or private key, so it was not published.', 422);
    const domain = typeof body.domain === 'string' ? body.domain.replace(/[^\p{L}\p{N}.-]/gu, '').slice(0, 100) : '';
    const blobId = await storeEvidence(text, body.tacticIds, domain);
    return Response.json(await sponsor(reportTx({ patternId, sketch, tactics: body.tactics, domain, blobId }), body.sender, key));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error('Court filing failed:', reason);
    if (/EAlreadyVoted|already voted/i.test(reason)) return refuse('You already voted on this case.', 409);
    if (/EPatternExists|already exists/i.test(reason)) return refuse('Someone filed this case moments ago. Run the trial again to join it.', 409);
    if (/Walrus/.test(reason)) return refuse('Walrus did not store the evidence, so nothing was filed. Try again in a minute.', 502);
    return refuse('Sui did not accept the filing, so nothing was published. Try again in a minute.', 502);
  }
}
