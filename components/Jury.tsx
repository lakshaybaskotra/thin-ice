'use client';
import { useEffect, useState } from 'react';
import { dayNumber, PER_DAY, roundsFor, type Round } from '@/lib/rounds';
import { Judge } from './Judge';

const KEY = 'jury-duty';
interface Saved { day: number; picks: boolean[]; streak: number; lastDone: number; }

const REMARK = [
  'The scammers would like to add you as a friend.', 'One right. A coin would have done better, and coins cannot read.', 'Two right. Please do not open your DMs unsupervised.',
  'Three right. You would lose only some of your money.', 'Four right. One scammer is still laughing.', 'All five. Justice Brrr almost smiled.',
];

export default function Jury() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [answered, setAnswered] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    const day = dayNumber();
    let old: Partial<Saved> = {};
    try { old = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* start fresh */ }
    const lastDone = Number(old.lastDone) || 0;
    setRounds(roundsFor(day));
    setSaved({ day, picks: old.day === day && Array.isArray(old.picks) ? old.picks.slice(0, PER_DAY) : [], lastDone, streak: lastDone >= day - 1 ? Number(old.streak) || 0 : 0 });
  }, []);

  if (!saved) return <p>Finding you a seat in the jury box…</p>;
  const { picks } = saved;
  const at = answered ? picks.length - 1 : picks.length;
  const right = picks.filter((pick, i) => pick === rounds[i].scam).length;

  function vote(guilty: boolean) {
    const next = { ...saved!, picks: [...picks, guilty] };
    if (next.picks.length === PER_DAY && next.lastDone !== next.day) { next.streak += 1; next.lastDone = next.day; }
    setSaved(next); setAnswered(true);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the game still works, it just forgets */ }
  }

  if (at >= PER_DAY) {
    const squares = picks.map((pick, i) => (pick === rounds[i].scam ? '🟩' : '🟥')).join('');
    const text = `Jury Duty, day ${saved.day}\n${squares} ${right} of ${PER_DAY}\nCan you spot the scams?`;
    return (
      <div className="result"><Judge mood={right === PER_DAY ? 'clear' : right >= 3 ? 'caution' : 'danger'} />
        <div><h2>{right} of {PER_DAY}</h2><p className="summary">{REMARK[right]}</p>
          <p className="squares" aria-label={`${right} right out of ${PER_DAY}`}>{squares}</p>
          <p>{saved.streak > 1 ? `You have served ${saved.streak} days in a row.` : 'Come back tomorrow for five new cases.'}</p>
          <div className="actions">
            <a className="primary" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?${new URLSearchParams({ text, url: `${location.origin}/jury` })}`}>Post my score on X</a>
            <button className="quiet" onClick={() => navigator.clipboard.writeText(`${text}\n${location.origin}/jury`).then(() => setNote('Copied.'), () => setNote('Your browser blocked copying.'))}>Copy my score</button>
          </div><p role="status" className="note">{note}</p></div></div>
    );
  }

  const round = rounds[at];
  const correct = answered && picks[at] === round.scam;
  return (
    <div className="round">
      <p className="note">Case {at + 1} of {PER_DAY}</p>
      <blockquote><strong>{round.from}</strong><p>{round.text}</p></blockquote>
      {!answered
        ? <div className="actions votes"><button className="guilty" onClick={() => vote(true)}>Guilty, it is a scam</button><button className="free" onClick={() => vote(false)}>Not guilty, it is fine</button></div>
        : <div className="reveal" role="status"><h2>{correct ? 'Correct.' : 'Wrong.'} {round.scam ? 'It is a scam.' : 'It is fine.'}</h2><p>{round.reveal}</p>
            <button className="primary" autoFocus onClick={() => setAnswered(false)}>{picks.length === PER_DAY ? 'See my score' : 'Next case'}</button></div>}
    </div>
  );
}
