// Builds stamp models off the main thread (a few stamps take over a second).
import { buildStamp } from './build';

export type StampJob = { id: number; stamp: { number: number; seed: string } };
export type StampReply = { id: number; ok: true; model: ReturnType<typeof buildStamp>; ms: number } | { id: number; ok: false; message: string };

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = (e: MessageEvent<StampJob>) => {
    const t = performance.now();
    let reply: StampReply;
    try { reply = { id: e.data.id, ok: true, model: buildStamp(e.data.stamp), ms: performance.now() - t }; }
    catch (err) { reply = { id: e.data.id, ok: false, message: err instanceof Error ? err.message : String(err) }; }
    (self as unknown as Worker).postMessage(reply);
  };
}

let worker: Worker | null = null, next = 1;
const waiting = new Map<number, (r: StampReply) => void>();

/** the model of a stamp, built in a worker when the browser has one */
export async function buildInWorker(stamp: { number: number; seed: string }): Promise<{ model: ReturnType<typeof buildStamp>; ms: number }> {
  if (typeof Worker === 'undefined') { const t = performance.now(); return { model: buildStamp(stamp), ms: performance.now() - t }; }
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<StampReply>) => { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id); };
    worker.onerror = e => { for (const [id, f] of waiting) { waiting.delete(id); f({ id, ok: false, message: e.message }); } worker = null; };
  }
  const id = next++;
  const r = await new Promise<StampReply>(ok => { waiting.set(id, ok); worker!.postMessage({ id, stamp }); });
  if (!r.ok) throw new Error(`Something went wrong while building: ${r.message}`);
  return { model: r.model, ms: r.ms };
}
