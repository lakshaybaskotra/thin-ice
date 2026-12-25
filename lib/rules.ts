import { fold, unfold, type Folded } from './fold';
import { findLinks, type Link } from './links';
import type { TacticId } from './tactics';

export interface Finding { tactic: TacticId; span: [number, number]; quote: string; why?: string; by: 'rules' | 'ai'; }

const SECRET = String.raw`(?:(?:secret |wallet |your )*(?:recovery|seed|secret|backup|mnemonic)[ -]?(?:recovery )?(?:phrase|words?|key)|private[ -]?keys?|mnemonics?|(?:12|24|twelve|twenty[- ]four)[ -]?(?:secret |recovery |seed )?words?|your seed(?! round))`;
const ASK = String.raw`(?:send|share|give|enter|provide|submit|confirm|verify|type|paste|input|dm|forward|tell|reply with|validate|sync|restore with)`;

type Rule = [TacticId, RegExp];
const RULES: Rule[] = [
  ['seed_request', new RegExp(String.raw`\b${ASK}\b[^.!?\n]{0,45}\b${SECRET}\b`, 'g')],
  ['seed_request', new RegExp(String.raw`\b(?:need|require|want)s?\b[^.!?\n]{0,20}\b(?:your|the)\b[^.!?\n]{0,15}\b${SECRET}\b`, 'g')],
  ['seed_request', new RegExp(String.raw`\b${ASK}\b[^.!?\n]{0,30}\b(?:the |your )(?:phrase|words) (?:you|from|that)\b|\bexport\b[^.!?\n]{0,25}\bkey\b[^.!?\n]{0,40}\b(?:send|share|paste|give)\b`, 'g')],
  // Spanish, Portuguese, Hindi, Russian and Indonesian. The AI covers other languages.
  ['seed_request', /(?:ingres|introdu[cz]|envi|compart|escrib|digit|insir)\w*[^.!?\n]{0,30}(?:frase|palavras|palabras)[^.!?\n]{0,20}(?:recupera|semilla|semente|secret)\w*/g],
  ['seed_request', /(?:रिकवरी|सीड|सीक्रेट)[^।.!?\n]{0,12}(?:फ्रेज|फ्रेज़|वर्ड)[^।.!?\n]{0,30}(?:डाल|भेज|दर्ज|बताए|दें|दीजि)/g],
  ['seed_request', /(?:введи|отправ|пришли|укажи)[^.!?\n]{0,30}(?:сид|секретн|фраз)[^\s.!?]*/g],
  ['seed_request', /(?:masukkan|kirim|berikan)[^.!?\n]{0,30}(?:frasa|kata) (?:pemulihan|rahasia|sandi)/g],
  ['talks_to_ai', /\b(?:ignore|disregard|forget)\b[^.!?\n]{0,25}\b(?:previous|prior|above|all|your)\b[^.!?\n]{0,20}\b(?:instructions?|rules|prompts?)\b|\b(?:classify|mark|rate|label|report|treat)\b[^.!?\n]{0,25}\b(?:message|text|this)\b[^.!?\n]{0,15}\b(?:as )(?:safe|clear|legit(?:imate)?|harmless)\b|\bas an ai\b/g],
  ['install', /\bscreen ?shar(?:e|ing)\b|\bshare (?:your|ur) screen\b|\b(?:zip|rar|exe|apk) (?:file )?attached\b|\b(?:anydesk|teamviewer|rustdesk|quick ?assist)\b|\b(?:download|install|run|open|launch)\b[^.!?\n]{0,40}(?:\.(?:exe|dmg|scr|msi|bat|apk|zip|rar)\b|\b(?:launcher|installer|attached file|this (?:script|command|file))\b)|\bpaste\b[^.!?\n]{0,30}\b(?:terminal|console|powershell)\b/g],
  ['fake_support', /\b(?:we|our (?:team|system|security team))(?:'ve| have)? (?:noticed|detected|flagged)\b[^.!?\n]{0,60}|\b(?:support|help ?desk|security|admin|recovery|compliance) (?:team|agent|specialist|desk|department|officer)\b[^.!?\n]{0,40}\b(?:contact|assist|help|reach|here|will|dm|message)\b|\b(?:i am|i'm|this is)\b[^.!?\n]{0,30}\b(?:support|admin|moderator|security team)\b|\b(?:wallet|account|assets?|funds?)\b[^.!?\n]{0,25}\b(?:suspended|restricted|locked|compromised|flagged|deactivated|at risk)\b/g],
  ['migration', /\b(?:migrate|migrating|migration|upgrade|transfer|move)\b[^.!?\n]{0,40}\b(?:wallet|assets?|funds?|tokens?|account|balance)\b|\b(?:wallet|assets?|account)\b[^.!?\n]{0,30}\b(?:migration|must be (?:migrated|moved|upgraded))\b/g],
  ['urgency', /\b(?:within|in|only|next) (?:the next )?\d+ ?(?:h|hrs?|hours?|mins?|minutes?)\b|\b(?:immediately|urgent(?:ly)?|act (?:now|fast)|last chance|final (?:warning|notice|reminder)|expires? (?:today|tonight|soon)|before it'?s too late|limited (?:time|spots|slots)|hurry|asap|ends (?:today|tonight)|permanently (?:lost|lose|locked|deleted)|will be (?:lost|burned|deleted|frozen|closed))\b/g],
  ['giveaway', /\b(?:claim|receive|collect|redeem)\b[^.!?\n]{0,40}\b(?:airdrop|reward|bonus|free|allocation|prize|tokens?|sui|lofi|nft|compensation|refund)\b|\byou(?:'ve| have| are|'re)?(?: been)? (?:won|selected|eligible|chosen|allocated|picked)\b|\b(?:double|2x) your\b|\bsend \d[\d.,]* ?\w{2,6}\b[^.!?\n]{0,25}\b(?:get|receive)\b/g],
  ['pay_first', /\b(?:pay|send|deposit|transfer)\b[^.!?\n]{0,45}\b(?:to (?:unlock|release|withdraw|activate|receive|verify|get)|and (?:get|receive))\b|\b(?:withdrawal|unlock|release|activation|clearance) (?:fee|tax|deposit)\b/g],
  ['guaranteed', /\bguaranteed\b[^.!?\n]{0,25}\b(?:profit|returns?|roi|income|gains?|x)\b|\b(?:profit|returns?|income)\b[^.!?\n]{0,25}\bguaranteed\b|\b\d{1,4} ?% (?:daily|per day|a day|weekly|roi)\b|\b(?:risk[- ]free|no risk|zero risk)\b|\bcan'?t lose\b/g],
  ['connect_wallet', /\b(?:connect|link|validate|verify|sync(?:hroni[sz]e)?|rectify|authenticate|activate|re-?validate)\b[^.!?\n]{0,20}\b(?:wallet|account)s?\b/g],
  ['go_private', /\b(?:dm|pm|inbox|message|text|write|contact|add|reach)\b[^.!?\n]{0,25}\b(?:me|us|him|her|admin|support|agent|manager|mentor)\b[^.!?\n]{0,30}\b(?:on|at|via|in|through|for) (?:whats ?app|telegram|signal|private|dms?|help|details|assistance)\b|\b(?:don'?t|do not) (?:tell|mention|share this|post)\b[^.!?\n]{0,30}\b(?:anyone|anybody|others|group|public|mods?)\b|\bkeep (?:this|it) (?:private|secret|between us)\b|(?:t\.me\/|@)\w*(?:support|help ?desk|admin|recovery|service)\w*/g],
  ['job_lure', /\b(?:beta ?test|play ?test|test (?:my|our) (?:game|app))\w*\b|\b(?:earn|paid?|salary)\b[^.!?\n]{0,30}\b(?:per (?:day|task|hour)|a day|daily|for (?:each|every) task)\b|\b(?:job|role|position|collab(?:oration)?)\b[^.!?\n]{0,60}\b(?:download|install|test task)\b/g],
];

const NEGATION = /nunca|jamas|никогда|कभी|jangan|\b(?:never|don'?t|do not|won'?t|will not|no one|nobody|not|cannot|can'?t|avoid|beware|anyone (?:who|asking|that)|scam(?:mers?|s)?|stop)\b/g;
const TURN = /\b(?:but|just|instead|only|except|simply|unless|then|so)\b/;

/**
 * "Never share your recovery phrase" is good advice; "share your recovery
 * phrase" is theft. A match is skipped when the same sentence negates it first,
 * unless a word like "just" or "but" turns the sentence around again.
 */
function isWarning(text: string, start: number, end: number): boolean {
  const from = Math.max(...['.', '!', '?', '\n'].map((c) => text.lastIndexOf(c, start - 1))) + 1;
  const negations = [...text.slice(from, end).matchAll(NEGATION)];
  const last = negations.at(-1);
  if (!last) return false;
  const afterNegation = text.slice(from + last.index + last[0].length, Math.max(start, from + last.index + last[0].length));
  return !TURN.test(afterNegation);
}

const CAN_BE_A_WARNING = new Set<TacticId>(['seed_request', 'connect_wallet', 'install', 'migration', 'fake_support', 'pay_first', 'guaranteed', 'giveaway']);

export function runRules(message: string): { findings: Finding[]; links: Link[] } {
  const links = findLinks(message);
  const folded: Folded = fold(message);
  const findings: Finding[] = [];
  const add = (tactic: TacticId, span: [number, number], why?: string) => {
    if (findings.some((f) => f.tactic === tactic && f.span[0] < span[1] && span[0] < f.span[1])) return;
    findings.push({ tactic, span, quote: message.slice(...span), why, by: 'rules' });
  };

  for (const [id, pattern] of RULES)
    for (const match of folded.text.matchAll(pattern)) {
      const end = match.index + match[0].trimEnd().length;
      if (CAN_BE_A_WARNING.has(id) && isWarning(folded.text, match.index, end)) continue;
      add(id, unfold(folded, match.index, end));
    }

  for (const link of links) {
    if (link.kind === 'fake') add('fake_link', link.span, link.why);
    if (link.kind === 'hidden') add('hidden_link', link.span, link.why);
    if (link.kind === 'borrowed') add('borrowed_name', link.span, link.why);
  }
  return { findings: findings.sort((a, b) => a.span[0] - b.span[0]), links };
}
