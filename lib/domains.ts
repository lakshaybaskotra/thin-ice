// Sites Thin Ice treats as official. Keep this list short and check a site
// yourself before adding it: everything here is trusted when it appears in a message.
export const OFFICIAL: Record<string, string> = {
  'sui.io': 'Sui', 'mystenlabs.com': 'Mysten Labs', 'slush.app': 'Slush', 'suins.io': 'SuiNS',
  'walrus.xyz': 'Walrus', 'wal.app': 'Walrus', 'deepbook.tech': 'DeepBook', 'lofitheyeti.com': 'Lofi',
  'phantom.com': 'Phantom', 'phantom.app': 'Phantom', 'nightly.app': 'Nightly', 'ledger.com': 'Ledger',
  'cetus.zone': 'Cetus', 'suilend.fi': 'Suilend', 'naviprotocol.io': 'NAVI', 'scallop.io': 'Scallop',
  'metamask.io': 'MetaMask', 'binance.com': 'Binance', 'coinbase.com': 'Coinbase',
  'bluefin.io': 'Bluefin', 'suiscan.xyz': 'Suiscan', 'suivision.xyz': 'SuiVision',
};

// Names scammers borrow. Suiet has no entry above on purpose: the wallet shut
// down in November 2026, so its old domain should not be trusted forever.
export const BRANDS: Record<string, string> = {
  slush: 'Slush', suiet: 'Suiet', phantom: 'Phantom', suins: 'SuiNS', walrus: 'Walrus', deepbook: 'DeepBook',
  lofitheyeti: 'Lofi', lofi: 'Lofi', nightly: 'Nightly', ledger: 'Ledger', cetus: 'Cetus', suilend: 'Suilend',
  naviprotocol: 'NAVI', scallop: 'Scallop', bluefin: 'Bluefin', suiscan: 'Suiscan', suivision: 'SuiVision',
  mystenlabs: 'Mysten Labs', mysten: 'Mysten Labs', metamask: 'MetaMask', binance: 'Binance', coinbase: 'Coinbase',
};

// Ordinary words that happen to be one letter away from a name above.
export const REAL_WORDS = new Set([
  'flush', 'blush', 'plush', 'lush', 'slash', 'slosh', 'slushy', 'suits', 'ruins', 'skins', 'spins', 'sains', 'fetus', 'cetis',
  'ledge', 'ledgers', 'hedger', 'edger', 'lodger', 'phantoms', 'scallops', 'tightly', 'lightly', 'rightly', 'sightly', 'knightly',
  'finance', 'walruses', 'minting', 'listen',
]);

export const SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.ly', 'rb.gy', 'shorturl.at', 'rebrand.ly', 'ow.ly', 'tiny.cc', 'linktr.ee',
]);

// Anyone can publish on these, so the domain says nothing about the sender.
export const OPEN_HOSTS = new Set([
  't.me', 'telegram.me', 'discord.gg', 'discord.com', 'x.com', 'twitter.com', 'github.com', 'youtube.com', 'youtu.be',
  'docs.google.com', 'forms.gle', 'medium.com', 'notion.site', 'wa.me',
]);
