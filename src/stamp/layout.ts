// The stamp's composition, from its seed, following the ABX Stamps rules (CC0 art, by Art Blocks):
// three columns with random width weights, each split once (six blocks), one block holds the squiggle,
// the others take five fills from a shuffled pool. `layout` matches the on-chain generator exactly
// (tenths of a pixel); `studLayout` redraws the same choices on a stud grid.
import { hashPair } from './keccak';

export type Fill = 'solid' | 'hatch' | 'dots' | 'lines' | 'outline' | 'squiggle';
export interface Block { x: number; y: number; w: number; h: number; fill: Fill }
export interface Composition {
  lucky: boolean;
  weights: [number, number, number];   // column width weights, 75..125
  splits: [number, number, number];    // each column's split, percent of its height, 27..73
  fills: Fill[];                       // per block: column c top = 2c, bottom = 2c + 1
  squiggle: number;                    // index of the squiggle's block
}

export const ART_W = 2120, ART_H = 1400;
const GUTTER = 40, SQ_MIN_W = 440, SQ_MIN_H = 660;
const POOL: Fill[] = ['solid', 'solid', 'hatch', 'dots', 'lines', 'outline'];
const pick = (seed: bigint, i: number, n: number) => Number(hashPair(seed, BigInt(i)) % BigInt(n));
const div = (a: number, b: number) => Math.floor(a / b);

/** the six blocks of the 212 × 140 px art area, in tenths of a pixel, exactly as the chain draws them */
export function layout(seed: bigint, W = ART_W, H = ART_H): { comp: Composition; blocks: Block[] } {
  const lucky = pick(seed, 0, 16) === 0;
  const weights = [0, 1, 2].map(i => 75 + pick(seed, 1 + i, 51)) as Composition['weights'];
  const splits = [0, 1, 2].map(c => 27 + pick(seed, 4 + c, 47)) as Composition['splits'];
  const total = weights[0] + weights[1] + weights[2], avail = W - 2 * GUTTER;
  const cw0 = div(avail * weights[0], total), cw1 = div(avail * weights[1], total);
  const colW = [cw0, cw1, avail - cw0 - cw1], colX = [0, cw0 + GUTTER, cw0 + cw1 + 2 * GUTTER];
  const inner = H - GUTTER, blocks: Block[] = [];
  for (let c = 0; c < 3; c++) {
    const top = div(inner * splits[c], 100);
    blocks.push({ x: colX[c], y: 0, w: colW[c], h: top, fill: 'solid' });
    blocks.push({ x: colX[c], y: top + GUTTER, w: colW[c], h: inner - top, fill: 'solid' });
  }
  let eligible = blocks.flatMap((b, i) => (b.w >= SQ_MIN_W && b.h >= SQ_MIN_H ? [i] : []));
  if (!eligible.length) {
    let best = 0;
    for (let i = 1; i < 6; i++) if (blocks[i].w * blocks[i].h > blocks[best].w * blocks[best].h) best = i;
    eligible = [best];
  }
  const squiggle = eligible[pick(seed, 7, eligible.length)];
  const pool = [...POOL];
  for (let i = pool.length - 1, k = 0; i > 0; i--, k++) {
    const j = pick(seed, 8 + k, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let next = 0;
  blocks.forEach((b, i) => (b.fill = i === squiggle ? 'squiggle' : pool[next++]));
  return { comp: { lucky, weights, splits, fills: blocks.map(b => b.fill), squiggle }, blocks };
}

/** the same composition on a stud grid: `w` × `h` studs, 1-stud gutters, every block at least 3 studs */
export function studLayout(comp: Composition, w: number, h: number): Block[] {
  const { weights, splits, fills } = comp, total = weights[0] + weights[1] + weights[2], avail = w - 2;
  const cw0 = Math.round(avail * weights[0] / total), cw1 = Math.round(avail * (weights[0] + weights[1]) / total) - cw0;
  const colW = [cw0, cw1, avail - cw0 - cw1], colX = [0, cw0 + 1, cw0 + cw1 + 2], inner = h - 1, out: Block[] = [];
  for (let c = 0; c < 3; c++) {
    const top = Math.min(inner - 3, Math.max(3, Math.round(inner * splits[c] / 100)));
    out.push({ x: colX[c], y: 0, w: colW[c], h: top, fill: fills[2 * c] });
    out.push({ x: colX[c], y: top + 1, w: colW[c], h: inner - top, fill: fills[2 * c + 1] });
  }
  return out;
}
