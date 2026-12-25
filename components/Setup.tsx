'use client';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useState } from 'react';
import { NETWORK, PACKAGE_ID, registryReady } from '@/lib/config';
import { publishTx } from '@/lib/transactions';
import { ConnectButton, dAppKit, explain, Wallet } from './wallet';

function Steps() {
  const account = useCurrentAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ids, setIds] = useState<{ pkg: string; registry: string } | null>(null);

  async function publish() {
    if (!account) return;
    setBusy(true); setError('');
    try {
      const sent = await dAppKit.signAndExecuteTransaction({ transaction: publishTx(account.address) });
      if (sent.FailedTransaction) throw new Error(sent.FailedTransaction.status.error?.message ?? 'The network refused it.');
      const done = await dAppKit.getClient().waitForTransaction({ digest: sent.Transaction.digest, include: { effects: true, objectTypes: true } });
      if (done.FailedTransaction) throw new Error('The network refused it.');
      const { effects, objectTypes } = done.Transaction;
      const pkg = effects.changedObjects.find((o) => o.outputState === 'PackageWrite')?.objectId;
      const registry = Object.entries(objectTypes).find(([, type]) => type.endsWith('::registry::Registry'))?.[0];
      if (!pkg || !registry) throw new Error(`Published, but the ids could not be read. Look up transaction ${sent.Transaction.digest} on Suiscan.`);
      setIds({ pkg, registry });
    } catch (e) { setError(explain(e)); }
    setBusy(false);
  }

  return (
    <>
      {registryReady && <p>This site already uses contract <code>{PACKAGE_ID}</code>. Publishing again creates a separate, empty list.</p>}
      <ol className="steps">
        <li>Switch your wallet to {NETWORK} and get free test SUI at <a href="https://faucet.sui.io" target="_blank" rel="noreferrer">faucet.sui.io</a>.</li>
        <li><p>Connect it and publish.</p><div className="actions"><ConnectButton />{account && !ids && <button className="primary" disabled={busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish the contract'}</button>}</div></li>
        <li>Add the two lines that appear here to your host’s environment variables, then redeploy.
          {ids && <pre>{`NEXT_PUBLIC_PACKAGE_ID=${ids.pkg}\nNEXT_PUBLIC_REGISTRY_ID=${ids.registry}`}</pre>}</li>
      </ol>
      <p role="alert" className="problem">{error}</p>
    </>
  );
}
export default function Setup() { return <Wallet><Steps /></Wallet>; }
