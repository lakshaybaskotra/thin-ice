import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import type { Transaction } from '@mysten/sui/transactions';
import { GRPC_URL, NETWORK, registryReady, WALRUS_EPOCHS, WALRUS_PUBLISHER } from './config';
import { redact } from './redact';
import { isTacticId } from './tactics';

// The court clerk pays the network fee so that visitors need no wallet and no
// coins. It only ever signs transactions built here, and only while they are cheap.
export function clerk(): Ed25519Keypair | null {
  const secret = process.env.COURT_KEY;
  if (!secret || !registryReady) return null;
  try { return Ed25519Keypair.fromSecretKey(secret); } catch { console.error('COURT_KEY is not a valid Sui key.'); return null; }
}

/** The most one filing may cost, in MIST. A normal one is far below this. */
const MAX_FEE = 50_000_000n;

/** Two filings at once must not use the same coin, so they wait for each other. */
let queue: Promise<unknown> = Promise.resolve();

export function sponsor(tx: Transaction, sender: string, key: Ed25519Keypair): Promise<{ bytes: string; signature: string }> {
  const job = queue.then(async () => {
    tx.setSender(sender);
    tx.setGasOwner(key.toSuiAddress());
    const client = new SuiGrpcClient({ network: NETWORK, baseUrl: GRPC_URL });
    const bytes = await tx.build({ client });
    const budget = BigInt(tx.getData().gasData.budget ?? 0);
    if (budget > MAX_FEE) throw new Error(`Refused to pay ${budget} MIST for one filing`);
    return key.signTransaction(bytes);
  });
  queue = job.catch(() => {});
  return job;
}

export async function storeEvidence(text: string, tactics: unknown, domain: string): Promise<string> {
  if (!WALRUS_PUBLISHER) throw new Error('Walrus publisher is not set');
  const evidence = { format: 'thin-ice/1', text: redact(text), tactics: Array.isArray(tactics) ? tactics.filter(isTacticId) : [], domain };
  const response = await fetch(`${WALRUS_PUBLISHER}/v1/blobs?epochs=${WALRUS_EPOCHS}&permanent=true`, {
    method: 'PUT', headers: process.env.WALRUS_PUBLISHER_TOKEN ? { authorization: `Bearer ${process.env.WALRUS_PUBLISHER_TOKEN}` } : {}, body: JSON.stringify(evidence), signal: AbortSignal.timeout(35_000),
  });
  if (!response.ok) throw new Error(`Walrus answered ${response.status}`);
  const data = await response.json();
  const blobId = data?.newlyCreated?.blobObject?.blobId ?? data?.alreadyCertified?.blobId;
  if (typeof blobId !== 'string') throw new Error('Walrus did not return a blob id');
  return blobId;
}
