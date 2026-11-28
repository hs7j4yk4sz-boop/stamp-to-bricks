// Render mode "Beads": the Squiggle as a string of round plates along its
// line, each one a plate higher than the last, then back down: a wave in
// relief, a dome on every crest. Real parts only, but nothing here checks
// that it holds together. Variants: Bold beads are 4×4, Pipe beads sit on a
// black 4×4 ring, Ribbed alternates rib-coloured beads; Slinky, Fuzzy and
// HyperRainbow are plain beads in the ribbon's colours.
import { partId, type Piece } from '../core/parts';
import type { Curve } from './curve';
import { buildRelief } from './display';
import { summarize, type Display, type Scale, type SqModel } from './model';
import { buildRibbon } from './ribbon';
import { BLACK, WHITE } from './spectrum';

const WAVE = [0, 1, 2, 1];   // plates above its level, bead after bead
const LEVELS = 3, LEVEL_H = 3;   // levels of passes, plates between two levels

/** A: round plates 2×2; B: A with a 2×2 dome on every crest; C: the bead follows the stroke's width (1×1, 2×2, 4×4) */
export type BeadStyle = 'A' | 'B' | 'C';

/** spectrum colour → the closest transparent colour (Glow) */
const GLOW: Record<number, number> = { 5: 17, 4: 98, 3: 19, 34: 16, 36: 20, 39: 15, 153: 74, 7: 14, 89: 51, 71: 50, 47: 50, 1: 12 };

export function buildBeads(curve: Curve, display: Display, scale: Scale, meta: { id: number; hash: string }, style: BeadStyle = 'B', o: { glow?: boolean } = {}): SqModel {
  const base = buildRelief(curve, display, scale, meta), rb = buildRibbon(curve, scale);
  // where the display put the ribbon
  const ribbon = base.pieces.filter(p => p.role === 'squiggle');
  const min = (ps: Piece[], f: (p: Piece) => number) => Math.min(...ps.map(f));
  const dx = min(ribbon, p => p.x) - min(rb.pieces, p => p.x), dz = min(ribbon, p => p.z) - min(rb.pieces, p => p.z), y0 = min(ribbon, p => p.y);
  // bead diameter: the stroke against a Normal one (1/13 of the canvas height); one bead per stud
  const thick = curve.stroke / (curve.canvas.h / 13);
  const D = curve.type === 'Bold' || (style === 'C' && thick >= 1.6) ? 4 : style === 'C' && thick < 0.75 ? 1 : 2, step = 1, GAP = 3 * D;
  const pipe = curve.type === 'Pipe', rib = curve.type === 'Ribbed' ? ((curve.ribGray ?? 0) < 128 ? BLACK : WHITE) : null;
  const beads: Piece[] = [], top = new Map<string, { y: number; i: number }>();
  let next = 0, last = '', count = 0;
  rb.line.forEach((pt, k) => {
    if (pt.s < next) return;
    next = pt.s + step;
    const x = Math.round((pt.x - D / 2) * 2) / 2, z = Math.round((pt.z - D / 2) * 2) / 2, at = `${x},${z}`;
    if (at === last) return;
    last = at;
    const i = count++;
    // over an earlier pass of the line: one level up (three levels, then back to the first: the passes weave)
    let level = 0;
    for (let a = 0; a < D * 2; a++) for (let b = 0; b < D * 2; b++) {
      const t = top.get(`${x * 2 + a},${z * 2 + b}`);
      if (t && pt.s - t.i > GAP) level = Math.max(level, (t.y + 1) % LEVELS);
    }
    const y = level * LEVEL_H + WAVE[i % WAVE.length];
    for (let a = 0; a < D * 2; a++) for (let b = 0; b < D * 2; b++)
      if (Math.hypot(a + 0.5 - D, b + 0.5 - D) <= D) top.set(`${x * 2 + a},${z * 2 + b}`, { y: level, i: pt.s });
    const c = rib !== null && Math.floor(pt.s) % 2 === 0 ? rib : rb.colors[k];
    const bead = (bx: number, bz: number, by: number, w: number, col: number): Piece => ({ x: bx + dx, z: bz + dz, y: y0 + by, h: 1, w, d: w, c: col, kind: 'round', part: partId('round', w, w, 1), role: 'squiggle' });
    // Pipe: the coloured bead on a black ring, like the script's black circles round the stroke
    // (not in Glow: black on the black panel, it only clouds the clear bead above it)
    const ring = pipe && !o.glow;
    if (ring) beads.push(bead(x - 1, z - 1, y, 4, BLACK));
    const yb = ring ? y + 1 : y;
    beads.push(bead(x, z, yb, D, c));
    // a dome on the crest of the wave (dir marks the dome among the round pieces), centred on the bead
    if (style === 'B' && WAVE[i % WAVE.length] === Math.max(...WAVE))
      beads.push({ x: x + (D - 2) / 2 + dx, z: z + (D - 2) / 2 + dz, y: y0 + yb + 1, h: 3, w: 2, d: 2, c, kind: 'round', part: '553', dir: 'N', role: 'squiggle' });
  });
  // Glow: transparent beads (black rings and ribs stay black), the white panel and wall go black
  if (o.glow) for (const b of beads) b.c = GLOW[b.c] ?? b.c;
  const display_ = base.pieces.filter(p => p.role !== 'squiggle' && !p.support).map(p => (o.glow && p.c === WHITE ? { ...p, c: BLACK } : p));
  const supports = columns(base.pieces.filter(p => p.support), beads.filter(p => !p.dir));
  const pieces = [...display_, ...supports, ...beads];
  // steps: the display as built, the supports, then the beads in forties along the line
  const keep = new Map<number, number>(); let n = 0;
  base.pieces.forEach((p, i) => { if (p.role !== 'squiggle' && !p.support) keep.set(i, n++); });
  const steps = base.steps.map(s => s.filter(i => keep.has(i)).map(i => keep.get(i)!)).filter(s => s.length);
  if (supports.length) steps.push(supports.map((_, j) => display_.length + j));
  for (let i = 0; i < beads.length; i += 40) steps.push(beads.slice(i, i + 40).map((_, j) => display_.length + supports.length + i + j));
  const s = summarize(pieces, base.pose);
  return {
    ...base, ...s, pieces, steps, stepNotes: {},
    nameplate: base.nameplate ? { ...base.nameplate, piece: pieces.findIndex(p => p.nameplate) } : null,
    hanging: base.hanging ? { ...base.hanging, points: pieces.flatMap((p, i) => (base.hanging!.points.some(j => base.pieces[j] === p) ? [i] : [])) } : null,
    checks: { ...base.checks, pieces: pieces.length, twoStud: null, rules: [] },
    notes: ['Render first · buildability not guaranteed'],
    glow: !!o.glow, render: true,
  };
}

/**
 * Floating/Backdrop: each clear support column stretched or cut to touch the bead above it; one with no bead
 * over it moves under the nearest bead and stands on the base's tiles. Round 1×1 bricks, then plates to fit.
 */
function columns(old: Piece[], beads: Piece[]): Piece[] {
  if (!old.length) return [];
  const cols = new Map<string, Piece[]>();
  for (const p of old) { const k = `${p.x},${p.z}`; cols.set(k, [...(cols.get(k) ?? []), p]); }
  const out: Piece[] = [], c0 = old[0].c;
  for (const col of cols.values()) {
    let { x, z } = col[0], y = Math.min(...col.map(p => p.y));
    const over = (b: Piece) => x + 0.5 > b.x && x + 0.5 < b.x + b.w && z + 0.5 > b.z && z + 0.5 < b.z + b.d;
    let bead = beads.filter(over).sort((a, b) => a.y - b.y)[0];
    if (!bead) {
      bead = beads.reduce((a, b) => (Math.hypot(b.x + b.w / 2 - x - 0.5, b.z + b.d / 2 - z - 0.5) < Math.hypot(a.x + a.w / 2 - x - 0.5, a.z + a.d / 2 - z - 0.5) ? b : a));
      x = Math.floor(bead.x + bead.w / 2 - 0.5 + 0.5); z = Math.floor(bead.z + bead.d / 2 - 0.5 + 0.5); y = 2;
    }
    for (let left = bead.y - y; left > 0;) {
      const h = left >= 3 ? 3 : 1;
      out.push({ x, z, y, h, w: 1, d: 1, c: c0, kind: 'round', part: partId('round', 1, 1, h), role: 'display', support: true });
      y += h; left -= h;
    }
  }
  return out;
}
