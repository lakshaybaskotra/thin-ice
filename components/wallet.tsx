'use client';
import { createDAppKit, DAppKitProvider } from '@mysten/dapp-kit-react';
import { ConnectButton } from '@mysten/dapp-kit-react/ui';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { GRPC_URL, NETWORK } from '@/lib/config';

export const dAppKit = createDAppKit({
  networks: [NETWORK],
  createClient: (network) => new SuiGrpcClient({ network, baseUrl: GRPC_URL }),
});
declare module '@mysten/dapp-kit-react' { interface Register { dAppKit: typeof dAppKit; } }

export const Wallet = ({ children }: { children: React.ReactNode }) => <DAppKitProvider dAppKit={dAppKit}>{children}</DAppKitProvider>;
export { ConnectButton };

/** Turns a wallet or contract error into something a person can act on. */
export function explain(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  if (/reject|denied|cancel/i.test(text)) return 'You cancelled in your wallet. Nothing was published.';
  if (/EAlreadyVoted|already voted/i.test(text)) return 'This wallet already voted on this message.';
  if (/EPatternExists|already exists/i.test(text)) return 'Someone reported this moments ago. Check the message again to add your report to theirs.';
  if (/gas|insufficient|balance/i.test(text)) return 'This wallet has no testnet SUI for the network fee. Get some free at faucet.sui.io, then try again.';
  return `It did not go through: ${text.slice(0, 160)}`;
}
