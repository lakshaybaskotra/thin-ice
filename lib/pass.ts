import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { GRPC_URL, NETWORK } from './config';

export const suiClient = () => new SuiGrpcClient({ network: NETWORK, baseUrl: GRPC_URL });

const KEY = `court-pass${NETWORK === 'mainnet' ? '-mainnet' : ''}`;
let memory: Ed25519Keypair | null = null;

/**
 * A key made on the visitor's device the first time they file or vote.
 * It holds no money. It exists so that each browser counts once.
 */
export function courtPass(): Ed25519Keypair {
  if (memory) return memory;
  try { const saved = localStorage.getItem(KEY); if (saved) return (memory = Ed25519Keypair.fromSecretKey(saved)); } catch { /* make a new one */ }
  memory = new Ed25519Keypair();
  try { localStorage.setItem(KEY, memory.getSecretKey()); } catch { /* it lasts until the page closes */ }
  return memory;
}

const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

/** Asks the clerk to prepare and pay, signs with the court pass, and sends it to Sui. Returns the transaction digest. */
export async function goToCourt(request: Record<string, unknown>): Promise<string> {
  const pass = courtPass();
  const response = await fetch('/api/court', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...request, sender: pass.toSuiAddress() }) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  const bytes = fromBase64(data.bytes);
  const { signature } = await pass.signTransaction(bytes);
  const result = await suiClient().executeTransaction({ transaction: bytes, signatures: [signature, data.signature] });
  if (result.FailedTransaction) throw new Error('Sui turned the filing down, so nothing was published. Try again in a minute.');
  return result.Transaction.digest;
}
