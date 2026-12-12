# Tests

| Command | What it checks |
|---|---|
| `node scripts/validate-skill.mjs` | structure: frontmatter, links, 40 resources, 12 archetypes, script syntax, matrix freshness |
| `node tests/run-scenarios.mjs` | decisions: discovery on 6 fixture projects + direction engine, 60 assertions |
| `node tests/setup-vendor.mjs` | (needs network) fetches GSAP (templates 3, 8, 9) and Lenis (templates 3, 8) |
| `DEOS_QA_MODULES=<dir> node tests/test-interactions.mjs` | 46 scroll and interaction checks on templates 8, 9, 10 (serve the **skill root** on :8765 first) |
| `DEOS_QA_MODULES=<dir> node tests/test-interactions-1-6.mjs` | 58 checks on the redesigned templates 1-6 (same server) |
| `node scripts/qa-static.mjs tests/implementations/<n>/index.html --profile …` | source checks on the six built pages |
| `DEOS_QA_MODULES=<dir with playwright-core + axe-core> node scripts/qa-render.mjs tests/implementations/<n>/index.html --out qa-out` | real-Chrome render checks |

`implementations/5-brand-redesign/before.html` is the deliberately weak original used for the before/after comparison.

## 3D hero (implementations/7-portfolio-3d)

```bash
node tests/setup-vendor.mjs          # GSAP; also copy three@0.187.0 build/three.module.js + three.core.js into 7-portfolio-3d/vendor/three/
python3 -m http.server 8765 &   # run from the skill root: templates 1, 4, 5 load ../../../assets and ../../fixtures
DEOS_QA_MODULES=<dir> node tests/test-3d.mjs http://127.0.0.1:8765/7-portfolio-3d/index.html
DEOS_QA_MODULES=<dir> node tests/make-poster.mjs http://127.0.0.1:8765/7-portfolio-3d/index.html tests/implementations/7-portfolio-3d/3d/poster.png
```

## Advanced interaction templates (8, 9, 10)

| Template | Brief | Engine (and why) | What it exercises |
|---|---|---|---|
| `8-lumen-story` | cinematic scroll story for a fictional smart lamp | GSAP + ScrollTrigger + Lenis (smooth scroll was explicitly requested) | sticky-wrapper scrub (no `pin`), lamp light driven by `:root` variables, horizontal gallery, word-by-word text scrub, tablet/mobile "follow" mode, reduced-motion static layout |
| `9-studio-editorial` | editorial studio site | GSAP + ScrollTrigger; CSS for marquee and view transitions | custom cursor and magnetic buttons (fine pointer only), hover and keyboard-focus project preview, stacking sticky cards, clip-path image reveal, hide-on-scroll header, cross-document View Transitions to a case page |
| `10-saas-interactive` | SaaS marketing page, "Plotline" | no library: CSS `animation-timeline: view()/scroll()` inside `@supports`, View Transitions API, `<dialog>`, `::details-content` | tab morph (board/list/timeline), Cmd/Ctrl+K palette with focus return, animated pricing switch, bento spotlight, no-JS and reduced-motion fallbacks |

```bash
node tests/setup-vendor.mjs
python3 -m http.server 8765 &   # run from the skill root: templates 1, 4, 5 load ../../../assets and ../../fixtures
DEOS_QA_MODULES=<dir> node tests/test-interactions.mjs
```

Every product name, price, project, contact and spec on these pages is a labelled placeholder. Evidence and gaps are in `QUALITY-REPORT.md` (addendum "templates 8-10").

## Redesigned templates 1-6

Templates 1-6 were rebuilt with the same standard as 8-10 (system, scroll, motion, interaction), keeping each one's purpose and, for 5, its brand tokens. `5-brand-redesign/before.html` is untouched. `7-portfolio-3d` was not changed.

| # | What it demonstrates |
|---|---|
| 1 enterprise-saas | Operate mode: collapsible shell, theme cycle, range control, KPI count-up and sparklines, SVG chart with keyboard crosshair, sortable/filterable/selectable table with view-transition sorting, drawer and Ctrl/Cmd+K palette on `<dialog>` |
| 2 healthcare | Three-step booking wizard: focus per step, error summary with links, slot picker, text-size and high-contrast controls, no personal data in the URL |
| 3 portfolio | GSAP + ScrollTrigger + Lenis: line-mask hero, sticky scrubbed reel with counter, view-transition filter, case dialog with morph, stacking principles |
| 4 ai-landing | Pausable live product demo, sticky step-synced mock, before/after wipe, input-driven estimate, animated price switch, native scroll-driven CSS |
| 5 brand-redesign | Dirty-state save bar, live invoice preview, logo validation, discard guard; `--brand`, `--radius`, `--font` preserved |
| 6 simple-landing | Native CSS scroll timeline ("a morning at the bakery"), menu filter, placeholder-hours open-now note; complete without JavaScript |

All content is placeholder and labelled. `fixtures/brand-redesign-react/brand/logo.svg` is an empty SVG, so logo wells render blank by design.
