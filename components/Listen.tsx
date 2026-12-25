'use client';
import { useEffect, useState } from 'react';
import type { Trial } from '@/lib/court';

/** Reads the trial aloud with the browser's own voice. Nothing is sent anywhere. */
export function Listen({ trial }: { trial: Trial }) {
  const [state, setState] = useState<'off' | 'ready' | 'talking'>('off');
  useEffect(() => { if ('speechSynthesis' in window) setState('ready'); return () => window.speechSynthesis?.cancel(); }, [trial]);

  function play() {
    speechSynthesis.cancel();
    if (state === 'talking') return setState('ready');
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang === 'en-IN') ?? voices.find((v) => v.lang.startsWith('en'));
    // The lawyer talks fast and high. The judge has all day.
    const lines: [string, number, number][] = [[trial.defence, 1.7, 1.15], [trial.judge, 0.55, 0.92], [`Sentence: ${trial.sentence}`, 0.45, 0.86]];
    lines.forEach(([text, pitch, rate], i) => {
      const line = Object.assign(new SpeechSynthesisUtterance(text), { pitch, rate, lang: voice?.lang ?? 'en-US' });
      if (voice) line.voice = voice;
      line.onerror = () => setState('ready');
      if (i === lines.length - 1) line.onend = () => setState('ready');
      speechSynthesis.speak(line);
    });
    setState('talking');
  }
  if (state === 'off') return null;
  return <button className="quiet listen" onClick={play}>{state === 'talking' ? 'Stop' : 'Hear the ruling'}</button>;
}
