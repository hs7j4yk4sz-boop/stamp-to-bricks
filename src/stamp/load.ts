// A stamp by number, from the public ABX Stamps API (CORS open, cached): its seed, lucky draw and claim date.
// The model is then built from the seed alone; the original picture is the API's PNG.
import { layout } from './layout';

export const API = 'https://stamps.abx.io/api/stamps';
export const STAMP_PAGE = (n: number) => `https://stamps.abx.io/stamps/${n}`;

export interface StampLoaded {
  id: number;
  hash: string | null;       // the booklet and exports read `hash`: the seed
  seed: string;
  lucky: boolean;
  claimedAt: string | null;
  original: string;          // the stamp's PNG on the API
  thumb: string;             // its SVG, small
  features: Record<string, string | number>;
  notes: string[];
}

export class StampError extends Error {}

const FILL: Record<string, string> = { solid: 'Solid', hatch: 'Hatch', dots: 'Dots', lines: 'Lines', outline: 'Outline', squiggle: 'Squiggle' };

export async function loadStamp(n: number, o: { signal?: AbortSignal } = {}): Promise<StampLoaded> {
  // the API's 404 carries no CORS header, so a missing stamp reads as a network error: the count tells which
  const total = () => fetch(`${API}?page=1&per=1`).then(x => x.json()).then((j: { total?: number }) => j.total ?? null).catch(() => null);
  const unclaimed = (t: number | null) => new StampError(t ? `Stamp #${n} hasn’t been claimed yet: there are ${t.toLocaleString('en')} stamps so far, #0 to #${t - 1}.` : `Stamp #${n} hasn’t been claimed yet.`);
  let r: Response;
  try { r = await fetch(`${API}/${n}`, { signal: o.signal }); } catch {
    const t = await total();
    if (t !== null && n >= t) throw unclaimed(t);
    throw new StampError('Couldn’t reach the ABX Stamps API. Check your connection and try again.');
  }
  if (r.status === 404 || r.status === 400) throw unclaimed(await total());
  if (!r.ok) throw new StampError(`The ABX Stamps API answered ${r.status}. Try again in a moment.`);
  const j = await r.json() as { number: number; seed: string; lucky: boolean; claimedAt?: string };
  if (!/^0x[0-9a-fA-F]{64}$/.test(j.seed)) throw new StampError(`Stamp #${n} came back without a seed.`);
  const { comp } = layout(BigInt(j.seed));
  if (comp.lucky !== !!j.lucky) throw new StampError(`Stamp #${n}: its lucky draw doesn’t match its seed.`);
  // columns left to right, each top then bottom
  const fills = comp.fills.map(f => FILL[f]);
  return {
    id: j.number, hash: j.seed, seed: j.seed, lucky: comp.lucky, claimedAt: j.claimedAt ?? null,
    original: `${API}/${n}?format=png`, thumb: `${API}/${n}?format=svg`,
    features: {
      'Stamp': `#${String(j.number).padStart(4, '0')}`,
      'Lucky draw': comp.lucky ? 'Yes · blue squiggle' : 'No',
      'Left column': `${fills[0]} / ${fills[1]}`,
      'Middle column': `${fills[2]} / ${fills[3]}`,
      'Right column': `${fills[4]} / ${fills[5]}`,
      ...(j.claimedAt ? { 'Claimed': new Date(j.claimedAt).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) } : {}),
    },
    notes: [],
  };
}
