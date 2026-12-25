// Filled in after the contract is published. The /setup page prints both ids.
export const NETWORK = 'testnet' as const;
export const GRPC_URL = 'https://fullnode.testnet.sui.io:443';
export const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '';
export const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID || '';
export const registryReady = Boolean(PACKAGE_ID && REGISTRY_ID);
export const WALRUS_PUBLISHER = 'https://publisher.walrus-testnet.walrus.space';
export const WALRUS_AGGREGATOR = 'https://aggregator.walrus-testnet.walrus.space';
export const explorer = (kind: 'tx' | 'account' | 'object', id: string) => `https://suiscan.xyz/${NETWORK}/${kind}/${id}`;
