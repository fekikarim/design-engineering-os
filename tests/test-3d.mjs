#!/usr/bin/env node
// Behavioural test for the 3D hero. Needs a local server serving tests/implementations and playwright-core + Chrome.
// Usage: DEOS_QA_MODULES=... node tests/test-3d.mjs http://127.0.0.1:8765/7-portfolio-3d/index.html [outDir]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const url = process.argv[2]; const out = path.resolve(process.argv[3] || 'qa-out-3d'); fs.mkdirSync(out, { recursive: true });
if (!url) { console.error('usage: test-3d.mjs <url> [outDir]'); process.exit(2); }
const req = createRequire(path.join(process.env.DEOS_QA_MODULES || process.cwd() + '/node_modules', 'x.js'));
const { chromium } = req('playwright-core');
const exe = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ headless: true, executablePath: exe });
const results = []; const t = (name, ok, detail = '') => { results.push({ name, ok, detail }); };
const state = (p) => p.evaluate(() => window.__scene3d);
async function open(opts = {}, init) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (init) await page.addInitScript(init);
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(2200);
  return { ctx, page, errors };
}
// pixel stats from a screenshot of the stage
async function stageStats(page, file) {
  const el = await page.$('#stage3d'); const buf = await el.screenshot({ path: path.join(out, file) });
  return page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let lit = 0, orange = 0; for (let i = 0; i < d.length; i += 16) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r + g + b > 120) lit++; if (r > 150 && g < 140 && b < 110) orange++; } return { w: img.width, h: img.height, lit, orange, total: d.length / 16 }; }, buf.toString('base64'));
}

// a) normal
{ const { ctx, page, errors } = await open();
  const s1 = await state(page); await page.waitForTimeout(600); const s2 = await state(page);
  t('WebGL scene reaches ready state', s1.state === 'ready' && s1.reason === 'animated', JSON.stringify(s1));
  t('animation loop is running (frame count increases)', s2.frames > s1.frames, `${s1.frames} -> ${s2.frames}`);
  const px = await stageStats(page, 'normal-stage.png');
  t('canvas shows the knot (orange pixels present, not blank)', px.orange > 150, JSON.stringify(px));
  const dpr = await page.evaluate(() => { const c = document.getElementById('c3d'); return c.width / c.clientWidth; });
  t('pixel ratio capped at 2', dpr <= 2.01, 'ratio ' + dpr.toFixed(2));
  await page.evaluate(() => scrollTo(0, 2600)); await page.waitForTimeout(500); const a = (await state(page)).frames; await page.waitForTimeout(700); const b = (await state(page)).frames;
  t('loop pauses when hero is off-screen', b === a, `${a} -> ${b}`);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600); const c = (await state(page)).frames; t('loop resumes when hero returns', c > b, `${b} -> ${c}`);
  t('no console/page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await page.screenshot({ path: path.join(out, 'normal-1280.png') });
  // context loss
  await page.evaluate(() => { const gl = document.getElementById('c3d').getContext('webgl2'); gl.getExtension('WEBGL_lose_context').loseContext(); }); await page.waitForTimeout(400);
  const lost = await state(page); const vis = await page.evaluate(() => getComputedStyle(document.querySelector('#stage3d .poster')).opacity);
  t('context loss falls back to poster without errors', lost.state === 'lost' && +vis > 0.9 && errors.length === 0, `${lost.state}, poster opacity ${vis}`);
  await ctx.close(); }
// b) reduced motion
{ const { ctx, page } = await open({ reduced: true }); const s1 = await state(page); await page.waitForTimeout(700); const s2 = await state(page);
  t('reduced motion: one static frame, no loop', s1.state === 'ready' && s1.reason === 'static-frame' && s2.frames === s1.frames && s2.frames >= 1, `${s1.frames} -> ${s2.frames}`);
  const px = await stageStats(page, 'reduced-stage.png'); t('reduced motion: static frame is visible', px.orange > 150, JSON.stringify(px)); await ctx.close(); }
// c) no WebGL2
{ const { ctx, page, errors } = await open({}, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; });
  const s = await state(page); t('no WebGL2: poster stays, no three.js loaded', s.state === 'poster' && s.reason === 'no-webgl2', JSON.stringify(s));
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').some((r) => /three\.(module|core)\.js/.test(r.name))); t('no WebGL2: three.js not downloaded', !loaded);
  t('no WebGL2: no errors', errors.length === 0, errors.join(' | ')); await page.screenshot({ path: path.join(out, 'nowebgl-1280.png') }); await ctx.close(); }
// d) save-data
{ const { ctx, page } = await open({}, () => Object.defineProperty(navigator, 'connection', { value: { saveData: true } })); const s = await state(page); t('save-data: poster only', s.state === 'poster' && s.reason === 'save-data', JSON.stringify(s)); await ctx.close(); }
// e) mobile layout + readability over the canvas
{ const { ctx, page } = await open({ viewport: { width: 375, height: 812 } }); const s = await state(page); t('mobile: scene ready', s.state === 'ready', JSON.stringify(s)); await page.screenshot({ path: path.join(out, 'mobile-375.png') });
  const ov = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); t('mobile: no horizontal overflow', !ov); await ctx.close(); }
// f) transfer size
{ const ctx = await browser.newContext(); const page = await ctx.newPage(); let js = 0; page.on('response', async (r) => { if (/\.js$/.test(r.url())) { try { js += (await r.body()).length; } catch {} } });
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(2200); t('info: JS bytes (unminified, uncompressed) for page + three + gsap', true, (js / 1024).toFixed(0) + ' KB'); await ctx.close(); }
await browser.close();
let fail = 0; for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  [' + r.detail + ']' : ''}`); }
console.log(`\n${results.length - fail}/${results.length} passed; screenshots in ${out}`); process.exit(fail ? 1 : 0);
