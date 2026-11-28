// Stage 1 contact sheet: for each stamp number, the real stamp next to its stud picture at 48 and 64 studs,
// seen from above. Usage: npx tsx scripts/stamp-sheet.ts 7 26 123  →  out/stamp-sheet.png
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { layout } from '../src/stamp/layout';
import { stampPicture, NONE, type PictureOptions, type Size } from '../src/stamp/picture';
import { COLOR_BY_ID } from '../src/core/palette';

const API = 'https://stamps.abx.io/api/stamps';
const CELL = 560, PAD = 24, BG = [236, 232, 224];
const nums = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const opt: PictureOptions = {};
for (const a of process.argv.slice(2)) {
  const m = a.match(/^--(size|stroke)=([\d.]+)$/);
  if (m) opt[m[1] === 'size' ? 'squiggleSize' : 'minStroke'] = Number(m[2]);
}
const sizes: Size[] = [48, 64];
const out = new PNG({ width: PAD + (CELL + PAD) * (1 + sizes.length), height: PAD + (CELL + PAD) * nums.length });
for (let i = 0; i < out.data.length; i += 4) out.data.set([...BG, 255], i);

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function put(x: number, y: number, c: number[], a = 1) {
  const i = (x + y * out.width) * 4;
  for (let k = 0; k < 3; k++) out.data[i + k] = Math.round(out.data[i + k] * (1 - a) + c[k] * a);
}

async function original(n: number, ox: number, oy: number) {
  const buf = Buffer.from(await (await fetch(`${API}/${n}?format=png`)).arrayBuffer());
  const png = PNG.sync.read(buf), f = png.width / CELL;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const acc = [0, 0, 0, 0]; let cnt = 0;
    for (let yy = Math.floor(y * f); yy < Math.floor((y + 1) * f); yy++)
      for (let xx = Math.floor(x * f); xx < Math.floor((x + 1) * f); xx++) {
        const i = (xx + yy * png.width) * 4;
        for (let k = 0; k < 4; k++) acc[k] += png.data[i + k];
        cnt++;
      }
    put(ox + x, oy + y, acc.slice(0, 3).map(v => v / cnt), acc[3] / cnt / 255);
  }
}

// top view of smooth tiles: flat colour, a thin seam around each cell, round dots as discs on paper
function bricks(cells: number[], round: Uint8Array, n: number, ox: number, oy: number) {
  const s = CELL / n;
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const c = cells[cx + cy * n];
    if (c === NONE) continue;
    const col = hex(COLOR_BY_ID.get(c)?.render ?? COLOR_BY_ID.get(c)!.hex), paper = hex(COLOR_BY_ID.get(1)!.hex);
    for (let y = 0; y < Math.ceil(s); y++) for (let x = 0; x < Math.ceil(s); x++) {
      const px = Math.floor(ox + cx * s + x), py = Math.floor(oy + cy * s + y);
      const u = (x + 0.5) / s, v = (y + 0.5) / s;
      let rgb = col;
      if (round[cx + cy * n]) rgb = (u - 0.5) ** 2 + (v - 0.5) ** 2 <= 0.2 ? col : paper;
      const edge = Math.min(u, v, 1 - u, 1 - v) * s < 0.8;
      put(px, py, edge ? rgb.map(k => k * 0.8) : rgb.map((k, i) => Math.min(255, k + (u + v < 0.5 ? 10 : 0) + i * 0)));
    }
  }
}

for (const [row, n] of nums.entries()) {
  const st = await (await fetch(`${API}/${n}`)).json() as { seed: string; lucky: boolean };
  const oy = PAD + row * (CELL + PAD);
  await original(n, PAD, oy);
  const { comp } = layout(BigInt(st.seed));
  sizes.forEach((sz, i) => {
    const p = stampPicture(comp, n, sz, opt);
    bricks(p.cells, p.round, sz, PAD + (i + 1) * (CELL + PAD), oy);
  });
  console.log(`#${n} lucky=${st.lucky} fills=${comp.fills.join(',')}`);
}
mkdirSync('out', { recursive: true });
const file = `out/stamp-sheet${process.argv.find(a => a.startsWith('--name='))?.slice(7) ?? ''}.png`;
writeFileSync(file, PNG.sync.write(out));
console.log(file);
