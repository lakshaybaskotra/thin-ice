import type { Trial } from './court';
import { crack, random } from './cracks';

export interface Ruling extends Trial { caseName: string; stamp: string; guilty: boolean; }

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []; let line = '';
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) { lines.push(line); line = word; } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

async function picture(svg: SVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGElement;
  copy.setAttribute('width', '600'); copy.setAttribute('height', '500');
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}

/** Draws the ruling people share. 1200 x 675 fits X without cropping. */
export async function drawRuling(r: Ruling, judge: SVGElement, site: string): Promise<Blob> {
  const [face] = await Promise.all([picture(judge), document.fonts.load('900 60px Overpass'), document.fonts.load('700 30px Overpass')]);
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 675;
  const ctx = canvas.getContext('2d')!;
  const font = (weight: number, size: number) => { ctx.font = `${weight} ${size}px Overpass, sans-serif`; };
  ctx.fillStyle = '#0d3541'; ctx.fillRect(0, 0, 1200, 675);

  ctx.fillStyle = '#bcd3d8'; font(700, 30);
  let name = r.caseName;
  while (ctx.measureText(name).width > 720) name = `${name.slice(0, -2).trimEnd()}…`;
  ctx.fillText(name, 56, 74);

  // The judge's words, as large as they fit.
  let size = 62; let lines: string[];
  do { size -= 2; font(900, size); lines = wrap(ctx, r.judge, 690); } while (lines.length * size * 1.14 > 300 && size > 26);
  ctx.fillStyle = '#e4eff1';
  let y = 118 + (300 - lines.length * size * 1.14) / 2;
  for (const line of lines) { ctx.fillText(line, 56, y + size * 0.84); y += size * 1.14; }

  ctx.drawImage(face, 770, 128, 420, 350);

  // The bench is a slab of ice, cracked when the verdict is guilty.
  const bench = new Path2D('M0 470L150 452L430 462L760 446L1010 458L1200 448L1200 675L0 675Z');
  ctx.fillStyle = '#e4eff1'; ctx.fill(bench);
  ctx.save(); ctx.clip(bench); ctx.fillStyle = '#0d3541';
  if (r.guilty) {
    const next = random(r.judge.length * 7919);
    for (let i = 0; i < 9; i++) for (const d of crack(1010, 462, 0.1 + (i / 9) * Math.PI + next() * 0.3, 210 + next() * 160, 9, next)) ctx.fill(new Path2D(d));
  }
  const fade = ctx.createLinearGradient(700, 0, 880, 0); fade.addColorStop(0, 'rgba(228,239,241,1)'); fade.addColorStop(1, 'rgba(228,239,241,0)');
  ctx.fillStyle = fade; ctx.fillRect(0, 440, 880, 235);
  ctx.restore();
  ctx.fillStyle = '#47636b'; font(700, 24); ctx.fillText('Sentence', 56, 512);
  let small = 38; do { small -= 2; font(900, small); lines = wrap(ctx, r.sentence, 760); } while (lines.length * small * 1.16 > 92 && small > 20);
  ctx.fillStyle = '#0b2a33'; lines.forEach((line, i) => ctx.fillText(line, 56, 526 + small * (0.9 + i * 1.16)));
  font(700, 24); ctx.fillStyle = '#47636b'; ctx.fillText(`Thin Ice, the court for scam DMs   ${site}`, 56, 650);

  // The stamp goes on last, slightly crooked, like a real one.
  ctx.save(); ctx.translate(990, 584); ctx.rotate(-0.09);
  let stamp = 70; do { stamp -= 2; font(900, stamp); } while (ctx.measureText(r.stamp).width > 300);
  const w = ctx.measureText(r.stamp).width + 52;
  ctx.fillStyle = r.guilty ? '#e8480f' : '#ffc425'; ctx.fillRect(-w / 2, -52, w, 104);
  ctx.strokeStyle = '#1c0800'; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 9, -43, w - 18, 86);
  ctx.fillStyle = '#1c0800'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(r.stamp, 0, 5);
  ctx.restore();
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
}
