// Stage 2 sheet: the real stamp next to its pieces seen from above (each tile outlined, studs where
// they show: round dots and the base plate in the perforation), with piece count and cost.
// Usage: npx tsx scripts/stamp-pieces.ts 7 26 0  →  out/stamp-pieces.png
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { buildStamp } from '../src/stamp/build';
import { COLOR_BY_ID } from '../src/core/palette';

const API = 'https://stamps.abx.io/api/stamps';
const CELL = 640, PAD = 24, BG = [236, 232, 224];
const args = process.argv.slice(2), nums = args.filter(a => /^\d+$/.test(a)).map(Number);
const base = Number(args.find(a => a.startsWith('--base='))?.slice(7) ?? 86);
const stamps = JSON.parse(readFileSync('test/fixtures/stamps/stamps-600.json', 'utf8')) as { number: number; seed: string }[];
const out = new PNG({ width: PAD + (CELL + PAD) * 2, height: PAD + (CELL + PAD) * nums.length });
for (let i = 0; i < out.data.length; i += 4) out.data.set([...BG, 255], i);
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb = (c: number) => hex(COLOR_BY_ID.get(c)!.render ?? COLOR_BY_ID.get(c)!.hex);
function put(x: number, y: number, c: number[], a = 1) {
  const i = (Math.floor(x) + Math.floor(y) * out.width) * 4;
  for (let k = 0; k < 3; k++) out.data[i + k] = Math.round(out.data[i + k] * (1 - a) + c[k] * a);
}
async function original(n: number, ox: number, oy: number) {
  const png = PNG.sync.read(Buffer.from(await (await fetch(`${API}/${n}?format=png`)).arrayBuffer())), f = png.width / CELL;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const acc = [0, 0, 0, 0]; let cnt = 0;
    for (let yy = Math.floor(y * f); yy < Math.floor((y + 1) * f); yy++) for (let xx = Math.floor(x * f); xx < Math.floor((x + 1) * f); xx++) {
      const i = (xx + yy * png.width) * 4; for (let k = 0; k < 4; k++) acc[k] += png.data[i + k]; cnt++;
    }
    put(ox + x, oy + y, acc.slice(0, 3).map(v => v / cnt), acc[3] / cnt / 255);
  }
}
function stud(cx: number, cy: number, s: number, col: number[]) {
  const r = s * 0.3;
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const d = Math.hypot(x, y);
    if (d <= r) put(cx + x, cy + y, col.map(v => Math.min(255, v + (x + y < 0 ? 28 : -10))));
    else if (d <= r + 1) put(cx + x, cy + y, col.map(v => v * 0.7));
  }
}

for (const [row, n] of nums.entries()) {
  const oy = PAD + row * (CELL + PAD), ox = PAD * 2 + CELL;
  await original(n, PAD, oy);
  const m = buildStamp(stamps[n], { base }), N = 64, s = CELL / N;
  const sy = (z: number) => oy + (N - z) * s;   // model z runs from the bottom of the stamp
  for (const p of m.pieces.filter(q => q.y === 0)) {
    const c = rgb(p.c);
    for (let y = 0; y < p.d * s; y++) for (let x = 0; x < p.w * s; x++) put(ox + p.x * s + x, sy(p.z + p.d) + y, c.map(v => v * 0.92));
    for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) stud(ox + (p.x + a + 0.5) * s, sy(p.z + b + 0.5), s, c);
  }
  for (const p of m.pieces.filter(q => q.y === 1)) {
    const c = rgb(p.c), W = p.w * s, H = p.d * s, x0 = ox + p.x * s, y0 = sy(p.z + p.d);
    if (p.kind === 'round') {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - W / 2 + 0.5, y - H / 2 + 0.5) <= W * 0.47) put(x0 + x, y0 + y, c);
      stud(x0 + W / 2, y0 + H / 2, s, c);
      continue;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = Math.min(x, y, W - 1 - x, H - 1 - y) < 1;
      put(x0 + x, y0 + y, e ? (p.c === 11 ? [70, 70, 70] : c.map(v => v * 0.72)) : c);
    }
  }
  console.log(`#${n}: ${m.pieces.length} pieces, ~${m.cost.toFixed(0)} EUR, ${(m.grams / 1000).toFixed(2)} kg, ${m.dims[0].toFixed(1)} cm, rules ${m.checks.rules.map(r => (r.ok ? 'ok' : r.detail)).join(' | ')}`);
}
mkdirSync('out', { recursive: true });
writeFileSync(`out/stamp-pieces${base === 86 ? '' : '-base' + base}.png`, PNG.sync.write(out));
