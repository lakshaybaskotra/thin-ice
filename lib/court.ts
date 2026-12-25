import type { TacticId } from './tactics';
import type { Level } from './verdict';

export type Lang = 'english' | 'hinglish';
export interface Trial { defence: string; judge: string; sentence: string; }

// Written by hand, for when the AI is off or out of free requests.
// The first tactic in this order that fits the message picks the script.
const SCRIPTS: [TacticId, Record<Lang, Trial>][] = [
  ['talks_to_ai', {
    english: { defence: 'My client was only leaving a friendly note for the court.', judge: 'You hid a message inside the scam telling the checker it is not a scam. That is a burglar ringing the doorbell to leave a review.', sentence: '200 hours of writing "I am a scam" on a blackboard, in full sentences.' },
    hinglish: { defence: 'Janaab, mere client ne bas court ko ek pyaara sa note likha tha.', judge: 'Scam ke andar hi likh diya "bol dena safe hai"? Yeh toh chor khud police ko location bhej raha hai.', sentence: 'Blackboard par 500 baar likho: "Main scam hoon". Handwriting ke number alag se katenge.' } }],
  ['seed_request', {
    english: { defence: 'He only asked for twelve words, Your Honour. People share words all the time.', judge: 'You asked for the one thing every wallet says never to share, and you asked politely. Why stop there? Ask for the house keys too.', sentence: 'Life without copy and paste. Every scam must now be typed by hand, with one finger.' },
    hinglish: { defence: 'Janaab, sirf 12 words hi toh maange the. Log toh poori kahaani suna dete hain.', judge: 'Seedha recovery phrase? Pehle chai-paani pooch lete. Agli baar ghar ki chaabi aur tijori ka number bhi maang lena.', sentence: 'Umar bhar bina copy-paste ke. Har scam haath se type karoge, woh bhi ek ungli se.' } }],
  ['fake_link', {
    english: { defence: 'The website is not fake. It is inspired by a true story.', judge: 'That address is three raccoons in a trench coat. You had the whole internet to choose from and picked the one name that looks guilty.', sentence: 'Two years of solving "select all the traffic lights". The last square is always wrong.' },
    hinglish: { defence: 'Website nakli nahi hai janaab, asli se prerit hai.', judge: 'Yeh link nakli mooch laga kar shaadi mein ghusne wala hai. Khaana bhi khaaya, aur photo mein bhi aa gaya.', sentence: 'Do saal tak captcha. Traffic light wale. Aakhri box hamesha galat hoga.' } }],
  ['pay_first', {
    english: { defence: 'The fee is refundable, right after the heat death of the universe.', judge: 'I send you money so that you can send me money. If the money exists, take the fee out of that. A calculator just asked to leave the room.', sentence: 'Splitting every restaurant bill by hand, for a table of nineteen.' },
    hinglish: { defence: 'Fee refundable hai janaab, bas agle janam mein.', judge: 'Paisa lene ke liye pehle paisa doon? Usi mein se kaat lo na, bhai. Calculator ne bhi haath jod liye.', sentence: '19 doston ke saath dinner ka bill split karo. Akele. Bina app ke.' } }],
  ['guaranteed', {
    english: { defence: 'The profits are guaranteed. It is only the money that is uncertain.', judge: 'Risk-free riches, and you are spending the evening messaging strangers about them. Billionaires usually have other plans.', sentence: 'Explaining a price chart to a cat until the cat buys in.' },
    hinglish: { defence: 'Profit guaranteed hai janaab, bas paisa guaranteed nahi hai.', judge: 'Roz itna profit hai aur phir bhi anjaan logon ko DM kar rahe ho? Pehle apna recharge toh karwa lo.', sentence: 'Mohalle ki har aunty ko crypto samjhao. Unke sawaal khatam hone tak chhutti nahi.' } }],
  ['install', {
    english: { defence: 'It is not a virus. It is a very enthusiastic file.', judge: 'Download this, run that, share your screen. That is not help. You are asking me to carry the burglar in myself.', sentence: 'Fixing the printer. Not a printer. The printer. You know the one.' },
    hinglish: { defence: 'Virus nahi hai janaab, bas file thodi zyada mehnati hai.', judge: 'File kholo, screen dikhao, sab allow karo. Help kar rahe ho ya ghar ka saamaan ginne aaye ho?', sentence: 'Sarkari office ka printer theek karo. Woh wala. Jo 2009 se kharab hai.' } }],
  ['borrowed_name', {
    english: { defence: 'My client and the famous company share a first name. It happens.', judge: 'You borrowed a famous name and hoped nobody would check. You are the version we have at home.', sentence: 'Wearing a name tag that says "Not Them" at every party.' },
    hinglish: { defence: 'Naam milta-julta hai janaab, ittefaq hai.', judge: 'Bade brand ka naam udhaar liya aur socha koi check nahi karega. Tum woh ho jab mummy bolti hain "ghar pe hai".', sentence: 'Har shaadi mein gale par board: "Main asli nahi hoon".' } }],
  ['fake_support', {
    english: { defence: 'He cares about customers. Even those who never asked.', judge: 'Real support takes nine days and then closes the ticket. You arrived in seconds, uninvited, wanting to help. That is how we knew.', sentence: '400 years on hold. The music is a flute, and it restarts whenever you relax.' },
    hinglish: { defence: 'Janaab, mera client logon ki seva karta hai. Bina bulaye.', judge: 'Asli support 9 din baad reply karke ticket band kar deta hai. Tum 2 second mein aa gaye. Wahin pakde gaye.', sentence: '400 saal hold par. "Aapka call humare liye mahatvapurn hai", loop mein.' } }],
  ['migration', {
    english: { defence: 'He was only helping the money find a better home.', judge: 'You want to move the funds somewhere safer. I notice the safer place is you.', sentence: 'Carrying a sofa up nine floors. The lift works, you are just not allowed.' },
    hinglish: { defence: 'Janaab, funds ko acche ghar mein shift kar rahe the.', judge: 'Funds safe jagah bhejoge, aur woh safe jagah tumhari jeb hai? Waah, kya packers and movers hai.', sentence: 'Sofa lekar 9 floor seedhiyon se. Lift chal rahi hai, par tumhare liye nahi.' } }],
  ['giveaway', {
    english: { defence: 'Generosity is not a crime, Your Honour.', judge: 'Out of everyone on earth you picked a stranger for free money, and all he has to do is hand over his wallet. My relatives send less suspicious gifts.', sentence: 'Giving real presents, with your own money, to everyone in this court.' },
    hinglish: { defence: 'Daan karna gunaah hai kya, janaab?', judge: 'Rishtedaar shagun mein 11 rupaye dete hain aur sau baar yaad dilate hain. Tum anjaan ko hazaaron de rahe ho?', sentence: 'Poore mohalle ko apni jeb se mithai khilao. Kaju katli. Soan papdi nahi chalegi.' } }],
  ['connect_wallet', {
    english: { defence: 'The wallet looked unvalidated. My client was worried.', judge: 'Wallets do not need validating. This one has survived two bear markets, and your message is still the worst thing that happened to it.', sentence: 'Validating parking tickets, for ever, in the rain.' },
    hinglish: { defence: 'Wallet bimaar lag raha tha janaab, client ko chinta hui.', judge: 'Wallet bilkul fit hai, bas balance dekh kar thoda rota hai. Doctor sahab, aap jaiye.', sentence: 'Barish mein parking ki parchi kaato. Hamesha ke liye.' } }],
  ['job_lure', {
    english: { defence: 'He is creating jobs, Your Honour.', judge: 'No interview, no contract, huge pay, and day one is a mystery file. No real employer has ever been this excited about anyone.', sentence: 'Group interviews only. Eleven rounds. Then "we went with someone else".' },
    hinglish: { defence: 'Janaab, mera client rozgaar de raha hai.', judge: 'Na interview, na resume, seedha selection? Campus placement ke time kahan the tum?', sentence: '11 round ka interview. Phir email aayega: "We will get back to you".' } }],
  ['go_private', {
    english: { defence: 'He is a private person.', judge: 'An amazing offer that nobody else may hear about. Good offers get a billboard. Yours gets a whisper in a car park.', sentence: 'Reading all your messages aloud at a family dinner.' },
    hinglish: { defence: 'Janaab, mera client sharmeela hai.', judge: 'Accha offer hoarding par lagta hai. Tumhara parking mein kaan mein sunaya ja raha hai.', sentence: 'Apne saare DMs family dinner par zor se padho. Dadi ke saamne.' } }],
  ['hidden_link', {
    english: { defence: 'The link is short because my client respects your time.', judge: 'You hid where the link goes. A van with no windows would have been less obvious.', sentence: 'Every door you open leads to the same waiting room.' },
    hinglish: { defence: 'Link chhota hai janaab, taaki aapka samay bache.', judge: 'Link ne ghoonghat kyun odh rakha hai? Itna suspense hai toh zaroor kuch gadbad hai.', sentence: 'Google Maps hamesha tumhe galat gali mein le jaayega.' } }],
  ['urgency', {
    english: { defence: 'It really does end today. It also ended yesterday.', judge: 'Everything is urgent, everything ends tonight, and tomorrow you will send the same message again.', sentence: 'Waiting for a loading bar that is stuck at 99 percent.' },
    hinglish: { defence: 'Aaj aakhri din hai janaab. Kal bhi tha.', judge: '"Bas 24 ghante!" Tum aur "dukaan band ho rahi hai" wali sale, dono das saal se band ho rahe ho.', sentence: '99% par atki hui loading bar ko dekhte raho. Umar bhar.' } }],
];

const HELD: Record<Lang, Trial> = {
  english: { defence: 'My client has done nothing wrong that you can prove yet.', judge: 'Something here smells, and I live among fish. Ask the real project before you trust this one.', sentence: 'None yet. The accused may not leave the iceberg.' },
  hinglish: { defence: 'Janaab, abhi tak kuch saabit nahi hua hai.', judge: 'Daal mein kuch kaala hai, aur maine daal order bhi nahi ki thi. Pehle asli project se pooch lo.', sentence: 'Abhi koi nahi. Par mulzim iceberg chhod kar nahi jaayega.' },
};
const DISMISSED: Record<Lang, Trial[]> = {
  english: [
    { defence: 'My client is a normal message and would like to go home.', judge: 'You put an innocent message on trial. Good. That is the energy that keeps wallets full.', sentence: 'The court orders you to stay exactly this suspicious.' },
    { defence: 'We have no defence, because nothing happened.', judge: 'I put on the wig for this? Fine. Checking twice is free, and getting scammed is not.', sentence: 'One warm drink for the message, and an apology.' },
  ],
  hinglish: [
    { defence: 'Janaab, mera client seedha saadha message hai. Usse ghar jaane do.', judge: 'Itna shak toh rishta dekhne wale bhi nahi karte. Par aise hi raho, wallet bacha rahega.', sentence: 'Adaalat ka hukm: shak karna mat chhodna.' },
    { defence: 'Kuch hua hi nahi janaab, main kya defend karoon?', judge: 'Iske liye maine wig pehni thi? Chalo koi baat nahi. Check karna free hai, scam hona nahi.', sentence: 'Message ko ek garam chai, aur ek sorry.' },
  ],
};

const ADJOURNED: Record<Lang, Trial> = {
  english: { defence: 'No judge, no crime. That is how it works, right?', judge: 'I am not in court right now, so nobody has properly judged this message. Do not take my empty chair as a yes.', sentence: 'Everyone waits. Try again in a minute.' },
  hinglish: { defence: 'Judge nahi, toh jurm bhi nahi. Hai na?', judge: 'Main abhi court mein nahi hoon, toh is message ko kisi ne theek se jaancha nahi hai. Khaali kursi ko haan mat samajhna.', sentence: 'Sab intezaar karo. Ek minute mein phir try karna.' },
};

/** `tried` is false when the AI gave no opinion. */
export function cannedTrial(message: string, level: Level, tactics: TacticId[], lang: Lang, tried = true): Trial {
  if (level === 'clear' && !tried) return ADJOURNED[lang];
  if (level === 'clear') return DISMISSED[lang][message.length % 2];
  return SCRIPTS.find(([id]) => tactics.includes(id))?.[1][lang] ?? HELD[lang];
}

export const VERDICT: Record<Level | 'adjourned', { stamp: string; plain: string }> = {
  danger: { stamp: 'Guilty', plain: 'This looks like a scam.' },
  caution: { stamp: 'Held for questioning', plain: 'It could be honest, but it has warning signs.' },
  adjourned: { stamp: 'Court adjourned', plain: 'The AI judge did not answer, so this message has not had a real trial. The basic check found nothing, but it misses a lot.' },
  clear: { stamp: 'Case dismissed', plain: 'Nothing here matches a scam. That is not proof it is safe.' },
};
