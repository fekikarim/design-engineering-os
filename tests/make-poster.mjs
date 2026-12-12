#!/usr/bin/env node
// Renders the 3D hero's designed resting pose to a transparent PNG used as the poster / no-WebGL fallback.
// Usage: DEOS_QA_MODULES=... node tests/make-poster.mjs <page-url> <out.png>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const [url, out] = process.argv.slice(2);
const req = createRequire(path.join(process.env.DEOS_QA_MODULES || process.cwd() + '/node_modules', 'x.js'));
const { chromium } = req('playwright-core');
const exe = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const b = await chromium.launch({ headless: true, executablePath: exe });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
const p = await ctx.newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => window.__scene3d?.state === 'ready'); await p.waitForTimeout(500);
await p.addStyleTag({ content: 'html,body,.hero{background:transparent!important}' });
await (await p.$('#c3d')).screenshot({ path: out, omitBackground: true }); await b.close(); console.log('wrote', out);
