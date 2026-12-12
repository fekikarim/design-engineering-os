#!/usr/bin/env node
// Structural validation of this skill. No dependencies. Exit 1 on any failure.
// Usage: node scripts/validate-skill.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = []; let fails = 0;
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); if (!ok) fails++; };
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));

// --- SKILL.md frontmatter ---
const skill = read('SKILL.md');
const fm = skill.match(/^---\n([\s\S]*?)\n---\n/);
check('SKILL.md has frontmatter', !!fm);
if (fm) {
  const name = (fm[1].match(/^name:\s*(.+)$/m) || [])[1]?.trim();
  const desc = (fm[1].match(/^description:\s*([\s\S]+?)(?=\n\w+:|$)/m) || [])[1]?.trim();
  check('name is kebab-case and matches directory', !!name && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) && name === path.basename(root), `name=${name} dir=${path.basename(root)}`);
  check('description present, says what + when, no angle brackets', !!desc && desc.length > 80 && /use (when|for)|when /i.test(desc) && !/[<>]/.test(desc), `len=${desc?.length}`);
  check('description within 1024 chars', !!desc && desc.length <= 1024, `len=${desc?.length}`);
}
const skillLines = skill.split('\n').length;
check('SKILL.md under 500 lines', skillLines < 500, `${skillLines} lines`);

// --- link/path resolution ---
const mdFiles = ['SKILL.md', 'README.md', ...fs.readdirSync(path.join(root, 'references')).filter((f) => f.endsWith('.md')).map((f) => 'references/' + f)].filter(exists);
const missing = [];
for (const f of mdFiles) {
  const txt = read(f);
  const dir = path.dirname(f);
  const refs = new Set();
  for (const m of txt.matchAll(/\]\(((?!https?:|#|mailto:)[^)\s]+)\)/g)) refs.add(m[1].split('#')[0]);
  for (const m of txt.matchAll(/`((?:references|scripts|assets|data|tests)\/[A-Za-z0-9._\/-]+\.[A-Za-z0-9]+)`/g)) refs.add(m[1]);
  for (const r of refs) {
    if (!r || /[*<>{}]/.test(r)) continue;
    const cand = [path.join(root, r), path.join(root, dir, r)];
    if (!cand.some((c) => fs.existsSync(c))) missing.push(`${f} -> ${r}`);
  }
}
check('all referenced files exist', missing.length === 0, missing.slice(0, 10).join('; '));

// --- reference size discipline ---
const big = fs.readdirSync(path.join(root, 'references')).filter((f) => f.endsWith('.md') && f !== 'resource-matrix.md').map((f) => [f, read('references/' + f).split('\n').length]).filter(([, n]) => n > 400);
check('reference modules under 400 lines (matrix excepted)', big.length === 0, big.map(([f, n]) => `${f}:${n}`).join(', '));

// --- resources.json ---
let res;
try { res = JSON.parse(read('data/resources.json')); } catch (e) { check('resources.json parses', false, e.message); }
if (res) {
  const list = res.resources || res;
  check('resources.json has 40 resources', Array.isArray(list) && list.length === 40, `count=${list.length}`);
  const decisions = new Set(['adopt', 'adapt', 'optional', 'reference-only']);
  const need = ['n', 'name', 'url', 'category', 'license', 'capabilities', 'bestUse', 'integration', 'dependencies', 'limitations', 'decision', 'role'];
  const bad = [];
  for (const r of list) {
    for (const k of need) if (r[k] === undefined || r[k] === '' || (Array.isArray(r[k]) && !r[k].length && k === 'capabilities')) bad.push(`${r.name || r.n}.${k}`);
    if (!decisions.has(r.decision)) bad.push(`${r.name}.decision=${r.decision}`);
    if (!/^https:\/\//.test(r.url || '')) bad.push(`${r.name}.url`);
  }
  check('every resource has required fields, valid decision, https url', bad.length === 0, bad.slice(0, 8).join('; '));
  const nums = new Set(list.map((r) => r.n)); check('resource numbers 1..40 unique', nums.size === 40 && [...nums].every((n) => n >= 1 && n <= 40));
  // compare against the original spec URLs if the spec is next to the skill
  const spec = path.join(root, '..', 'TODO.md');
  if (fs.existsSync(spec)) {
    const specUrls = new Set([...fs.readFileSync(spec, 'utf8').matchAll(/https?:\/\/[^\s)>\]]+/g)].map((m) => m[0].replace(/[.,;]+$/, '').replace(/\/$/, '').toLowerCase()));
    const norm = (u) => u.replace(/\/$/, '').toLowerCase();
    const notInSpec = list.filter((r) => !specUrls.has(norm(r.url)) && ![...specUrls].some((s) => norm(r.url).startsWith(s) || s.startsWith(norm(r.url)))).map((r) => r.name);
    check('resource URLs trace back to the spec (allowing canonical-owner corrections)', notInSpec.length <= 4, 'not found in spec: ' + notInSpec.join(', '));
  }
}

// --- archetypes ---
try {
  const arch = JSON.parse(read('data/archetypes.json'));
  const ids = Object.keys(arch.archetypes);
  check('12 archetypes', ids.length === 12, `count=${ids.length}`);
  const reqA = ['keywords', 'surfaces', 'dials', 'caps', 'motionCeiling', 'allow3d', 'allowMascot', 'color', 'type', 'layout', 'motion', 'qaProfile'];
  const badA = []; for (const id of ids) for (const k of reqA) if (arch.archetypes[id][k] === undefined) badA.push(`${id}.${k}`);
  check('archetypes have required fields', badA.length === 0, badA.slice(0, 8).join('; '));
  const dials = arch._meta.dials ? Object.keys(arch._meta.dials) : null;
  const badD = []; for (const id of ids) for (const [k, v] of Object.entries(arch.archetypes[id].dials)) if (v < 0 || v > 10) badD.push(`${id}.${k}=${v}`);
  check('dial values within 0..10', badD.length === 0, badD.join(', '));
} catch (e) { check('archetypes.json valid', false, e.message); }

// --- scripts syntax + matrix freshness ---
for (const f of fs.readdirSync(path.join(root, 'scripts')).filter((f) => f.endsWith('.mjs'))) {
  const r = spawnSync(process.execPath, ['--check', path.join(root, 'scripts', f)], { encoding: 'utf8' });
  check(`scripts/${f} syntax`, r.status === 0, r.stderr?.split('\n')[0]);
}
const m = spawnSync(process.execPath, [path.join(root, 'scripts/build-matrix.mjs'), '--check'], { encoding: 'utf8' });
check('resource-matrix.md is up to date with resources.json', m.status === 0, (m.stdout + m.stderr).trim().split('\n')[0]);

// --- no stray dependencies/secrets ---
check('no package.json dependencies required by scripts', !exists('package.json') || !/"dependencies"/.test(read('package.json')));
const secretHit = [];
const scan = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const p = path.join(d, e.name); if (e.isDirectory()) scan(p); else if (/\.(md|json|mjs|css|html|js)$/.test(e.name) && fs.statSync(p).size < 2e6) { const t = fs.readFileSync(p, 'utf8'); if (/(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(t)) secretHit.push(path.relative(root, p)); } } };
scan(root);
check('no obvious secrets in files', secretHit.length === 0, secretHit.join(', '));

// --- engine smoke ---
const d = spawnSync(process.execPath, [path.join(root, 'scripts/direction.mjs'), '--text', 'Premium analytics dashboard for a B2B SaaS'], { encoding: 'utf8' });
let dj; try { dj = JSON.parse(d.stdout); } catch {}
check('direction.mjs runs and returns an archetype', !!dj && !!dj.archetype, d.stderr?.split('\n')[0]);

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail && !r.ok ? '  -> ' + r.detail : ''}`);
console.log(`\n${results.length - fails}/${results.length} checks passed`);
process.exit(fails ? 1 : 0);
