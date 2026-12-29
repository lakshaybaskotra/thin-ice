// Everything that differs between networks lives here. Set NEXT_PUBLIC_SUI_NETWORK
// to "mainnet" to switch. Testnet is the default because its coins are free.
export const NETWORK: 'testnet' | 'mainnet' = process.env.NEXT_PUBLIC_SUI_NETWORK === 'mainnet' ? 'mainnet' : 'testnet';
const live = NETWORK === 'mainnet';

export const GRPC_URL = `https://fullnode.${NETWORK}.sui.io:443`;

// The contract behind thin-ice-rust.vercel.app. Both ids are public. To run your
// own court, publish the contract and set these two in your environment.
export const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || (live ? '' : '0x9dbed959bbaa2396bc4b00d1c3ebc5fa843b3bfb770b3c3334d4e18563c6a365');
export const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID || (live ? '' : '0xb5656db0dfff5646b6cc3aaef16c0e0515823ec9492d5ef13b45ac5e3e4e0f9f');
export const registryReady = Boolean(PACKAGE_ID && REGISTRY_ID);

export const WALRUS_AGGREGATOR = `https://aggregator.walrus-${NETWORK}.walrus.space`;
// Walrus has a free public publisher on testnet only. Mainnet storage is paid for,
// so there you run your own publisher and set these two on the server.
export const WALRUS_PUBLISHER = process.env.WALRUS_PUBLISHER_URL || (live ? '' : 'https://publisher.walrus-testnet.walrus.space');
export const WALRUS_EPOCHS = Number(process.env.WALRUS_EPOCHS) || (live ? 26 : 53);
/** How long evidence is kept, in words. An epoch is a day on testnet and two weeks on mainnet. */
export const KEPT_FOR = live ? 'about a year' : '53 days';

export const explorer = (kind: 'tx' | 'account' | 'object', id: string) => `https://suiscan.xyz/${NETWORK}/${kind}/${id}`;

/** Where the scam list Thin Ice checks comes from. */
export const SCAM_LIST_PAGE = 'https://github.com/MystenLabs/wallet_blocklist';
