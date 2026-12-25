// Scores the live AI plus rules on every message in tests/messages.ts.
// Usage: npm run eval   (needs AI_API_KEY or GEMINI_API_KEY in .env.local)
import { setTimeout as wait } from 'node:timers/promises';
import { aiReady } from '../lib/ai';
import { check } from '../lib/check';
import { FINE, HARDER_FINE, HARDER_SCAMS, SCAMS } from '../tests/messages';

if (!aiReady()) { console.error('Set AI_API_KEY or GEMINI_API_KEY in .env.local first.'); process.exit(1); }
const pause = Number(process.env.EVAL_PAUSE_MS ?? 10_000); // stays under free-plan limits per minute
const sets = [['Scams', SCAMS, true], ['Harder scams', HARDER_SCAMS, true], ['Normal', FINE, false], ['Harder normal', HARDER_FINE, false]] as const;

let unanswered = 0;
for (const [name, messages, scam] of sets) {
  let right = 0;
  for (const message of messages) {
    const result = await check(message);
    if (!result.ai) unanswered++;
    const ok = scam ? result.level !== 'clear' : result.level === 'clear';
    if (ok) right++; else console.log(`  wrong (${result.level}): ${message.slice(0, 90)}`);
    await wait(pause);
  }
  console.log(`${name}: ${right} of ${messages.length} right`);
}
if (unanswered) console.log(`The AI did not answer ${unanswered} times, so those used the rules alone. Do not quote this run.`);
