'use client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { useEffect, useState } from 'react';
import { explorer, NETWORK, PACKAGE_ID, registryReady } from '@/lib/config';
import { suiClient } from '@/lib/pass';
import { lockTx, publishTx } from '@/lib/transactions';

const KEY = `court-clerk${NETWORK === 'mainnet' ? '-mainnet' : ''}`;
const real = NETWORK === 'mainnet';
const sui = (mist: string | bigint) => (Number(mist) / 1e9).toLocaleString(undefined, { maximumFractionDigits: 3 });
const reason = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);
type Ids = { pkg: string; registry: string };

export default function Setup() {
  const [clerk, setClerk] = useState<Ed25519Keypair | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [cost, setCost] = useState('');
  // What publishing takes, plus some left over to pay visitors' fees.
  const [needed, setNeeded] = useState(1_600_000_000n);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [ids, setIds] = useState<Ids | null>(null);
  const [office, setOffice] = useState<{ open: boolean; clerk?: string; balance?: string; fee?: string } | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (saved) { setClerk(Ed25519Keypair.fromSecretKey(saved.secret)); setIds(saved.ids ?? null); }
    } catch { /* start fresh */ }
    // A rehearsal on the real network, with pretend money: does the contract publish, and what does it cost?
    if (registryReady) { fetch('/api/court').then((r) => r.json()).then(setOffice).catch(() => setError('Could not reach the court office. Reload the page.')); return; }
    const nobody = `0x${'7'.repeat(64)}`;
    const rehearsal = publishTx(nobody);
    suiClient().simulateTransaction({ transaction: rehearsal, include: { effects: true }, checksEnabled: false })
      .then((r) => {
        if (r.$kind === 'FailedTransaction') return setCost(`The rehearsal failed: ${r.FailedTransaction.status.error?.message ?? 'unknown reason'}`);
        const g = r.Transaction.effects.gasUsed;
        const total = BigInt(g.computationCost) + BigInt(g.storageCost);
        setNeeded(total + total / 10n + 300_000_000n);
        setCost(`Rehearsal passed. Publishing costs about ${sui(total)} SUI (${sui(g.computationCost)} to run, ${sui(g.storageCost)} to store).`);
      }).catch((e) => setCost(`The rehearsal could not run: ${reason(e)}`));
  }, []);

  // A contract published by an older version of this page can still be upgraded by the clerk.
  const [cap, setCap] = useState<string | null>(null);
  useEffect(() => {
    if (!registryReady || !clerk) return;
    suiClient().listOwnedObjects({ owner: clerk.toSuiAddress(), type: '0x2::package::UpgradeCap', include: { content: true } }).then((page) => {
      // An UpgradeCap starts with its own id, followed by the id of the package it controls.
      const wanted = PACKAGE_ID.slice(2);
      const mine = page.objects.find((o) => Array.from(o.content.slice(32, 64), (b) => b.toString(16).padStart(2, '0')).join('') === wanted);
      setCap(mine?.objectId ?? null);
    }).catch(() => { /* the rest of the page still works */ });
  }, [clerk]);

  async function lock() {
    if (!clerk || !cap) return;
    setBusy(true); setError('');
    try {
      const sent = await clerk.signAndExecuteTransaction({ transaction: lockTx(address, cap), client: suiClient() });
      if (sent.FailedTransaction) throw new Error(sent.FailedTransaction.status.error?.message ?? 'The network refused it.');
      setCap(null); setNote('Locked. Nobody can change this contract any more.');
    } catch (e) { setError(`It was not locked. ${reason(e)}`); }
    setBusy(false);
  }

  const save = (key: Ed25519Keypair, found: Ids | null) => localStorage.setItem(KEY, JSON.stringify({ secret: key.getSecretKey(), ids: found }));
  const address = clerk?.toSuiAddress() ?? '';

  async function check(owner = address) {
    setError('');
    try { setBalance((await suiClient().getBalance({ owner })).balance.balance); } catch (e) { setError(`Could not read the balance: ${reason(e)}`); }
  }
  useEffect(() => { if (address) check(address); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [address]);

  function hire() {
    const key = new Ed25519Keypair();
    try { save(key, null); } catch { return setError('Your browser is not letting this page save anything. Leave private browsing and try again.'); }
    setClerk(key);
  }

  async function publish() {
    if (!clerk) return;
    setBusy(true); setError('');
    try {
      const client = suiClient();
      const tx = publishTx(address);
      const sent = await clerk.signAndExecuteTransaction({ transaction: tx, client });
      if (sent.FailedTransaction) throw new Error(sent.FailedTransaction.status.error?.message ?? 'The network refused it.');
      const done = await client.waitForTransaction({ digest: sent.Transaction!.digest, include: { effects: true, objectTypes: true } });
      const t = done.Transaction ?? done.FailedTransaction!;
      const pkg = t.effects.changedObjects.find((o) => o.outputState === 'PackageWrite')?.objectId;
      const registry = Object.entries(t.objectTypes).find(([, type]) => type.endsWith('::registry::Registry'))?.[0];
      if (!pkg || !registry) throw new Error(`Published, but the ids could not be read. Transaction: ${t.digest}`);
      save(clerk, { pkg, registry }); setIds({ pkg, registry });
    } catch (e) { setError(`It was not published. ${reason(e)}`); }
    check(); setBusy(false);
  }

  const copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => setNote(done), () => setNote('Your browser blocked copying. Click the page once and try again.'));

  if (registryReady) {
    const contract = <a href={explorer('object', PACKAGE_ID)} target="_blank" rel="noreferrer">contract on Sui</a>;
    if (!office) return <p>{error || 'Checking the court office…'}</p>;
    if (office.open) {
      const left = office.balance && office.fee && BigInt(office.fee) > 0n ? Number(BigInt(office.balance) / BigInt(office.fee)) : null;
      return <><p>The court office is open. See the {contract}.</p>{office.clerk && <p>The clerk has {sui(office.balance ?? '0')} SUI{left !== null && `, enough for about ${left.toLocaleString()} filings`}. {real ? `Top it up by sending SUI to ${office.clerk}.` : <>Top it up free at <a href={`https://faucet.sui.io/?address=${office.clerk}`} target="_blank" rel="noreferrer">faucet.sui.io</a>.</>}</p>}
        {cap && <><h2>Lock the contract</h2><p>Right now the clerk’s key could still replace this contract with a new version. Locking it gives that up for ever, so the promise that nobody can change a case is really true. This cannot be undone. Filing keeps working.</p>
          <div className="actions"><button className="primary" disabled={busy} onClick={lock}>{busy ? 'Locking…' : 'Lock it for ever'}</button></div></>}
        <p role="status" className="note">{note}</p><p role="alert" className="problem">{error}</p></>;
    }
    return <>
      <p>The {contract} is published. One thing is left: the clerk’s key.</p>
      {clerk ? <ol className="steps">
        <li>Copy the key.<div className="actions"><button className="primary" onClick={() => copy(`COURT_KEY=${clerk.getSecretKey()}`, 'Copied. It is a secret, so paste it only into Vercel and do not screenshot it.')}>Copy the clerk’s key</button></div></li>
        <li>In Vercel, open this project’s Environment Variables, add a new one, click the Key box and paste. Then save and redeploy.</li>
      </ol> : <p>The key is in the browser that published the contract. Open this page there.</p>}
      <p role="status" className="note">{note}</p></>;
  }
  const funded = balance !== null && BigInt(balance) >= needed;
  return (
    <>
      <p className="note">{cost || `Rehearsing on ${NETWORK}…`}</p>
      <ol className="steps">
        <li><strong>Hire a clerk.</strong> This makes a new key in this browser. It pays the small fees for your visitors.
          {!clerk ? <div className="actions"><button className="primary" onClick={hire}>Hire the clerk</button></div> : <pre>{address}</pre>}</li>
        <li><strong>Send it SUI.</strong> It needs at least {sui(needed)} SUI on {NETWORK}. {real ? 'This is real money, and it cannot be refunded once spent. ' : 'It is free at '}{!real && <a href={`https://faucet.sui.io/${address ? `?address=${address}` : ''}`} target="_blank" rel="noreferrer">faucet.sui.io</a>}{!real && ', or '}{real ? 'Send' : 'send'} it from inside your own wallet with the network set to {NETWORK}. Do not connect the wallet to this site.
          {clerk && <div className="actions"><button className="quiet" onClick={() => copy(address, 'Address copied.')}>Copy the address</button><button className="quiet" onClick={() => check()}>Check the balance</button><span>{balance === null ? '' : `${sui(balance)} SUI`}</span></div>}</li>
        <li><strong>Publish the contract.</strong>
          {clerk && !ids && <div className="actions"><button className="primary" disabled={busy || !funded} onClick={publish}>{busy ? 'Publishing…' : 'Publish'}</button>{!funded && <span className="note">Needs at least {sui(needed)} SUI first.</span>}</div>}
          {ids && <pre>{`Package   ${ids.pkg}\nRegistry  ${ids.registry}`}</pre>}</li>
        <li><strong>Open the office.</strong> In Vercel, open Environment Variables, add a new one, and paste into the Key box. Vercel splits it into three variables. Save, then redeploy.
          {ids && clerk && <div className="actions"><button className="primary" onClick={() => copy(`NEXT_PUBLIC_PACKAGE_ID=${ids.pkg}\nNEXT_PUBLIC_REGISTRY_ID=${ids.registry}\nCOURT_KEY=${clerk.getSecretKey()}`, 'Copied. One of the lines is a secret key, so paste it only into Vercel and do not screenshot it.')}>Copy the settings</button></div>}</li>
      </ol>
      <p role="status" className="note">{note}</p>
      <p role="alert" className="problem">{error}</p>
    </>
  );
}
