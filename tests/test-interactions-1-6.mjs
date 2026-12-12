#!/usr/bin/env node
// Behaviour tests for the redesigned templates 1-6 (real Chrome via playwright-core).
// Serve from the skill ROOT:  python3 -m http.server 8765   (templates 1, 4, 5 load ../../../assets and ../../fixtures)
// Usage: DEOS_QA_MODULES=<dir with playwright-core> node tests/test-interactions-1-6.mjs [baseUrl]
import { createRequire } from 'node:module';
const req = createRequire((process.env.DEOS_QA_MODULES || process.cwd() + '/node_modules') + '/x.js');
const { chromium } = req('playwright-core');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/tests/implementations';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); };
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
async function page(path, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const p = await ctx.newPage(); p.errs = [];
  p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', (e) => p.errs.push(String(e)));
  await p.goto(BASE + path); await p.waitForTimeout(1300); return p;
}
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const generic = async (path, label) => {
  const p = await page(path); const a = await noOverflow(p); const e1 = p.errs.length;
  const m = await page(path, { viewport: { width: 375, height: 812 } }); const b = await noOverflow(m);
  ok(a && b, `${label}: no horizontal overflow at 1280 and 375`); ok(e1 === 0 && m.errs.length === 0, `${label}: no console errors ${p.errs.concat(m.errs).join(';')}`);
  await p.context().close(); await m.context().close();
};

// ---------- 1 enterprise dashboard ----------
{
  const p = await page('/1-enterprise-saas/index.html'); const N = () => p.evaluate(() => ({ ...window.__nw, selected: [...(window.__nw.selected || [])].length }));
  await p.click('#range button:has-text("90d")'); await p.waitForTimeout(900);
  ok((await N()).range === '90d' || (await N()).range === 90, '1: range control switches to 90d');
  await p.focus('#chart'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !!document.querySelector('#chart').parentElement.textContent.match(/\$/)), '1: chart opens a keyboard tooltip with values');
  await p.fill('#q', 'helix'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => !r.hidden && r.offsetParent).length === 1), '1: filter narrows the table to one row');
  await p.fill('#q', ''); await p.click('th button[data-k]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('th[aria-sort="ascending"], th[aria-sort="descending"]')), '1: sorting sets aria-sort');
  await p.keyboard.press('Control+k'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelector('#pal').open), '1: Ctrl+K opens the command palette'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.querySelector('#pal').open), '1: Escape closes the palette');
  await p.focus('tbody tr:first-child'); const rid = await p.evaluate(() => document.activeElement.dataset.id); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.querySelector('dialog.drawer[open]')), '1: Enter on a row opens the account drawer');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('dialog.drawer[open]') && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.id === document.querySelector('tbody tr:first-child').dataset.id), '1: closing the drawer returns focus to the row');
  const t0 = await p.evaluate(() => document.documentElement.dataset.theme || 'system'); await p.click('#theme, button[aria-label*="heme" i]'); await p.waitForTimeout(200);
  ok((await p.evaluate(() => document.documentElement.dataset.theme || 'system')) !== t0, '1: theme button cycles the theme');
  await p.context().close(); await generic('/1-enterprise-saas/index.html', '1');
  const r = await page('/1-enterprise-saas/index.html', { reducedMotion: 'reduce' }); ok(await noOverflow(r) && r.errs.length === 0, '1: reduced motion renders cleanly'); await r.context().close();
}

// ---------- 2 healthcare wizard ----------
{
  const p = await page('/2-healthcare/index.html'); const C = () => p.evaluate(() => window.__clinic);
  await p.click('#next'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.querySelector('#errsum').hidden && document.activeElement.id === 'errsum'), '2: submitting empty details shows an error summary and moves focus to it');
  ok((await C()).step === 1, '2: invalid step does not advance');
  await p.fill('#name', 'Sam Lee'); await p.fill('#phone', '555 0100'); await p.click('#next'); await p.waitForTimeout(300);
  ok((await C()).step === 2 && await p.evaluate(() => document.activeElement.id === 'h'), '2: valid details advance and focus lands on the step heading');
  ok(await p.evaluate(() => document.querySelector('#progress li[aria-current="step"]').textContent.includes('2.')), '2: progress marks step 2 as current');
  await p.click('#next'); await p.waitForTimeout(200); ok((await C()).step === 2, '2: cannot continue without choosing a time');
  await p.click('#days label:nth-child(2)'); await p.click('#slots label:has(input:not(:disabled))'); await p.click('#next'); await p.waitForTimeout(300);
  ok((await C()).step === 3 && (await p.textContent('#review')).includes('Sam Lee'), '2: review step shows the entered details');
  await p.click('#review .link >> nth=0'); await p.waitForTimeout(250); ok((await C()).step === 1 && await p.evaluate(() => document.activeElement.id === 'name'), '2: "Change" jumps back and focuses the field');
  await p.click('#next'); await p.click('#next'); await p.click('#next'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('#done').hidden && document.querySelector('#done').textContent.includes('Nothing was sent')), '2: confirmation appears and states nothing was sent');
  const url = p.url(); ok(!/Sam|555/.test(url), '2: no personal data in the URL');
  const s0 = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)); await p.click('#again'); await p.click('#ts-plus'); ok(await p.evaluate((a) => parseFloat(getComputedStyle(document.documentElement).fontSize) > a, s0), '2: text size control enlarges text');
  await p.click('#hc'); ok(await p.evaluate(() => document.documentElement.dataset.contrast === 'high'), '2: high-contrast toggle applies');
  await p.context().close(); await generic('/2-healthcare/index.html', '2');
}

// ---------- 3 portfolio ----------
{
  const p = await page('/3-portfolio/index.html', { viewport: { width: 1280, height: 800 } }); const I = () => p.evaluate(() => window.__ines);
  ok(!!(await I()).lenis && !(await I()).reduced, '3: Lenis active with motion allowed');
  const reel = await p.evaluate(() => { const r = document.querySelector('#reel').getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
  const nums = []; for (const f of [.1, .5, .9]) { await p.evaluate((y) => window.__lenis.scrollTo(y, { immediate: true }), reel.top + (reel.h - 800) * f); await p.waitForTimeout(500); nums.push(await p.textContent('#num')); }
  ok(new Set(nums).size === 3 && +nums[2] > +nums[0], `3: sticky reel scrubs the counter (${nums.join(' / ')})`);
  await p.evaluate(() => window.__lenis.scrollTo(document.querySelector('#work').offsetTop, { immediate: true })); await p.waitForTimeout(600);
  await p.click('#filters button[data-f="film"]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => [...document.querySelectorAll('.card')].filter((c) => !c.hidden).every((c) => c.dataset.f === 'film')), '3: filter shows only the chosen category');
  await p.click('#filters button[data-f="all"]'); await p.waitForTimeout(400);
  await p.click('.card:nth-child(2) button.open'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => document.querySelector('#case').open && window.__ines.open === 1), '3: opening a project shows the case dialog');
  await p.keyboard.press('ArrowRight'); ok((await I()).open === 2, '3: arrow keys step through projects');
  await p.keyboard.press('Escape'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !document.querySelector('#case').open && document.activeElement.classList.contains('open')), '3: Escape closes and returns focus to the project');
  await p.context().close(); await generic('/3-portfolio/index.html', '3');
  const r = await page('/3-portfolio/index.html', { reducedMotion: 'reduce' }); const rr = await r.evaluate(() => ({ lenis: !!window.__ines.lenis, num: document.querySelector('#num').textContent, sticky: getComputedStyle(document.querySelector('#reel .stage')).position })); ok(!rr.lenis && rr.num === '120' && rr.sticky !== 'sticky', '3: reduced motion has no Lenis, a final counter and no sticky runway'); await r.context().close();
}

// ---------- 4 AI landing ----------
{
  const p = await page('/4-ai-landing/index.html'); const N = () => p.evaluate(() => window.__notely);
  await p.waitForTimeout(6500); ok((await N()).shown === 5, '4: live demo streams all transcript lines');
  await p.click('#replay'); await p.waitForTimeout(700); await p.click('#pp'); const s1 = (await N()).shown; await p.waitForTimeout(2800); ok((await N()).shown === s1 && (await N()).paused, '4: pause button stops the demo');
  await p.evaluate(() => document.querySelector('#pricing').scrollIntoView()); await p.click('#bill'); await p.waitForTimeout(700);
  ok((await N()).billing === 'yearly' && (await p.textContent('[data-m="12"]')) === '$10', '4: yearly billing switches the price to $10');
  await p.evaluate(() => document.querySelector('#calc').scrollIntoView()); await p.fill('#c-m', '40'); await p.waitForTimeout(200); const h = (await N()).hours; ok(h >= 20, `4: estimate recalculates from the visitor's inputs (${h} h)`);
  await p.evaluate(() => document.querySelector('#compare').scrollIntoView()); await p.fill('#ba-r', '30'); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#ba')).getPropertyValue('--p').trim() === '30%'), '4: before/after slider moves the reveal');
  await p.evaluate(() => scrollTo(0, document.querySelector('#steps li:nth-child(3)').getBoundingClientRect().top + scrollY - 300)); await p.waitForTimeout(600); ok((await N()).step === 3, '4: sticky mock follows the step in view');
  await p.context().close(); await generic('/4-ai-landing/index.html', '4');
  const r = await page('/4-ai-landing/index.html', { reducedMotion: 'reduce' }); ok((await r.evaluate(() => window.__notely)).shown === 5 && await r.evaluate(() => document.querySelector('#pp').hidden), '4: reduced motion shows the finished demo and hides the demo controls'); await r.context().close();
}

// ---------- 5 brand redesign ----------
{
  const p = await page('/5-brand-redesign/index.html'); const brand = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() + '|' + getComputedStyle(document.documentElement).getPropertyValue('--radius').trim() + '|' + getComputedStyle(document.documentElement).getPropertyValue('--font').trim());
  ok(brand === '#0b5fff|6px|Inter,sans-serif', `5: brand tokens preserved (${brand})`);
  ok(await p.evaluate(() => !window.__invoice.dirty && document.querySelector('#bar').dataset.on === 'false'), '5: clean form hides the save bar');
  await p.fill('#pf', 'ACME'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__invoice.dirty && document.querySelector('#bar').dataset.on === 'true' && document.querySelector('#pv-no').textContent.startsWith('ACME')), '5: editing marks dirty, shows the bar and updates the live preview');
  await p.fill('#pt', '999'); await p.click('#save'); await p.waitForTimeout(250); ok(await p.evaluate(() => document.querySelector('#pt').closest('.field').dataset.invalid === 'true' && document.activeElement.id === 'pt'), '5: invalid value blocks save and focuses the field');
  await p.fill('#pt', '30'); await p.click('#save'); await p.waitForTimeout(1000); ok(await p.evaluate(() => !window.__invoice.dirty), '5: valid save clears the dirty state');
  await p.fill('#bn', 'Other Name'); await p.click('#discard'); await p.waitForTimeout(250); ok(await p.evaluate(() => document.querySelector('#dlg').open), '5: discard asks for confirmation');
  await p.click('#yes'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('#bn').value === 'Dana Reyes Design' && !window.__invoice.dirty), '5: confirming restores the saved values');
  await p.setInputFiles('#lg', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('no') }); await p.waitForTimeout(200); ok((await p.textContent('#lg-e')).length > 0, '5: wrong file type is rejected with a message');
  await p.context().close(); await generic('/5-brand-redesign/index.html', '5');
}

// ---------- 6 bakery ----------
{
  const p = await page('/6-simple-landing/index.html');
  await p.click('#filters button[data-f="bread"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => [...document.querySelectorAll('#items li')].filter((l) => !l.hidden).every((l) => l.dataset.c === 'bread')), '6: menu filter shows only bread');
  ok(await p.evaluate(() => document.querySelectorAll('#hours tr').length === 7 && typeof window.__loaf.open === 'boolean'), '6: open-now note and weekly hours render (placeholder hours labelled)');
  const noJs = await (await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })).newPage(); await noJs.goto(BASE + '/6-simple-landing/index.html'); ok((await noJs.textContent('body')).includes('Country sourdough') && (await noJs.textContent('body')).includes('Alder Street'), '6: content is complete without JavaScript');
  await p.context().close(); await generic('/6-simple-landing/index.html', '6');
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
