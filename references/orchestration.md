# Orchestration: choosing, sequencing and reconciling tools

**Activate:** at the start of every task (after discovery) and whenever you are about to add a dependency, call a skill or MCP, or when two sources disagree.

The skill is an orchestrator. It owns the *process and the decisions*; the other 40 resources supply knowledge, data, components or review. `scripts/direction.mjs` computes a first answer; this file explains how to reason past it.

## 1. Principles

1. **Smallest sufficient toolset.** Every tool must answer a need named in the brief. If you cannot say what it is for, do not load or install it.
2. **One driver per concern.** One art-direction driver, one reviewer, one animation engine per surface, one component source per component. Running taste-skill, Hallmark and Impeccable loops on the same page produces three competing rule sets.
3. **Brand and system outrank tools.** External rules adapt to the project, never the reverse.
4. **Evidence over assertion.** Library behaviour comes from Context7 or official docs; rendered quality comes from screenshots and scripts; availability comes from the live tool list.
5. **Be honest about gaps.** An unavailable MCP is reported, with the fallback used.

## 2. Decision trees

### Art direction (marketing, portfolio, editorial surfaces)
```
Is the surface public-facing and meant to persuade or impress?
  no  -> skip art-direction loops; use the archetype decisions + design-system.md
  yes -> taste-skill installed?  yes: run its loop (argument > direction > one idea > words > build > gate > look > fix)
                                 no : Hallmark installed? yes: use its themes/gates  no: follow design-direction.md section 4
         Always add: UI UX Pro Max lookups (palette/type candidates) if python3 exists
         Always add: one inspiration pass (Awwwards MCP if connected, else Refero Styles / galleries in the browser)
```
### Critique and audit
```
Impeccable installed? yes -> /impeccable critique <target>, then audit; adopt its P0-P3 scale
                      no  -> scripts/qa-static.mjs + qa-render.mjs, then the fresh-context critique (visual-qa.md section 4)
Also (if available): 21st `check` on changed UI files; Awwwards `analyze_accessibility` and `audit_url` as evidence (not verdicts)
```
### Animation engine (per surface)
```
Should it animate at all? (motion-scroll.md section 1)  no -> stop
Needs pin / scrub timeline / horizontal scroll / text split / SVG morph?  -> GSAP + ScrollTrigger (+ gsap-skills)
React UI presence / layout / gestures?                                    -> Motion (motion/react)
Only enter/exit, hover, state change, simple scroll reveal?               -> CSS (@starting-style, transitions, animation-timeline with fallback)
Already has Anime.js or GSAP or Motion that covers it?                    -> keep it; add nothing
Smooth scroll wanted?  only cinematic storytelling + native fallback      -> Lenis, synced to GSAP ticker if GSAP present
```
### Components
```
Does the project already have the component?             -> use it
Does the project have a design system / UI library?        -> compose from it
Need new structure or behaviour?                           -> 21st.dev MCP find (structure/behaviour only, re-theme)
shadcn/Tailwind project wanting animated sections?         -> Magic UI / Motion Primitives
Expressive hero effect on an expressive brand?             -> React Bits / Aceternity free tier, one or two components, check each dependency
New React 19 app with no system and an app/enterprise brief-> consider Astryx; else build tokens + primitives (Radix/React Aria) yourself
```
### 3D
```
Is the product itself spatial/visual (configurator, immersive story, product reveal)?  no -> no 3D
yes -> creative-3d.md; load threejs-skills; poster fallback and quality tiers are mandatory
```
### Docs and API truth
`Context7 resolve-library-id -> query-docs` (max 3 calls per question), then official site, then the library's own skill. Version-pin when the project pins.

### Copy, conversion, SEO (public sites only)
marketingskills (cro, copywriting, page structure, pricing, onboarding) then claude-seo sub-skills (`seo-technical`, `seo-page`, `seo-schema`, `seo-geo`). Skip paid-API sub-skills unless keys exist. Authenticated apps skip SEO.

## 3. Orchestration recipes by mode

| Mode | Sequence |
|---|---|
| A Create | (superpowers:brainstorming if the ask is open-ended) > discover > direct > PRODUCT.md > direction > tokens (DESIGN.md) > UX states > build > motion > QA loop > report |
| B Redesign | discover > Impeccable critique/audit of the current UI (or qa scripts) > extract existing tokens (`export_design_tokens` or discover) > direction **inside** brand > staged rebuild keeping routes, content and wiring > QA loop |
| C Enhance | narrow discovery of the touched files > Emil review for motion/interaction > minimal edits following local conventions > QA on touched screens |
| D Design system | discover tokens > audit duplication > define primitive/semantic/component tiers > map to the stack's styling system > document in DESIGN.md > verify contrast and state matrix |
| E Motion | decision framework > engine choice > Context7 API check > implement with reduced-motion pair > performance trace > interruption and resize test |
| F Audit | discover > screenshots at 4 widths > static + render scripts > Impeccable audit (if present) > ranked findings P0-P3 > no edits unless asked |
| G Landing | brief > direction > copy/CRO (marketingskills) > build > motion (moderate max unless justified) > SEO > QA loop |

## 4. Conflict resolution

| Conflict | Resolution |
|---|---|
| taste-skill/Hallmark ban gradients, hairlines, monospace, shadows; project or archetype needs them (data tables, code, brand gradient) | Pattern policy decides. Bans are marketing-page defaults. Record the waiver and the reason in `design-log.md`. |
| Impeccable "bolder" vs archetype cap (healthcare) | Caps win. Do not amplify past the archetype's caps. |
| User asks for something the archetype forbids (3D hero on a clinic site) | Explain the cost in one line, offer the nearest safe alternative, and proceed with the user's informed decision only if they confirm; log it. |
| Two libraries already installed | Keep per-surface single engine; do not add a third; flag consolidation as follow-up, do not refactor unasked. |
| Skill rule vs Context7 doc | Context7/official docs win for API facts; skill wins for taste/process. |
| superpowers says "invoke skills before anything" | Invoke this skill first for design work; run discovery inside it. |

## 5. Context budget

Skills are large (UI UX Pro Max SKILL.md ~55 KB, taste-skill ~40 KB). Load a heavy external skill only for the phase that needs it, one at a time, and summarise what you took from it into `design-log.md` instead of keeping it in context. Prefer script lookups (`ui-ux-pro-max` search CLI) over loading its whole document.

## 6. Availability and fallbacks

Check the live tool list. `discover.mjs` reports installed skills and project `.mcp.json` only; user-level MCPs must be read from the tool list.

| Capability | Preferred | Fallback if absent |
|---|---|---|
| Live docs | Context7 MCP (`npx ctx7 setup`) | official docs via browser; mark API facts unverified |
| Browser rendering | Playwright MCP / browser tool, or `qa-render.mjs` (playwright-core + Chrome) | reason from static analysis only and say screenshots were not taken |
| Inspiration evidence | Awwwards MCP (`claude mcp add awwwards -- npx -y awwwards-mcp`) | browse Awwwards, Refero Styles, Supahero in a browser; write what you observed |
| Components | 21st.dev MCP | shadcn registries, project components |
| Design critique | Impeccable (`npx impeccable install`) | `qa-static` + `qa-render` + fresh-context critique |
| Figma | Figma MCP (design-to-code, code-to-design) | exported assets/tokens in repo, screenshots |
| Image/asset generation | project assets, licensed libraries (Open Peeps CC0, 3dicons CC0) | leave an honest placeholder, never fake brand marks |
| Python lookup | `ui-ux-pro-max` search scripts | use `data/archetypes.json` decisions |

## 7. Subagents

If the harness supports subagents, use them for: (a) the **fresh-context critique** (give only screenshots, brief and DESIGN.md), (b) independent viewport checks, (c) reading large third-party references. Do not delegate the design decisions themselves.
