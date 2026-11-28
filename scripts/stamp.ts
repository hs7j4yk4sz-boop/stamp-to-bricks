// Any ABX Stamp as data, from the command line: the same model the site builds, no browser needed.
//   npx tsx scripts/stamp.ts 7                 summary (JSON): figures, checks, parts list
//   npx tsx scripts/stamp.ts 7 --pieces        every piece: x, z (studs), y (plates), size, colour, part
//   npx tsx scripts/stamp.ts 7 --picture       the 64 × 64 stud picture as text (# ink, . paper, b blue, o dot, space gap)
//   npx tsx scripts/stamp.ts 7 --csv           parts list (CSV)
//   npx tsx scripts/stamp.ts 7 --pick-a-brick  LEGO Pick a Brick upload file (CSV)
//   npx tsx scripts/stamp.ts 7 --bricklink     BrickLink wanted list (XML)
// Add --seed 0x… to skip the API (any 32-byte seed works, claimed or not).
import { brickLinkXML, partsCSV, pickABrickFiles } from '../src/squiggle/exports';
import { buildStamp } from '../src/stamp/build';
import { layout } from '../src/stamp/layout';
import { LUCKY, INK, NONE, stampPicture } from '../src/stamp/picture';

const args = process.argv.slice(2), n = Number(args.find(a => /^\d+$/.test(a)));
const flag = (f: string) => args.includes(f), seedArg = args[args.indexOf('--seed') + 1];
if (!Number.isInteger(n)) { console.error('Usage: npx tsx scripts/stamp.ts <number> [--pieces|--picture|--csv|--pick-a-brick|--bricklink] [--seed 0x…]'); process.exit(1); }

let seed = flag('--seed') ? seedArg : '';
if (!seed) {
  const r = await fetch(`https://stamps.abx.io/api/stamps/${n}`);
  if (!r.ok) { console.error(`Stamp #${n} not found on the ABX Stamps API (${r.status}).`); process.exit(1); }
  seed = (await r.json() as { seed: string }).seed;
}
const stamp = { number: n, seed };

if (flag('--picture')) {
  const p = stampPicture(layout(BigInt(seed)).comp, n, 64);
  for (let y = 0; y < p.n; y++) console.log(Array.from({ length: p.n }, (_, x) => {
    const k = x + y * p.n, c = p.cells[k];
    return c === NONE ? ' ' : p.round[k] ? 'o' : c === INK ? '#' : c === LUCKY ? 'b' : '.';
  }).join(''));
  process.exit(0);
}
const m = buildStamp(stamp);
if (flag('--csv')) process.stdout.write(partsCSV(m));
else if (flag('--pick-a-brick')) process.stdout.write(pickABrickFiles(m).join('\n'));
else if (flag('--bricklink')) process.stdout.write(brickLinkXML(m));
else if (flag('--pieces')) console.log(JSON.stringify(m.pieces.map(({ x, z, y, w, d, h, c, kind, part }) => ({ x, z, y, w, d, h, color: c, kind, part }))));
else console.log(JSON.stringify({
  stamp: n, seed, site: `https://hs7j4yk4sz-boop.github.io/stamp-to-bricks/?id=${n}`,
  pieces: m.pieces.length, lots: m.bom.length, steps: m.steps.length,
  size_cm: m.dims.slice(0, 2).map(v => +v.toFixed(1)), grams: Math.round(m.grams), cost_eur_estimate: m.cost,
  checks: { floating: m.checks.floating, collisions: m.checks.collisions, rules: m.checks.rules.map(r => ({ name: r.name, ok: r.ok, detail: r.detail })) },
  notes: m.notes,
  parts: m.bom.map(l => ({ qty: l.qty, part: l.part, name: l.name, color: l.colorName, bricklink_color: l.color, role: l.role === 'squiggle' ? 'stamp' : 'base' })),
}, null, 2));
