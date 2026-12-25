'use client';
import { useEffect, useState } from 'react';
import { drawRuling, type Ruling } from '@/lib/card';

export function Share(props: Ruling) {
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let url = '';
    const judge = document.querySelector<SVGElement>('svg.judge');
    if (judge) drawRuling(props, judge, location.host).then((blob) => {
      url = URL.createObjectURL(blob); setCard({ url, file: new File([blob], 'thin-ice-ruling.png', { type: 'image/png' }) });
    }).catch(() => setNote('The picture could not be drawn here. You can still copy the text.'));
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.judge, props.caseName]);

  const text = `${props.guilty ? 'I took a scam DM to court. The judge is a penguin.' : 'I put a DM on trial. The judge is a penguin.'}\n\nSentence: ${props.sentence}`;
  const canShare = card && typeof navigator.canShare === 'function' && navigator.canShare({ files: [card.file] });

  return (
    <div className="share">
      <h3>The official ruling</h3>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {card && <img src={card.url} width={1200} height={675} alt={`Ruling: ${props.stamp}. ${props.judge} Sentence: ${props.sentence}`} />}
      <div className="actions">
        {canShare && <button className="primary" onClick={() => navigator.share({ files: [card.file], text: `${text}\n${location.origin}` }).catch(() => {})}>Share the ruling</button>}
        {card && <a className={canShare ? 'quiet' : 'primary'} href={card.url} download="thin-ice-ruling.png">Save the picture</a>}
        <a className="quiet" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?${new URLSearchParams({ text, url: typeof location === 'undefined' ? '' : location.origin })}`}>Post on X</a>
      </div>
      <p className="note">{note || 'X cannot attach the picture for you. Save it first, then add it to your post.'}</p>
    </div>
  );
}
