import { WALRUS_PUBLISHER } from '@/lib/config';
import { allowed, DAY, refusal, visitor } from '@/lib/limit';
import { redact } from '@/lib/redact';
import { containsSecret } from '@/lib/secrets';
import { isTacticId } from '@/lib/tactics';

export const maxDuration = 45;
const refuse = (error: string, status: number) => Response.json({ error }, { status });

/** Stores a redacted report on Walrus and returns its blob id. */
export async function POST(request: Request) {
  const no = refusal(request);
  if (no) return no;
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 4000) return refuse('The report is empty or too long.', 400);
  if (containsSecret(text)) return refuse('This contains a recovery phrase or private key, so it was not published.', 422);
  if (!allowed(`evidence:${visitor(request)}`, 4)) return refuse('Too many reports in a minute. Wait a moment and try again.', 429);

  if (!allowed(`evidence-day:${visitor(request)}`, 20, DAY)) return refuse('That is 20 cases from you today. Come back tomorrow.', 429);

  const report = {
    format: 'thin-ice/1',
    text: redact(text), // again, in case the browser's version was changed
    tactics: Array.isArray(body.tactics) ? body.tactics.filter(isTacticId) : [],
    domain: typeof body.domain === 'string' ? body.domain.replace(/[^\p{L}\p{N}.-]/gu, '').slice(0, 253) : '',
  };
  try {
    // 53 epochs (days) is the longest Walrus testnet allows.
    const response = await fetch(`${WALRUS_PUBLISHER}/v1/blobs?epochs=53&permanent=true`, {
      method: 'PUT', body: JSON.stringify(report), signal: AbortSignal.timeout(40_000),
    });
    if (!response.ok) throw new Error(`Walrus answered ${response.status}`);
    const data = await response.json();
    const blobId = data?.newlyCreated?.blobObject?.blobId ?? data?.alreadyCertified?.blobId;
    if (typeof blobId !== 'string') throw new Error('Walrus did not return a blob id');
    return Response.json({ blobId });
  } catch (error) {
    console.error(error);
    return refuse('Walrus did not store the report. Nothing was published. Try again in a minute.', 502);
  }
}
