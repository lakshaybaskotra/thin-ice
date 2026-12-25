'use client';
import { useCurrentAccount } from '@mysten/dapp-kit-react';
import { useState } from 'react';
import { explorer, registryReady } from '@/lib/config';
import { fingerprint } from '@/lib/fingerprint';
import type { Link } from '@/lib/links';
import { redact } from '@/lib/redact';
import { toBits, type TacticId } from '@/lib/tactics';
import { reportTx, voteTx } from '@/lib/transactions';
import { ConnectButton, dAppKit, explain, Wallet } from './wallet';

interface Props { message: string; tactics: TacticId[]; links: Link[]; known?: string; }

function Form({ message, tactics, links, known }: Props) {
  const account = useCurrentAccount();
  const [text, setText] = useState(() => redact(message));
  const [state, setState] = useState<'' | 'storing' | 'signing'>('');
  const [error, setError] = useState('');
  const [digest, setDigest] = useState('');
  const domain = links.find((l) => l.kind !== 'official' && l.kind !== 'open')?.domain ?? '';

  async function publish() {
    setError('');
    try {
      const { id, sketch } = fingerprint(message);
      let tx;
      if (known) tx = voteTx(id, true);
      else {
        setState('storing');
        const response = await fetch('/api/evidence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, tactics, domain }) });
        const data = await response.json();
        if (!response.ok) { setError(data.error); return setState(''); }
        tx = reportTx({ patternId: id, sketch, tactics: toBits(tactics), domain, blobId: data.blobId });
      }
      setState('signing');
      const result = await dAppKit.signAndExecuteTransaction({ transaction: tx });
      if (result.FailedTransaction) throw new Error(result.FailedTransaction.status.error?.message ?? 'The network refused it.');
      setDigest(result.Transaction.digest);
    } catch (e) { setError(explain(e)); }
    setState('');
  }

  if (digest) return (
    <div className="report"><h3>Report published</h3>
      <p>Anyone who gets this message, or a reworded copy, will now see that it was reported.</p>
      <p><a href={explorer('tx', digest)} target="_blank" rel="noreferrer">See it on Sui</a></p></div>
  );
  if (!registryReady) return (
    <div className="report"><h3>Reporting is not set up yet</h3><p>The owner of this site still has to publish the Sui contract. Checking messages works without it.</p></div>
  );
  return (
    <div className="report">
      <h3>{known ? 'Add your report' : 'This will be public'}</h3>
      {known ? <p>This exact message is already listed. Your wallet will be counted as one more person who received it.</p> : <>
        <p>Names, handles, numbers and link paths were removed. Delete anything else you would not want online. It cannot be edited after you publish.</p>
        <label htmlFor="public-text">Public text</label>
        <textarea id="public-text" rows={5} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
        <p className="note">Your wallet address will be visible as the reporter. The text is kept on Walrus testnet for 53 days. The fingerprint used for matching stays on Sui.</p>
      </>}
      <div className="actions">
        <ConnectButton />
        {account && <button className="primary" disabled={state !== '' || (!known && !text.trim())} onClick={publish}>
          {state === 'storing' ? 'Saving to Walrus…' : state === 'signing' ? 'Approve in your wallet…' : known ? 'Add my report' : 'Publish report'}</button>}
      </div>
      <p role="alert" className="problem">{error}</p>
    </div>
  );
}

export default function Report(props: Props) { return <Wallet><Form {...props} /></Wallet>; }
