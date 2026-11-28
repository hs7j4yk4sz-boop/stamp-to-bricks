// A 5-row stud font for the stamp footer: digits 3 wide, "V" and "I" in the stamp's bold serif spirit.
const G: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
};

/** the text as rows of '#' (stud) and '.', one blank column between letters */
export function glyphs(text: string, rows = 5): string[] {
  const out = Array.from({ length: rows }, () => '');
  [...text].forEach((ch, i) => {
    const g = G[ch] ?? G['0'];
    for (let r = 0; r < rows; r++) out[r] += (i ? '.' : '') + g[r];
  });
  return out;
}
