import { check, MAX_MESSAGE, type CheckResult } from './check';
import { containsSecret } from './secrets';
import { tactic } from './tactics';

const TITLE = { danger: '🛑 Stay off. This looks like a scam.', caution: '⚠️ Thin ice. Check before you act.', clear: 'No cracks found. That is not proof it is safe.' };

interface Msg { chat: { id: number; type: string }; message_id: number; text?: string; caption?: string; reply_to_message?: Msg; }
export interface Reply { chat_id: number; text: string; reply_parameters?: { message_id: number }; link_preview_options: { is_disabled: true }; }

export function describe(result: CheckResult): string {
  const lines = [TITLE[result.level]];
  if (result.ai) lines.push('', result.ai.summary);
  const seen = new Set<string>();
  for (const f of result.findings) {
    if (seen.has(f.tactic) || seen.size === 4) continue;
    seen.add(f.tactic);
    lines.push('', `${tactic(f.tactic).label}: ${f.why ?? tactic(f.tactic).why}`);
  }
  const top = result.community[0];
  if (top) lines.push('', `Reported on Sui by ${top.reports} ${top.reports === 1 ? 'wallet' : 'wallets'}${top.disputes ? `, disputed by ${top.disputes}` : ''}.`);
  return lines.join('\n');
}

/** Works out what to answer, or null to stay silent. */
export async function answer(msg: Msg | undefined): Promise<Reply | null> {
  if (!msg) return null;
  const own = (msg.text ?? msg.caption ?? '').trim();
  const command = /^\/(check|start|help)(?:@\w+)?\b\s*/.exec(own);
  const group = msg.chat.type !== 'private';
  if (group && command?.[1] !== 'check') return null; // never read along in a group
  const say = (text: string, to = msg.message_id): Reply => ({ chat_id: msg.chat.id, text, reply_parameters: { message_id: to }, link_preview_options: { is_disabled: true } });
  if (command && command[1] !== 'check') return say('Forward me a message you are not sure about and I will tell you what it is after.\n\nIn a group, reply to a message with /check.');

  const quoted = msg.reply_to_message;
  const text = (command ? own.slice(command[0].length) : own) || quoted?.text || quoted?.caption || '';
  if (!text.trim()) return say('I can only read text. Forward the message itself, or reply to it with /check.');
  if (containsSecret(text)) return say('That contains a recovery phrase or private key. I did not check it. Delete that message now, and if anyone else could see it, move your funds to a new wallet.');
  return say(describe(await check(text.trim().slice(0, MAX_MESSAGE))), quoted && command ? quoted.message_id : msg.message_id);
}
