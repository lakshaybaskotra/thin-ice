'use client';
import { useCallback, useEffect, useState } from 'react';
import { explorer, WALRUS_AGGREGATOR } from '@/lib/config';
import { redact } from '@/lib/redact';
import { fromBits, tactic } from '@/lib/tactics';
import { goToCourt } from '@/lib/pass';

interface Row { id: string; tactics: number; domain: string; blobId: string; reporter: string; createdMs: number; reports: number; disputes: number; }

function Item({ row, refresh }: { row: Row; refresh: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!/^[\w-]{20,64}$/.test(row.blobId)) return setText('');
    const stop = new AbortController();
    fetch(`${WALRUS_AGGREGATOR}/v1/blobs/${row.blobId}`, { signal: stop.signal })
      .then((r) => (r.ok && Number(r.headers.get('content-length') ?? 0) < 20_000 ? r.json() : null))
      // Anyone can file a case without going through this site, so clean the text again before showing it.
      .then((d) => setText(d?.format === 'thin-ice/1' && typeof d.text === 'string' ? redact(d.text) : ''))
      .catch(() => { if (!stop.signal.aborted) setText(''); });
    return () => stop.abort();
  }, [row.blobId]);

  async function vote(isScam: boolean) {
    setBusy(true); setStatus('');
    try {
      await goToCourt({ action: 'vote', patternId: row.id, guilty: isScam });
      setStatus('Your vote is on Sui.'); setTimeout(refresh, 2500);
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Your vote did not go through. Try again in a minute.'); }
    setBusy(false);
  }

  return (
    <li>
      <p className="quoted">{text === null ? 'Loading the text…' : text || 'The stored text has expired or could not be loaded.'}</p>
      <p className="tags">{fromBits(row.tactics).map((id) => <span key={id}>{tactic(id).label}</span>)}</p>
      <p className="meta">
        <strong>{row.reports} said guilty{row.disputes > 0 && `, ${row.disputes} said not guilty`}</strong>
        <time dateTime={new Date(row.createdMs).toISOString()}>First seen {new Date(row.createdMs).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</time>
        <a href={explorer('account', row.reporter)} target="_blank" rel="noreferrer">Who filed it</a>
      </p>
      <div className="actions">
        <button className="quiet" disabled={busy} onClick={() => vote(true)}>Guilty, I got it too</button>
        <button className="quiet" disabled={busy} onClick={() => vote(false)}>Not guilty</button>
      </div>
      <p role="status" className="note">{status}</p>
    </li>
  );
}

function List() {
  const [data, setData] = useState<{ ready: boolean; patterns: Row[] } | null>(null);
  const [error, setError] = useState('');
  const load = useCallback((fresh = false) => {
    fetch(`/api/patterns${fresh ? '?fresh' : ''}`).then(async (r) => { const d = await r.json(); if (r.ok) { setData(d); setError(''); } else setError(d.error); })
      .catch(() => setError('The list could not be loaded. Check your connection and reload the page.'));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <p role="alert" className="problem">{error}</p>;
  if (!data) return <p>Opening the case files on Sui…</p>;
  if (!data.ready) return <p>The Sui contract for this site has not been published yet, so there is nothing to list. Trials work without it.</p>;
  if (!data.patterns.length) return <p>No cases yet. Put a scam DM on trial and choose “File this case” to open the first one.</p>;
  return <><p className="note">Join the jury: one vote per case from each browser. No wallet needed.</p>
    <ul className="list">{data.patterns.filter((p) => p.disputes <= p.reports).map((p) => <Item key={p.id} row={p} refresh={() => load(true)} />)}</ul></>;
}

export default function Cases() { return <List />; }
