import { SuiGrpcClient } from '@mysten/sui/grpc';
import { clerk } from '@/lib/clerk';
import { GRPC_URL, NETWORK, PACKAGE_ID } from '@/lib/config';
import { refusal } from '@/lib/limit';
import { lockTx } from '@/lib/transactions';

// One-time: gives up the right to upgrade this site's own contract. It can only
// ever do that, so it is safe for anyone to call, and does nothing the second time.
export async function POST(request: Request) {
  const no = refusal(request);
  if (no) return no;
  const key = clerk();
  if (!key) return Response.json({ error: 'No clerk' }, { status: 503 });
  const client = new SuiGrpcClient({ network: NETWORK, baseUrl: GRPC_URL });
  const owner = key.toSuiAddress();
  const page = await client.listOwnedObjects({ owner, type: '0x2::package::UpgradeCap', include: { content: true } });
  const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const cap = page.objects.find((o) => hex(o.content.slice(32, 64)) === PACKAGE_ID.slice(2));
  if (!cap) return Response.json({ locked: true, already: true });
  const sent = await key.signAndExecuteTransaction({ transaction: lockTx(owner, cap.objectId), client });
  if (sent.FailedTransaction) return Response.json({ error: sent.FailedTransaction.status.error?.message }, { status: 502 });
  return Response.json({ locked: true, cap: cap.objectId, digest: sent.Transaction!.digest });
}
