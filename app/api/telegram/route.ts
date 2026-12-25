import { timingSafeEqual } from 'node:crypto';
import { allowed } from '@/lib/limit';
import { answer } from '@/lib/telegram';

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret) return new Response('The Telegram bot is not set up.', { status: 404 });
  if (!same(request.headers.get('x-telegram-bot-api-secret-token') ?? '', secret)) return new Response(null, { status: 401 });

  const update = await request.json().catch(() => null);
  const msg = update?.message;
  if (msg && allowed(`telegram:${msg.chat?.id}`, 10)) {
    const reply = await answer(msg);
    // Telegram accepts the answer as the response to its own request.
    if (reply) return Response.json({ method: 'sendMessage', ...reply });
  }
  return new Response(null, { status: 200 });
}
