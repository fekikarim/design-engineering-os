#!/usr/bin/env node
// Decision-level scenario tests: discovery on a fixture project + direction engine on a brief,
// asserting the skill's choices (archetype, mode, motion tier/engine, 3D/mascot gating, resources,
// brand preservation). Run: node tests/run-scenarios.mjs [--json]
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { direct, inferMode, toMarkdown } from '../scripts/direction.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const discover = (fx) => JSON.parse(spawnSync(process.execPath, [path.join(root, 'scripts/discover.mjs'), path.join(here, 'fixtures', fx)], { encoding: 'utf8' }).stdout);
const used = (r) => r.resources.use.map((u) => u.name);
const has = (r, frag) => used(r).some((n) => n.toLowerCase().includes(frag));
const verdict = (r, frag) => r.resourceVerdicts?.find?.((v) => v.name.toLowerCase().includes(frag)) || (r.resourceVerdicts && r.resourceVerdicts[frag]);
const engines = (r) => r.motion.plans.map((p) => p.engine);
const dropped = (r) => r.motion.plans.flatMap((p) => p.dropped);

const S = [
  {
    id: 1, title: 'Premium enterprise SaaS (Next.js 15 + Tailwind v4 + shadcn)', fixture: 'enterprise-next',
    brief: { name: 'Northwind Analytics', request: 'Build a premium analytics dashboard for a B2B SaaS with data tables and a command palette', audience: 'revenue operations managers', surfaces: [{ name: 'app', type: 'app', needs: ['layout-anim', 'presence'] }], constraints: { performance: 'strict' }, wants: ['3d', 'smooth-scroll'] },
    expect: [
      ['mode A (Create)', (r) => r.mode.id === 'A'],
      ['archetype enterprise-saas', (r) => r.archetype.id === 'enterprise-saas'],
      ['motion tier is subtle (ceiling)', (r) => r.motion.tier === 'subtle'],
      ['React UI needs dropped at subtle tier OR mapped to Motion, never GSAP', (r) => !engines(r).includes('gsap')],
      ['3D is refused for an app', (r) => r.allow3d === false && r.patternConflicts.some((c) => c.want === '3d')],
      ['smooth scroll is refused for an app surface', (r) => r.motion.plans.every((p) => p.smoothScroll.use === false)],
      ['no mascot', (r) => r.allowMascot === false],
      ['QA profile is app', (r) => r.qa.profile === 'app'],
      ['uses docs lookup + critique', (r) => has(r, 'context7') && (has(r, 'impeccable') || has(r, 'ui-ux-pro-max'))],
      ['does not select effect kits (React Bits/Aceternity) for an app', (r) => !has(r, 'react bits') && !has(r, 'aceternity')],
    ],
  },
  {
    id: 2, title: 'Healthcare platform (Nuxt, no brand yet)', fixture: 'healthcare-nuxt',
    brief: { name: 'Meridian Clinic', request: 'Create a patient portal for appointments and test results for a medical clinic', audience: 'patients, many older adults', dials: { experimental: 8, motion: 8, immersion: 7 }, wants: ['3d', 'parallax', 'mascot'] },
    expect: [
      ['archetype healthcare', (r) => r.archetype.id === 'healthcare'],
      ['dials clamped by caps (experimental<=2, motion<=2, immersion<=1)', (r) => r.dials.experimental <= 2 && r.dials.motion <= 2 && r.dials.immersion <= 1 && r.clamps.length >= 3],
      ['motion tier subtle or none', (r) => ['none', 'subtle'].includes(r.motion.tier)],
      ['3D / mascot / parallax conflicts reported', (r) => ['3d', 'mascot', 'parallax'].every((w) => r.patternConflicts.some((c) => c.want === w))],
      ['3D and mascot not allowed', (r) => !r.allow3d && !r.allowMascot],
      ['AAA body contrast required', (r) => /AAA/.test(r.constraints.a11y)],
      ['healthcare QA profile with mustHave list', (r) => r.qa.profile === 'healthcare' && (r.qa.mustHave || []).length >= 3],
      ['Nuxt stack is respected (no React-only resources selected)', (r) => !has(r, 'page-mascot') && !has(r, 'astryx')],
    ],
  },
  {
    id: 3, title: 'Creative portfolio (vanilla HTML + GSAP CDN, cinematic)', fixture: 'portfolio-vanilla',
    brief: { name: 'Ines Duarte', request: 'Create a cinematic scroll-driven portfolio for a motion designer with pinned sections, split text and a 3D hero object', wants: ['smooth-scroll', '3d'], constraints: { performance: 'budgeted' } },
    expect: [
      ['mode A (a new artifact; scroll/animation words describe it, they are not an edit)', (r) => r.mode.id === 'A'],
      ['archetype creative-portfolio', (r) => r.archetype.id === 'creative-portfolio'],
      ['tier cinematic', (r) => r.motion.tier === 'cinematic'],
      ['engine is GSAP (pin/scrub/split need it) and exactly one engine', (r) => r.motion.engines.length === 1 && r.motion.engines[0] === 'gsap'],
      ['Lenis smooth scroll allowed with GSAP recipe', (r) => r.motion.plans.some((p) => p.smoothScroll.use && /ScrollTrigger\.update/.test(p.smoothScroll.reason))],
      ['3D allowed with lazy/poster note', (r) => r.allow3d && r.motion.plans.some((p) => p.notes.some((n) => /lazily|poster/i.test(n)))],
      ['no 3D conflict raised', (r) => !r.patternConflicts.some((c) => c.state === 'forbid')],
      ['gsap-skills and threejs-skills selected', (r) => has(r, 'gsap-skills') && has(r, 'threejs')],
      ['reduced motion required on plans', (r) => /required/.test(r.motion.reducedMotion)],
      ['existing GSAP CDN detected (no second engine added)', (r) => r.motion.plans.every((p) => p.existingLibraries.gsap)],
    ],
  },
  {
    id: 4, title: 'AI SaaS landing page (Astro + Tailwind)', fixture: 'ai-landing-astro',
    brief: { name: 'Notely', request: 'Design a landing page for an AI meeting-notes product with a product-led hero and pricing', audience: 'busy team leads', wants: ['gradients', 'glow', 'marquee'] },
    expect: [
      ['mode G (Landing page)', (r) => r.mode.id === 'G'],
      ['archetype ai-saas-landing', (r) => r.archetype.id === 'ai-saas-landing'],
      ['tier <= moderate', (r) => ['subtle', 'moderate'].includes(r.motion.tier)],
      ['single engine', (r) => r.motion.engines.length === 1],
      ['3D not used', (r) => !r.allow3d],
      ['SEO and CRO resources selected (public landing)', (r) => has(r, 'claude-seo') || has(r, 'marketingskills')],
      ['art-direction resource selected (taste-skill or hallmark)', (r) => has(r, 'taste') || has(r, 'hallmark')],
      ['slop-prone patterns flagged (glow/gradients avoid or forbid)', (r) => r.patternConflicts.length >= 1],
    ],
  },
  {
    id: 5, title: 'Existing app redesign preserving brand (React + Sass + Framer Motion)', fixture: 'brand-redesign-react',
    brief: { name: 'Acme', request: 'Redesign the invoice settings screens, keep our brand', audience: 'freelancers' },
    expect: [
      ['mode B (Redesign)', (r) => r.mode.id === 'B'],
      ['brand preserved automatically from DESIGN.md/tokens/logo', (r) => r.preserveBrand.value === true && /established brand/.test(r.preserveBrand.reason)],
      ['existing Framer Motion reused, no GSAP added', (r) => !engines(r).includes('gsap')],
      ['Astryx (a competing design system) not selected', (r) => !has(r, 'astryx')],
      ['effect kits not selected on preserved-brand work', (r) => !has(r, 'react bits') && !has(r, 'aceternity') && !has(r, 'magic ui')],
      ['design context files used', (r) => r.resources.capabilitiesNeeded.includes('design-context-files')],
    ],
  },
  {
    id: 6, title: 'Deliberately simple landing page (plain HTML)', fixture: 'simple-html',
    brief: { name: 'Daily Loaf', request: 'Make a simple one-page website for a local bakery', wants: ['parallax', '3d', 'smooth-scroll', 'glassmorphism', 'custom-cursor'] },
    expect: [
      ['mode G (one-page website)', (r) => r.mode.id === 'G'],
      ['archetype marketing-simple', (r) => r.archetype.id === 'marketing-simple'],
      ['lean toolset (<=6 resources; no inspiration/effect kits/SEO tooling for a bakery page)', (r) => used(r).length <= 6 && !has(r, 'awwwards') && !has(r, 'refero') && !has(r, '21st') && !has(r, 'claude-seo')],
      ['tier subtle', (r) => r.motion.tier === 'subtle'],
      ['CSS only', (r) => r.motion.engines.every((e) => e === 'css')],
      ['all show-off effects refused', (r) => ['parallax', '3d', 'smooth-scroll', 'glassmorphism', 'custom-cursor'].every((w) => r.patternConflicts.some((c) => c.want === w))],
      ['no smooth scroll, 3D or mascot', (r) => !r.allow3d && !r.allowMascot && r.motion.plans.every((p) => !p.smoothScroll.use)],
      ['no animation library resources selected', (r) => !has(r, 'gsap') && !has(r, 'motion') && !has(r, 'anime') && !has(r, 'threejs')],
    ],
  },
];

const extra = [
  ['inferMode: audit', () => inferMode('Audit the UI of our dashboard for accessibility issues', null).mode === 'F'],
  ['inferMode: design system', () => inferMode('Extract a design system and tokens from this codebase', null).mode === 'D'],
  ['inferMode: motion', () => inferMode('Add scroll animations to the pricing section', null).mode === 'E'],
  ['inferMode: enhance', () => inferMode('Improve the existing signup form polish', null).mode === 'C'],
  ['archetype: SaaS marketing page with a pricing toggle is not immersive-3d (regression: "interactive product" out-scored "saas")', () => direct({ request: 'SaaS marketing page for a project tracker with interactive product demo, bento grid, pricing toggle, command palette' }).archetype.id === 'ai-saas-landing'],
  ['archetype: editorial studio portfolio with cursor and marquee is creative-portfolio', () => direct({ request: 'Editorial portfolio for a design studio with custom cursor, marquee, hover image previews on a project index, page transitions' }).archetype.id === 'creative-portfolio'],
  ['3D not selected for a cinematic scroll-story page unless 3D is requested', () => /threejs-skills: \*\*not-selected/.test(toMarkdown(direct({ request: 'Cinematic scroll-driven launch page for a fictional smart desk lamp: pinned feature story, horizontal gallery, smooth scroll' })))],
  ['archetype: clinic is not developer-tool (regression for "cli" prefix bug)', () => direct({ request: 'Build a booking site for a dental clinic' }).archetype.id === 'healthcare'],
  ['inferMode: new portfolio with scroll words is Create, not Motion', () => inferMode('Create a cinematic scroll-driven portfolio for a motion designer', null).mode === 'A'],
  ['inferMode: add scroll animation to existing section is Motion', () => inferMode('Add scroll animations to the pricing section', null).mode === 'E'],
  ['inferMode: "feel alive" is Motion', () => inferMode('Make the pricing cards feel alive', null).mode === 'E'],
  ['empty brief asks questions instead of guessing', () => direct({}).asks.length >= 1],
  ['verdicts cover all 40 resources', () => (Array.isArray(direct({ request: 'x' }).resourceVerdicts) ? direct({ request: 'x' }).resourceVerdicts.length : Object.keys(direct({ request: 'x' }).resourceVerdicts).length) === 40],
];

let pass = 0, fail = 0; const out = [];
for (const sc of S) {
  const disc = discover(sc.fixture);
  const r = direct(sc.brief, disc);
  const rows = sc.expect.map(([name, fn]) => { let ok = false, err = ''; try { ok = !!fn(r); } catch (e) { err = e.message; } ok ? pass++ : fail++; return { name, ok, err }; });
  out.push({ id: sc.id, title: sc.title, archetype: r.archetype.id, mode: r.mode.id, tier: r.motion.tier, engines: r.motion.engines, allow3d: r.allow3d, resources: used(r), dropped: [...new Set(dropped(r))], clamps: r.clamps, rows });
}
const extraRows = extra.map(([name, fn]) => { let ok = false, err = ''; try { ok = !!fn(); } catch (e) { err = e.message; } ok ? pass++ : fail++; return { name, ok, err }; });

if (process.argv.includes('--json')) console.log(JSON.stringify({ pass, fail, scenarios: out, extra: extraRows }, null, 2));
else {
  for (const o of out) {
    console.log(`\nScenario ${o.id}: ${o.title}\n  -> mode ${o.mode}, ${o.archetype}, tier ${o.tier}, engines [${o.engines.join(',')}], 3D ${o.allow3d}`);
    console.log(`  resources: ${o.resources.join(', ')}`);
    if (o.clamps.length) console.log(`  clamps: ${o.clamps.join(' | ')}`);
    if (o.dropped.length) console.log(`  dropped: ${o.dropped.join(' | ')}`);
    for (const r of o.rows) console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.err ? ' (' + r.err + ')' : ''}`);
  }
  console.log('\nEngine unit checks');
  for (const r of extraRows) console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.err ? ' (' + r.err + ')' : ''}`);
  console.log(`\n${pass} passed, ${fail} failed`);
}
process.exit(fail ? 1 : 0);
