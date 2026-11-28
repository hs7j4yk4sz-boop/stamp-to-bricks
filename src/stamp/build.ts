// Stage 2 — the stamp in real pieces: base plates, then one layer of tiles merged into the largest
// pieces each colour allows (crossing every base plate joint), round 1×1 plates for the dots, and the
// perforation left open so the base plate's studs show between the paper's teeth.
import { checkModel } from '../core/check';
import { elementId } from '../core/lego';
import { partId, type Piece } from '../core/parts';
import { bridgedBy, tileOnBase, type MosaicPicture, type Rect } from '../squiggle/mosaic';
import { summarize, type SqModel } from '../squiggle/model';
import { layout } from './layout';
import { NONE, PAPER, stampPicture, type Size } from './picture';

// John (28/11): the base shows only through the perforation, in Light Bluish Gray
const BAND = 8, GREY = 86;
export interface StampOptions { size?: Size; base?: number }

const checksFloating = (pieces: Piece[]) => checkModel(pieces, { root: (_, i) => i === 0 }).floating;

export function buildStamp(stamp: { number: number; seed: string }, opt: StampOptions = {}): SqModel & { recoloured: number; weakest: number } {
  const n = opt.size ?? 64, baseColor = opt.base ?? GREY;
  const { comp } = layout(BigInt(stamp.seed));
  const pic = stampPicture(comp, stamp.number, n);
  // picture rows run from the top; the model's z runs from the front (bottom of the stamp)
  const at = (x: number, z: number) => x + (n - 1 - z) * n;
  const cells = Array.from({ length: n * n }, (_, k) => pic.cells[at(k % n, Math.floor(k / n))]);
  const pre: Rect[] = [];
  for (let k = 0; k < n * n; k++) {
    const x = k % n, z = Math.floor(k / n);
    if (cells[k] === NONE || pic.round[at(x, z)]) pre.push({ x, z, w: 1, d: 1, c: cells[k] });
  }
  const mp: MosaicPicture = { w: n, h: n, cells, last: Int32Array.from(cells, c => (c === PAPER || c === NONE ? -1 : 0)), k: 1, stroke: 1 };
  const { layout: { xs, zs }, seams, rects, recoloured } = tileOnBase(mp, pre, PAPER, false);

  const pieces: Piece[] = [], steps: number[][] = [[]];
  const base = xs.slice(0, -1).flatMap((x, i) => zs[i].slice(0, -1).map((z, j) => ({ x, z, w: xs[i + 1] - x, d: zs[i][j + 1] - z })));
  for (const { x, z, w, d } of base.sort((a, b) => a.z - b.z || a.x - b.x)) {
    steps[0].push(pieces.length);
    pieces.push({ x, z, y: 0, h: 1, w, d, c: baseColor, kind: 'plate', part: partId('plate', w, d), group: 'base', role: 'display' });
  }
  // tiles and dots in bands of rows, from the top of the stamp down (it reads like printing)
  const bands = new Map<number, number[]>();
  const add = (p: Piece) => {
    const b = Math.floor((n - 1 - p.z - p.d + 1) / BAND);
    if (!bands.has(b)) bands.set(b, []);
    bands.get(b)!.push(pieces.length);
    pieces.push(p);
  };
  for (const r of rects) {
    if (r.c === NONE) continue;
    if (r.fixed) add({ x: r.x, z: r.z, y: 1, h: 1, w: 1, d: 1, c: r.c, kind: 'round', part: partId('round', 1, 1, 1), role: 'squiggle' });
    else add({ x: r.x, z: r.z, y: 1, h: 1, w: r.w, d: r.d, c: r.c, kind: 'tile', part: partId('tile', r.w, r.d), role: 'squiggle' });
  }
  for (const b of [...bands.keys()].sort((p, q) => p - q)) steps.push(bands.get(b)!);

  // rules, read back from the pieces
  const own = new Int32Array(n * n).fill(-1);
  let overlap = 0;
  pieces.forEach((p, i) => { if (p.y === 1) for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) { const k = p.x + a + (p.z + b) * n; if (own[k] >= 0) overlap++; own[k] = i; } });
  const holes = cells.filter(c => c === NONE).length;
  const bare = [...own].filter((v, k) => v < 0 && cells[k] !== NONE).length;
  const wrong = pieces.filter(p => p.y === 1).reduce((m, p) => m + (cells[p.x + p.z * n] !== p.c ? 1 : 0), 0);
  const plateArea = pieces.filter(p => p.y === 0).reduce((s, p) => s + p.w * p.d, 0);
  const across = bridgedBy(seams, own), short = across.filter((v, i) => v < seams[i].need).length;
  const weakest = Math.min(...across.map((v, i) => v / seams[i].pairs.length));
  const plural = (v: number, w: string) => `${v} ${w}${v === 1 ? '' : 's'}`;
  const checks = {
    ...checkModel(pieces, { root: (_, i) => i === 0 }),
    twoStud: null, comInside: null,
    rules: [
      { name: 'Every stud covered', ok: !bare && !overlap && plateArea === n * n,
        detail: !bare && !overlap ? `Tiles cover the ${n}×${n} stamp, except the ${holes} perforation studs left open` : `${plural(bare, 'stud')} left bare, ${overlap} covered twice` },
      // John (28/11): the art is never recoloured to help a joint; a joint under a striped block is weaker
      { name: 'Base plates held together', ok: !checksFloating(pieces),
        detail: !short ? `Tiles cross every joint between the ${steps[0].length} base plates, along at least half its length`
          : `Every base plate is held by tiles; ${plural(short, 'joint')} under striped blocks ${short === 1 ? 'is' : 'are'} held by fewer tiles` },
      { name: 'Art unchanged', ok: !recoloured && !wrong,
        detail: !recoloured && !wrong ? 'Every stud has the colour of the stamp' : `${plural(recoloured + wrong, 'stud')} not in the stamp's colour` },
    ],
  };
  const s = summarize(pieces, 'table');
  const notes: string[] = [];
  if (short) notes.push('A striped block runs across a joint between base plates, so fewer tiles hold it there: keep the stamp flat, or in a frame, rather than lifting it by one corner.');
  const missing = s.bom.filter(l => !elementId(l.part, l.color));
  if (missing.length) notes.push(`Not sold by LEGO Pick a Brick: ${missing.map(l => `${l.name} ${l.colorName}`).join(', ')}.`);
  return {
    id: stamp.number, format: 'mosaic', display: null, scale: 'large', pieces, steps,
    stepNotes: { 0: `Lay the ${steps[0].length} base plates edge to edge on a flat table: the tiles on top join them.` },
    bom: s.bom, subtotals: s.subtotals, colors: s.colors, checks, notes, dims: s.dims, grams: s.grams, cost: s.cost,
    pose: 'table', nameplate: null, hanging: null, recoloured, weakest,
  };
}
