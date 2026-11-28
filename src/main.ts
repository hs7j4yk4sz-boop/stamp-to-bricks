// Stamp to Bricks, the page: an ABX Stamp by number becomes a flat brick stamp. ① the original next to the live
// 3D model and its figures, ② the instructions reader, ③ the shopping list and the order files. Everything runs
// in the browser: the seed comes from the public ABX Stamps API, the model is built in a worker.
import { elementId } from './core/lego';
import { orderSummary } from './export/order';
import { brickLinkId } from './export/parts';
import { makeBooklet, partIcon, SqPageMaker } from './squiggle/booklet';
import { brickLinkXML, fileBase, makeKit, modelLabel, partsCSV, pickABrickFiles, pickABrickNames, shareImage, sizeText, squiggleName as stampName } from './squiggle/exports';
import type { SqBomLine, SqModel } from './squiggle/model';
import type { Stage } from './squiggle/stage';
import { loadStamp, STAMP_PAGE, type StampLoaded } from './stamp/load';
import { buildInWorker } from './stamp/worker';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const isPhone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const stageModule = () => import('./squiggle/stage');
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const kg = (g: number) => (g >= 995 ? `${(g / 1000).toFixed(1)} kg` : `${Math.round(g / 10) * 10} g`);
const times = (s: string) => s.replace(/(\d+) x (\d+)/g, '$1×$2');
const thin = (s: string) => s.replace(/ × /g, ' × ');
const PL = 0.4;

let loaded: StampLoaded | null = null, model: SqModel | null = null, buildMs = 0;
let loadGen = 0;
const played = new WeakSet<SqModel>();

// ---------- the live stage (three.js is loaded on the first Build) ----------
let stage: Stage | null = null, stageP: Promise<Stage> | null = null;
const liveStage = () => stageP ??= stageModule().then(({ Stage }) => {
  const s = stage = new Stage($<HTMLCanvasElement>('view'), { lowPower: isPhone, autoRotate: true });
  s.onFinished = () => { $('hint').hidden = false; $('skip').hidden = true; };
  if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Drag to turn · pinch to zoom';
  let down = false;
  s.controls?.addEventListener('start', () => { down = true; });
  s.controls?.addEventListener('end', () => { down = false; });
  s.controls?.addEventListener('change', () => { if (down) $('reset').hidden = false; });
  return s;
});

// ---------- input: one history entry per stamp (?id=7) ----------
type Nav = 'push' | 'replace' | null;
const kept = new Map<number, { l: StampLoaded; m: SqModel; ms: number }>();
async function byNumber(n: number, nav: Nav = 'push') {
  const my = ++loadGen, first = !loaded;
  $<HTMLInputElement>('sq-number').value = String(n);
  showError(null);
  $('result').hidden = false; $('secnav').hidden = false;
  $('original').classList.add('loading');
  if (first) $('orig-title').textContent = `ABX Stamp #${n}`;
  busy(`Getting stamp #${n}…`);
  $('sec-model').scrollIntoView({ behavior: 'smooth', block: 'start' });
  liveStage();
  let got = kept.get(n);
  try {
    if (!got) {
      const l = await loadStamp(n);
      if (my !== loadGen) return;
      showOriginal(l);
      busy(`Building stamp #${n} in bricks…`);
      const { model: m, ms } = await buildInWorker({ number: l.id, seed: l.seed });
      got = { l, m, ms };
      kept.set(n, got);
      if (kept.size > 8) kept.delete(kept.keys().next().value!);
    }
  } catch (e) {
    if (my !== loadGen) return;
    busy(null);
    $('original').classList.remove('loading');
    if (first) { $('result').hidden = true; $('secnav').hidden = true; }
    showError((e as Error).message || 'Something went wrong.');
    $('input-panel').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (my !== loadGen) return;
  if (nav) {
    const u = new URL(location.href); u.hash = ''; u.searchParams.set('id', String(n));
    history[nav === 'push' && history.state?.id !== n ? 'pushState' : 'replaceState']({ id: n }, '', u);
  }
  loaded = got.l; buildMs = got.ms;
  showOriginal(got.l);
  await show(got.m);
}
const stampNo = (s: string | null) => { const v = s?.trim().replace(/^#/, '') ?? ''; return /^\d{1,6}$/.test(v) ? +v : null; };
const urlId = () => stampNo(new URLSearchParams(location.search).get('id'));
function landing() {
  ++loadGen;
  loaded = null; model = null;
  busy(null); showError(null);
  $('original').classList.remove('loading');
  $('result').hidden = true; $('secnav').hidden = true;
  $<HTMLInputElement>('sq-number').value = '';
  scrollTo({ top: 0 });
}
history.scrollRestoration = 'manual';
window.addEventListener('popstate', () => { const id = urlId(); if (id !== null) byNumber(id, null); else landing(); });

const num = $<HTMLInputElement>('sq-number');
num.addEventListener('input', () => { const v = num.value.replace(/^\s*#/, ''); if (v !== num.value) num.value = v; });
num.closest('.num-row')!.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('button')) num.focus(); });
$('by-number').addEventListener('submit', e => {
  e.preventDefault();
  const n = stampNo(num.value);
  if (n === null) { showError('Type a stamp number, like 7.'); return; }
  byNumber(n);
});

const EXAMPLES: [number, string][] = [[7, 'Squiggle top middle'], [26, 'Lucky draw, blue'], [0, 'The first one'], [123, 'Tall stripes'], [300, 'Hatch and dots']];
for (const [id, what] of EXAMPLES) {
  const b = document.createElement('button');
  b.type = 'button'; b.title = `ABX Stamp #${id} · ${what}`;
  const img = document.createElement('img');
  img.alt = ''; img.width = 56; img.height = 56; img.decoding = 'async';
  img.src = `https://stamps.abx.io/api/stamps/${id}?format=svg`;   // the API's own picture, not hosted here
  img.onerror = () => { img.style.visibility = 'hidden'; };
  const t = document.createElement('span');
  t.innerHTML = `<b>#${id}</b><small>${esc(what)}</small>`;
  b.append(img, t);
  b.addEventListener('click', () => byNumber(id));
  $('examples').append(b);
}

// ---------- ① your stamp ----------
function showOriginal(l: StampLoaded) {
  $('original').classList.remove('loading');
  const img = $<HTMLImageElement>('orig-img');
  img.src = l.original; img.hidden = false; img.alt = `The original ${stampName(l)}`;
  $('orig-title').textContent = stampName(l);
  $('orig-origin').textContent = 'Its six blocks redrawn from its seed, with the rules of the on-chain generator.';
  $('features').innerHTML = Object.entries(l.features).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(String(v))}</dd></div>`).join('');
  $('feat-est').hidden = true;
  const link = $<HTMLAnchorElement>('orig-link');
  link.hidden = false; link.href = STAMP_PAGE(l.id);
}

async function show(m: SqModel) {
  const s = await liveStage();
  if (!loaded || loaded.id !== m.id) return;
  model = m;
  busy(null);
  $('hint').hidden = true; $('reset').hidden = true; $('skip').hidden = false;
  s.setModel(m);
  fitStage(m, s.defaultView);
  if (played.has(m)) s.skip(); else { played.add(m); s.play(); }
  renderStats(m);
  renderChecks(m);
  renderBuy(m);
  renderReader(m);
}

/** One column (phones, tablets): the stage takes the shape of the model as seen from the default view. */
function fitStage(m: SqModel, v: { az: number; el: number; margin: number }) {
  const P: [number, number, number][] = [];
  for (const p of m.pieces) for (const px of [p.x, p.x + p.w]) for (const py of [p.y, p.y + p.h]) for (const pz of [p.z, p.z + p.d]) P.push([px, py * PL, -pz]);
  let r = Infinity;
  for (const turn of [-18, -12, -6, 0, 6, 12, 18]) {
    const a = (v.az + turn) * Math.PI / 180, e = v.el * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [X, Y, Z] of P) {
      const h = X * ca - Z * sa, u = -X * se * sa + Y * ce - Z * se * ca;
      x0 = Math.min(x0, h); x1 = Math.max(x1, h); y0 = Math.min(y0, u); y1 = Math.max(y1, u);
    }
    r = Math.min(r, (x1 - x0) / Math.max(1e-6, y1 - y0));
  }
  $('view').parentElement!.style.setProperty('--ar', Math.min(2.2, Math.max(1, r / (1 - v.margin))).toFixed(3));
}

function renderStats(m: SqModel) {
  const s = m.subtotals, stat = (k: string, v: string, sub: string[] = []) => `<div class="stat"><span class="k">${k}</span><b>${v}</b>${sub.length ? `<span class="sub">${sub.map(t => `<i>${t}</i>`).join(' ')}</span>` : ''}</div>`;
  const unit = (t: string) => t.replace(/ (kg|g)$/, '<small> $1</small>');
  $('stats').innerHTML = stat('Pieces', m.pieces.length.toLocaleString('en'), [`${s.squiggle.pieces.toLocaleString('en')} Stamp`, `+ ${s.display.pieces.toLocaleString('en')} Base`])
    + stat('Size in cm', thin(sizeText(m).replace(/ cm$/, '')), ['lying flat'])
    + stat('Weight', `≈ ${unit(kg(m.grams))}`)
    + stat('Estimated cost', `≈ €${m.cost}`, ['at Pick a Brick prices']);
  $('model-sub').innerHTML = `<span>${[loaded ? stampName(loaded) : '', ...modelLabel(m).split(' · '), 'built and checked in your browser'].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</span>`;
}

function renderChecks(m: SqModel) {
  const c = m.checks;
  const li = (cls: string, big: string, small: string) => `<li class="${cls}"><b>${big}</b>${small}</li>`;
  $('checks').innerHTML = [
    li('ok', `${c.connections.toLocaleString('en')} studs`, 'connected between pieces'),
    c.collisions === 0 ? li('ok', '0 collisions', 'no two pieces overlap') : li('bad', `${c.collisions} collisions`, 'some pieces overlap: this model can’t be built as is'),
    c.floating === 0 ? li('ok', '0 floating', 'every piece is attached to the base') : li('bad', `${c.floating} floating`, 'pieces not attached to the base: this model can’t be built as is'),
    c.weak === 0 ? li('ok', '0 weak joints', 'no piece hangs on a single stud') : li('warn', `${c.weak} on one stud`, '1×1 tiles and dots, fine lying flat'),
  ].join('');
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  $('rules').innerHTML = c.rules.map(r => `<li class="${r.ok ? 'ok' : 'bad'}"><b>${esc(cap(r.name))}</b>${r.detail ? esc(r.detail) : ''}</li>`).join('');
  const took = buildMs < 50 ? ' in under 0.1 s' : ` in ${(buildMs / 1000).toFixed(1)} s`;
  $('notes').innerHTML = [...m.notes, `Computed in your browser${took}. Computer-checked, not physically built.`].map(n => `<li>${esc(n)}</li>`).join('');
  const failed = c.rules.filter(r => !r.ok).length, solid = c.floating === 0 && c.collisions === 0 && !failed;
  const pill = $('pill');
  pill.className = solid ? 'pill' : 'pill bad';
  pill.textContent = solid ? '✓ Checked: solid' : '✗ Check failed';
  $('status-short').textContent = `${c.floating} floating · ${c.collisions} collisions · ${failed ? `${failed} rule${failed > 1 ? 's' : ''} failed` : `all ${c.rules.length} rules met`}`;
}

// ---------- exports ----------
function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
function progress(text: string | null, f = 0) {
  $('progress').hidden = text === null;
  if (text !== null) { $('progress-text').textContent = text; $('bar').style.width = `${Math.round(f * 100)}%`; }
}
let exporting = false;
const actButtons = () => document.querySelectorAll<HTMLButtonElement>('.act-btn');
async function run(what: string, job: (m: SqModel, l: StampLoaded) => Promise<void>) {
  const m = model, l = loaded;
  if (exporting || !m || !l) return;
  exporting = true;
  actButtons().forEach(b => { b.disabled = true; });
  try { await job(m, l); progress(null); }
  catch (e) { progress(`${what} failed: ${(e as Error).message}`, 0); setTimeout(() => progress(null), 6000); }
  finally { exporting = false; actButtons().forEach(b => { b.disabled = false; }); }
}
const quality = isPhone ? 1 : 1.5;
const booklet = (m: SqModel, l: StampLoaded) => {
  progress('Drawing the instructions…', 0);
  return makeBooklet(m, l, (d, t) => progress(`Drawing page ${d} of ${t}…`, d / t), { quality });
};
$('dl-pdf').addEventListener('click', () => run('Instructions', async (m, l) => save(await booklet(m, l), `${fileBase(m, l)}-instructions.pdf`)));
$('dl-kit').addEventListener('click', () => run('Kit', async (m, l) => {
  const pdf = await booklet(m, l);
  progress('Packing the kit: share image, lists…', 1);
  save(await makeKit(m, l, pdf), `${fileBase(m, l)}-kit.zip`);
}));
for (const format of ['square', 'story'] as const) $(format === 'square' ? 'vid-square' : 'vid-story').addEventListener('click', () => run('Video', async (m, l) => {
  const { recordVideo } = await import('./squiggle/video');
  progress('Preparing the video…', 0);
  const { blob, ext } = await recordVideo(m, l, { format, small: isPhone,
    onProgress: (st, f) => progress(st === 'preparing' ? 'Preparing the video…' : 'Recording the video (30 s)… keep this tab open', f) });
  save(blob, `${fileBase(m, l)}-${format === 'story' ? '9x16' : 'square'}.${ext}`);
}));
$('dl-share').addEventListener('click', () => run('Share image', async (m, l) => {
  progress('Drawing the share image…', 0.5);
  save(await shareImage(m, l), `${fileBase(m, l)}-share.png`);
}));
function shareLink() {
  const m = model, l = loaded;
  const text = m && l ? `I turned my ABX Stamp #${l.id} into a ${m.pieces.length.toLocaleString('en')}-piece brick stamp you can really build 🧱\n\nMade with Stamp to Bricks, after ABX Stamps by Art Blocks.` : 'Build your ABX Stamp with real bricks 🧱';
  const url = new URL(location.origin + location.pathname);
  if (l) url.searchParams.set('id', String(l.id));
  $<HTMLAnchorElement>('share-x').href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url.href)}`;
}
$('share-x').addEventListener('pointerdown', shareLink);
$('share-x').addEventListener('focus', shareLink);

// ---------- ② instructions reader: pages are drawn only when looked at ----------
let maker: SqPageMaker | null = null, pageNo = 1, pageReq = 0;
let thumbObserver: IntersectionObserver | null = null;
const drawn = new Set<number>();
function drawThumb(n: number, pg: HTMLCanvasElement) {
  const c = $('thumbs').querySelector<HTMLCanvasElement>(`[data-n="${n}"] canvas`);
  if (c) { c.getContext('2d')!.drawImage(pg, 0, 0, c.width, c.height); drawn.add(n); }
}
let readerNear = false, readerStart: (() => void) | null = null;
function renderReader(m: SqModel) {
  if (!loaded) return;
  maker?.dispose();
  const mk = maker = new SqPageMaker(m, loaded, { quality });
  drawn.clear();
  $<HTMLInputElement>('pg-range').max = String(mk.total);
  $<HTMLInputElement>('pg-range').value = '1'; $('pg-label').textContent = mk.label(1); pageNo = 1;
  $('manual-sub').textContent = `${m.steps.length} steps · ${mk.total} pages · ${modelLabel(m)}`;
  $('pdf-note').textContent = `PDF · ${mk.total} pages · A4`;
  thumbObserver?.disconnect();
  const strip = $('thumbs'); strip.innerHTML = '';
  const queue: number[] = [];
  let busyDrawing = false;
  const drain = async () => {
    if (busyDrawing) return;
    busyDrawing = true;
    while (queue.length && maker === mk) {
      const n = queue.shift()!;
      if (drawn.has(n)) continue;
      await new Promise(r => setTimeout(r, 30));
      try { const pg = await mk.page(n); if (maker === mk) drawThumb(n, pg); } catch { /* next */ }
    }
    busyDrawing = false;
  };
  thumbObserver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    thumbObserver!.unobserve(e.target); queue.push(+(e.target as HTMLElement).dataset.n!); drain();
  }), { root: strip, rootMargin: '0px 240px' });
  const buttons = Array.from({ length: mk.total }, (_, i) => {
    const b = document.createElement('button');
    b.dataset.n = String(i + 1);
    const c = document.createElement('canvas'); c.width = 224; c.height = 158;
    b.append(c, mk.label(i + 1));
    b.addEventListener('click', () => showPage(i + 1));
    return b;
  });
  strip.append(...buttons);
  const c = $<HTMLCanvasElement>('page-canvas'), x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  readerStart = () => { if (maker !== mk) return; buttons.forEach(b => thumbObserver!.observe(b)); showPage(1); };
  if (readerNear) { readerStart(); readerStart = null; }
}
new IntersectionObserver(es => {
  readerNear = es[es.length - 1].isIntersecting;
  if (readerNear && readerStart) { const go = readerStart; readerStart = null; go(); }
}, { rootMargin: '500px 0px' }).observe($('sec-manual'));
async function showPage(n: number) {
  const mk = maker;
  if (!mk) return;
  pageNo = Math.max(1, Math.min(mk.total, n));
  const my = ++pageReq, at = pageNo;
  $<HTMLInputElement>('pg-range').value = String(at);
  $('pg-label').textContent = `${mk.label(at)}${mk.kind(at) === 'step' ? ` of ${mk.steps}` : ''}`;
  $<HTMLButtonElement>('pg-prev').disabled = at === 1;
  $<HTMLButtonElement>('pg-next').disabled = at === mk.total;
  const strip = $('thumbs');
  strip.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.n! === at));
  const on = strip.querySelector<HTMLElement>(`[data-n="${at}"]`);
  if (on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' });
  const spin = setTimeout(() => { $('pg-busy').hidden = false; }, 150);
  try {
    const pg = await mk.page(at);
    if (my !== pageReq || mk !== maker) return;
    $<HTMLCanvasElement>('page-canvas').getContext('2d')!.drawImage(pg, 0, 0, 1600, 1131);
    if (!drawn.has(at)) drawThumb(at, pg);
  } catch { /* a page that fails leaves the previous one */ }
  finally { if (my === pageReq) { clearTimeout(spin); $('pg-busy').hidden = true; } }
}
$('pg-prev').addEventListener('click', () => showPage(pageNo - 1));
$('pg-next').addEventListener('click', () => showPage(pageNo + 1));
$('pg-range').addEventListener('input', e => showPage(+(e.target as HTMLInputElement).value));
$('page-view').tabIndex = 0;
$('page-view').addEventListener('keydown', e => { if (e.key === 'ArrowRight') showPage(pageNo + 1); if (e.key === 'ArrowLeft') showPage(pageNo - 1); });
{ // swipe on phones
  const pv = $('page-view');
  let from: [number, number] | null = null, to: [number, number] = [0, 0];
  const fingers = new Set<number>();
  const turn = () => {
    if (!from) return;
    const dx = to[0] - from[0], dy = to[1] - from[1];
    from = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) showPage(pageNo + (dx < 0 ? 1 : -1));
  };
  pv.addEventListener('pointerdown', e => {
    if (e.isPrimary) fingers.clear();
    fingers.add(e.pointerId);
    from = fingers.size === 1 && e.button === 0 ? [e.clientX, e.clientY] : null;
    to = [e.clientX, e.clientY];
  });
  pv.addEventListener('pointermove', e => { if (from) to = [e.clientX, e.clientY]; });
  const end = (e: PointerEvent) => { if (fingers.delete(e.pointerId) && from) { to = [e.clientX || to[0], e.clientY || to[1]]; turn(); } };
  pv.addEventListener('pointerup', end);
  pv.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); turn(); });
}

// ---------- ③ buy the bricks ----------
function lotEl(b: SqBomLine) {
  const lot = document.createElement('div'); lot.className = 'lot';
  const eid = elementId(b.part, b.color);
  lot.title = `${b.qty}× ${times(b.name)}, ${b.colorName} · BrickLink ${brickLinkId(b.part)} · ${eid ? `LEGO Element ${eid}` : 'not sold at LEGO'}`;
  const c = document.createElement('canvas'); c.width = 112; c.height = 88;
  partIcon(c.getContext('2d')!, 56, 44, b.kind, b.w, b.d, b.h, b.color, 92, 72);
  const t = document.createElement('span');
  const [, kind, size] = times(b.name).match(/^(.*?)\s*(\d+×\d+)?$/)!;
  t.innerHTML = `<span class="q">${b.qty}x</span><small class="nm">${esc(kind)}${size ? ` <span class="sz">${size}</span>` : ''}</small><small>${esc(b.colorName)}</small>`;
  lot.append(c, t);
  if (!eid) { const dot = document.createElement('i'); dot.className = 'dot bl'; lot.append(dot); }
  return lot;
}
function renderBuy(m: SqModel) {
  const s = orderSummary(m), total = m.bom.length, missing = s.brickLinkOnly.length;
  $('shop-sum').textContent = `${total} lots · ${m.pieces.length.toLocaleString('en')} pieces`;
  const row = (name: string, lots: number, pieces: number, grams: number, cost: number, cls = '') =>
    `<div class="st${cls}"><b>${name}</b><span>${lots} lots</span><span>${pieces.toLocaleString('en')} pieces</span><span class="g">${kg(grams)}</span><span>≈ €${cost}</span></div>`;
  const q = m.subtotals.squiggle, d = m.subtotals.display;
  $('subtot').innerHTML = row('Stamp', q.lots, q.pieces, q.grams, q.cost) + row('Base', d.lots, d.pieces, d.grams, d.cost) + row('Total', total, m.pieces.length, m.grams, m.cost, ' total');
  const g = $('shop-grid'); g.innerHTML = '';
  for (const role of ['squiggle', 'display'] as const) {
    const lines = m.bom.filter(l => l.role === role), st = m.subtotals[role];
    if (!lines.length) continue;
    const h = document.createElement('div'); h.className = 'shop-sec';
    h.innerHTML = `<b>${role === 'squiggle' ? 'Stamp' : 'Base'}</b><span>${st.lots} lots · ${st.pieces.toLocaleString('en')} pieces · ${kg(st.grams)} · ≈ €${st.cost}</span>`;
    g.append(h, ...lines.map(lotEl));
  }
  const more = $('shop-more');
  more.hidden = total <= 8;
  $('shoplist').classList.remove('open');
  more.textContent = `See all ${total} lots ▾`;
  $('shop-keys').innerHTML = missing
    ? `<i class="dot bl"></i> ${missing} lot${missing > 1 ? 's' : ''} LEGO doesn’t sell: get ${missing > 1 ? 'them' : 'it'} on BrickLink`
    : 'Every lot has a LEGO Element ID: all of it can be ordered on Pick a Brick, or on BrickLink.';
  $('lego-n').textContent = String(s.lego.length);
  $('lego-total').textContent = missing ? `/${total} lots` : ' lots';
  $<HTMLButtonElement>('buy-lego').disabled = s.lego.length === 0;
  $('lego-guide').hidden = true;
  const files = pickABrickFiles(m).length;
  $('lego-line').textContent = `${files > 1 ? `${files} files` : 'One file'} for “Upload List” · ${s.legoPieces.toLocaleString('en')} pieces`;
  $('bl-n').textContent = String(total);
  $('bl-total').textContent = ' lots';
  $('bl-sub').innerHTML = `Independent shops<span class="sub2"> · ${missing ? 'every lot, the rest too' : 'if LEGO runs out'}</span>`;
  $('bl-after').hidden = true;
  $('pab-files').textContent = files > 1 ? `${files} files, 400 references each at most` : 'one CSV file';
}
$('shop-more').addEventListener('click', () => {
  const open = $('shoplist').classList.toggle('open');
  $('shop-more').textContent = open ? 'Show less ▴' : `See all ${model?.bom.length ?? ''} lots ▾`;
});
let understood = false;
function beforeOrder(): Promise<boolean> {
  if (understood) return Promise.resolve(true);
  const d = $<HTMLDialogElement>('before-order'), ok = $<HTMLInputElement>('bo-ok'), go = $<HTMLButtonElement>('bo-continue');
  ok.checked = false; go.disabled = true;
  ok.onchange = () => { go.disabled = !ok.checked; };
  d.showModal();
  return new Promise(res => { d.onclose = () => { understood = d.returnValue === 'ok' && ok.checked; res(understood); }; });
}
async function orderAction(make: (m: SqModel, l: StampLoaded) => void | Promise<void>) {
  const m = model, l = loaded;
  if (m && l && await beforeOrder()) await make(m, l);
}
const downloadLego = (m: SqModel, l: StampLoaded) => {
  const files = pickABrickFiles(m), names = pickABrickNames(m, l, files.length);
  files.forEach((f, i) => setTimeout(() => save(new Blob([f], { type: 'text/csv' }), names[i]), i * 400));
  return names;
};
$('buy-lego').addEventListener('click', () => orderAction((m, l) => {
  const names = downloadLego(m, l);
  $('lego-file').textContent = names.length > 1 ? `${names.length} files saved to your Downloads (${names[0]} …): upload them one after the other` : `${names[0]} · saved to your Downloads`;
  const g = $('lego-guide'); g.hidden = false;
  g.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}));
$('lego-again').addEventListener('click', () => orderAction((m, l) => { downloadLego(m, l); }));
$('buy-bl').addEventListener('click', () => orderAction(async (m, l) => {
  const xml = brickLinkXML(m);
  let copied = true;
  try { await navigator.clipboard.writeText(xml); } catch { copied = false; save(new Blob([xml], { type: 'application/xml' }), `${fileBase(m, l)}-bricklink.xml`); }
  $('bl-after-text').textContent = copied ? `List copied (all ${m.bom.length} lots)` : 'Couldn’t copy: list downloaded instead (open it and copy its text)';
  $('bl-after').hidden = false;
}));
$('dl-pab').addEventListener('click', () => orderAction((m, l) => { downloadLego(m, l); }));
$('dl-xml').addEventListener('click', () => orderAction((m, l) => save(new Blob([brickLinkXML(m)], { type: 'application/xml' }), `${fileBase(m, l)}-bricklink.xml`)));
$('dl-csv').addEventListener('click', () => { if (model && loaded) save(new Blob([partsCSV(model)], { type: 'text/csv' }), `${fileBase(model, loaded)}-parts.csv`); });

// ---------- panels ----------
function busy(text: string | null) {
  $('busy').hidden = text === null;
  $('stage-btns').hidden = text !== null;
  if (text) $('busy-text').textContent = text;
}
function showError(msg: string | null) {
  $('error').hidden = !msg;
  $('error-text').textContent = msg ?? '';
  if (msg) $('error').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('replay').addEventListener('click', () => { $('hint').hidden = true; $('reset').hidden = true; $('skip').hidden = false; stage?.play(); });
$('skip').addEventListener('click', () => stage?.skip());
$('reset').addEventListener('click', () => { stage?.resetView(); $('reset').hidden = true; });

// ---------- sticky section menu ----------
const secLinks = [...document.querySelectorAll<HTMLAnchorElement>('#secnav a')];
secLinks.forEach(a => a.addEventListener('click', e => { e.preventDefault(); $(a.dataset.sec!).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
const secObserver = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) secLinks.forEach(a => a.classList.toggle('on', a.dataset.sec === e.target.id));
}, { rootMargin: '-45% 0px -50% 0px' });
['sec-model', 'sec-manual', 'sec-buy'].forEach(id => secObserver.observe($(id)));

// a link to a stamp (?id=7) builds it; three.js loads early when the page is idle
{
  const id = urlId(), raw = new URLSearchParams(location.search).get('id');
  if (id !== null) byNumber(id, 'replace');
  else {
    if (raw !== null) { num.value = raw.slice(0, 12); showError('This link has no valid stamp number. Type one, like 7.'); }
    setTimeout(() => { stageModule(); }, 1500);
  }
}

if (import.meta.env.DEV) Object.assign(window, { stb: { get stage() { return stage; }, get model() { return model; }, get loaded() { return loaded; }, get maker() { return maker; }, byNumber } });
