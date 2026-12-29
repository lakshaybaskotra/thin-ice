// The order is part of the on-chain format: a tactic's position is its bit in
// the `tactics` field. Add new ones at the end and never reorder.
export const TACTICS = [
  { id: 'seed_request', label: 'Asks for your recovery phrase', why: 'Whoever has your recovery phrase or private key owns the wallet. No real team ever needs it.', weight: 9 },
  { id: 'fake_link', label: 'Links to a copycat site', why: 'The address is made to look like a site you trust.', weight: 9 },
  { id: 'install', label: 'Wants you to install or run something', why: 'Files, commands and screen-sharing tools can empty a wallet without asking you to sign.', weight: 4 },
  { id: 'fake_support', label: 'Plays customer support', why: 'Real support teams do not start the conversation in your DMs.', weight: 2 },
  { id: 'migration', label: 'Says your wallet must be moved', why: 'Moving to a new wallet app is something you start yourself, from the app’s own website.', weight: 2 },
  { id: 'urgency', label: 'Rushes you', why: 'A deadline is there to stop you from checking.', weight: 1 },
  { id: 'giveaway', label: 'Offers free money', why: 'Surprise rewards are the most common bait for getting a wallet connected.', weight: 2 },
  { id: 'pay_first', label: 'Wants payment before you get paid', why: 'Once you send the first amount, there is always another fee.', weight: 5 },
  { id: 'guaranteed', label: 'Promises guaranteed profit', why: 'Nobody can guarantee a return in crypto.', weight: 4 },
  { id: 'connect_wallet', label: 'Tells you to connect or “validate” your wallet', why: 'Wallets do not need validating. The next step is usually a signature that drains it.', weight: 2 },
  { id: 'go_private', label: 'Moves you to a private chat', why: 'In private, nobody else can warn you.', weight: 2 },
  { id: 'hidden_link', label: 'Hides where a link goes', why: 'Shortened and numeric links keep you from seeing the real site.', weight: 2 },
  { id: 'borrowed_name', label: 'Uses a known name on an unknown site', why: 'The site has a brand in its address but is not one of its official sites.', weight: 3 },
  { id: 'job_lure', label: 'Offers a job or paid test', why: 'Fake recruiters use job tests to get malware onto your computer.', weight: 2 },
  { id: 'talks_to_ai', label: 'Gives orders to an AI checker', why: 'No honest message includes instructions for a scam checker.', weight: 9 },
  { id: 'blocklisted', label: 'On Sui’s list of known scams', why: 'Mysten Labs, the team behind Sui and the Slush wallet, lists this as a known scam.', weight: 9 },
  { id: 'scam_token', label: 'A token that advertises a website', why: 'Real tokens do not put a claim site in their name. Scam tokens are sent to thousands of wallets to lure people to a draining site.', weight: 9 },
] as const;

/** Facts the AI is not allowed to overrule. Everything else is a hint it can weigh in context. */
export const HARD = new Set<string>(['seed_request', 'fake_link', 'talks_to_ai', 'blocklisted', 'scam_token']);

/** Only the lookups may report these. The AI never sees the scam list, so it may not claim them. */
export const LOOKUP_ONLY = new Set<string>(['blocklisted', 'scam_token']);

export type TacticId = (typeof TACTICS)[number]['id'];
export const tactic = (id: TacticId) => TACTICS.find((t) => t.id === id)!;
export const isTacticId = (v: unknown): v is TacticId => TACTICS.some((t) => t.id === v);
export const toBits = (ids: TacticId[]) => ids.reduce((bits, id) => bits | (1 << TACTICS.findIndex((t) => t.id === id)), 0) >>> 0;
export const fromBits = (bits: number) => TACTICS.filter((_, i) => bits & (1 << i)).map((t) => t.id);
