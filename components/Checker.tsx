'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { CheckResult } from '@/lib/check';
import { MIN_WORDS, wordCount } from '@/lib/fingerprint';
import { containsSecret } from '@/lib/secrets';
import { tactic, type TacticId } from '@/lib/tactics';
import { Floe } from './Floe';

const Report = dynamic(() => import('./Report'), { ssr: false, loading: () => <p>Loading…</p> });

type Result = CheckResult & { aiReady: boolean };
const LIMIT = 4000;

const EXAMPLES = [
  { name: 'Wallet shutdown DM', text: 'Hello, this is Suiet Support. Our wallet has shut down and your assets will be lost within 24 hours. Migrate now at suiet-migrate.app and enter your 12 word recovery phrase to restore your balance.' },
  { name: 'Surprise airdrop', text: 'You have been selected for the holder airdrop! Connect your wallet and claim 5,000 tokens at slush.app.claim-event.xyz before it expires today. Do not tell anyone in the group.' },
  { name: 'A real security warning', text: 'Reminder: we will never message you first, ask for your recovery phrase, or offer to move your assets for you. If someone does, report them.' },
];

const SIGN = {
  danger: { title: 'Stay off', text: 'This looks like a scam.' },
  caution: { title: 'Thin ice', text: 'It could be honest, but it has warning signs.' },
  clear: { title: 'No cracks found', text: 'Nothing here matches a scam. That is not proof it is safe.' },
};

const NEXT: Record<string, string[]> = {
  danger: ['Do not reply, click or sign anything.', 'Block and report the sender where you got it.'],
  caution: ['Find the project’s website yourself and ask there.', 'Do not use the links or contacts in this message.'],
  clear: ['If it later asks for money, a signature or your recovery phrase, check it again.'],
};

export function Checker() {
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'checking' | 'reading'>('');
  const [reporting, setReporting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const verdict = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (result) verdict.current?.focus({ preventScroll: window.innerWidth > 860 }); }, [result]);

  async function run(text: string) {
    const clean = text.trim();
    setError(''); setResult(null); setReporting(false);
    if (!clean) return setError('Paste a message first.');
    if (containsSecret(clean)) {
      setMessage('');
      return setError('That contained a recovery phrase or private key, so it was cleared and nothing was sent. If you ever shared it with someone, move your funds to a new wallet now.');
    }
    setMessage(clean); setBusy('checking');
    try {
      const response = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: clean }) });
      const data = await response.json();
      if (!response.ok) setError(data.error); else setResult(data);
    } catch { setError('Thin Ice could not be reached. Check your connection and try again.'); }
    setBusy('');
  }

  async function readScreenshot(image: File | undefined) {
    if (!image) return;
    setError(''); setBusy('reading');
    try {
      const { createWorker } = await import('tesseract.js');
      const here = `${location.origin}/ocr`;
      const worker = await createWorker('eng', 1, { workerPath: `${here}/worker.min.js`, corePath: here, langPath: here, workerBlobURL: false });
      const { data } = await worker.recognize(image);
      await worker.terminate();
      const text = data.text.replace(/\n{2,}/g, '\n').trim().slice(0, LIMIT);
      if (text) setMessage(text); else setError('No text was found in that picture. Try a sharper screenshot, or type the message.');
    } catch (e) { console.error(e); setError('That picture could not be read. Use a PNG or JPG, or type the message.'); }
    setBusy('');
    if (file.current) file.current.value = '';
  }

  const tactics = result ? ([...new Set(result.findings.map((f) => f.tactic))] as TacticId[]).sort((a, b) => tactic(b).weight - tactic(a).weight) : [];
  const top = result?.community[0];
  const canReport = result && result.level !== 'clear' && wordCount(message) >= MIN_WORDS;

  return (
    <>
      <section className="water">
        <div className="lead">
          <h1>Test the ice before you step on it</h1>
          <p>Paste a crypto message you are not sure about. Thin Ice shows what it is after, and can warn the next person who gets it.</p>
        </div>

        {!result ? (
          <form className="floe" onSubmit={(e) => { e.preventDefault(); run(message); }}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); readScreenshot(e.dataTransfer.files[0]); }}
            onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); readScreenshot(f); } }}>
            <label htmlFor="message">The message</label>
            <textarea id="message" rows={6} maxLength={LIMIT} value={message} onChange={(e) => setMessage(e.target.value)} disabled={busy !== ''}
              placeholder="Paste the DM, email or link here. You can paste a screenshot too." aria-describedby="problem" />
            <div className="actions">
              <button className="primary" disabled={busy !== ''}>{busy === 'checking' ? 'Checking…' : 'Check it'}</button>
              <button type="button" className="quiet" disabled={busy !== ''} onClick={() => file.current?.click()}>{busy === 'reading' ? 'Reading the picture…' : 'Read a screenshot'}</button>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => readScreenshot(e.target.files?.[0])} />
            </div>
          </form>
        ) : (
          <Floe message={message} findings={result.findings} level={result.level} />
        )}
        <p id="problem" role="alert" className="problem">{error}</p>

        {!result ? (
          <div className="examples"><span>Or try one:</span>
            {EXAMPLES.map((e) => <button key={e.name} disabled={busy !== ''} onClick={() => run(e.text)}>{e.name}</button>)}
          </div>
        ) : (
          <button className="again" onClick={() => { setResult(null); setMessage(''); setReporting(false); }}>Check another message</button>
        )}
      </section>

      {result && (
        <section className="land verdict">
          <div className={`sign ${result.level}`}>
            <h2 ref={verdict} tabIndex={-1}>{SIGN[result.level].title}</h2>
            <p>{SIGN[result.level].text}</p>
          </div>
          <div className="reasons">
            {result.ai
              ? <p className="summary">{result.ai.summary}</p>
              : <p className="note">{result.aiReady ? 'The AI did not answer, so this is a basic check only.' : 'The AI is switched off here, so this is a basic check only.'} It can miss scams that use unusual wording.</p>}
            {tactics.length > 0 && <ul>{tactics.map((id) => {
              const found = result.findings.filter((f) => f.tactic === id);
              return <li key={id}><h3>{tactic(id).label}</h3><p>{found[0].why ?? tactic(id).why}</p></li>;
            })}</ul>}
            {top && <p className="community"><strong>{top.reports} {top.reports === 1 ? 'wallet has' : 'wallets have'} reported this.</strong>{' '}
              {top.similarity === 1 ? 'It is the same message.' : top.sameDomain ? 'It uses the same site.' : `It is ${Math.round(top.similarity * 100)}% similar to a reported scam.`}
              {top.disputes > 0 && ` ${top.disputes} disagreed.`}</p>}
          </div>
          <div className="next">
            <h3>What to do now</h3>
            <ul>{NEXT[result.level].map((t) => <li key={t}>{t}</li>)}</ul>
            {canReport && !reporting && <button className="primary" onClick={() => setReporting(true)}>Warn the next person</button>}
          </div>
          {canReport && reporting && <Report message={message} tactics={tactics} links={result.links} known={result.community.find((m) => m.similarity === 1)?.patternId} />}
        </section>
      )}
    </>
  );
}
