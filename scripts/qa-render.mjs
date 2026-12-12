#!/usr/bin/env node
// Rendered QA in real Chrome via playwright-core + axe-core (both optional, not bundled).
// Usage: node qa-render.mjs <url|file.html> [--out qa-out] [--widths 375,768,1280,1920] [--profile app|marketing|healthcare] [--wait 800]
// Module lookup: $DEOS_QA_MODULES, ./node_modules, parent dirs, global. Chrome: $CHROME_PATH or common install paths.
// Exit: 1 if any BLOCK, 2 on setup failure (missing deps/browser), else 0.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : d);
const input = args.find((a) => !a.startsWith('--') && ![opt('out'), opt('widths'), opt('profile'), opt('wait')].includes(a));
if (!input) { console.error('usage: qa-render.mjs <url|file> [--out dir] [--widths a,b] [--profile p]'); process.exit(2); }
const outDir = path.resolve(opt('out', 'qa-out'));
const widths = opt('widths', '375,768,1280,1920').split(',').map(Number);
const profile = opt('profile', 'app');
const settle = +opt('wait', 800);
const url = /^https?:|^file:/.test(input) ? input : pathToFileURL(path.resolve(input)).href;

function loadModule(name) {
  const bases = [process.env.DEOS_QA_MODULES, path.join(process.cwd(), 'node_modules'), path.join(process.cwd(), '..', 'node_modules'), path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'node_modules')].filter(Boolean);
  for (const b of bases) {
    try { const r = createRequire(path.join(b, 'x.js')); return { mod: r(name), path: r.resolve(name) }; } catch {}
  }
  try { const r = createRequire(import.meta.url); return { mod: r(name), path: r.resolve(name) }; } catch {}
  return null;
}
const pw = loadModule('playwright-core');
if (!pw) { console.error('SETUP: playwright-core not found. See references/installation.md §2 (set DEOS_QA_MODULES). Use qa-static.mjs or a browser MCP instead and report that render QA was not run.'); process.exit(2); }
const axe = loadModule('axe-core');
const axeSource = axe ? fs.readFileSync(axe.path, 'utf8') : null;

const chromeCandidates = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
const exe = chromeCandidates.find((p) => fs.existsSync(p));
const { chromium } = pw.mod;
fs.mkdirSync(outDir, { recursive: true });

const report = { url, profile, when: new Date().toISOString(), tool: { playwrightCore: true, axe: !!axe, chrome: exe || 'playwright-default' }, viewports: [], findings: [], notRun: [] };
const add = (sev, rule, msg, vp) => report.findings.push({ sev, rule, vp, msg });
if (!axe) report.notRun.push('axe-core not found: accessibility scan skipped');

let browser;
try { browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : { channel: 'chrome' }) }); }
catch (e) { console.error('SETUP: cannot launch Chrome: ' + e.message.split('\n')[0]); process.exit(2); }

const pageProbe = () => {
  const out = {};
  const de = document.documentElement;
  out.scrollWidth = de.scrollWidth; out.clientWidth = de.clientWidth;
  out.overflowX = de.scrollWidth > de.clientWidth + 1;
  out.offenders = [];
  if (out.overflowX) {
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > de.clientWidth + 1) { out.offenders.push((el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ` right=${Math.round(r.right)}`); if (out.offenders.length >= 5) break; }
    }
  }
  // tap targets
  const small = [];
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [tabindex]:not([tabindex="-1"])')) {
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (r.right <= 0 || r.bottom <= 0 && getComputedStyle(el).position === 'fixed') continue; // off-screen (e.g. skip link until focused)
    // inline text links are exempt from the 24px rule when inside text
    if (el.tagName === 'A' && cs.display === 'inline') continue;
    if (r.width < 24 || r.height < 24) small.push(`${el.tagName.toLowerCase()} "${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  out.smallTargets = small.slice(0, 8); out.smallTargetCount = small.length;
  out.title = document.title; out.lang = de.lang; out.h1 = document.querySelectorAll('h1').length;
  out.minFont = (() => { let m = 99; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; let c = 0; while ((n = w.nextNode()) && c < 4000) { if (n.textContent.trim().length > 2) { const p = n.parentElement; if (p && getComputedStyle(p).display !== 'none') { const fs = parseFloat(getComputedStyle(p).fontSize); if (fs < m) m = fs; } } c++; } return m === 99 ? null : m; })();
  out.images = [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src).slice(0, 5);
  out.imgNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
  return out;
};

async function newPage(width, reducedMotion) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 812 : 900 }, deviceScaleFactor: 1, reducedMotion: reducedMotion ? 'reduce' : 'no-preference', isMobile: width < 500, hasTouch: width < 500 });
  const page = await ctx.newPage();
  const errors = [], failed = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));
  page.on('requestfailed', (r) => failed.push(r.url().slice(0, 120) + ' ' + (r.failure()?.errorText || '')));
  await page.addInitScript(() => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {} });
  return { ctx, page, errors, failed };
}

for (const w of widths) {
  const { ctx, page, errors, failed } = await newPage(w, false);
  const vp = { width: w };
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(settle);
    // scroll through to trigger lazy content and scroll animations, then back to top
    await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
    await page.waitForTimeout(300);
    Object.assign(vp, await page.evaluate(pageProbe));
    vp.cls = +(await page.evaluate(() => window.__cls)).toFixed(4);
    vp.errors = errors; vp.failedRequests = failed;
    const shot = path.join(outDir, `w${w}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    vp.screenshot = shot;
    if (vp.overflowX) add('BLOCK', 'horizontal-overflow', `scrollWidth ${vp.scrollWidth} > ${vp.clientWidth}; offenders: ${vp.offenders.join('; ')}`, w);
    if (errors.length) add('WARN', 'console-errors', errors.slice(0, 3).join(' | '), w);
    if (failed.length) add('WARN', 'failed-requests', failed.slice(0, 3).join(' | '), w);
    if (vp.cls > 0.25) add('BLOCK', 'cls', `CLS ${vp.cls} > 0.25`, w); else if (vp.cls > 0.1) add('WARN', 'cls', `CLS ${vp.cls} > 0.1`, w);
    if (vp.smallTargetCount) add(w < 500 ? 'WARN' : 'INFO', 'tap-target', `${vp.smallTargetCount} targets under 24x24: ${vp.smallTargets.slice(0, 3).join('; ')}`, w);
    if (vp.minFont !== null && vp.minFont < 12) add('WARN', 'small-text', `smallest rendered text ${vp.minFont}px`, w);
    if (vp.images.length) add('WARN', 'broken-images', vp.images.join(', '), w);
    if (!vp.lang) add('BLOCK', 'html-lang', 'document has no lang', w);
    if (w === widths[0]) {
      if (vp.imgNoAlt) add('BLOCK', 'img-alt', `${vp.imgNoAlt} images without alt attribute`, w);
      if (!vp.title) add('WARN', 'title', 'empty <title>', w);
      if (vp.h1 !== 1) add('INFO', 'h1', `${vp.h1} h1 elements`, w);
    }
    // axe at smallest and largest widths
    if (axeSource && (w === widths[0] || w === widths[widths.length - 1])) {
      await page.evaluate(axeSource);
      const res = await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') })); });
      vp.axe = res;
      for (const v of res) add(v.impact === 'critical' || v.impact === 'serious' ? 'BLOCK' : 'WARN', 'axe:' + v.id, `${v.help} (${v.nodes} nodes, e.g. ${v.sample})`, w);
    }
    // keyboard focus walk at the first (mobile) and a desktop width
    if (w === widths[0] || w === 1280) {
      const reached = []; let noIndicator = 0, stuck = 0, last = null;
      await page.evaluate(() => document.body.focus());
      for (let i = 0; i < 50; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement; if (!el || el === document.body) return null;
          const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
          const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
          const shadow = cs.boxShadow && cs.boxShadow !== 'none';
          const label = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('name') || el.tagName).trim().slice(0, 30);
          return { sel: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), label, visibleIndicator: outline || shadow, inView: r.bottom > 0 && r.top < innerHeight, covered: (() => { const x = r.left + r.width / 2, y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); return t && !(el === t || el.contains(t) || t.contains(el)); })() };
        });
        if (!info) { if (reached.length) break; continue; }
        if (last === info.sel + info.label) { stuck++; if (stuck > 2) { add('BLOCK', 'keyboard-trap', `focus stuck on ${info.sel} "${info.label}"`, w); break; } } else stuck = 0;
        last = info.sel + info.label;
        if (!info.visibleIndicator) noIndicator++;
        if (info.covered && info.inView) add('WARN', 'focus-obscured', `${info.sel} "${info.label}" focused but covered by another element (WCAG 2.4.11)`, w);
        reached.push(info.sel);
      }
      vp.focusWalk = { reached: reached.length, withoutOutlineOrShadow: noIndicator };
      if (reached.length === 0) add('INFO', 'no-focusable', 'no focusable elements reached by Tab', w);
      if (reached.length && noIndicator > reached.length * 0.5) add('WARN', 'focus-indicator', `${noIndicator}/${reached.length} focused elements show no outline or box-shadow (check custom focus styles manually)`, w);
    }
  } catch (e) { add('BLOCK', 'load-failed', e.message.split('\n')[0], w); }
  report.viewports.push(vp);
  await ctx.close();
}

// reduced-motion pass at 1280: nothing should still be animating transforms/opacity continuously
{
  const { ctx, page } = await newPage(1280, true);
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(settle + 400);
    const rm = await page.evaluate(() => {
      const anims = document.getAnimations().filter((a) => a.playState === 'running');
      const infinite = anims.filter((a) => { const t = a.effect?.getComputedTiming?.(); return t && t.iterations === Infinity; });
      const hidden = [...document.querySelectorAll('body *')].filter((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.opacity === '0' && r.width > 40 && r.height > 20 && cs.visibility !== 'hidden' && el.textContent.trim().length > 20; }).slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''));
      return { running: anims.length, infinite: infinite.length, invisibleTextBlocks: hidden, matches: matchMedia('(prefers-reduced-motion: reduce)').matches };
    });
    report.reducedMotion = rm;
    if (rm.infinite) add('WARN', 'reduced-motion-infinite', `${rm.infinite} infinite animations still running with prefers-reduced-motion: reduce`, 1280);
    if (rm.invisibleTextBlocks.length) add('BLOCK', 'reduced-motion-hidden-content', `content stays at opacity 0 under reduced motion: ${rm.invisibleTextBlocks.join(', ')} (reveals must default to visible)`, 1280);
    await page.screenshot({ path: path.join(outDir, 'reduced-motion-1280.png'), fullPage: false });
  } catch (e) { add('WARN', 'reduced-motion-pass-failed', e.message.split('\n')[0], 1280); }
  await ctx.close();
}
// no-JS pass: content must exist without scripts
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    const nojs = await page.evaluate(() => ({ textLength: document.body.innerText.trim().length, hiddenBlocks: [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).opacity === '0' && el.textContent.trim().length > 20).length }));
    report.noJs = nojs;
    if (nojs.textLength < 40) add('INFO', 'no-js-empty', 'page body is nearly empty without JavaScript (fine for SPAs, a risk for content/marketing pages)', 1280);
    if (nojs.hiddenBlocks && profile !== 'app') add('WARN', 'no-js-hidden-content', `${nojs.hiddenBlocks} text blocks at opacity 0 without JS (reveal animations hide content)`, 1280);
  } catch (e) { report.notRun.push('no-js pass failed: ' + e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close();

const order = { BLOCK: 0, WARN: 1, INFO: 2 };
report.findings.sort((a, b) => order[a.sev] - order[b.sev]);
report.counts = report.findings.reduce((c, f) => ((c[f.sev]++), c), { BLOCK: 0, WARN: 0, INFO: 0 });
report.notRun.push('screen reader, real devices, Lighthouse/field LCP+INP, hover states, and task flows are not covered by this script');
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));

console.log(`qa-render  ${url}\n  widths=${widths.join(',')} profile=${profile}  BLOCK=${report.counts.BLOCK} WARN=${report.counts.WARN} INFO=${report.counts.INFO}  -> ${path.join(outDir, 'report.json')}`);
for (const v of report.viewports) console.log(`  ${String(v.width).padStart(4)}px  overflowX=${v.overflowX ?? '?'}  cls=${v.cls ?? '?'}  minFont=${v.minFont ?? '?'}  smallTargets=${v.smallTargetCount ?? '?'}  axe=${v.axe ? v.axe.length + ' rules' : '-'}  focus=${v.focusWalk ? v.focusWalk.reached + ' stops' : '-'}`);
let n = 0; for (const f of report.findings) { if (n++ > 25) { console.log('  … see report.json'); break; } console.log(`  ${f.sev.padEnd(5)} ${f.rule.padEnd(26)} @${f.vp}  ${f.msg}`); }
console.log(report.counts.BLOCK ? 'RESULT: BLOCKING issues found' : 'RESULT: no blocking issues in the checks run');
process.exit(report.counts.BLOCK ? 1 : 0);
