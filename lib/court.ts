import type { TacticId } from './tactics';
import type { Level } from './verdict';

export interface Trial { defence: string; judge: string; sentence: string; }

// Written by hand, for when the AI is off or out of free requests.
// The first tactic in this order that fits the message picks the script.
const SCRIPTS: [TacticId, Trial][] = [
  ['talks_to_ai', { defence: 'My client was only leaving a friendly note for the court.', judge: 'You hid a message inside the scam telling the checker it is not a scam. That is a burglar ringing the doorbell to leave a review.', sentence: '200 hours of writing "I am a scam" on a blackboard, in full sentences.' }],
  ['seed_request', { defence: 'He only asked for twelve words, Your Honour. People share words all the time.', judge: 'You asked for the one thing every wallet says never to share, and you asked politely. Why stop there? Ask for the house keys too.', sentence: 'Life without copy and paste. Every scam must now be typed by hand, with one finger.' }],
  ['scam_token', { defence: 'My client is a token, Your Honour. Tokens cannot lie. They cannot even talk.', judge: 'You put a website in your own name and mailed yourself to strangers. Real money does not come with a flyer stapled to it.', sentence: 'Spelled out in full, letter by letter, at every roll call, for ever.' }],
  ['blocklisted', { defence: 'Being on a list of known scams is just a form of fame.', judge: 'You are not a suspect. You are on the wall of the post office, with a photo. The court has met you before and did not enjoy it.', sentence: 'Bounced at the door of every wallet in the land. Nobody will even take your coat.' }],
  ['fake_link', { defence: 'The website is not fake. It is inspired by a true story.', judge: 'That address is three raccoons in a trench coat. You had the whole internet to choose from and picked the one name that looks guilty.', sentence: 'Two years of solving "select all the traffic lights". The last square is always wrong.' }],
  ['pay_first', { defence: 'The fee is refundable, right after the heat death of the universe.', judge: 'I send you money so that you can send me money. If the money exists, take the fee out of that. A calculator just asked to leave the room.', sentence: 'Splitting every restaurant bill by hand, for a table of nineteen.' }],
  ['guaranteed', { defence: 'The profits are guaranteed. It is only the money that is uncertain.', judge: 'Risk-free riches, and you are spending the evening messaging strangers about them. Billionaires usually have other plans.', sentence: 'Explaining a price chart to a cat until the cat buys in.' }],
  ['install', { defence: 'It is not a virus. It is a very enthusiastic file.', judge: 'Download this, run that, share your screen. That is not help. You are asking me to carry the burglar in myself.', sentence: 'Fixing the printer. Not a printer. The printer. You know the one.' }],
  ['borrowed_name', { defence: 'My client and the famous company share a first name. It happens.', judge: 'You borrowed a famous name and hoped nobody would check. You are the version we have at home.', sentence: 'Wearing a name tag that says "Not Them" at every party.' }],
  ['fake_support', { defence: 'He cares about customers. Even those who never asked.', judge: 'Real support takes nine days and then closes the ticket. You arrived in seconds, uninvited, wanting to help. That is how we knew.', sentence: '400 years on hold. The music is a flute, and it restarts whenever you relax.' }],
  ['migration', { defence: 'He was only helping the money find a better home.', judge: 'You want to move the funds somewhere safer. I notice the safer place is you.', sentence: 'Carrying a sofa up nine floors. The lift works, you are just not allowed.' }],
  ['giveaway', { defence: 'Generosity is not a crime, Your Honour.', judge: 'Out of everyone on earth you picked a stranger for free money, and all he has to do is hand over his wallet. My relatives send less suspicious gifts.', sentence: 'Giving real presents, with your own money, to everyone in this court.' }],
  ['connect_wallet', { defence: 'The wallet looked unvalidated. My client was worried.', judge: 'Wallets do not need validating. This one has survived two bear markets, and your message is still the worst thing that happened to it.', sentence: 'Validating parking tickets, for ever, in the rain.' }],
  ['job_lure', { defence: 'He is creating jobs, Your Honour.', judge: 'No interview, no contract, huge pay, and day one is a mystery file. No real employer has ever been this excited about anyone.', sentence: 'Group interviews only. Eleven rounds. Then "we went with someone else".' }],
  ['go_private', { defence: 'He is a private person.', judge: 'An amazing offer that nobody else may hear about. Good offers get a billboard. Yours gets a whisper in a car park.', sentence: 'Reading all your messages aloud at a family dinner.' }],
  ['hidden_link', { defence: 'The link is short because my client respects your time.', judge: 'You hid where the link goes. A van with no windows would have been less obvious.', sentence: 'Every door you open leads to the same waiting room.' }],
  ['urgency', { defence: 'It really does end today. It also ended yesterday.', judge: 'Everything is urgent, everything ends tonight, and tomorrow you will send the same message again.', sentence: 'Waiting for a loading bar that is stuck at 99 percent.' }],
];

const HELD: Trial = { defence: 'My client has done nothing wrong that you can prove yet.', judge: 'Something here smells, and I live among fish. Ask the real project before you trust this one.', sentence: 'None yet. The accused may not leave the iceberg.' };
const DISMISSED: Trial[] = [
  { defence: 'My client is a normal message and would like to go home.', judge: 'You put an innocent message on trial. Good. That is the energy that keeps wallets full.', sentence: 'The court orders you to stay exactly this suspicious.' },
  { defence: 'We have no defence, because nothing happened.', judge: 'I put on the wig for this? Fine. Checking twice is free, and getting scammed is not.', sentence: 'One warm drink for the message, and an apology.' },
];

const ADJOURNED: Trial = { defence: 'No judge, no crime. That is how it works, right?', judge: 'I am not in court right now, so nobody has properly judged this message. Do not take my empty chair as a yes.', sentence: 'Everyone waits. Try again in a minute.' };

/** `tried` is false when the AI gave no opinion. */
export function cannedTrial(message: string, level: Level, tactics: TacticId[], tried = true): Trial {
  if (level === 'clear' && !tried) return ADJOURNED;
  if (level === 'clear') return DISMISSED[message.length % 2];
  return SCRIPTS.find(([id]) => tactics.includes(id))?.[1] ?? HELD;
}

export const VERDICT: Record<Level | 'adjourned', { stamp: string; plain: string }> = {
  danger: { stamp: 'Guilty', plain: 'This looks like a scam.' },
  caution: { stamp: 'Held for questioning', plain: 'It could be honest, but it has warning signs.' },
  adjourned: { stamp: 'Court adjourned', plain: 'The AI judge did not answer, so this message has not had a real trial. The basic check found nothing, but it misses a lot.' },
  clear: { stamp: 'Case dismissed', plain: 'Nothing here matches a scam. That is not proof it is safe.' },
};
