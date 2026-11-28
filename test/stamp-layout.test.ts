import { describe, expect, it } from 'vitest';
import vectors from './fixtures/stamps/anniversary-vectors.json';
import { layout } from '../src/stamp/layout';
import { stampPicture, NONE } from '../src/stamp/picture';

describe('stamp layout', () => {
  it('matches the on-chain generator on every test vector', () => {
    for (const v of vectors.vectors) {
      const { comp, blocks } = layout(BigInt(v.seed), v.width);
      expect(comp.lucky).toBe(v.lucky);
      expect(blocks.map(b => `${b.fill} ${b.x},${b.y} ${b.w}x${b.h}`)).toEqual(v.blocks);
    }
  });

  it('draws a stud picture with six blocks inside the art area', () => {
    for (const v of vectors.vectors.slice(0, 20)) {
      const { comp } = layout(BigInt(v.seed));
      for (const n of [48, 64] as const) {
        const p = stampPicture(comp, 7, n);
        expect(p.cells.length).toBe(n * n);
        expect(p.cells[0]).toBe(NONE);
        for (const b of p.art.blocks) {
          expect(b.w).toBeGreaterThanOrEqual(3);
          expect(b.h).toBeGreaterThanOrEqual(3);
          expect(b.x + b.w).toBeLessThanOrEqual(p.art.w);
          expect(b.y + b.h).toBeLessThanOrEqual(p.art.h);
        }
      }
    }
  });
});
