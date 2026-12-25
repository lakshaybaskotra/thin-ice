'use client';
import { useEffect, useRef, useState } from 'react';
import { explorer, KEPT_FOR, NETWORK, registryReady } from '@/lib/config';
import { fingerprint } from '@/lib/fingerprint';
import type { Link } from '@/lib/links';
import { goToCourt } from '@/lib/pass';
import { redact } from '@/lib/redact';
import { toHex } from '@/lib/registry';
import { toBits, type TacticId } from '@/lib/tactics';

interface Props { message: string; tactics: TacticId[]; links: Link[]; known?: string; }

export default function Report({ message, tactics, links, known }: Props) {
  const [text, setText] = useState(() => redact(message));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [digest, setDigest] = useState('');
  const form = useRef<HTMLDivElement>(null);
  // It opens far below the button that asked for it, so bring it into view.
  useEffect(() => { form.current?.scrollIntoView({ block: 'center' }); }, [digest]);
  const domain = links.find((l) => l.kind !== 'official' && l.kind !== 'open')?.domain ?? '';

  async function file() {
    setError(''); setBusy(true);
    try {
      const { id, sketch } = fingerprint(message);
      setDigest(await goToCourt(known ? { action: 'vote', patternId: known, guilty: true }
        : { action: 'file', patternId: toHex(id), sketch: toHex(sketch), tactics: toBits(tactics), tacticIds: tactics, domain, text }));
    } catch (e) { setError(e instanceof Error ? e.message : 'It did not go through. Try again in a minute.'); }
    setBusy(false);
  }

  if (digest) return (
    <div className="report" role="status" ref={form}><h3>{known ? 'Your vote counts' : 'Case filed'}</h3>
      <p>Anyone who gets this message, or a reworded copy, will now see it was already tried.</p>
      <p><a href={explorer('tx', digest)} target="_blank" rel="noreferrer">See it on Sui</a></p></div>
  );
  if (!registryReady) return (
    <div className="report"><h3>The court office is not open yet</h3><p>The owner of this site still has to publish the Sui contract. Trials work without it.</p></div>
  );
  return (
    <div className="report" ref={form}>
      <h3>{known ? 'Join this case' : 'This will be public'}</h3>
      {known ? <p>This exact message is already on file. Your vote counts you as one more person who got it.</p> : <>
        <p>Names, handles, numbers and link paths were removed. Delete anything else you would not want online. It cannot be edited after you file it.</p>
        <label htmlFor="public-text">Public text</label>
        <textarea id="public-text" rows={5} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
      </>}
      <p className="note">No wallet needed. Your browser signs with a throwaway key that holds no money, and the court pays the fee.{!known && ` The text is kept on Walrus ${NETWORK} for ${KEPT_FOR}. The fingerprint used for matching stays on Sui.`}</p>
      <div className="actions"><button className="primary" disabled={busy || (!known && !text.trim())} onClick={file}>{busy ? 'Filing on Sui…' : known ? 'Vote guilty' : 'File the case'}</button></div>
      <p role="alert" className="problem">{error}</p>
    </div>
  );
}
