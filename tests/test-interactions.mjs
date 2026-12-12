#!/usr/bin/env node
// Behaviour tests for templates 8, 9 and 10 (scroll + interaction), real Chrome via playwright-core.
// Usage: DEOS_QA_MODULES=<dir with playwright-core> node tests/test-interactions.mjs [baseUrl]
// Needs the templates served, e.g. `python3 -m http.server 8765 -d tests/implementations`.
import { createRequire } from 'node:module';
const req = createRequire((process.env.DEOS_QA_MODULES || process.cwd() + '/node_modules') + '/x.js');
const { chromium } = req('playwright-core');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/tests/implementations';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); };
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
async function page(opts = {}, path) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const p = await ctx.newPage(); p.errs = [];
  p.on('console', m => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + path); await p.waitForTimeout(1500); return p;
}
const scrollTo = async (p, y) => { await p.evaluate(y => (window.__lenis ? window.__lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y)), y); await p.waitForTimeout(500); };
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// ---------- 8 lumen-story ----------
{
  const p = await page({}, '/8-lumen-story/index.html');
  const L = () => p.evaluate(() => ({ lenis: !!window.__lenis, reduced: window.__lumen.reduced, glow: getComputedStyle(document.documentElement).getPropertyValue('--glow').trim(), bar: document.querySelector('#progress') && getComputedStyle(document.querySelector('#progress')).transform }));
  const a = await L(); ok(a.lenis && !a.reduced, '8: Lenis active with motion allowed');
  const story = await p.evaluate(() => { const r = document.querySelector('#story').getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
  const vals = [];
  for (const f of [.05, .5, .95]) { await scrollTo(p, story.top + story.h * f); vals.push(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() + '|' + getComputedStyle(document.documentElement).getPropertyValue('--o').trim())); }
  ok(new Set(vals).size === 3, `8: story drives lamp glow across scroll (${vals.join(' / ')})`);
  await scrollTo(p, 0); const b0 = (await L()).bar; await scrollTo(p, 3000); const b1 = (await L()).bar; ok(b0 !== b1, '8: progress bar scales with scroll');
  await p.fill('#email', 'nope'); await p.click('#wait button[type=submit], form button[type=submit]'); await p.waitForTimeout(200);
  ok(/valid|email/i.test(await p.textContent('#email-msg')), '8: invalid email is rejected with a message');
  await p.fill('#email', 'a@b.co'); await p.click('form button[type=submit]'); await p.waitForTimeout(200);
  ok(/thank|added|list|saved|noted/i.test(await p.textContent('#email-msg')), '8: valid email shows success (nothing sent)');
  ok(await noOverflow(p), '8: no horizontal overflow at 1280'); ok(p.errs.length === 0, '8: no console errors ' + p.errs.join(';'));
  const m = await page({ viewport: { width: 375, height: 812 } }, '/8-lumen-story/index.html'); ok(await noOverflow(m), '8: no horizontal overflow at 375'); ok(m.errs.length === 0, '8: no console errors at 375');
  const r = await page({ reducedMotion: 'reduce' }, '/8-lumen-story/index.html');
  const rm = await r.evaluate(() => ({ reduced: window.__lumen.reduced, lenis: !!window.__lenis, sticky: [...document.querySelectorAll('#story *')].some(e => getComputedStyle(e).position === 'sticky'), h: document.querySelector('#story').getBoundingClientRect().height, vh: innerHeight }));
  ok(rm.reduced && !rm.lenis, '8: reduced motion disables Lenis'); ok(!rm.sticky && rm.h < rm.vh * 4, `8: reduced motion has no 420svh scroll-runway (story ${Math.round(rm.h)}px)`);
}

// ---------- 9 studio-editorial ----------
{
  const p = await page({}, '/9-studio-editorial/index.html');
  const S = () => p.evaluate(() => window.__fathom);
  await p.mouse.move(300, 300); await p.mouse.move(340, 320, { steps: 3 }); await p.waitForTimeout(200); const s = await S(); ok(s.fine && s.cursor, '9: custom cursor activates on first pointer move (fine pointer)');
  await p.evaluate(() => document.querySelector('#work').scrollIntoView()); await p.waitForTimeout(500);
  const row = await p.$('.rows li:nth-child(2) .row'); const bb = await row.boundingBox(); await p.mouse.move(bb.x + 200, bb.y + bb.height / 2, { steps: 5 }); await p.waitForTimeout(700);
  const pv = await p.evaluate(() => { const r = document.querySelector('#preview').getBoundingClientRect(); return { op: +getComputedStyle(document.querySelector('#preview')).opacity, w: r.width }; });
  ok(pv.op > .5 && pv.w > 100, '9: hovering a work row reveals the preview');
  await p.mouse.move(5, 5); await p.waitForTimeout(500); await p.keyboard.press('Tab');
  await p.focus('.rows li:nth-child(3) .row'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => +getComputedStyle(document.querySelector('#preview')).opacity) > .5, '9: keyboard focus also reveals the preview');
  const mq = await p.evaluate(() => getComputedStyle(document.querySelector('.marquee .track')).animationName); ok(mq && mq !== 'none', '9: marquee runs with motion allowed');
  await scrollTo(p, 1400); await scrollTo(p, 1700); ok(await p.evaluate(() => document.querySelector('header').classList.contains('is-hidden')), '9: header hides on scroll down');
  await scrollTo(p, 1500); ok(!(await p.evaluate(() => document.querySelector('header').classList.contains('is-hidden'))), '9: header returns on scroll up');
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.goto(BASE + '/9-studio-editorial/case.html?p=3'); await p.waitForTimeout(800);
  ok((await p.textContent('#ct')).trim().length > 0 && (await p.evaluate(() => document.title)).length > 0, '9: case page fills from ?p=');
  ok(await noOverflow(p), '9: no horizontal overflow on case page'); ok(p.errs.length === 0, '9: no console errors ' + p.errs.join(';'));
  const c = await page({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } }, '/9-studio-editorial/index.html');
  ok(!(await c.evaluate(() => window.__fathom.cursor)), '9: no custom cursor on touch'); ok(await noOverflow(c), '9: no horizontal overflow at 375');
  const r = await page({ reducedMotion: 'reduce' }, '/9-studio-editorial/index.html');
  ok((await r.evaluate(() => getComputedStyle(document.querySelector('.marquee .track')).animationName)) === 'none', '9: reduced motion stops the marquee');
  ok(await r.evaluate(() => !window.__fathom.cursor && !window.__fathom.magnetic), '9: reduced motion disables cursor and magnetic effects');
}

// ---------- 10 saas-interactive ----------
{
  const p = await page({}, '/10-saas-interactive/index.html');
  const P = () => p.evaluate(() => window.__plotline);
  ok((await P()).supportsViewTimeline, '10: browser supports animation-timeline (CSS scroll-driven animations)');
  const bar = () => p.evaluate(() => getComputedStyle(document.querySelector('.nav .bar')).transform);
  const t0 = await bar(); await scrollTo(p, 1500); ok(t0 !== (await bar()), '10: native scroll() timeline drives the nav progress bar');
  await scrollTo(p, 0);
  await p.click('#tab-list'); await p.waitForTimeout(700); ok((await P()).view === 'list' && (await p.getAttribute('#tab-list', 'aria-selected')) === 'true', '10: clicking a tab switches the view');
  await p.focus('#tab-list'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700);
  ok((await P()).view === 'timeline' && (await p.evaluate(() => document.activeElement.id)) === 'tab-timeline', '10: ArrowRight moves to next tab and focuses it');
  await p.keyboard.press('Home'); await p.waitForTimeout(700); ok((await P()).view === 'board', '10: Home returns to first tab');
  ok((await p.getAttribute('#panel', 'aria-labelledby')) === 'tab-board', '10: tabpanel is labelled by the active tab');
  await p.keyboard.press('Control+k'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('#palette').open), '10: Ctrl+K opens the command palette');
  ok(await p.evaluate(() => document.activeElement.id) === 'pal-q', '10: palette input receives focus');
  await p.keyboard.type('yearly'); await p.waitForTimeout(200); ok((await p.$$('#pal-list li')).length === 1, '10: palette filters commands');
  await p.keyboard.press('Enter'); await p.waitForTimeout(900); ok((await P()).billing === 'yearly', '10: Enter runs the selected command');
  ok(!(await p.evaluate(() => document.querySelector('#palette').open)), '10: palette closes after running');
  const team = () => p.textContent('[data-price="12"]'); ok((await team()).trim() === '$10', `10: yearly price animates to $10 (got ${(await team()).trim()})`);
  await p.keyboard.press('Control+k'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok(!(await p.evaluate(() => document.querySelector('#palette').open)), '10: Esc closes the palette'); ok(await p.evaluate(() => document.activeElement.tagName) !== 'BODY', '10: focus returns to a control after closing');
  await p.click('#billing'); await p.waitForTimeout(700); ok((await team()).trim() === '$12' && (await p.getAttribute('#billing', 'aria-checked')) === 'false', '10: switch toggles back to monthly');
  await p.click('details:nth-of-type(2) summary'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelectorAll('details')[1].open), '10: FAQ item opens');
  ok(await noOverflow(p), '10: no horizontal overflow at 1280'); ok(p.errs.length === 0, '10: no console errors ' + p.errs.join(';'));
  const m = await page({ viewport: { width: 375, height: 812 } }, '/10-saas-interactive/index.html'); ok(await noOverflow(m), '10: no horizontal overflow at 375');
  const nj = await page({ javaScriptEnabled: false }, '/10-saas-interactive/index.html');
  ok(await nj.evaluate(() => [...document.querySelectorAll('h2,.step,.plan,.card')].every(e => +getComputedStyle(e).opacity > .3)), '10: content visible without JavaScript');
  const r = await page({ reducedMotion: 'reduce' }, '/10-saas-interactive/index.html');
  ok(await r.evaluate(() => getComputedStyle(document.querySelector('.reveal')).animationName === 'none' || getComputedStyle(document.querySelector('.reveal')).animationName === ''), '10: reduced motion removes scroll-driven reveals');
  await r.keyboard.press('Control+k'); await r.waitForTimeout(200); ok(await r.evaluate(() => document.querySelector('#palette').open), '10: palette still works with reduced motion');
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
