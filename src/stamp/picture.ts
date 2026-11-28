// Stage 1 — the stamp as a flat stud picture: perforated paper edge, frame line, the six blocks
// redrawn with stud-sized patterns, footer rule, "VI" and the stamp number. 1 stud = 1 cell.
import { studLayout, type Block, type Composition } from './layout';
import { glyphs } from './font';

export const INK = 11, PAPER = 1, LUCKY = 7, NONE = -1;   // Black, White, Blue (BrickLink ids)
export type Size = 48 | 64;
export interface StampPicture {
  n: number;
  /** colour per cell, index x + y·n, y = 0 at the TOP of the stamp; NONE = perforation gap */
  cells: number[];
  /** 1 where the cell is a round 1×1 piece (dots) */
  round: Uint8Array;
  art: { x: number; y: number; w: number; h: number; blocks: Block[] };
}

// the Art Blocks squiggle as one stroke along the logo's centre line, in a 1000 × 961 box,
// stroke 125 (from the ABX Stamps generator; the stamp art is CC0)
const SQ_W = 1000, SQ_H = 961, SQ_STROKE = 125;
const SQ = [
  [62, 627], [123, 694], [144, 708], [161, 710], [173, 701], [183, 684], [227, 576], [239, 567], [248, 570], [258, 591],
  [269, 626], [307, 797], [324, 862], [338, 895], [345, 899], [352, 895], [359, 877], [372, 817], [444, 368], [473, 210],
  [504, 96], [516, 71], [528, 63], [542, 66], [558, 81], [572, 109], [591, 159], [618, 257], [706, 644], [725, 702],
  [739, 729], [746, 732], [755, 731], [772, 714], [888, 491], [915, 451], [938, 430],
];

export interface PictureOptions {
  /** squiggle size, share of its block's shorter side (the stamp draws 0.6; bricks need it bigger) */
  squiggleSize?: number;
  /** narrowest squiggle stroke, studs */
  minStroke?: number;
}

export function stampPicture(comp: Composition, number: number, n: Size, opt: PictureOptions = {}): StampPicture {
  const cells = new Array<number>(n * n).fill(PAPER), round = new Uint8Array(n * n);
  const set = (x: number, y: number, c: number, r = 0) => { if (x >= 0 && y >= 0 && x < n && y < n) { cells[x + y * n] = c; round[x + y * n] = r; } };
  const frame = n >= 64 ? 4 : 3, margin = n >= 64 ? 3 : 2, gap = n >= 64 ? 3 : 2;
  const ax = frame + 1 + margin, aw = n - 2 * ax, ah = Math.round(aw * 140 / 212);
  const inner = n - 2 * frame - 2, bottom = 2 + 1 + gap + 5 + gap, ay = frame + 1 + (inner - ah - bottom);

  // perforation: every other edge cell is a gap, mirrored so the four corners match
  for (let i = 0; i < n; i++) {
    const j = Math.min(i, n - 1 - i);
    if (j % 2 === 0) { set(i, 0, NONE); set(i, n - 1, NONE); set(0, i, NONE); set(n - 1, i, NONE); }
  }
  // frame line
  for (let i = frame; i < n - frame; i++) { set(i, frame, INK); set(i, n - 1 - frame, INK); set(frame, i, INK); set(n - 1 - frame, i, INK); }

  const blocks = studLayout(comp, aw, ah);
  for (const b of blocks) drawBlock(b, ax, ay, comp.lucky, set, opt);

  // footer: rule, "VI" on the left, the number on the right
  const ry = ay + ah + 2;
  for (let x = ax; x < ax + aw; x++) set(x, ry, INK);
  const ty = ry + 1 + gap;
  stamp(glyphs('VI', 5), ax, ty, set);
  const num = glyphs(String(number).padStart(4, '0'), 5);
  stamp(num, ax + aw - num[0].length, ty, set);
  return { n, cells, round, art: { x: ax, y: ay, w: aw, h: ah, blocks } };
}

function stamp(rows: string[], x0: number, y0: number, set: (x: number, y: number, c: number) => void) {
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') set(x0 + x, y0 + y, INK); }));
}

function drawBlock(b: Block, ox: number, oy: number, lucky: boolean, set: (x: number, y: number, c: number, r?: number) => void, opt: PictureOptions) {
  const { w, h } = b, X = ox + b.x, Y = oy + b.y;
  const border = (x: number, y: number) => x === 0 || y === 0 || x === w - 1 || y === h - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = PAPER;
    switch (b.fill) {
      case 'solid': c = INK; break;
      case 'squiggle': c = lucky ? LUCKY : INK; break;
      case 'outline': c = border(x, y) ? INK : PAPER; break;
      case 'lines': c = border(x, y) || (y - 1) % 2 === 1 ? INK : PAPER; break;
      case 'hatch': c = border(x, y) || (((y - x) % 4) + 4) % 4 < 2 ? INK : PAPER; break;
      case 'dots': c = border(x, y) ? INK : PAPER; break;
    }
    set(X + x, Y + y, c);
  }
  if (b.fill === 'dots') {
    // round 1×1 dots on a 2-stud grid, centred, a paper ring inside the border
    const axis = (len: number) => {
      const k = Math.max(1, Math.floor((len - 3) / 2)), span = 2 * k - 1, s = 1 + Math.floor((len - 2 - span) / 2);
      return Array.from({ length: k }, (_, i) => s + 2 * i);
    };
    for (const y of axis(h)) for (const x of axis(w)) set(X + x, Y + y, INK, 1);
  }
  if (b.fill === 'squiggle') {
    const size = Math.min(w, h) * (opt.squiggleSize ?? 0.85), k = size / SQ_W;
    const cx = w / 2, cy = h / 2, ox2 = cx - SQ_W * k / 2, oy2 = cy - SQ_H * k / 2;
    const pts = SQ.map(([px, py]) => [ox2 + px * k, oy2 + py * k]);
    const stroke = Math.max(opt.minStroke ?? 1, SQ_STROKE * k);
    if (stroke < 2) {
      // a 1-stud line: every cell the centre line passes through, without corner-only steps
      let px = -1, py = -1;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 8) + 1;
        for (let s = 0; s <= steps; s++) {
          const cx = Math.floor(ax + (bx - ax) * s / steps), cy = Math.floor(ay + (by - ay) * s / steps);
          if (px >= 0 && cx !== px && cy !== py) set(X + cx, Y + py, PAPER);   // fill the corner step
          set(X + cx, Y + cy, PAPER);
          px = cx; py = cy;
        }
      }
    } else {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (distToPath(x + 0.5, y + 0.5, pts) <= stroke / 2) set(X + x, Y + y, PAPER);
    }
  }
}

function distToPath(px: number, py: number, pts: number[][]) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}
