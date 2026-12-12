#!/usr/bin/env node
// Fetches the third-party libraries the test pages need. Nothing is committed with the skill.
//   GSAP 3.15.1 (free "no charge" licence, gsap.com/standard-license) -> templates 3, 8, 9
//   Lenis (MIT, version below)                                         -> template 8
// Template 7 also needs three@0.187.0 (build/three.module.js + three.core.js into 7-portfolio-3d/vendor/three/).
// Template 10 uses no library. Needs network + npm. Run: node tests/setup-vendor.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const LENIS = '1.3.30';
function pack(spec) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deos-vendor-'));
  const run = (c, a) => { const r = spawnSync(c, a, { cwd: tmp, encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); } return r.stdout.trim(); };
  run('tar', ['-xzf', run('npm', ['pack', spec, '--silent'])]);
  return path.join(tmp, 'package');
}
const put = (src, pages, files) => { for (const page of pages) { const dest = path.join(here, 'implementations', page, 'vendor'); fs.mkdirSync(dest, { recursive: true }); for (const f of files) fs.copyFileSync(path.join(src, f), path.join(dest, path.basename(f))); console.log('->', dest); } };
put(path.join(pack('gsap@3.15.1'), 'dist'), ['3-portfolio', '8-lumen-story', '9-studio-editorial'], ['gsap.min.js', 'ScrollTrigger.min.js']);
put(path.join(pack(`lenis@${LENIS}`), 'dist'), ['8-lumen-story'], ['lenis.min.js', 'lenis.css']);
