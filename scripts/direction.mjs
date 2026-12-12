#!/usr/bin/env node
// Direction engine: brief + discovery -> mode, archetype, dials, motion plan, pattern policy,
// resource selection (with a verdict for all 40 resources) and QA profile. Deterministic, no network.
//
// CLI:  node direction.mjs --brief brief.json [--discover discovery.json | --dir <path>] [--md]
//       node direction.mjs --text "free text request" [--dir <path>] [--md]
// API:  import { direct, inferMode, inferArchetype } from './direction.mjs'
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const ARCH = JSON.parse(readFileSync(join(here, '../data/archetypes.json'), 'utf8'));
const RES = JSON.parse(readFileSync(join(here, '../data/resources.json'), 'utf8')).resources;
const DIALS = Object.keys(ARCH._meta.dials);
const TIERS = ARCH._meta.motionTiers;

export const MODES = {
  A: 'Create', B: 'Redesign', C: 'Enhance', D: 'Design System', E: 'Motion', F: 'Audit', G: 'Landing Page',
};

// ---------- mode inference (order matters: first match wins) ----------
const MODE_RULES = [
  ['F', /\b(audit|review|evaluate|assess|critique|what'?s wrong|score|inspect|check (the )?(ui|ux|design|accessibility))\b/i],
  ['B', /\b(redesign|re-design|revamp|overhaul|rebuild the (ui|design|look)|modernis|modernize|refresh the (ui|design|look)|rework the (ui|design))\b/i],
  ['D', /\b(design system|design tokens?|token system|component library|style ?guide|theming|theme system|ui kit)\b/i],
  ['E', /\b(animat|motion|scroll(ing)?[- ]?(driven|trigger|story|telling|effect)?|parallax|transitions?|gsap|scrolltrigger|micro-?interaction|page transition|reveal|feel(s)? (alive|smooth|fluid|snappy|dynamic)|come(s)? to life|bring (it|this|them)[^.]{0,20}to life)\b/i],
  ['C', /\b(improve|polish|enhance|tweak|fix|refine|tidy|clean up|make (it|this) (better|nicer|cleaner)|spacing|alignment)\b/i],
  ['G', /\b(landing page|marketing (site|page)|homepage|home page|one[- ]page(r)?|waitlist|conversion|hero section|product page|launch page)\b/i],
  ['A', /\b(create|build|make|design|develop|generate|from scratch|new (app|site|website|dashboard|page|product|interface|ui))\b/i],
];
const CREATE_NEW = /\b(create|build|make|design|develop|generate)\b[^.]{0,80}\b(portfolio|web ?site|site|app|application|dashboard|page|platform|portal|store|shop|tool|product|interface|landing)\b/i;
const EXISTING_REF = /\b(existing|current|our|this|my|the (current|existing))\b/i;
export function inferMode(text = '', discovery = null) {
  // A request to create a NEW artifact that merely mentions motion/scroll is Create (or Landing), not Motion/Enhance.
  const first = MODE_RULES.find(([m, re]) => ['F', 'B', 'D'].includes(m) && re.test(text));
  if (!first && CREATE_NEW.test(text) && !EXISTING_REF.test(text)) {
    const g = MODE_RULES.find(([m]) => m === 'G')[1].test(text);
    return { mode: g ? 'G' : 'A', name: MODES[g ? 'G' : 'A'], via: 'creation of a new artifact (motion keywords describe the artifact, not an edit)' };
  }
  for (const [m, re] of MODE_RULES) if (re.test(text)) return { mode: m, name: MODES[m], via: `matched ${re.source.slice(0, 40)}...` };
  return { mode: 'A', name: MODES.A, via: discovery?.design?.establishedBrand ? 'default (existing brand found: preserve)' : 'default' };
}

// ---------- archetype inference ----------
export function inferArchetype(text = '', explicit = null) {
  const ids = Object.keys(ARCH.archetypes);
  if (explicit && ARCH.archetypes[explicit]) return { id: explicit, confidence: 1, runnerUp: null, via: 'explicit category' };
  const t = text.toLowerCase();
  const scores = ids.map((id) => {
    let s = 0;
    for (const k of ARCH.archetypes[id].keywords) if (new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?\\b`, 'i').test(t)) s += k.includes(' ') ? 2 : 1;
    return { id, s };
  }).sort((a, b) => b.s - a.s);
  if (!scores[0].s) return { id: 'marketing-simple', confidence: 0, runnerUp: null, via: 'no keyword evidence: falling back to the most restrained archetype; ASK the user' };
  const top = scores[0], second = scores[1];
  return { id: top.id, confidence: +(top.s / (top.s + (second?.s || 0))).toFixed(2), runnerUp: second?.s ? second.id : null, via: 'keyword scoring' };
}

const clamp = (n) => Math.max(0, Math.min(10, n));
const tierFromDial = (m) => (m <= 0 ? 'none' : m <= 3 ? 'subtle' : m <= 6 ? 'moderate' : 'cinematic');
const tierIdx = (t) => TIERS.indexOf(t);
const minTier = (a, b) => (tierIdx(a) <= tierIdx(b) ? a : b);

const GSAP_ONLY = new Set(['pin', 'scrub-timeline', 'horizontal-scroll', 'text-split', 'svg-morph']);
const REACT_UI = new Set(['layout-anim', 'gestures', 'presence']);
const NEED_TO_PATTERN = { pin: 'pinned-scroll', 'scrub-timeline': 'pinned-scroll', 'horizontal-scroll': 'pinned-scroll', parallax: 'parallax', 'cursor-fx': 'custom-cursor', '3d': 'webgl-3d' };
const NEED_MIN_TIER = { 'simple-reveal': 'subtle', stagger: 'subtle', presence: 'subtle', 'layout-anim': 'subtle', 'number-count': 'subtle', 'page-transition': 'subtle', 'path-draw': 'moderate', gestures: 'moderate', parallax: 'moderate', 'cursor-fx': 'moderate', pin: 'moderate', 'scrub-timeline': 'moderate', 'horizontal-scroll': 'cinematic', 'text-split': 'moderate', 'svg-morph': 'moderate', '3d': 'cinematic' };

const isReactish = (fw) => !!fw && ['React', 'Next.js', 'Remix', 'React Router'].includes(fw.name);
const react19 = (fw) => isReactish(fw) && /(^|[^\d])19/.test(fw.version || '');
const hasTailwind = (d) => (d?.styling || []).some((s) => s.name === 'Tailwind CSS');

const NEED_PATTERNS = [
  ['scrub-timeline', /scroll[- ]?(driven|linked|triggered|telling|storytelling)|scrub|scrollytelling|cinematic scroll/i],
  ['pin', /\bpinn?(ed|ing)?\b|sticky section|stacked cards/i],
  ['horizontal-scroll', /horizontal (scroll|gallery|section)/i],
  ['text-split', /split[- ]?text|kinetic (type|typography)|text (reveal|animation)|letter[- ]by[- ]letter/i],
  ['svg-morph', /\bmorph/i],
  ['path-draw', /(svg|path|line)[- ]?draw|draw(ing)? (the )?(line|path)/i],
  ['parallax', /parallax/i],
  ['3d', /\b3d\b|webgl|three\.?js|\bgl\b shader|spatial/i],
  ['page-transition', /page[- ]transition|route transition|shared[- ]element/i],
  ['gestures', /\bdrag(gable|ging)?\b|swipe|gesture/i],
  ['layout-anim', /layout animation|reorder(able)?|animated (list|layout)/i],
  ['number-count', /count[- ]?up|animated (number|counter|stat)/i],
  ['cursor-fx', /custom cursor|cursor (effect|follow)/i],
  ['simple-reveal', /fade[- ]?in|reveal on scroll|scroll reveal|entrance animation/i],
];
export function inferNeeds(text = '') { return NEED_PATTERNS.filter(([, re]) => re.test(text)).map(([n]) => n); }

function planSurface(surface, ctx) {
  const { tier, patterns, d, archetype } = ctx;
  const notes = [], dropped = [];
  let needs = [...new Set(surface.needs || [])];
  // 1. needs the tier or the pattern policy forbids are dropped (never silently)
  needs = needs.filter((n) => {
    const minT = NEED_MIN_TIER[n] || 'subtle';
    if (tierIdx(tier) < tierIdx(minT)) { dropped.push(`${n}: needs tier ${minT}, project tier is ${tier}`); return false; }
    const p = NEED_TO_PATTERN[n];
    if (p && patterns[p] === 'forbid') { dropped.push(`${n}: pattern "${p}" is forbidden for ${archetype}`); return false; }
    if (n === '3d' && !ARCH.archetypes[archetype].allow3d) { dropped.push('3d: archetype does not justify WebGL'); return false; }
    if (p && patterns[p] === 'avoid') notes.push(`${n}: pattern "${p}" is discouraged here; keep only with a recorded justification`);
    return true;
  });
  const libs = Object.keys(d?.animation?.libraries || {});
  const existing = {
    gsap: libs.some((l) => /gsap/i.test(l)),
    motion: libs.some((l) => /^(CDN: )?motion$|framer/i.test(l)),
    anime: libs.some((l) => /anime/i.test(l)),
    lenis: libs.some((l) => /lenis/i.test(l)),
    three: libs.some((l) => /three/i.test(l)),
  };
  const react = isReactish(d?.framework);
  const needsGsap = needs.some((n) => GSAP_ONLY.has(n));
  const needsReactUi = needs.some((n) => REACT_UI.has(n));
  let engine, why;
  if (!needs.length) { engine = 'css'; why = 'No motion needs beyond CSS state transitions.'; }
  else if (needsGsap) { engine = 'gsap'; why = `Needs ${needs.filter((n) => GSAP_ONLY.has(n)).join(', ')}: only GSAP/ScrollTrigger/SplitText cover these natively. Use gsap.matchMedia for reduced motion.`; }
  else if (react && needsReactUi) { engine = 'motion'; why = `React UI needs (${needs.filter((n) => REACT_UI.has(n)).join(', ')}) fit Motion (import from "motion/react"; set <MotionConfig reducedMotion="user">).`; }
  else if (existing.gsap) { engine = 'gsap'; why = 'GSAP already installed and sufficient: do not add a second engine.'; }
  else if (existing.motion) { engine = 'motion'; why = 'Motion/Framer Motion already installed and sufficient.'; }
  else if (existing.anime) { engine = 'anime'; why = 'Anime.js already installed and sufficient (check current v4/v5 API via Context7).'; }
  else { engine = 'css'; why = 'CSS transitions, @starting-style and (where supported) animation-timeline cover these needs with zero JS; add IntersectionObserver fallback for scroll reveals.'; }
  if (needs.includes('3d')) notes.push('3D present: load three.js lazily behind the 3D module; provide static poster fallback and DPR cap.');
  const smoothAllowed = ['landing', 'portfolio', 'article'].includes(surface.type)
    && tier === 'cinematic' && ['allow', 'encourage'].includes(patterns['smooth-scroll']);
  const lenisRecipe = engine === 'gsap'
    ? 'Run with autoRaf:false, lenis.on("scroll", ScrollTrigger.update), gsap.ticker.add(t=>lenis.raf(t*1000)), gsap.ticker.lagSmoothing(0)'
    : engine === 'motion' ? 'Motion scroll() works with Lenis with no extra setup; let Lenis own its RAF (autoRaf default)'
    : 'Let Lenis own its RAF; drive reveals with CSS/IntersectionObserver, not a second engine';
  const smooth = smoothAllowed
    ? { use: true, lib: 'lenis', reason: `Cinematic storytelling surface and archetype allows it. ${lenisRecipe}; disable under prefers-reduced-motion; keep native scroll on touch.` }
    : { use: false, reason: ['app', 'dashboard', 'docs'].includes(surface.type) ? 'Application surfaces keep native scroll.' : `Not justified (tier ${tier}, pattern smooth-scroll=${patterns['smooth-scroll']}).` };
  return { surface: surface.name, type: surface.type, requestedNeeds: surface.needs || [], needs, dropped, engine, why, smoothScroll: smooth, notes, existingLibraries: existing };
}

// ---------- resource selection ----------
const RANK = { adopt: 0, adapt: 1, optional: 2, 'reference-only': 3 };
const byName = (frag) => RES.find((r) => r.name.toLowerCase().includes(frag.toLowerCase()));

function selectResources(ctx) {
  const { mode, archetype, tier, plans, d, wants, publicSite, dials, preserve } = ctx;
  const A = ARCH.archetypes[archetype];
  const react = isReactish(d?.framework);
  const need = new Set(['docs-lookup', 'critique-audit', 'fresh-review', 'process']);
  const why = {}; const add = (c, w) => { need.add(c); why[c] = why[c] || w; };
  why['docs-lookup'] = 'Verify every library API before writing code.';
  why['critique-audit'] = 'Review the rendered result with a scored, ranked critique/audit.';
  why['fresh-review'] = 'A cold-context reviewer catches what the builder stopped seeing.';
  why['process'] = 'Brainstorm before open-ended creation; verify before claiming completion.';
  if (tier !== 'none') add('motion-craft', 'Decide whether, why and how each animation exists.');
  const marketing = A.surfaces.some((s) => ['landing', 'portfolio', 'article'].includes(s)) || ctx.surfaces.some((s) => ['landing', 'portfolio', 'article'].includes(s.type));
  if (['A', 'B', 'G'].includes(mode) && marketing) { add('art-direction', 'Marketing/portfolio surfaces need an explicit art-direction loop.'); add('inspiration', 'Study references for direction (not imitation).'); }
  if (['A', 'B', 'D', 'G'].includes(mode)) add('data-lookup', 'Palette, type and UX-rule candidates from a structured dataset.');
  if (['B', 'D'].includes(mode) || d?.design?.establishedBrand) add('design-context-files', 'Persist or read PRODUCT.md / DESIGN.md so the system stays consistent.');
  if (['B', 'C', 'F'].includes(mode) || marketing) add('anti-slop-lint', 'Mechanical detection of generic-AI tells, interpreted through the pattern policy.');
  if (mode === 'F') add('a11y-audit', 'Audit mode requires an accessibility evidence pass.');
  if (mode === 'G') { add('cro-copy', 'Conversion messaging and structure.'); }
  if (mode === 'G' && publicSite !== false) add('seo', 'Public marketing pages need technical and on-page SEO.');
  if (['A', 'G', 'B'].includes(mode)) add(react && (d?.styling || []).length ? 'components-app' : 'components-marketing', 'Reuse proven component structure, re-themed to project tokens.');
  if (plans.some((p) => p.engine === 'gsap')) add('scroll-complex', 'Plan uses GSAP/ScrollTrigger: load API-correctness skills.');
  if (plans.some((p) => p.engine === 'motion')) add('react-motion', 'Plan uses Motion for React UI motion.');
  if (plans.some((p) => p.needs.includes('svg-morph') || p.needs.includes('path-draw'))) add('svg-anim', 'SVG morph/draw needs.');
  if (plans.some((p) => p.needs.includes('3d'))) add('3d', 'Plan includes a justified 3D scene.');
  if (mode === 'E') add('motion-reference', 'Calibrate timing against real references.');
  if (wants.includes('mascot') && A.allowMascot) add('mascot', 'User asked for a character and the archetype permits it.');
  if (A.surfaces.includes('landing') && ['allow', 'encourage'].includes(A.patterns?.['people-illustration'] || 'avoid')) add('illustration', 'Direction allows friendly human illustration.');
  if (archetype === 'consumer-playful') add('icons-3d', 'Playful consumer direction can use licensed 3D icons.');
  if (!preserve && react19(d?.framework) && ['enterprise-saas', 'internal-admin', 'fintech-dashboard'].includes(archetype) && !(d?.uiLibraries || []).length) add('design-system-react19', 'Greenfield React 19 app without a component system.');
  if (['D'].includes(mode) && hasTailwind(d)) add('skill-discovery', 'Tailwind design-system conventions are available as an on-demand plugin.');
  if (wants.includes('seo')) add('seo', 'Explicitly requested.');

  // Smallest sufficient toolset: lean archetypes drop optional capabilities (their baselines live in references/).
  const lean = A.toolBudget === 'lean';
  if (lean) {
    for (const c of ['inspiration', 'components-app', 'components-marketing', 'motion-reference', 'motion-craft', 'fresh-review', 'seo', 'cro-copy', 'illustration']) need.delete(c);
    if (plans.every((p) => p.engine === 'css') && !(d?.animation && Object.keys(d.animation.libraries || {}).length)) need.delete('docs-lookup');
  }

  // capability -> ordered resource names (strongest first). Anything not listed here is not chosen for that capability.
  const ORDER = {
    'docs-lookup': ['Context7', 'gsap-skills', 'threejs-skills'],
    'critique-audit': ['impeccable', 'hallmark', 'Awwwards MCP'],
    'fresh-review': ['elephant-goldfish-model'],
    process: ['superpowers'],
    'motion-craft': ['emilkowalski/skills'],
    'art-direction': ['taste-skill', 'hallmark'],
    inspiration: ['Awwwards MCP', 'Refero Styles', 'Supahero', '21st.dev'],
    'data-lookup': ['ui-ux-pro-max-skill'],
    'design-context-files': ['impeccable', 'Refero Styles'],
    'anti-slop-lint': ['impeccable', 'hallmark'],
    'a11y-audit': ['wshobson/agents', 'claude-code-templates', 'Awwwards MCP'],
    'cro-copy': ['marketingskills'],
    seo: ['claude-seo', 'marketingskills'],
    'components-app': ['21st.dev', 'Motion Primitives'],
    'components-marketing': ['21st.dev', 'Magic UI', 'React Bits', 'Aceternity UI'],
    'scroll-complex': ['GSAP', 'gsap-skills'],
    'react-motion': ['Motion (motion.dev)', 'Motion Primitives'],
    'svg-anim': ['GSAP', 'Anime.js'],
    '3d': ['threejs-skills'],
    'motion-reference': ['60fps.design', 'Awwwards MCP'],
    mascot: ['page-mascot'],
    illustration: ['Open Peeps', 'unDraw'],
    'icons-3d': ['3dicons'],
    'design-system-react19': ['Astryx (meta/astryx)', 'Astryx docs'],
    'skill-discovery': ['wshobson/agents'],
  };
  const primaryOnly = new Set(['docs-lookup', 'critique-audit', 'fresh-review', 'process', 'motion-craft', 'data-lookup', 'cro-copy', 'art-direction', 'anti-slop-lint', 'components-app', 'components-marketing', 'illustration', 'inspiration', 'a11y-audit', 'react-motion', 'motion-reference', 'svg-anim', 'seo', 'design-context-files']);
  const secondary = { 'docs-lookup': 2, 'critique-audit': 2, 'art-direction': 2, inspiration: 2, 'components-marketing': 2 };

  const selected = new Map();
  const pick = (cap) => {
    const names = ORDER[cap] || [];
    const limit = secondary[cap] || (primaryOnly.has(cap) ? 1 : 2);
    let count = 0;
    for (const nm of names) {
      if (count >= limit) break;
      const r = byName(nm); if (!r) continue;
      const blocked = blockReason(r, ctx, cap);
      if (blocked) continue;
      const entry = selected.get(r.n) || { n: r.n, name: r.name, decision: r.decision, capabilities: [], why: [] };
      if (!entry.capabilities.includes(cap)) { entry.capabilities.push(cap); entry.why.push(why[cap]); }
      selected.set(r.n, entry); count++;
    }
  };
  for (const cap of need) pick(cap);

  const installed = d?.agent?.installedSkillsDetected || {};
  const SKILL_KEYS = { 'taste-skill': 'taste-skill', hallmark: 'hallmark', impeccable: 'impeccable', 'ui-ux-pro-max-skill': 'ui-ux-pro-max', 'emilkowalski/skills': 'emil-design-eng', 'gsap-skills': 'gsap-skills', 'threejs-skills': 'threejs-skills', marketingskills: 'marketingskills', 'claude-seo': 'claude-seo', superpowers: 'superpowers', 'elephant-goldfish-model': 'elephant-goldfish', Context7: 'context7-mcp', 'page-mascot': 'page-mascot' };
  const MCP = new Set(['Context7', '21st.dev', 'Awwwards MCP']);
  const status = (r) => {
    if (r.kind === 'reference') return 'reference (open in browser)';
    if (r.kind === 'asset') return 'download asset';
    if (r.kind === 'library' || r.kind === 'design-system') return 'npm/CLI dependency (add only if plan needs it)';
    if (MCP.has(r.name)) return 'MCP: check the live tool list; fallback documented';
    const k = SKILL_KEYS[r.name]; if (k && installed[k] === true) return 'installed (detected)';
    if (k && installed[k] === false) return 'not detected: install or use fallback';
    return 'check availability';
  };
  const use = [...selected.values()].map((e) => ({ ...e, status: status(byName(e.name)) })).sort((a, b) => a.n - b.n);
  const usedN = new Set(use.map((u) => u.n));

  // verdict on all 40
  const verdicts = RES.map((r) => {
    if (usedN.has(r.n)) return { n: r.n, name: r.name, verdict: 'selected', reason: use.find((u) => u.n === r.n).why.join(' ') };
    if (r.decision === 'reference-only') return { n: r.n, name: r.name, verdict: 'reference', reason: 'Reference-only by decision; consult manually for ideas.' };
    const reasons = [];
    for (const cap of r.capabilities) { const b = blockReason(r, ctx, cap); if (b) { reasons.push(b); break; } }
    return { n: r.n, name: r.name, verdict: 'not-selected', reason: reasons[0] || 'Capability not required by this brief; available on demand.' };
  });
  return { use, verdicts, capabilitiesNeeded: [...need] };
}

function blockReason(r, ctx, cap) {
  const { d, archetype, wants, preserve, tier, plans, publicSite, dials } = ctx;
  const A = ARCH.archetypes[archetype];
  const react = isReactish(d?.framework);
  switch (r.name) {
    case 'Astryx (meta/astryx)': case 'Astryx docs':
      if (!react19(d?.framework)) return 'Astryx requires React 19; project is not.';
      if (preserve || (d?.uiLibraries || []).length) return 'Existing brand or component system: adopting Astryx would replace it.';
      return null;
    case 'page-mascot':
      if (!react) return 'page-mascot is a React component.';
      if (!A.allowMascot) return `Mascots are not appropriate for ${archetype}.`;
      if (!wants.includes('mascot')) return 'No character requested.';
      return null;
    case 'Aceternity UI': case 'Magic UI': case 'React Bits': case 'Motion Primitives':
      if (!react) return `${r.name} targets React.`;
      if (['Aceternity UI', 'Magic UI', 'Motion Primitives'].includes(r.name) && !hasTailwind(d)) return `${r.name} assumes Tailwind CSS.`;
      if (r.name !== 'Motion Primitives' && (dials.expressive < 6 || dials.density > 6)) return 'Effect-heavy kit: direction is restrained or dense.';
      if (r.name === 'Motion Primitives' && !plans.some((p) => p.engine === 'motion') && !(d?.animation?.libraries && Object.keys(d.animation.libraries).some((k) => /Motion|Framer/.test(k)))) return 'Project does not use Motion.';
      return null;
    case 'claude-seo': case 'marketingskills':
      if (cap === 'seo' && publicSite === false) return 'Authenticated/internal product: SEO not applicable.';
      return null;
    case 'GSAP': case 'gsap-skills':
      if (!plans.some((p) => p.engine === 'gsap')) return 'Plan does not use GSAP.';
      return null;
    case 'Motion (motion.dev)':
      if (!plans.some((p) => p.engine === 'motion')) return 'Plan does not use Motion.';
      return null;
    case 'Anime.js':
      if (!plans.some((p) => p.engine === 'anime')) return 'Anime.js only when already installed; GSAP/Motion/CSS cover this plan.';
      return null;
    case 'threejs-skills':
      if (!plans.some((p) => p.needs.includes('3d'))) return '3D is not justified for this brief.';
      return null;
    case 'taste-skill': case 'hallmark':
      if (cap === 'art-direction' && !(A.surfaces.some((s) => ['landing', 'portfolio', 'article'].includes(s)))) return 'App-first archetype: marketing art-direction loop not applicable.';
      return null;
    case 'Open Peeps': case 'unDraw':
      if (!['allow', 'encourage'].includes(A.patterns?.['people-illustration'] || 'avoid') && !wants.includes('illustration')) return 'Direction does not use people illustration.';
      return null;
    case '3dicons':
      if (archetype !== 'consumer-playful' && !wants.includes('3d-icons')) return 'Glossy 3D icons do not fit this direction.';
      return null;
    case 'claude-mem': return 'Not required: decisions persist in DESIGN.md / design-log.md.';
    case 'Awwwards MCP':
      return null;
    default: return null;
  }
}

// ---------- main ----------
export function direct(brief = {}, discovery = null) {
  const d = discovery || brief.discovery || null;
  const text = [brief.name, brief.description, brief.request, brief.audience].filter(Boolean).join(' . ');
  const modeInfo = brief.mode && MODES[brief.mode] ? { mode: brief.mode, name: MODES[brief.mode], via: 'explicit' } : inferMode(brief.request || text, d);
  const arch = inferArchetype(text + ' ' + (brief.category || ''), brief.category);
  const A = ARCH.archetypes[arch.id];
  const warnings = [], asks = [], clamps = [];

  // dials: archetype defaults < explicit overrides, then hard caps
  const dials = { ...A.dials };
  for (const [k, v] of Object.entries(brief.dials || {})) if (DIALS.includes(k)) dials[k] = clamp(+v);
  for (const [k, cap] of Object.entries(A.caps || {})) if (dials[k] > cap) { clamps.push(`${k} ${dials[k]} -> ${cap} (cap for ${arch.id}: protects users)`); dials[k] = cap; }

  const constraints = { a11y: 'AA', performance: 'normal', brand: 'auto', ...(brief.constraints || {}) };
  if (A.contrast === 'AAA-body' && constraints.a11y === 'AA') constraints.a11y = 'AA+ (AAA for body text)';
  const preserve = constraints.brand === 'preserve' || (constraints.brand === 'auto' && !!d?.design?.establishedBrand && modeInfo.mode !== 'A');
  const preserveReason = preserve ? (constraints.brand === 'preserve' ? 'explicit constraint' : 'established brand assets detected (DESIGN.md/PRODUCT.md/tokens/logos/brand dir): extend, do not replace') : null;
  if (d?.design?.establishedBrand && modeInfo.mode === 'A') warnings.push('Established brand assets exist but mode is Create. Confirm whether this is a new surface of the same brand (preserve) or a new identity.');

  // pattern policy
  const patterns = { ...ARCH._meta.globalPatternDefaults, ...(A.patterns || {}) };
  const wants = (brief.wants || []).map((w) => String(w).toLowerCase());
  const WANT_TO_PATTERN = { 'smooth-scroll': 'smooth-scroll', mascot: 'mascot', '3d': 'webgl-3d', webgl: 'webgl-3d', parallax: 'parallax', glassmorphism: 'glass', glass: 'glass', gradients: 'gradients', glow: 'glow', 'custom-cursor': 'custom-cursor', marquee: 'marquee', video: 'autoplay-video' };
  const conflicts = [];
  for (const w of wants) {
    const p = WANT_TO_PATTERN[w]; if (!p) continue;
    if (patterns[p] === 'forbid') conflicts.push({ want: w, pattern: p, state: 'forbid', resolution: `Do not add. Explain why it harms this product; offer the closest acceptable alternative. Only override on an explicit informed user decision, recorded in design-log.md.` });
    else if (patterns[p] === 'avoid') conflicts.push({ want: w, pattern: p, state: 'avoid', resolution: 'Allowed with a recorded reason that ties it to the brand/job; keep it to one place.' });
  }

  // motion tier
  let tier = tierFromDial(dials.motion);
  const reasons = [`dial motion=${dials.motion} -> ${tier}`];
  if (tierIdx(tier) > tierIdx(A.motionCeiling)) { reasons.push(`archetype ceiling ${A.motionCeiling}`); tier = A.motionCeiling; }
  if (constraints.performance === 'strict' && tierIdx(tier) > tierIdx('moderate')) { reasons.push('performance=strict caps at moderate (use performance=budgeted with a stated budget to allow cinematic)'); tier = 'moderate'; }
  if (brief.reducedMotionFirst) { tier = minTier(tier, 'subtle'); reasons.push('reduced-motion-first requested'); }

  // surfaces
  let surfaces = brief.surfaces && brief.surfaces.length ? brief.surfaces : A.surfaces.map((t) => ({ name: t, type: t, needs: [] }));
  const inferredNeeds = brief.inferNeeds === false ? [] : inferNeeds([brief.request, brief.description, ...(brief.wants || [])].filter(Boolean).join(' . '));
  surfaces = surfaces.map((s) => ({ name: s.name || s.type, type: s.type || 'landing', needs: [...new Set([...(s.needs || []), ...inferredNeeds])] }));
  const plans = surfaces.map((s) => planSurface(s, { tier, patterns, d, archetype: arch.id }));
  const engines = [...new Set(plans.map((p) => p.engine))];
  if (plans.some((p) => p.existingLibraries && (Object.values(p.existingLibraries).filter(Boolean).length > 1)) ) warnings.push('More than one animation library already installed. Keep to one engine per surface; do not add a third.');

  const publicSite = brief.publicSite !== undefined ? brief.publicSite : plans.some((p) => ['landing', 'portfolio', 'article'].includes(p.type));
  const ctx = { mode: modeInfo.mode, archetype: arch.id, tier, plans, d, wants, publicSite, dials, preserve, surfaces };
  const res = selectResources(ctx);

  if (!text.trim() && !d) asks.push('No brief or repository evidence. Ask: what is the product, who uses it, what is the primary action, and is there an existing brand?');
  if (arch.confidence === 0) asks.push(`Archetype not inferable from the text. Ask what kind of product this is (closest: ${Object.keys(ARCH.archetypes).join(', ')}).`);
  else if (arch.runnerUp && arch.confidence < 0.6) warnings.push(`Archetype ambiguous (${arch.id} ${arch.confidence} vs ${arch.runnerUp}). State the assumption in the report.`);
  if (!brief.audience) asks.push('Audience not stated: infer from repo/content if possible, otherwise ask (affects tone, density, accessibility needs).');
  if (modeInfo.mode === 'F' && !d) warnings.push('Audit mode without repository evidence: audit the rendered URL/screenshots only and say so.');

  const decisions = {};
  for (const k of ['color', 'type', 'layout', 'shape', 'imagery', 'iconography', 'interaction', 'motion', 'components', 'responsive']) decisions[k] = A[k];

  const gates = [
    'BLOCK: keyboard-unreachable or focus-invisible interactive elements',
    'BLOCK: text contrast below target (' + (A.contrast || 'AA') + ') on any shipped text',
    'BLOCK: horizontal overflow at 320-1920px (unless intentionally designed)',
    'BLOCK: animation without a prefers-reduced-motion equivalent, or content hidden without JS',
    'BLOCK: invented metrics, testimonials, logos, ratings or clinical/financial claims',
    'BLOCK: console errors, broken interactions, or layout shift above 0.1 CLS',
    'WARN: any pattern marked "forbid" present; "avoid" present without a recorded reason',
    'WARN: second animation engine on a surface; animating layout properties; transition: all',
    'INFO: craft details (optical alignment, easing consistency, copy tone)',
  ];

  return {
    request: brief.request || null,
    mode: { id: modeInfo.mode, name: modeInfo.name, via: modeInfo.via },
    archetype: { id: arch.id, label: A.label, confidence: arch.confidence, runnerUp: arch.runnerUp, via: arch.via },
    preserveBrand: { value: preserve, reason: preserveReason },
    dials, clamps,
    constraints,
    decisions,
    patternPolicy: patterns,
    patternConflicts: conflicts,
    motion: { tier, tierReasons: reasons, ceiling: A.motionCeiling, plans, engines, reducedMotion: 'required on every plan' },
    allow3d: A.allow3d, allowMascot: A.allowMascot,
    resources: { use: res.use, capabilitiesNeeded: res.capabilitiesNeeded },
    resourceVerdicts: res.verdicts,
    qa: { profile: A.qaProfile, contrast: A.contrast, performance: constraints.performance === 'normal' ? A.performance : `${constraints.performance} (archetype default: ${A.performance})`, mustHave: A.mustHave || [], gates },
    warnings, asks,
  };
}

// ---------- markdown renderer ----------
export function toMarkdown(o) {
  const L = [];
  L.push(`# Direction brief`, '');
  L.push(`- **Mode:** ${o.mode.id} ${o.mode.name} (${o.mode.via})`);
  L.push(`- **Archetype:** ${o.archetype.label} [\`${o.archetype.id}\`], confidence ${o.archetype.confidence}${o.archetype.runnerUp ? `, runner-up \`${o.archetype.runnerUp}\`` : ''} (${o.archetype.via})`);
  L.push(`- **Brand:** ${o.preserveBrand.value ? 'PRESERVE: ' + o.preserveBrand.reason : 'free to define'}`);
  L.push(`- **Targets:** contrast ${o.qa.contrast}; performance ${o.qa.performance}`, '');
  L.push('## Dials', '', '| Dial | Value |', '|---|---|', ...Object.entries(o.dials).map(([k, v]) => `| ${k} | ${v} |`));
  if (o.clamps.length) L.push('', 'Clamped: ' + o.clamps.join('; '));
  L.push('', '## Decisions (each with its reason)', '');
  for (const [k, v] of Object.entries(o.decisions)) L.push(`- **${k}:** ${v.value}  \n  *Why:* ${v.why}`);
  L.push('', '## Motion', '', `Tier **${o.motion.tier}** (${o.motion.tierReasons.join('; ')}).`, '');
  for (const p of o.motion.plans) {
    L.push(`- **${p.surface}** (${p.type}): engine \`${p.engine}\`. ${p.why}`);
    if (p.dropped.length) L.push(`  - Dropped: ${p.dropped.join('; ')}`);
    if (p.notes.length) L.push(`  - Notes: ${p.notes.join('; ')}`);
    L.push(`  - Smooth scroll: ${p.smoothScroll.use ? 'YES. ' : 'no. '}${p.smoothScroll.reason}`);
  }
  L.push('', '## Pattern policy', '', '| Pattern | State |', '|---|---|', ...Object.entries(o.patternPolicy).map(([k, v]) => `| ${k} | ${v} |`));
  if (o.patternConflicts.length) { L.push('', '### Conflicts with the request'); for (const c of o.patternConflicts) L.push(`- "${c.want}" is **${c.state}** here. ${c.resolution}`); }
  L.push('', '## Resources to use', '', '| # | Resource | For | Status |', '|---|---|---|---|', ...o.resources.use.map((u) => `| ${u.n} | ${u.name} | ${u.capabilities.join(', ')} | ${u.status} |`));
  L.push('', '## Verdict on all 40', '', ...o.resourceVerdicts.map((v) => `- ${v.n}. ${v.name}: **${v.verdict}**. ${v.reason}`));
  L.push('', '## Gates', '', ...o.qa.gates.map((g) => `- ${g}`));
  if (o.qa.mustHave.length) L.push('', 'Must-have: ' + o.qa.mustHave.join('; '));
  if (o.warnings.length) L.push('', '## Warnings', ...o.warnings.map((w) => `- ${w}`));
  if (o.asks.length) L.push('', '## Ask the user', ...o.asks.map((w) => `- ${w}`));
  return L.join('\n');
}

// ---------- CLI ----------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2);
  const val = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
  let brief = {};
  if (val('--brief')) brief = JSON.parse(readFileSync(val('--brief'), 'utf8'));
  if (val('--text')) brief.request = val('--text');
  let discovery = null;
  if (val('--discover')) discovery = JSON.parse(readFileSync(val('--discover'), 'utf8'));
  else if (val('--dir')) {
    const r = spawnSync(process.execPath, [join(here, 'discover.mjs'), val('--dir')], { encoding: 'utf8', maxBuffer: 20_000_000 });
    if (r.status === 0) discovery = JSON.parse(r.stdout);
  }
  const out = direct(brief, discovery);
  console.log(a.includes('--md') ? toMarkdown(out) : JSON.stringify(out, null, 2));
}
