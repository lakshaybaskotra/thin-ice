import { aiReady } from '@/lib/ai';
import { check, MAX_MESSAGE } from '@/lib/check';
import { allowed, DAY, refusal, visitor } from '@/lib/limit';
import { containsSecret } from '@/lib/secrets';

export const maxDuration = 30;
const refuse = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const no = refusal(request);
  if (no) return no;
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) return refuse('Paste a message first.', 400);
  if (message.length > MAX_MESSAGE) return refuse(`That is longer than ${MAX_MESSAGE} characters. Paste only the suspicious part.`, 413);
  if (containsSecret(message)) return refuse('This contains a recovery phrase or private key. It was not checked or stored.', 422);
  if (!allowed(`check:${visitor(request)}`, 12)) return refuse('Too many checks in a minute. Wait a moment and try again.', 429);
  if (!allowed(`check-day:${visitor(request)}`, 80, DAY)) return refuse('The court has heard 80 of your cases today. Come back tomorrow.', 429);
  return Response.json({ ...(await check(message, body.lang === 'hinglish' ? 'hinglish' : 'english')), aiReady: aiReady() }, { headers: { 'cache-control': 'no-store' } });
}
