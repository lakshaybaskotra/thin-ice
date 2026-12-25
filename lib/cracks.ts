/** Same message, same cracks. */
export function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** One crack: a jagged line that starts wide at the impact and tapers to nothing. */
export function crack(x: number, y: number, angle: number, length: number, width: number, next: () => number): string[] {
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
