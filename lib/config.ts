// The contract behind thin-ice-rust.vercel.app. Both ids are public. To run your
// own court, publish the contract and set these two in your environment.
export const NETWORK = 'testnet' as const;
export const GRPC_URL = 'https://fullnode.testnet.sui.io:443';
export const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0x9dbed959bbaa2396bc4b00d1c3ebc5fa843b3bfb770b3c3334d4e18563c6a365';
export const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID || '0xb5656db0dfff5646b6cc3aaef16c0e0515823ec9492d5ef13b45ac5e3e4e0f9f';
export const registryReady = Boolean(PACKAGE_ID && REGISTRY_ID);
export const WALRUS_PUBLISHER = 'https://publisher.walrus-testnet.walrus.space';
export const WALRUS_AGGREGATOR = 'https://aggregator.walrus-testnet.walrus.space';
export const explorer = (kind: 'tx' | 'account' | 'object', id: string) => `https://suiscan.xyz/${NETWORK}/${kind}/${id}`;
