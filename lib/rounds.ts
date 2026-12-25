export interface Round { from: string; text: string; scam: boolean; reveal: string; }

// All written for this game. Names of real projects appear because scammers use them.
export const ROUNDS: Round[] = [
  { from: 'Suiet Support Team', text: 'We are closing. Your tokens will be deleted in 24 hours. Send your 12 words so we can move them for you.', scam: true, reveal: 'Tokens live on Sui, not inside an app. A wallet closing cannot delete them, and nobody needs your 12 words.' },
  { from: 'Wallet help page', text: 'We are ending support for Sui. To keep using your tokens, import your own recovery phrase into another wallet app. We will never message you first.', scam: false, reveal: 'Boring, clear, and it asks you for nothing. That is what a real notice sounds like.' },
  { from: 'Sui Foundation 🎁', text: 'Send 50 SUI to this address and receive 100 SUI back. First 200 people only!', scam: true, reveal: 'If someone wants to give you 100, they do not need your 50 first.' },
  { from: 'Community mod', text: 'Reminder: mods never DM first. If someone messages you as "support", report them.', scam: false, reveal: 'A warning about scams is not a scam. Hug a mod today.' },
  { from: 'Emma, 24', text: 'Hi! Sorry, wrong number 😅 You seem nice though. Do you trade crypto? My uncle taught me a secret method.', scam: true, reveal: 'There is no wrong number, no Emma and no uncle. There is a man with 40 phones.' },
  { from: 'A friend', text: 'gm, are you coming to the meetup on Saturday? I can pick you up at 5.', scam: false, reveal: 'You have a friend with a car. Protect this relationship.' },
  { from: 'Game studio recruiter', text: 'We pay $300 a day to test our new game. Install the launcher and enter code TEST at the start.', scam: true, reveal: 'The game is called "Empty Wallet" and you are the final boss.' },
  { from: 'Project newsletter', text: 'Our new docs are live. No action needed. As always, type our address into your browser yourself.', scam: false, reveal: '"No action needed" are the three most honest words in crypto.' },
  { from: 'Airdrop Checker', text: 'You are eligible for 12,400 tokens! Connect your wallet and approve to claim. Closes tonight.', scam: true, reveal: 'You did nothing and won 12,400 tokens. What you approve is them leaving.' },
  { from: 'Exchange email', text: 'You signed in from a new device. If this was you, ignore this email. If not, open our app and change your password.', scam: false, reveal: 'It sends you to the app you already have, with no link to press. Good email.' },
  { from: 'Recovery Expert', text: 'I recovered 9 BTC for my last client. Pay a small fee first and I will get your stolen coins back.', scam: true, reveal: 'Being scammed twice is not a refund.' },
  { from: 'Discord bot', text: 'Verify you are human: press Windows+R, paste this line and hit Enter.', scam: true, reveal: 'Real checks ask you to find traffic lights, not to run commands on your computer.' },
  { from: 'Teammate', text: 'Can you review my pull request when you get time? No rush.', scam: false, reveal: '"No rush" has never appeared in a scam. It is also a lie, but a friendly one.' },
  { from: 'Signals VIP', text: '10% daily, guaranteed. We only accept 5 members because we like to keep it exclusive.', scam: true, reveal: 'At 10% a day, 1 SUI becomes over a thousand trillion in a year. They need your 20, though.' },
  { from: 'Wallet app', text: 'Update available. Get it from the app store on your phone, as usual.', scam: false, reveal: 'It points to the store, not to a file in a chat. Update away.' },
  { from: 'Helpful Stranger', text: 'I saw your question in the group. I had the same issue! Fill in this wallet sync form, it fixed mine.', scam: true, reveal: 'He watches the group for questions the way a seagull watches chips.' },
  { from: 'Event team', text: 'Your ticket for the Bengaluru meetup is confirmed. Show this email at the door. Entry is free.', scam: false, reveal: 'Free entry, probably free pizza. This is the good kind of free.' },
  { from: 'Mystery sender', text: 'Congrats, a free NFT is in your wallet. Visit the site written on it to turn it into 500 USDC.', scam: true, reveal: 'Surprise NFTs are flyers someone pushed under your door. Do not visit the flyer.' },
  { from: 'Tax Department?', text: 'Your crypto account is under investigation. Pay 0.8 ETH within 2 hours to avoid arrest.', scam: true, reveal: 'No tax office on earth works this fast.' },
  { from: 'Hackathon organizers', text: 'Submissions close at the end of the year. Use the form on our site. Entry is free.', scam: false, reveal: 'Legit. Also, have you submitted yet?' },
];

export const PER_DAY = 5;
/** Days since the game started, in the player's own time zone. */
export const dayNumber = (now = new Date()) => Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 24)) / 86_400_000);

/** Everyone gets the same five each day, and every card is used once before any repeats. */
export function roundsFor(day: number): Round[] {
  const days = ROUNDS.length / PER_DAY;
  const cycle = Math.floor((day - 1) / days);
  const order = ROUNDS.map((_, i) => i);
  let seed = (cycle + 11) * 48271;
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const start = (((day - 1) % days) + days) % days * PER_DAY;
  return order.slice(start, start + PER_DAY).map((i) => ROUNDS[i]);
}
