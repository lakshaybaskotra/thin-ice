'use client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { useEffect, useState } from 'react';
import { explorer, PACKAGE_ID, registryReady } from '@/lib/config';
import { testnet } from '@/lib/pass';
import { publishTx } from '@/lib/transactions';

const KEY = 'court-clerk';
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

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (saved) { setClerk(Ed25519Keypair.fromSecretKey(saved.secret)); setIds(saved.ids ?? null); }
    } catch { /* start fresh */ }
    // A rehearsal on the real network, with pretend money: does the contract publish, and what does it cost?
    if (registryReady) return;
    const nobody = `0x${'7'.repeat(64)}`;
    const rehearsal = publishTx(nobody);
    rehearsal.setSender(nobody);
    testnet().simulateTransaction({ transaction: rehearsal, include: { effects: true }, checksEnabled: false })
      .then((r) => {
        if (r.$kind === 'FailedTransaction') return setCost(`The rehearsal failed: ${r.FailedTransaction.status.error?.message ?? 'unknown reason'}`);
        const g = r.Transaction.effects.gasUsed;
        const total = BigInt(g.computationCost) + BigInt(g.storageCost);
        setNeeded(total + total / 10n + 300_000_000n);
        setCost(`Rehearsal passed. Publishing costs about ${sui(total)} testnet SUI (${sui(g.computationCost)} to run, ${sui(g.storageCost)} to store).`);
      }).catch((e) => setCost(`The rehearsal could not run: ${reason(e)}`));
  }, []);

  const save = (key: Ed25519Keypair, found: Ids | null) => localStorage.setItem(KEY, JSON.stringify({ secret: key.getSecretKey(), ids: found }));
  const address = clerk?.toSuiAddress() ?? '';

  async function check(owner = address) {
    setError('');
    try { setBalance((await testnet().getBalance({ owner })).balance.balance); } catch (e) { setError(`Could not read the balance: ${reason(e)}`); }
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
      const client = testnet();
      const tx = publishTx(address); tx.setSender(address);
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

  if (registryReady) return <p>The court office is open. It uses contract <a href={explorer('object', PACKAGE_ID)} target="_blank" rel="noreferrer"><code>{PACKAGE_ID}</code></a>.</p>;
  const funded = balance !== null && BigInt(balance) >= needed;
  return (
    <>
      <p className="note">{cost || 'Rehearsing on testnet…'}</p>
      <ol className="steps">
        <li><strong>Hire a clerk.</strong> This makes a testnet key in this browser. It pays the small fees for your visitors.
          {!clerk ? <div className="actions"><button className="primary" onClick={hire}>Hire the clerk</button></div> : <pre>{address}</pre>}</li>
        <li><strong>Send it testnet SUI.</strong> It needs at least {sui(needed)} SUI. Get some free at <a href={`https://faucet.sui.io/${address ? `?address=${address}` : ''}`} target="_blank" rel="noreferrer">faucet.sui.io</a>, or send it from inside your own wallet with the network set to Testnet. Do not connect the wallet to this site.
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
