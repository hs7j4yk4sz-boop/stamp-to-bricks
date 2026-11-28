// Walk the published site (no dev hooks): #1234 on desktop and mobile, from
// the number to the order files. Screenshots in out/live/.
//   node scripts/live-check.cjs [url]
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const { exe } = require('./shot.cjs');
const URL_ = process.argv[2] || 'https://hs7j4yk4sz-boop.github.io/squiggle-to-bricks/', OUT = 'out/live';
const DEVICES = {
  desktop: { viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' },
};
const fails = [];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: exe(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  for (const [dev, o] of Object.entries(DEVICES)) {
    console.log(`===== ${dev} =====`);
    const ctx = await b.newContext({ ...o, acceptDownloads: true });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(URL_).origin });
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const check = (ok, msg) => { console.log(`  ${ok ? '✓' : '✗'} ${msg}`); if (!ok) fails.push(`${dev}: ${msg}`); };
    const shot = n => p.screenshot({ path: `${OUT}/${dev}-${n}.png` });
    const stats = () => p.evaluate(() => document.getElementById('stats').innerText.replace(/\s+/g, ' '));
    const pieces = async () => +((await stats()).match(/Pieces ([\d,]+)/)?.[1] ?? '0').replace(/,/g, '');
    const download = async click => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), click()]); const f = `${OUT}/${dev}-${d.suggestedFilename()}`; await d.saveAs(f); return f; };

    await p.goto(URL_, { waitUntil: 'networkidle' });
    check(await p.title() === 'Squiggle to Bricks' && /Build your Chromie Squiggle with real bricks/.test(await p.textContent('body')), 'landing: title and subtitle');
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll on the landing');
    await shot('01-landing');

    const t0 = Date.now();
    await p.fill('#sq-number', '1234'); await p.click('.go');
    await p.waitForFunction(() => { const i = document.getElementById('orig-img'); return !i.hidden && i.naturalWidth > 0; }, null, { timeout: 60000 });
    await p.waitForFunction(() => /Pieces\s*674/.test(document.getElementById('stats').innerText), null, { timeout: 90000 });
    check(true, `#1234: original shown and the Large Frame built, 674 pieces, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    check(/own script/.test(await p.textContent('#orig-origin')), `origin: “${(await p.textContent('#orig-origin')).trim()}”`);
    check(/Checked: solid/.test(await p.textContent('#pill')), `“${(await p.textContent('#pill')).trim()}” · ${(await p.textContent('#status-short')).trim()}`);
    await p.waitForTimeout(9000);   // the build animation
    await p.locator('#sec-model').scrollIntoViewIfNeeded(); await p.evaluate(() => document.getElementById('sec-model').scrollIntoView());
    await p.waitForTimeout(500); await shot('02-frame');
    const blank = await p.evaluate(() => { const c = document.getElementById('view'), t = document.createElement('canvas'); t.width = 64; t.height = 40; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4); return s.size; });
    check(blank > 20, `the 3D view is drawn (${blank} distinct colours)`);

    for (const [d, n] of [['floating', 915], ['backdrop', 1014]]) {
      await p.click(`.disp[data-display="${d}"]`);
      await p.waitForFunction(n => new RegExp('Pieces\\s*' + n.toLocaleString('en')).test(document.getElementById('stats').innerText), n, { timeout: 60000 });
      check(true, `${d}: ${n} pieces · ${(await stats()).slice(0, 90)}`);
    }
    await p.waitForTimeout(1500); await shot('03-backdrop');
    await p.click('[data-format="mosaic"]');
    await p.waitForFunction(() => /Pieces\s*590/.test(document.getElementById('stats').innerText), null, { timeout: 60000 });
    check(true, `mosaic 96×48: 590 pieces`);
    await p.waitForTimeout(1500); await shot('04-mosaic');
    await p.click('[data-format="relief"]'); await p.click('.disp[data-display="frame"]');
    await p.waitForFunction(() => /Pieces\s*674/.test(document.getElementById('stats').innerText), null, { timeout: 60000 });
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll with a model shown');

    // instructions
    await p.evaluate(() => document.getElementById('sec-manual').scrollIntoView());
    await p.waitForFunction(() => !document.getElementById('dl-pdf').disabled && /page/.test(document.getElementById('manual-sub').textContent), null, { timeout: 90000 });
    for (let i = 0; i < 4; i++) { await p.click('#pg-next'); await p.waitForTimeout(700); }
    check(/Step/.test(await p.textContent('#pg-label')), `reader: ${(await p.textContent('#manual-sub')).trim()} · on “${(await p.textContent('#pg-label')).trim()}”`);
    await p.waitForTimeout(1500); await shot('05-reader');
    const pdf = await download(() => p.click('#dl-pdf'));
    const pb = fs.readFileSync(pdf), pages = (pb.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    check(pb.slice(0, 5).toString() === '%PDF-' && pages === 28, `PDF ${path.basename(pdf)}: ${(pb.length / 1e6).toFixed(1)} MB, ${pages} pages`);

    // buy
    await p.evaluate(() => document.getElementById('sec-buy').scrollIntoView());
    await p.waitForTimeout(600); await shot('06-buy');
    check(/Buy on LEGO Pick a Brick/.test(await p.textContent('#buy-lego')), `button: “${(await p.locator('#buy-lego b').first().textContent()).trim()}”, background ${await p.evaluate(() => getComputedStyle(document.getElementById('buy-lego')).backgroundColor)}`);
    await p.click('#buy-lego');
    await p.waitForSelector('#before-order[open]');
    check(await p.isDisabled('#bo-continue'), '“Before you order” opens; Continue is disabled until “I understand”');
    await shot('07-before-you-order');
    await p.check('#bo-ok');
    const csv = await download(() => p.click('#bo-continue'));
    const cb = fs.readFileSync(csv).toString(), lines = cb.split('\r\n');
    check(lines[0] === 'elementId,quantity' && !cb.endsWith('\n') && lines.length === 100 && lines.slice(1).every(l => /^\d+,\d+$/.test(l)) && lines.slice(1).reduce((a, l) => a + +l.split(',')[1], 0) === 674,
      `Pick a Brick CSV ${path.basename(csv)}: header, CRLF, no trailing newline, ${lines.length - 1} lots, 674 pieces`);
    await p.waitForSelector('#lego-guide:not([hidden])');
    check(/Buy on LEGO Pick a Brick in 3 steps/.test(await p.textContent('#lego-guide')), 'the 3-step guide appears');
    await p.evaluate(() => document.getElementById('lego-guide').scrollIntoView()); await p.waitForTimeout(500); await shot('08-guide');
    await p.click('#buy-bl'); await p.waitForSelector('#bl-after:not([hidden])', { timeout: 20000 });
    const clip = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
    check(/List copied|downloaded/i.test(await p.textContent('#bl-after')) && (clip === '' || (clip.match(/<ITEM>/g) || []).length === 99), `BrickLink: “${(await p.textContent('#bl-after-text')).trim()}”${clip ? `, ${(clip.match(/<ITEM>/g) || []).length} items in the clipboard` : ''}`);
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400); await shot('09-footer');
    const foot = await p.textContent('footer');
    check(/Art Blocks/.test(foot) && /LEGO Group/.test(foot) && /BrickLink/.test(foot) && /not physically built/i.test(foot) && /Personal use only/i.test(foot) && /Snowfro/.test(foot) && /John Karp/.test(foot) && /victormustar/.test(foot), 'footer: unofficial, not affiliated, computer-checked, personal use, credits');
    check(!errs.length, `page and console errors: ${errs.length ? errs.join(' | ').slice(0, 300) : 'none'}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails.length ? `\n${fails.length} FAILED:\n- ${fails.join('\n- ')}` : '\nAll checks passed.');
  process.exit(fails.length ? 1 : 0);
})();
