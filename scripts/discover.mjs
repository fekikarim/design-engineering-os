#!/usr/bin/env node
// Project discovery: detects stack, styling, UI/animation libraries, existing design assets,
// accessibility signals and which design skills are installed. Read-only; no network.
// Usage: node discover.mjs [dir] [--md]
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, basename, relative } from 'node:path';
import { homedir } from 'node:os';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) || process.cwd();
const wantMd = args.includes('--md');

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.svelte-kit', 'out', 'coverage', '.turbo', '.cache', 'vendor', '.venv', '__pycache__', '.dart_tool', 'Pods']);
const MAX_FILES = 6000;
const MAX_BYTES = 1_000_000;

function walk(root) {
  const files = [];
  const stack = [root];
  while (stack.length && files.length < MAX_FILES) {
    const d = stack.pop();
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.name.startsWith('.') && !['.storybook', '.claude', '.mcp.json', '.impeccable', '.agents'].includes(e.name)) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!SKIP.has(e.name)) stack.push(p); }
      else files.push(p);
    }
  }
  return files;
}

const read = (p) => { try { const s = statSync(p); if (s.size > MAX_BYTES) return ''; return readFileSync(p, 'utf8'); } catch { return ''; } };
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

const files = walk(dir);
const rel = (p) => relative(dir, p).split('\\').join('/');
const has = (name) => files.some((f) => basename(f).toLowerCase() === name.toLowerCase());
const anyPath = (re) => files.filter((f) => re.test(rel(f)));

// ---- dependencies (root + one level of workspaces) ----
const pkgFiles = files.filter((f) => basename(f) === 'package.json' && rel(f).split('/').length <= 3);
const deps = {};
for (const pf of pkgFiles) {
  const j = readJson(pf); if (!j) continue;
  Object.assign(deps, j.dependencies || {}, j.devDependencies || {}, j.peerDependencies || {});
}
const d = (n) => deps[n];
const anyDep = (re) => Object.keys(deps).filter((k) => re.test(k));
const ver = (n) => (deps[n] ? String(deps[n]) : null);

// ---- framework ----
let framework = null;
const fw = [
  ['next', 'Next.js'], ['nuxt', 'Nuxt'], ['@angular/core', 'Angular'], ['@sveltejs/kit', 'SvelteKit'], ['astro', 'Astro'],
  ['@remix-run/react', 'Remix'], ['react-router', 'React Router'], ['solid-js', 'SolidJS'], ['svelte', 'Svelte'], ['vue', 'Vue'], ['react', 'React'],
];
for (const [k, label] of fw) if (d(k)) { framework = { name: label, package: k, version: ver(k) }; break; }
if (!framework && has('pubspec.yaml') && /flutter:/.test(read(join(dir, 'pubspec.yaml')))) framework = { name: 'Flutter', package: 'flutter', version: null };
const htmlFiles = files.filter((f) => ['.html', '.htm'].includes(extname(f)));
if (!framework && htmlFiles.length) framework = { name: 'HTML/CSS/JS (no framework)', package: null, version: null };
const usesTS = !!d('typescript') || has('tsconfig.json');
const bundler = ['vite', 'webpack', 'parcel', 'turbopack', 'rspack', 'esbuild'].find((b) => d(b)) || null;

// ---- styling ----
const cssFiles = files.filter((f) => ['.css', '.scss', '.sass', '.less', '.pcss'].includes(extname(f)));
const cssText = cssFiles.slice(0, 400).map(read).join('\n');
const styling = [];
if (d('tailwindcss') || anyPath(/tailwind\.config\./).length || /@import\s+["']tailwindcss["']|@tailwind\s+base/.test(cssText)) {
  const v = ver('tailwindcss');
  styling.push({ name: 'Tailwind CSS', version: v, mode: /@import\s+["']tailwindcss["']|@theme\b/.test(cssText) ? 'v4 CSS-first (@theme)' : (anyPath(/tailwind\.config\./).length ? 'config file' : 'unknown') });
}
if (d('sass') || cssFiles.some((f) => /\.s[ac]ss$/.test(f))) styling.push({ name: 'Sass' });
if (cssFiles.some((f) => /\.module\.(css|scss)$/.test(f))) styling.push({ name: 'CSS Modules' });
if (anyDep(/^styled-components$|^@emotion\//).length) styling.push({ name: 'CSS-in-JS', packages: anyDep(/^styled-components$|^@emotion\//) });
if (anyDep(/stylex/).length) styling.push({ name: 'StyleX' });
if (anyDep(/vanilla-extract/).length) styling.push({ name: 'vanilla-extract' });
if (!styling.length && cssFiles.length) styling.push({ name: 'Vanilla CSS' });

// ---- UI libraries ----
const ui = [];
if (has('components.json')) ui.push('shadcn/ui');
if (anyDep(/^@radix-ui\//).length) ui.push('Radix primitives');
if (d('@mui/material')) ui.push('MUI');
if (d('@chakra-ui/react')) ui.push('Chakra UI');
if (d('@mantine/core')) ui.push('Mantine');
if (d('antd')) ui.push('Ant Design');
if (anyDep(/^@astryxdesign\//).length) ui.push('Astryx');
if (d('@headlessui/react') || d('@headlessui/vue')) ui.push('Headless UI');
if (d('react-aria-components')) ui.push('React Aria');
if (d('bootstrap')) ui.push('Bootstrap');
if (anyDep(/^@primer\/|^@carbon\/|^@fluentui\//).length) ui.push('Enterprise DS (' + anyDep(/^@primer\/|^@carbon\/|^@fluentui\//).join(', ') + ')');

// ---- animation / 3D ----
const anim = {};
const jsText = files.filter((f) => ['.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.html'].includes(extname(f))).slice(0, 600).map(read).join('\n');
const animLibs = [
  ['gsap', 'GSAP'], ['@gsap/react', 'useGSAP'], ['motion', 'Motion'], ['framer-motion', 'Framer Motion'], ['animejs', 'Anime.js'],
  ['lenis', 'Lenis'], ['@studio-freight/lenis', 'Lenis (legacy pkg)'], ['locomotive-scroll', 'Locomotive Scroll'], ['three', 'Three.js'],
  ['@react-three/fiber', 'React Three Fiber'], ['@react-three/drei', 'drei'], ['lottie-web', 'Lottie'], ['@lottiefiles/dotlottie-react', 'dotLottie'],
  ['@formkit/auto-animate', 'AutoAnimate'], ['react-spring', 'react-spring'], ['@react-spring/web', 'react-spring'],
];
for (const [k, label] of animLibs) if (d(k)) anim[label] = ver(k);
// CDN script tags in HTML
for (const m of jsText.matchAll(/<script[^>]+src=["']([^"']*(gsap|three|anime|lenis|motion)[^"']*)["']/gi)) anim[`CDN: ${m[2].toLowerCase()}`] = m[1];
const css = {
  keyframes: (cssText.match(/@keyframes\b/g) || []).length,
  transitions: (cssText.match(/\btransition\s*:/g) || []).length,
  scrollDriven: /animation-timeline\s*:/.test(cssText),
  viewTransitions: /view-transition|startViewTransition/.test(cssText + jsText),
  startingStyle: /@starting-style/.test(cssText),
};

// ---- design assets / brand ----
const designAssets = {
  PRODUCT_md: anyPath(/(^|\/)PRODUCT\.md$/i).map(rel),
  DESIGN_md: anyPath(/(^|\/)DESIGN\.md$/i).map(rel),
  brandDirs: [...new Set(anyPath(/(^|\/)(brand|branding|brand-assets|design-system|design|styleguide)\//i).map((f) => rel(f).split('/').slice(0, -1).join('/')))].slice(0, 6),
  logos: anyPath(/logo[^/]*\.(svg|png|webp|jpg)$/i).map(rel).slice(0, 6),
  tokenFiles: anyPath(/(tokens?|theme|design-tokens)[^/]*\.(json|css|ts|js)$/i).map(rel).slice(0, 8),
  figmaExports: anyPath(/\.fig$|figma/i).map(rel).slice(0, 4),
  storybook: files.some((f) => rel(f).startsWith('.storybook')),
  customProperties: (cssText.match(/(^|[;{\s])--[a-z0-9-]+\s*:/gi) || []).length,
};
const fontFaces = [...new Set([...cssText.matchAll(/font-family\s*:\s*([^;}{]+)/gi)].map((m) => m[1].trim().split(',')[0].replace(/["']/g, '')).filter((x) => x && !/^(var|inherit|system-ui|sans-serif|serif|monospace|-apple-system)/i.test(x)))].slice(0, 8);
const googleFonts = [...jsText.matchAll(/fonts\.googleapis\.com\/css2?\?family=([^"'&]+)/g)].map((m) => decodeURIComponent(m[1]).split(':')[0]);
const establishedBrand = !!(designAssets.DESIGN_md.length || designAssets.PRODUCT_md.length || designAssets.brandDirs.length || designAssets.logos.length || designAssets.customProperties >= 15 || designAssets.tokenFiles.length);

// ---- accessibility signals ----
const a11y = {
  reducedMotionRules: ((cssText + jsText).match(/prefers-reduced-motion/g) || []).length,
  focusVisibleRules: (cssText.match(/:focus-visible/g) || []).length,
  outlineNone: (cssText.match(/outline\s*:\s*(none|0)\b/g) || []).length,
  ariaAttributes: (jsText.match(/\baria-[a-z]+=/g) || []).length,
  htmlLang: htmlFiles.some((f) => /<html[^>]+lang=/i.test(read(f))) || /lang=["']?[a-z]{2}/i.test(jsText.slice(0, 200000)),
  axeOrA11yLint: anyDep(/axe|jest-axe|eslint-plugin-jsx-a11y|pa11y|lighthouse/i),
};
const testing = ['@playwright/test', 'playwright', 'cypress', 'vitest', 'jest', '@storybook/react', 'storybook'].filter((k) => d(k));

// ---- agent environment ----
const home = homedir();
const skillDirs = [join(dir, '.claude/skills'), join(dir, '.agents/skills'), join(home, '.claude/skills')];
const installed = new Set();
const listDir = (p) => { try { return readdirSync(p); } catch { return []; } };
for (const sd of skillDirs) for (const n of listDir(sd)) installed.add(n);
for (const m of listDir(join(home, '.claude/plugins/marketplaces'))) {
  for (const n of listDir(join(home, '.claude/plugins/marketplaces', m, 'skills'))) installed.add(n);
}
const want = {
  impeccable: /^impeccable$/, 'taste-skill': /^(taste-skill|design-taste-frontend)$/, hallmark: /^hallmark$/, 'ui-ux-pro-max': /^ui-ux-pro-max$/,
  'emil-design-eng': /^emil-design-eng$/, 'gsap-skills': /^gsap-/, 'threejs-skills': /^threejs-/, marketingskills: /^(cro|copywriting|page-cro|marketing-psychology)$/,
  'claude-seo': /^seo(-|$)/, superpowers: /^(brainstorming|verification-before-completion|using-superpowers)$/, 'elephant-goldfish': /^egm/,
  'context7-mcp': /^context7/, 'page-mascot': /^page-mascot$/,
};
const skillsPresent = {};
for (const [k, re] of Object.entries(want)) skillsPresent[k] = [...installed].some((n) => re.test(n));
const mcpJson = readJson(join(dir, '.mcp.json'));
const projectMcp = mcpJson?.mcpServers ? Object.keys(mcpJson.mcpServers) : [];
const agentDocs = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', '.cursorrules'].filter((n) => existsSync(join(dir, n)));

const result = {
  root: dir,
  scannedFiles: files.length,
  truncated: files.length >= MAX_FILES,
  framework, language: usesTS ? 'TypeScript' : 'JavaScript/other', bundler,
  styling, uiLibraries: ui,
  animation: { libraries: anim, css },
  design: { ...designAssets, fonts: [...new Set([...fontFaces, ...googleFonts])].slice(0, 8), establishedBrand },
  accessibility: a11y,
  testing,
  agent: {
    docs: agentDocs,
    installedSkillsDetected: skillsPresent,
    projectMcpServers: projectMcp,
    note: 'MCP servers configured at user level are not visible to this script. Check the live tool list for context7, 21st, playwright, figma and awwwards before relying on them.',
  },
  recommendations: [],
};

const R = result.recommendations;
if (establishedBrand) R.push('Established brand/design signals found: run in PRESERVE mode (extend tokens, do not replace palette/type) unless the user asks for a rebrand.');
if (!designAssets.DESIGN_md.length) R.push('No DESIGN.md: create one at the end of Phase 3 (or run impeccable document).');
if (!designAssets.PRODUCT_md.length) R.push('No PRODUCT.md: capture purpose, audience, brand personality (impeccable init, or write by hand).');
const motionLibs = Object.keys(anim).filter((k) => /GSAP|Motion|Anime|Framer|react-spring|Lottie|Locomotive/.test(k));
if (motionLibs.length > 1) R.push(`Multiple animation libraries present (${motionLibs.join(', ')}). Do not add another; consider consolidating per surface.`);
if (motionLibs.length === 0) R.push('No animation library: start with CSS transitions/@starting-style; add a library only when the direction needs it.');
if (a11y.outlineNone && !a11y.focusVisibleRules) R.push('outline:none present without :focus-visible rules: likely missing keyboard focus indicators (BLOCK-level risk).');
if (anim['Framer Motion']) R.push('framer-motion is the legacy package name; new code should import from "motion/react" (same API).');
if (anim['Lenis (legacy pkg)']) R.push('@studio-freight/lenis is the old package; use "lenis".');
if (!a11y.reducedMotionRules && (css.keyframes || motionLibs.length)) R.push('Animations exist but no prefers-reduced-motion handling was found.');
if (styling.some((s) => s.name === 'Tailwind CSS' && /v4/.test(s.mode || ''))) R.push('Tailwind v4 CSS-first: define tokens in @theme, not tailwind.config.');

if (wantMd) {
  const L = [];
  L.push(`# Discovery: ${basename(dir)}`, '');
  L.push(`- Framework: ${framework ? `${framework.name}${framework.version ? ' ' + framework.version : ''}` : 'unknown'} (${result.language}${bundler ? ', ' + bundler : ''})`);
  L.push(`- Styling: ${styling.map((s) => s.name + (s.mode ? ` (${s.mode})` : '')).join(', ') || 'none detected'}`);
  L.push(`- UI libraries: ${ui.join(', ') || 'none'}`);
  L.push(`- Animation: ${Object.keys(anim).join(', ') || 'none'}; CSS keyframes ${css.keyframes}, transitions ${css.transitions}, scroll-driven ${css.scrollDriven}`);
  L.push(`- Brand/design assets: ${establishedBrand ? 'ESTABLISHED' : 'none found'} (DESIGN.md ${designAssets.DESIGN_md.length}, PRODUCT.md ${designAssets.PRODUCT_md.length}, logos ${designAssets.logos.length}, custom properties ${designAssets.customProperties})`);
  L.push(`- Accessibility signals: reduced-motion ${a11y.reducedMotionRules}, :focus-visible ${a11y.focusVisibleRules}, outline:none ${a11y.outlineNone}, aria ${a11y.ariaAttributes}`);
  L.push(`- Skills detected: ${Object.entries(skillsPresent).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}`);
  L.push('', '## Recommendations', ...R.map((r) => `- ${r}`));
  console.log(L.join('\n'));
} else {
  console.log(JSON.stringify(result, null, 2));
}
