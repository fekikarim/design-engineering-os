#!/usr/bin/env node
// Static design-QA over source files. No dependencies, no network, read-only.
// Usage: node qa-static.mjs <file-or-dir> [--profile app|marketing|healthcare] [--json]
// Exit code: 1 if any BLOCK finding, else 0.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--profile') + 1]) || '.';
const profile = args.includes('--profile') ? args[args.indexOf('--profile') + 1] : 'app';
const asJson = args.includes('--json');
if (!['app', 'marketing', 'healthcare'].includes(profile)) { console.error('profile must be app|marketing|healthcare'); process.exit(2); }

const EXT = /\.(html?|css|scss|sass|less|jsx|tsx|js|mjs|ts|vue|svelte|astro)$/i;
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.output', 'coverage', 'qa-out', '.svelte-kit', '.turbo']);
function walk(p, out = []) {
  let st; try { st = fs.statSync(p); } catch { return out; }
  if (st.isFile()) { if (EXT.test(p)) out.push(p); return out; }
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    walk(path.join(p, e.name), out);
  }
  return out;
}
const files = walk(path.resolve(target));
if (!files.length) { console.error('no source files found at ' + target); process.exit(2); }

const root = fs.statSync(path.resolve(target)).isDirectory() ? path.resolve(target) : path.dirname(path.resolve(target));
const rel = (f) => path.relative(root, f) || path.basename(f);
const findings = [];
const add = (sev, rule, file, line, msg) => findings.push({ sev, rule, file: rel(file), line, msg });
const lineOf = (src, idx) => src.slice(0, idx).split('\n').length;
const isCss = (f) => /\.(css|scss|sass|less)$/i.test(f);
const isMarkup = (f) => /\.(html?|jsx|tsx|vue|svelte|astro)$/i.test(f);

// ---- colour maths ----
function parseColor(s) {
  s = s.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length === 6 || h.length === 8) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  if (m) return [+m[1], +m[2], +m[3]];
  const named = { white: [255, 255, 255], black: [0, 0, 0] };
  return named[s] || null;
}
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---- collect custom properties per scope for contrast pairs ----
const scopes = {}; // scopeName -> {var: value}
function collectVars(src) {
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(src))) {
    const sel = m[1].split(/[>};]/).pop().trim();
    let scope = null;
    if (/(^|,)\s*:root\s*(,|$)/.test(sel) || sel === 'html') scope = 'light';
    if (/dark|\[data-theme=["']?dark/.test(sel)) scope = 'dark';
    if (!scope) continue;
    const vars = scopes[scope] || (scopes[scope] = {});
    for (const d of m[2].split(';')) { const mm = d.match(/^\s*(--[\w-]+)\s*:\s*(.+?)\s*$/); if (mm) vars[mm[1]] = mm[2]; }
  }
}
function resolveVar(scope, name, depth = 0) {
  const vars = { ...(scopes.light || {}), ...(scopes[scope] || {}) };
  let v = vars[name]; if (!v || depth > 6) return null;
  const ref = v.match(/^var\(\s*(--[\w-]+)/); if (ref) return resolveVar(scope, ref[1], depth + 1);
  return parseColor(v);
}

const minText = profile === 'healthcare' ? 7 : 4.5;
const jsLibs = { gsap: /from\s+['"]gsap|gsap(\.min)?\.js|\bgsap\./, motion: /from\s+['"](motion|framer-motion)|motion\/react/, anime: /animejs|anime\.js|from\s+['"]animejs/, lenis: /lenis/i, three: /from\s+['"]three['"]|three(\.min)?\.js|THREE\./ };
const libsUsed = {};
let anyReducedMotion = false, anyMotionCss = false, anyFocusVisible = false, anyOutlineNone = null;

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  if (src.length > 2_000_000) continue;
  const base = path.basename(f);
  if (isCss(f) || /<style[\s>]/i.test(src)) collectVars(src);

  for (const [k, re] of Object.entries(jsLibs)) if (re.test(src)) (libsUsed[k] ||= []).push(rel(f));
  if (/prefers-reduced-motion/.test(src) || /useReducedMotion|reducedMotion\s*=|matchMedia\([^)]*reduced-motion/.test(src)) anyReducedMotion = true;
  if (/:focus-visible/.test(src)) anyFocusVisible = true;

  let m;
  // transition: all
  const rTA = /transition(?:-property)?\s*:\s*[^;}]*\ball\b/gi;
  while ((m = rTA.exec(src))) add('WARN', 'transition-all', f, lineOf(src, m.index), '`transition: all` animates unintended properties; list properties explicitly.');

  // animating layout properties
  const rLay = /transition(?:-property)?\s*:\s*[^;}]*\b(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*)\b/gi;
  while ((m = rLay.exec(src))) add('WARN', 'layout-animation', f, lineOf(src, m.index), `Transition on layout property "${m[1]}" causes reflow; use transform/opacity or grid-template-rows.`);

  if (/@keyframes|animation\s*:|transition\s*:/.test(src) && isCss(f)) anyMotionCss = true;

  // outline none without replacement
  const rOut = /(outline\s*:\s*(none|0)\b|outline-width\s*:\s*0)/gi;
  while ((m = rOut.exec(src))) {
    const ctx = src.slice(Math.max(0, m.index - 200), m.index + 300);
    const hasAlt = /box-shadow|:focus-visible|border-color|outline-color|ring/.test(ctx);
    if (!hasAlt) add('BLOCK', 'focus-removed', f, lineOf(src, m.index), 'outline removed with no visible replacement nearby; keyboard focus becomes invisible.');
    else anyOutlineNone = anyOutlineNone || [f, lineOf(src, m.index)];
  }

  // 100vw / overflow-x hidden / 100vh
  const r100 = /\b100vw\b/g;
  while ((m = r100.exec(src))) add('WARN', 'vw-width', f, lineOf(src, m.index), '`100vw` includes the scrollbar and causes horizontal overflow; use 100% or `inline-size:100%`.');
  const rOx = /overflow-x\s*:\s*hidden/g;
  while ((m = rOx.exec(src))) add('INFO', 'overflow-x-hidden', f, lineOf(src, m.index), '`overflow-x:hidden` can hide a real overflow bug and break `position:sticky`; find the cause.');
  const rVh = /\b100vh\b/g;
  while ((m = rVh.exec(src))) add('INFO', '100vh', f, lineOf(src, m.index), 'Use `100dvh`/`min-height:100svh` on mobile (address bar).');

  // font sizes
  const rFs = /font-size\s*:\s*(\d+(?:\.\d+)?)px/g;
  while ((m = rFs.exec(src))) {
    const px = +m[1];
    if (px < 12) add('BLOCK', 'tiny-text', f, lineOf(src, m.index), `font-size ${px}px is below the 12px floor.`);
    else if (px < 14 && profile !== 'app') add('WARN', 'small-text', f, lineOf(src, m.index), `font-size ${px}px is small for ${profile}; body should be 16px+.`);
  }

  // tabindex > 0
  const rTab = /tabindex\s*=\s*["']?([1-9]\d*)/gi;
  while ((m = rTab.exec(src))) add('WARN', 'positive-tabindex', f, lineOf(src, m.index), 'Positive tabindex breaks natural focus order.');

  if (isMarkup(f)) {
    const isDocument = /<html[\s>]/i.test(src);
    if (isDocument) {
      if (!/<html[^>]*\blang\s*=/i.test(src)) add('BLOCK', 'html-lang', f, 1, '<html> has no lang attribute.');
      if (!/<meta[^>]+name=["']viewport["']/i.test(src)) add('BLOCK', 'viewport-meta', f, 1, 'Missing viewport meta tag.');
      if (!/<title[^>]*>\s*[^<\s]/i.test(src)) add('WARN', 'title', f, 1, 'Missing or empty <title>.');
      if (profile === 'marketing' && !/<meta[^>]+name=["']description["']/i.test(src)) add('WARN', 'meta-description', f, 1, 'Marketing page without meta description.');
      if (profile === 'marketing' && !/property=["']og:title["']/i.test(src)) add('INFO', 'og-tags', f, 1, 'No Open Graph tags.');
      if (!/<main[\s>]/i.test(src)) add('WARN', 'landmark-main', f, 1, 'No <main> landmark.');
      const h1 = (src.match(/<h1[\s>]/gi) || []).length;
      if (h1 === 0) add('WARN', 'h1-missing', f, 1, 'No <h1>.');
      if (h1 > 1) add('INFO', 'h1-multiple', f, 1, `${h1} <h1> elements.`);
    }
    if (/<meta[^>]+viewport[^>]*(user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b)/i.test(src)) add('BLOCK', 'zoom-disabled', f, lineOf(src, src.search(/user-scalable|maximum-scale/i)), 'Viewport disables zoom (WCAG 1.4.4).');

    // heading order (only plain h1-h6 tags in this file)
    const hs = [...src.matchAll(/<h([1-6])[\s>]/gi)].map((x) => ({ n: +x[1], idx: x.index }));
    for (let i = 1; i < hs.length; i++) if (hs[i].n - hs[i - 1].n > 1) { add('WARN', 'heading-skip', f, lineOf(src, hs[i].idx), `Heading level jumps h${hs[i - 1].n} -> h${hs[i].n}.`); break; }

    // img alt / size
    const rImg = /<img\b([^>]*)>/gi;
    while ((m = rImg.exec(src))) {
      const a = m[1];
      if (!/\balt\s*=|\{\.\.\./i.test(a)) add('BLOCK', 'img-alt', f, lineOf(src, m.index), '<img> without alt (use alt="" for decorative).');
      if (!/\bwidth\s*=/.test(a) && !/aspect-ratio|fill|\{\.\.\./.test(a) && !/\bstyle\s*=/.test(a)) add('INFO', 'img-size', f, lineOf(src, m.index), '<img> without width/height can cause layout shift.');
    }
    // clickable divs
    const rDiv = /<(div|span)\b[^>]*\bon[cC]lick\s*=/g;
    while ((m = rDiv.exec(src))) {
      const tag = src.slice(m.index, src.indexOf('>', m.index));
      if (!/role\s*=\s*["']button|tabindex/i.test(tag)) add('BLOCK', 'div-click', f, lineOf(src, m.index), `<${m[1]}> with onClick and no role/tabindex is not keyboard accessible; use <button>.`);
    }
    // buttons/links without text and name
    const rBtn = /<button\b([^>]*)>\s*<(svg|img|i)\b/gi;
    while ((m = rBtn.exec(src))) if (!/aria-label|aria-labelledby|title=/i.test(m[1])) add('WARN', 'icon-button-name', f, lineOf(src, m.index), 'Icon-only <button> without aria-label.');
    // inputs without labels (rough)
    const rIn = /<input\b([^>]*)>/gi;
    while ((m = rIn.exec(src))) {
      const a = m[1];
      if (/type\s*=\s*["']?(hidden|submit|button|reset|image|checkbox|radio)/i.test(a)) continue;
      if (!/aria-label|aria-labelledby|\bid\s*=|\{\.\.\./i.test(a)) add('WARN', 'input-label', f, lineOf(src, m.index), '<input> with no id/aria-label to attach a label.');
      if (/placeholder\s*=/.test(a) && !/aria-label|\bid\s*=/.test(a)) add('WARN', 'placeholder-label', f, lineOf(src, m.index), 'Placeholder used without a label.');
    }
    // autoplay video
    const rVid = /<video\b([^>]*)>/gi;
    while ((m = rVid.exec(src))) if (/\bautoplay\b/i.test(m[1]) && !/\bmuted\b/i.test(m[1])) add('BLOCK', 'autoplay-sound', f, lineOf(src, m.index), 'Autoplay video without muted.');
    // target=_blank without rel
    const rBl = /<a\b[^>]*target\s*=\s*["']_blank["'][^>]*>/gi;
    while ((m = rBl.exec(src))) if (!/rel\s*=\s*["'][^"']*noopener/i.test(m[0])) add('INFO', 'noopener', f, lineOf(src, m.index), 'target=_blank without rel="noopener noreferrer".');
    // lorem
    if (/lorem ipsum|dolor sit amet/i.test(src)) add('WARN', 'lorem', f, lineOf(src, src.search(/lorem ipsum|dolor sit amet/i)), 'Placeholder text present.');
    // fabricated-proof heuristics
    if (profile !== 'app' && /(trusted by|loved by)\s+(over\s+)?\d[\d,]*\+?\s+(teams|companies|customers|users|clinics)/i.test(src)) add('WARN', 'unverified-claim', f, lineOf(src, src.search(/trusted by|loved by/i)), 'Numeric social-proof claim: confirm it is real or mark as placeholder.');
    if (profile === 'healthcare' && /\b(HIPAA[- ]compliant|FDA[- ]approved|clinically proven|100% secure|guaranteed)\b/i.test(src)) add('WARN', 'regulated-claim', f, lineOf(src, src.search(/HIPAA|FDA|clinically proven|guaranteed|100% secure/i)), 'Regulated or absolute claim: confirm it is true and approved by the client.');
  }
}

// ---- cross-file checks ----
if (anyMotionCss && !anyReducedMotion) add('BLOCK', 'reduced-motion-missing', files[0], 1, 'CSS transitions/animations present but no prefers-reduced-motion handling anywhere in the scanned files.');
if (Object.keys(libsUsed).some((k) => ['gsap', 'motion', 'anime', 'lenis'].includes(k)) && !anyReducedMotion) add('BLOCK', 'reduced-motion-js', files[0], 1, `Animation library (${Object.keys(libsUsed).filter((k) => k !== 'three').join(', ')}) used with no reduced-motion handling (matchMedia / useReducedMotion / MotionConfig).`);
const engines = ['gsap', 'motion', 'anime'].filter((k) => libsUsed[k]);
if (engines.length > 1) add('WARN', 'multiple-engines', files[0], 1, `More than one animation engine in use (${engines.join(', ')}). One engine per surface; check they don't animate the same elements.`);
if (libsUsed.lenis && !libsUsed.gsap && libsUsed.motion) add('INFO', 'lenis-motion', files[0], 1, 'Lenis with Motion: confirm scroll-linked animations use Motion `scroll()` (works with Lenis without extra setup).');
if (anyOutlineNone && !anyFocusVisible) add('WARN', 'focus-visible-missing', anyOutlineNone[0], anyOutlineNone[1], 'Outline removed and no :focus-visible rule found anywhere; confirm a visible focus style exists.');
if (profile === 'healthcare' && libsUsed.three) add('BLOCK', 'three-in-healthcare', libsUsed.three[0], 1, '3D/WebGL in a healthcare profile: not permitted by the archetype caps (override only with a recorded, informed decision).');

// ---- contrast over discovered tokens ----
const PAIRS = [['--text', '--bg'], ['--text', '--surface'], ['--text-muted', '--bg'], ['--text-muted', '--surface'], ['--on-accent', '--accent'], ['--color-text', '--color-bg'], ['--foreground', '--background'], ['--muted-foreground', '--background'], ['--primary-foreground', '--primary']];
for (const scope of ['light', 'dark']) {
  if (!scopes[scope]) continue;
  for (const [fg, bg] of PAIRS) {
    const a = resolveVar(scope, fg), b = resolveVar(scope, bg);
    if (!a || !b) continue;
    const r = ratio(a, b);
    const need = fg.includes('muted') ? Math.min(minText, 4.5) : minText;
    if (r < need) add(r < 3 ? 'BLOCK' : 'WARN', 'token-contrast', files[0], 1, `${scope}: ${fg} on ${bg} = ${r.toFixed(2)}:1 (needs ${need}:1).`);
  }
  for (const v of ['--focus-ring', '--ring']) {
    const a = resolveVar(scope, v), b = resolveVar(scope, '--bg') || resolveVar(scope, '--background');
    if (a && b && ratio(a, b) < 3) add('WARN', 'focus-contrast', files[0], 1, `${scope}: ${v} on page background = ${ratio(a, b).toFixed(2)}:1 (needs 3:1).`);
  }
}

// ---- output ----
const order = { BLOCK: 0, WARN: 1, INFO: 2 };
findings.sort((a, b) => order[a.sev] - order[b.sev] || a.file.localeCompare(b.file) || a.line - b.line);
const counts = { BLOCK: 0, WARN: 0, INFO: 0 };
findings.forEach((f) => counts[f.sev]++);
const summary = { target, profile, filesScanned: files.length, counts, libraries: Object.fromEntries(Object.entries(libsUsed).map(([k, v]) => [k, v.length])), findings };
if (asJson) console.log(JSON.stringify(summary, null, 2));
else {
  console.log(`qa-static  profile=${profile}  files=${files.length}  BLOCK=${counts.BLOCK} WARN=${counts.WARN} INFO=${counts.INFO}`);
  const seen = new Map();
  for (const f of findings) {
    const key = f.sev + f.rule; const n = (seen.get(key) || 0) + 1; seen.set(key, n);
    if (n > 5) { if (n === 6) console.log(`  … more ${f.rule} findings omitted (use --json for all)`); continue; }
    console.log(`  ${f.sev.padEnd(5)} ${f.rule.padEnd(22)} ${f.file}:${f.line}  ${f.msg}`);
  }
  console.log(counts.BLOCK ? 'RESULT: BLOCKING issues found' : 'RESULT: no blocking issues (static checks only; see visual-qa.md for what these do not cover)');
}
process.exit(counts.BLOCK ? 1 : 0);
