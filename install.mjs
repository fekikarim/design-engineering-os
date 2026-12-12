#!/usr/bin/env node
// Cross-platform installer (macOS, Linux, Windows). Node >= 18, no dependencies.
//   node install.mjs --agent claude            install for Claude Code (user level)
//   node install.mjs --agent claude --project  install into ./.claude/skills of the current project
//   node install.mjs --dir <skills-dir>        install into any skills folder
//   node install.mjs --agent generic           write an AGENTS.md pointer into the current project
// Add --copy to copy instead of symlink. Nothing is overwritten without --force.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const src = path.dirname(fileURLToPath(import.meta.url)); const NAME = 'design-engineering-os';
const a = process.argv.slice(2); const flag = (f) => a.includes(f); const val = (f) => { const i = a.indexOf(f); return i > -1 ? a[i + 1] : null; };
const home = os.homedir();
// Conventional skills folders. They can change between agent versions: if yours differs, pass --dir.
const USER = { claude: path.join(home, '.claude', 'skills'), codex: path.join(home, '.codex', 'skills'), gemini: path.join(home, '.gemini', 'skills'), agents: path.join(home, '.agents', 'skills') };
const PROJECT = { claude: '.claude/skills', codex: '.codex/skills', gemini: '.gemini/skills', agents: '.agents/skills' };
const agent = val('--agent'); const dirArg = val('--dir');
if (flag('--help') || (!agent && !dirArg)) { console.log(`Usage: node install.mjs --agent <${Object.keys(USER).join('|')}|generic> [--project] [--copy] [--force]\n       node install.mjs --dir <skills-folder> [--copy] [--force]`); process.exit(agent || dirArg ? 0 : 1); }
if (agent === 'generic') {
  const f = path.resolve('AGENTS.md'); const block = `\n## Design Engineering OS\nFor any UI/UX, design-system, motion, scroll, 3D or visual-QA task, read \`${path.relative(process.cwd(), path.join(src, 'SKILL.md')).split(path.sep).join('/')}\` first and follow it. Load files from its \`references/\` folder only when the mode table says so.\n`;
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('Design Engineering OS') && !flag('--force')) { console.log('AGENTS.md already mentions the skill. Use --force to append again.'); process.exit(0); }
  fs.appendFileSync(f, block); console.log('Wrote pointer to ' + f); process.exit(0);
}
let base = dirArg ? path.resolve(dirArg) : flag('--project') ? path.resolve(PROJECT[agent] || '') : USER[agent];
if (!base || (agent && !USER[agent] && !dirArg)) { console.error('Unknown agent. Use --dir <skills-folder>.'); process.exit(1); }
const dest = path.join(base, NAME);
if (path.resolve(dest) === src) { console.log('Already installed here.'); process.exit(0); }
if (fs.existsSync(dest) || (() => { try { fs.lstatSync(dest); return true; } catch { return false; } })()) { if (!flag('--force')) { console.error(dest + ' exists. Use --force to replace it.'); process.exit(1); } fs.rmSync(dest, { recursive: true, force: true }); }
fs.mkdirSync(base, { recursive: true });
if (flag('--copy')) { fs.cpSync(src, dest, { recursive: true, filter: (p) => !/(^|[\\/])(\.git|node_modules|vendor)([\\/]|$)/.test(path.relative(src, p)) }); console.log('Copied to ' + dest); }
else { try { fs.symlinkSync(src, dest, process.platform === 'win32' ? 'junction' : 'dir'); console.log('Linked ' + dest + ' -> ' + src); } catch (e) { console.error('Symlink failed (' + e.code + '). Re-run with --copy.'); process.exit(1); } }
console.log('Verify: node ' + path.join(dest, 'scripts', 'validate-skill.mjs'));
