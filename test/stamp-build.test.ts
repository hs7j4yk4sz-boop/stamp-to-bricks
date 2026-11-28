import { describe, expect, it } from 'vitest';
import stamps from './fixtures/stamps/stamps-600.json';
import { buildStamp } from '../src/stamp/build';
import { elementId } from '../src/core/lego';

// every 20th real stamp, plus the lucky (blue) ones among the first 100
const sample = stamps.filter((s, i) => i % 20 === 0 || (s.lucky && i < 100));

describe('stamp pieces', () => {
  it.each(sample.map(s => [s.number, s] as const))('stamp %i builds with the art unchanged', (_, s) => {
    const m = buildStamp(s);
    expect(m.checks.collisions).toBe(0);
    expect(m.checks.floating).toBe(0);
    expect(m.recoloured).toBe(0);
    const rule = (name: string) => m.checks.rules.find(r => r.name === name)!;
    expect(rule('Every stud covered').ok).toBe(true);
    expect(rule('Art unchanged').ok).toBe(true);
    for (const l of m.bom) expect(elementId(l.part, l.color)).not.toBeNull();
    if (s.lucky) expect(m.pieces.some(p => p.c === 7)).toBe(true);
  });
});
