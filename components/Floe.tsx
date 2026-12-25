'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Finding } from '@/lib/rules';
import type { Level } from '@/lib/verdict';

/** Same message, same cracks. */
function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** One crack: a jagged line that starts wide at the impact and tapers to nothing. */
function crack(x: number, y: number, angle: number, length: number, width: number, next: () => number): string[] {
  const points: [number, number][] = [[x, y]];
  const steps = Math.max(4, Math.round(length / 26));
  const out: string[] = [];
  let a = angle;
  for (let i = 1; i <= steps; i++) {
    a = angle + (next() - 0.5) * 1.25;
    const step = (length / steps) * (0.65 + next() * 0.7);
    const [px, py] = points[i - 1];
    points.push([px + Math.cos(a) * step, py + Math.sin(a) * step]);
    if (width > 2.2 && i > 1 && i < steps - 1 && next() > 0.66)
      out.push(...crack(points[i][0], points[i][1], a + (next() > 0.5 ? 0.9 : -0.9), length * 0.32, width * 0.45, next));
  }
  const side = (sign: number) => points.map(([px, py], i) => {
    const w = (width / 2) * (1 - i / steps) * (0.7 + next() * 0.6);
    return `${(px - Math.sin(angle) * w * sign).toFixed(1)} ${(py + Math.cos(angle) * w * sign).toFixed(1)}`;
  });
  out.push(`M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`);
  return out;
}

export function Floe({ message, findings, level }: { message: string; findings: Finding[]; level: Level }) {
  const slab = useRef<HTMLDivElement>(null);
  const [cracks, setCracks] = useState<{ d: string; delay: number }[]>([]);

  // Overlapping highlights would nest badly, so the first one wins.
  const marks: Finding[] = [];
  for (const f of findings) if (f.span[0] >= (marks.at(-1)?.span[1] ?? 0)) marks.push(f);

  useLayoutEffect(() => {
    const el = slab.current;
    if (!el) return;
    const draw = () => {
      const box = el.getBoundingClientRect();
      const reach = Math.hypot(box.width, box.height) * (level === 'danger' ? 0.62 : 0.2);
      const next = random(message.length * 7919 + findings.length);
      setCracks(level === 'clear' ? [] : [...el.querySelectorAll('mark')].slice(0, 5).flatMap((mark, i, all) => {
        const r = mark.getClientRects()[0];
        const arms = all.length > 2 ? 3 : 5;
        const turn = next() * Math.PI;
        return Array.from({ length: arms }, (_, k) => {
          const angle = turn + (k / arms) * Math.PI * 2 + (next() - 0.5) * 0.5;
          const x = r.left - box.left + r.width / 2 + Math.cos(angle) * r.width * 0.5;
          const y = r.top - box.top + r.height / 2 + Math.sin(angle) * r.height * 0.55;
          return crack(x, y, angle, reach * (0.5 + next() * 0.6), level === 'danger' ? 7 : 3, next).map((d) => ({ d, delay: i * 90 }));
        }).flat();
      }));
    };
    draw();
    document.fonts?.ready.then(draw);
    const watch = new ResizeObserver(draw);
    watch.observe(el);
    return () => watch.disconnect();
  }, [message, findings, level]);

  const parts: React.ReactNode[] = [];
  let at = 0;
  marks.forEach((f, i) => {
    parts.push(message.slice(at, f.span[0]), <mark key={i}>{message.slice(...f.span)}</mark>);
    at = f.span[1];
  });
  parts.push(message.slice(at));

  return (
    <div className={`floe checked ${level}`} ref={slab}>
      <svg className="cracks" aria-hidden="true">
        {cracks.map((c, i) => <path key={i} d={c.d} style={{ animationDelay: `${c.delay}ms` }} />)}
      </svg>
      <p className="message"><span>{parts}</span></p>
    </div>
  );
}
