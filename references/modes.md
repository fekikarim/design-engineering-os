# Execution modes

**Activate:** right after the engine proposes a mode. State the mode and why in your first message. If two fit, combine and say so.

`scripts/direction.mjs` infers the mode from the request text in this priority order: Audit, Redesign, Design System, Motion, Enhance, Landing, Create (first match wins). Override when the context makes it wrong (for example "redesign the pricing animation" is Motion).

## Asking questions

Do not ask what the repo or documents answer. If something essential is missing, ask at most three focused questions in one message: (1) what the product does and its primary user action, (2) who the audience is, (3) whether an existing brand must be preserved. In open-ended Create requests, `superpowers:brainstorming` (if installed) is the right way to ask.

## A. Create
**Goal:** a new interface or product experience.
**Flow:** discovery (repo may be empty: record stack choices and why) > direction > tokens > UX architecture > implement > motion > responsive/a11y > QA loop > report.
**Deliverables:** PRODUCT.md, DESIGN.md, implemented screens with all states, QA report.
**Pitfalls:** defaulting to a template; picking a stack the user did not choose (adopt what exists; if nothing exists choose the most boring fit and say why).

## B. Redesign
**Goal:** substantially better visual and UX quality of something that exists.
**Flow:** audit current state with evidence (screenshots, token census, a11y/perf evidence) > list what must stay (brand colours, logo, voice, routes, data wiring) > direction within those constraints > rebuild in slices behind the same interfaces > before/after screenshots > QA.
**Rules:** keep content and behaviour; change composition, hierarchy, type, spacing, states. Extract the existing tokens first; evolve them (new neutrals, scale, density) rather than replace. A rebrand requires the user's explicit say-so.

## C. Enhance
**Goal:** improve chosen components, pages, interactions or animations without redesigning.
**Flow:** read the touched code and its neighbours > follow local conventions > smallest change that fixes the problem > verify touched screens and one neighbouring screen for regressions.
**Rules:** no new dependencies unless the gain is clear and recorded; no token or palette changes beyond additive.

## D. Design system
**Goal:** create or improve tokens, themes and components.
**Flow:** census existing values (colours, sizes, radii, shadows, breakpoints) > consolidate to a scale > primitive > semantic > component tiers > map to the stack (see `design-system.md`) > state matrix > documentation (DESIGN.md) > migration plan for stragglers.
**Rules:** skip heavy abstraction for small projects (a dozen CSS variables can be the whole system).

## E. Motion
**Goal:** sophisticated, justified animation, scrolling and transitions.
**Flow:** frequency/purpose audit (`motion-scroll.md` section 1) > choreography sheet (what leads, follows, stays still) > engine choice > Context7 API check > implementation with reduced-motion branch > performance trace > resize/interruption tests.
**Rules:** do not retrofit smooth scrolling everywhere; do not add a second engine.

## F. Audit
**Goal:** actionable evaluation, no edits unless asked.
**Flow:** screenshots at 375/768/1280/1920 > `qa-static` + `qa-render` > heuristic review (hierarchy, consistency, states, copy) > accessibility evidence > performance evidence > findings ranked P0 (blocking) to P3 (polish), each with location, evidence, fix, effort.
**Output:** the report template in `assets/report-template.md`, audit variant (no "implemented" section).

## G. Landing page
**Goal:** a distinctive, conversion-oriented marketing experience.
**Flow:** message first (one promise, one audience, one action) > proof inventory (what is *really* true and showable) > direction > section blueprint > build > motion at the archetype's tier > copy/CRO pass > SEO pass > QA loop.
**Rules:** `landing-pages.md`. A deliberately simple page is a legitimate outcome: restraint is the design.
