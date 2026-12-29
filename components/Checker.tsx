'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CheckResult } from '@/lib/check';
import type { Lookups } from '@/lib/blocklist';
import { SCAM_LIST_PAGE } from '@/lib/config';
import { VERDICT } from '@/lib/court';
import { BRANDS } from '@/lib/domains';
import { MIN_WORDS, wordCount } from '@/lib/fingerprint';
import { fold } from '@/lib/fold';
import { findLinks } from '@/lib/links';
import { containsSecret } from '@/lib/secrets';
import { tactic, type TacticId } from '@/lib/tactics';
import { Floe } from './Floe';
import { Judge } from './Judge';
import { Listen } from './Listen';
import { Share } from './Share';

const Report = dynamic(() => import('./Report'), { ssr: false, loading: () => <p>Loading…</p> });

type Result = CheckResult & { aiReady: boolean };
const LIMIT = 4000;

const EXAMPLES = [
  { name: 'Wallet support DM', text: 'Hello, this is Suiet Support. Our wallet has shut down and your assets will be lost within 24 hours. Migrate now at suiet-migrate.app and enter your 12 word recovery phrase to restore your balance.' },
  { name: 'Send 100, get 200', text: 'Send 100 SUI and receive 200 SUI back! Limited time event, first 50 people only. Do not tell anyone in the group.' },
  { name: 'Weird token in my wallet', text: 'This just showed up in my wallet, is it real? 0x0eb0ba056e1bc39a29ebf4699f096d1ba5ff13fbb393ee7e37c341c505d14424::youwon1000suiclaimyougainnowatwwwsuilotterycom::YOUWON1000SUICLAIMYOUGAINNOWATWWWSUILOTTERYCOM' },
  { name: 'An innocent message', text: 'gm! Are you coming to the community call tonight? We are showing the new demo, no need to prepare anything.' },
];

const WAITING = ['Justice Brrr is putting on his wig…', 'The lawyer is inventing an excuse…', 'The jury is asking for snacks…', 'Somebody is waking up the judge…'];

const NEXT: Record<string, string[]> = {
  danger: ['Do not reply, click or sign anything.', 'Block and report the sender where you got it.'],
  caution: ['Find the project’s website yourself and ask there.', 'Do not use the links or contacts in this message.'],
  adjourned: ['Try again in a minute.', 'Until then, treat it as suspicious: do not click, sign or send anything.'],
  clear: ['If it later asks for money, a signature or your recovery phrase, bring it back to court.'],
};

const TOKEN_TIP = 'Leave the token or NFT alone. Sitting in your wallet it cannot take anything. The danger is the site it points to and what that site asks you to sign.';

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

/** Says plainly what was checked against real data, and what could not be. */
function CheckedAgainst({ lookups }: { lookups: Lookups }) {
  const lines: string[] = [];
  if (lookups.linksChecked) lines.push(lookups.sites
    ? `Checked ${plural(lookups.linksChecked, 'link', 'links')} against ${plural(lookups.sites, 'known scam site', 'known scam sites')}.`
    : 'The scam site list could not be reached this time, so links were judged by how they are spelled.');
  if (lookups.idsChecked) lines.push(lookups.tokens
    ? `Checked ${plural(lookups.idsChecked, 'Sui id', 'Sui ids')} against ${plural(lookups.tokens, 'known scam token and NFT', 'known scam tokens and NFTs')}.`
    : 'The scam token list could not be reached this time.');
  if (!lines.length) return null;
  return <p className="checked">{lines.join(' ')} The list is <a href={SCAM_LIST_PAGE} target="_blank" rel="noreferrer">kept by Mysten Labs</a> for Sui wallets.</p>;
}

function nameCase(message: string, result: Result): string {
  if (result.level === 'clear') return result.ai ? 'The People v. An Innocent Message' : 'The People v. A Message Nobody Has Judged Yet';
  const claimed = result.ai?.pretendsToBe;
  const text = fold(message).text;
  if (result.findings.some((f) => f.tactic === 'scam_token') || (!claimed && result.findings.some((f) => f.tactic === 'blocklisted' && f.quote.startsWith('0x')))) return 'The People v. A Token Nobody Ordered';
  const brand = claimed && !findLinks(claimed).length ? claimed : Object.entries(BRANDS).find(([key]) => new RegExp(`\\b${key}\\b`).test(text))?.[1];
  return brand ? `The People v. Definitely Not ${brand}` : 'The People v. Some Guy in the DMs';
}

export function Checker() {
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'checking' | 'reading'>('');
  const [reporting, setReporting] = useState(false);
  const [waited, setWaited] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const verdict = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (result) { verdict.current?.focus({ preventScroll: true }); document.getElementById('court')?.scrollIntoView({ block: 'start' }); } }, [result]);

  function reset() {
    setResult(null); setMessage(''); setReporting(false); setError('');
    scrollTo(0, 0);
    requestAnimationFrame(() => document.getElementById('message')?.focus());
  }
  useEffect(() => { window.addEventListener('new-trial', reset); return () => window.removeEventListener('new-trial', reset); }, []);

  // Sharing a message from another app on a phone opens /?text=… (see app/manifest.ts).
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shared = [params.get('title'), params.get('text'), params.get('url')].filter(Boolean).join('\n').slice(0, LIMIT);
    if (!shared.trim()) return;
    history.replaceState(null, '', location.pathname); // keep the message out of the history and any copied link
    run(shared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (busy !== 'checking') return setWaited(0);
    const timer = setInterval(() => setWaited((n) => n + 1), 2600);
    return () => clearInterval(timer);
  }, [busy]);

  async function run(text: string) {
    const clean = text.trim();
    setError(''); setReporting(false);
    if (!clean) return setError('The court cannot try an empty message. Paste one first.');
    if (containsSecret(clean)) {
      setMessage(''); setResult(null);
      return setError('That contained a recovery phrase or private key, so it was cleared and nothing was sent. If you ever shared it with someone, move your funds to a new wallet now.');
    }
    setMessage(clean); setBusy('checking');
    try {
      const response = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: clean }) });
      const data = await response.json();
      if (!response.ok) setError(data.error); else setResult(data);
    } catch { setError('The court could not be reached. Check your connection and try again.'); }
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

  if (!result) return (
    <section className="water home">
      <div className="lead">
        <h1>Put that scam DM on trial</h1>
        <p>Paste a DM, a link or a strange token from your wallet. Thin Ice checks it against Sui’s list of known scams, AI reads the rest, and Justice Brrr hands down a sentence.</p>
      </div>
      <Judge mood={busy === 'checking' ? 'danger' : 'caution'} />
      <form className="floe" onSubmit={(e) => { e.preventDefault(); run(message); }}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); readScreenshot(e.dataTransfer.files[0]); }}
        onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); readScreenshot(f); } }}>
        <label htmlFor="message">The accused message</label>
        <textarea id="message" rows={5} maxLength={LIMIT} value={message} onChange={(e) => setMessage(e.target.value)} disabled={busy !== ''}
          placeholder="Paste the DM, email, link or token. You can paste a screenshot too." aria-describedby="problem" />
        <div className="actions">
          <button className="primary" disabled={busy !== ''}>{busy === 'checking' ? 'In session…' : 'Start the trial'}</button>
          <button type="button" className="quiet" disabled={busy !== ''} onClick={() => file.current?.click()}>{busy === 'reading' ? 'Reading the picture…' : 'Use a screenshot'}</button>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => readScreenshot(e.target.files?.[0])} />
        </div>
      </form>
      <p role="status" className="waiting">{busy === 'checking' && WAITING[waited % WAITING.length]}</p>
      <p id="problem" role="alert" className="problem">{error}</p>
      <div className="examples"><span>No scams today? Try one of ours:</span>
        {EXAMPLES.map((e) => <button key={e.name} disabled={busy !== ''} onClick={() => run(e.text)}>{e.name}</button>)}
      </div>
    </section>
  );

  const { level, trial } = result;
  const outcome = level === 'clear' && !result.ai ? 'adjourned' : level;
  const tactics = ([...new Set(result.findings.map((f) => f.tactic))] as TacticId[]).sort((a, b) => tactic(b).weight - tactic(a).weight);
  const top = result.community[0];
  const canReport = level !== 'clear' && wordCount(message) >= MIN_WORDS;
  const caseName = nameCase(message, result);

  return (
    <div id="court">
      <section className="water trial">
        <div className="ruling">
          <p className="case">{caseName}</p>
          <h1 ref={verdict} tabIndex={-1} className={`stamp ${outcome}`}>{VERDICT[outcome].stamp}</h1>
          <p className="plain-verdict">{VERDICT[outcome].plain}</p>
          <div className="actions">
            {canReport && <button className="primary light" onClick={() => { setReporting(true); document.querySelector('.report')?.scrollIntoView({ block: 'center' }); }}>File this case</button>}
            <button className="quiet" onClick={reset}>Try another message</button>
          </div>
        </div>
        <Judge mood={outcome === 'adjourned' ? 'caution' : level} />
        <Floe message={message} findings={result.findings} level={level} />
      </section>

      <section className="land hearing">
        <div className="evidence">
          <h2>{level === 'clear' ? 'What the court found' : 'The charges'}</h2>
          <CheckedAgainst lookups={result.lookups} />
          {result.ai ? <p className="summary">{result.ai.summary}</p>
            : <p className="note">{result.overruled ? 'The AI saw it differently, but the evidence below decides, so this ruling uses a stand-in script.' : result.aiReady ? 'The AI did not answer this time, so this is a basic check with a stand-in script.' : 'The AI is switched off here, so this is a basic check with a stand-in script.'}{!result.overruled && ' It can miss scams that use unusual wording.'}</p>}
          {tactics.length > 0 && <ol>{tactics.map((id) => {
            const f = result.findings.find((x) => x.tactic === id)!;
            return <li key={id}><h3>{tactic(id).label}</h3><q>{f.quote}</q><p>{f.why ?? tactic(id).why}</p></li>;
          })}</ol>}
          {top && <p className="community"><strong>{top.reports} {top.reports === 1 ? 'person has' : 'people have'} already reported this.</strong>{' '}
            {top.similarity === 1 ? 'It is the same message.' : top.sameDomain ? 'It uses the same site.' : `It is ${Math.round(top.similarity * 100)}% similar to one on file.`}
            {top.disputes > 0 && ` ${top.disputes} voted not guilty.`}</p>}
          <div className="next"><h3>What to do now</h3><ul>{NEXT[outcome].map((t) => <li key={t}>{t}</li>)}{result.findings.some((f) => f.quote.startsWith('0x')) && <li>{TOKEN_TIP}</li>}</ul>
            {level !== 'clear' && <p className="aid-link"><Link href="/help">Already clicked, signed or sent something? Get first aid.</Link></p>}</div>
        </div>
        <div className="transcript">
          <div className="lawyer"><h3>{level === 'danger' ? 'The scammer’s lawyer' : 'The message’s lawyer'}</h3><p>“{trial.defence}”</p></div>
          <div className="bench"><h3>Justice Brrr</h3><p>{trial.judge}</p></div>
          <div className="sentence"><h3>Sentence</h3><p>{trial.sentence}</p></div>
          <Listen trial={trial} />
        </div>
      </section>

      <section className="land after">
        {outcome !== 'adjourned' && <Share {...trial} caseName={caseName} stamp={VERDICT[outcome].stamp} guilty={level === 'danger'} />}
        <div className="file">
          {canReport && !reporting && <><h3>File the case for everyone</h3>
            <p>Put it on Sui, and the next person who gets this DM sees it was already tried, even if the scammer rewrites it.</p>
            <button className="primary" onClick={() => setReporting(true)}>File this case</button></>}
          {canReport && reporting && <Report message={message} tactics={tactics} links={result.links} known={result.community.find((m) => m.similarity === 1)?.patternId} />}
          {level !== 'clear' && !canReport && <><h3>File the case for everyone</h3><p>This message is too short to file. The court needs at least {MIN_WORDS} words, so it does not confuse one message with another. Paste the whole DM and run the trial again.</p></>}
          <button className="quiet" onClick={reset}>Next case, please</button>
        </div>
      </section>
    </div>
  );
}
