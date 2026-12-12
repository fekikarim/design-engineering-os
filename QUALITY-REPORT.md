# Quality report

Date: 2026-12-12. Evidence is from commands run during development; rerun them to reproduce.

## Summary

| Check | Result |
|---|---|
| `validate-skill.mjs` | 24/24 pass |
| `run-scenarios.mjs` (6 scenarios + engine unit checks) | 60/60 pass |
| `qa-static` on 6 built pages | 0 BLOCK, 0 WARN |
| `qa-render` (375/768/1280/1920, Chrome, axe) on 6 built pages | 0 BLOCK, 0 WARN after fixes below |
| Before/after (Mode B) | original page: 15 BLOCK, 25 WARN; redesign: 0 and 0 |

"Pass" means these automated checks found nothing, not that the pages are perfect.

## Research

All 40 resources inspected (repos, READMEs, package metadata, licences, versions); results in `references/resource-matrix.md`. Corrections to the brief: Astryx is a React/StyleX design system, not a 3D tool; awesome-claude-code is CC BY-NC-ND (reference only); GSAP's licence is custom and free; claude-seo's canonical owner is AgriciDaniel; claude-mem has telemetry on by default. Library APIs used in recipes were checked with Context7 (Lenis+GSAP ticker, `gsap.matchMedia`, Motion `MotionConfig`/`scroll`).

## Weaknesses found by testing, and fixes

1. Archetype keyword prefix bug ("clinic" matched `cli`): fixed (word boundaries); regression test added.
2. "Create a scroll-driven portfolio" was classified Motion mode: fixed (creation of a new artifact beats motion keywords); "one-page website" now Landing.
3. Brief wording ("scroll-driven", "3D", "split text") produced no motion needs, so portfolio got CSS + a Lenis recipe that assumed GSAP: added need inference; Lenis recipe now depends on the chosen engine.
4. CDN-loaded `gsap` not recognised as installed: case-insensitive matching.
5. A simple bakery page selected 11 resources: added lean toolset (now 5).
6. `tokens.css` lacked `box-sizing: border-box`, causing horizontal overflow in a built dashboard at all widths: fixed in the asset.
7. ScrollTrigger `pin` produced CLS 1.0+ in headless Chrome; `anticipatePin` did not help; CSS sticky wrapper + scrub gives 0. Documented in `motion-scroll.md`.
8. A scrub `from` opacity of 0.2 left a heading dimmed (axe contrast) until scrolled to; mix-blend-mode header failed contrast: both removed.
9. `qa-render` counted an off-screen skip link as a small target: fixed.

## Not verified (be honest about these)

- No screen reader run, no real devices, no Lighthouse or field LCP/INP, no fps measurement. CLS is a headless-Chrome lab number.
- Lenis was not exercised in a built page. The 3D scene was tested in headless Chrome with software WebGL only: real GPU frame rate, devicePixelRatio 2, and low-end phones are not measured (pixel ratio was 1 in tests).
- Mascot, Awwwards MCP, 21st.dev MCP, Figma flows were not exercised end to end (Awwwards MCP was not connected).
- Scenario tests were written alongside the engine, so they confirm intended behaviour, not independent expectations. Scenario 5 reuses Framer Motion only vacuously (no motion needs). Archetype for the invoicing app was inferred as fintech-dashboard, which is arguable.
- Built pages are compact test implementations. Visual review of two (dashboard, AI landing): clean and legible; the dashboard has no chart, and the landing page is conventional and only borderline on the originality test. 
- Install commands were taken from each project's README at research time; none were executed. Versions will drift.

## Addendum: real 3D scene and fresh-context critique

Built `tests/implementations/7-portfolio-3d`: lazy-loaded Three.js 0.187.0 module (import map, API checked via Context7), designed poster, reduced-motion still frame, no-WebGL / save-data / context-loss fallbacks, pause off-screen, DPR cap.

`tests/test-3d.mjs`: 17/17 pass (renders non-blank pixels, loop runs and pauses, reduced motion = one frame, no-WebGL never downloads three.js, context loss falls back, mobile no overflow). `qa-render`: 0 BLOCK / 0 WARN. Unminified, uncompressed JS for page + three + gsap was about 2.1 MB; production needs bundling/minification (not measured).

**Critique round 1 (fresh agent, screenshots + rubric only) found 7 BLOCK/WARN items, all valid:** flat band cutting the object (my header background), headline crossing the object (low contrast), no CTA, mobile shrunk rather than re-authored with a muddy text box, visible placeholder bio, generic knot, lifeless gradient fallback. Fixes: header background removed, separate columns, CTAs added, mobile stage above copy, bio rewritten from the brief's facts, object replaced by an easing curve, poster is a pre-rendered pose.

**Round 2 (a different fresh agent) found:** nav 8px off the content gutter, thin tube on mobile, second CTA below the fold, low-contrast ghost border and orange figure, unlabelled object. Fixed. My fixes introduced two regressions (caption wrapping into the ruler; a `.hero p` selector leaking into the caption and the GSAP fade), caught by screenshots and the checker, then fixed.

**Still open:** the page's project tiles, the "0" stat and the contact email are placeholders (inventing real work would be fabrication); the critic correctly calls this the page's biggest gap for launch. The headline slogan and black/cream/orange palette are conventional. Critics saw screenshots only: keyboard focus, axe and CLS in their reports were "not verified" by them (our scripts cover those separately). 

**Round 3 (a third fresh agent; widened to full-page and tablet views).** Findings and what I did:
- "Dead void in the numbers section" (marked BLOCK): mostly a full-page-screenshot artifact of a 200svh sticky wrapper; confirmed in a scrolled viewport. Checking it did expose a real defect: under reduced motion the wrapper still reserved 200svh of empty scroll. Fixed (wrapper 1600px -> 480px, counter shows the final value). Lesson added to `motion-scroll.md` and `visual-qa.md`.
- Applied: numbers section re-laid out as two columns with a labelled, scale-based figure (placeholder tagged); work grid rebuilt on a 12-column grid with larger titles and a labelled `PLACEHOLDER` tag on each tile; section labels ("01 Selected work", "02 Contact"); footer rebuilt as a contact moment with a heading, an orange CTA matching the hero, secondary link and a base row; caption nudged inside the stage; tablet hero stage minimum height raised.
- Not applied: the critic noted the brief says the object sits behind the headline while the build puts it beside it. I kept the build (the critic also judged it the better choice) and the brief file is unchanged, so the mismatch stands. Real project content, availability and email remain placeholders by design.
- Final checks: `test-3d` 17/17, `qa-render` 0 BLOCK / 0 WARN / 0 INFO at 375/768/1280/1920, `qa-static` clean. 

**Round 4 (a fourth fresh agent; given scrolled captures of the scroll-driven section).**
- Verified by me and fixed: (1) on mobile/tablet the section heading overlapped or touched the figure. Cause: a scrubbed `from(h2,{y:30})` tween pushed it down at scroll start; now desktop-only, plus a 2rem gap. (2) "Back to top" had the same weight as the primary CTA; now a text link. (3) headline leading opened (.88 -> .92).
- Found by my own re-check while verifying: the fixed header's cream text overprinted the cream numbers section (header background had been removed in round 1 to stop clipping the old knot). Restored a solid header background and moved the stage 8px lower so it no longer clips. My first attempt at the heading fix (start opacity .4 on mobile) introduced an axe contrast BLOCK; axe caught it and I removed it.
- Critic errors/limits: the mobile "numbers" capture was a bad capture from my script (it showed the work section), not a page defect; the no-WebGL capture looks identical to the live scene because the poster is a pre-render of the same pose (the behavioural test, not the image, proves the fallback). The counter's final value is already in the HTML (120) and shown under reduced motion.
- Not applied: put real work/reel in the first viewport (no real content exists; this stays the page's main gap), caption detached from the curve on desktop (INFO), two-column tablet hero, hover/focus states and tile link affordances (not screenshot-verifiable; 8 focus stops reported by qa-render, no visual focus-ring review).
- Final checks: `test-3d` 17/17, `qa-render` 0/0/0 at four widths, `qa-static` clean.

## Addendum: templates 8-10 (advanced scroll and interaction)

Built three templates through the skill's own flow (discover, direction engine, build, QA): `8-lumen-story` (GSAP + ScrollTrigger + Lenis), `9-studio-editorial` (GSAP, CSS marquee, cross-document View Transitions), `10-saas-interactive` (no library: native CSS scroll-driven animation, View Transitions API, `<dialog>` palette).

**Skill defect found and fixed by this work:** the direction engine classified a SaaS marketing brief (pricing toggle, command palette) as `immersive-3d` because the phrase "interactive product" outscored "saas". Keywords were rebalanced and three regression checks added to `tests/run-scenarios.mjs`.

**Deviations from the engine's proposal (recorded, deliberate):** the engine marked smooth scroll as avoid at the moderate tier; template 8 uses Lenis because smooth scroll was explicitly requested. For template 10 the engine proposed GSAP; CSS comes first in the skill, so it uses native scroll-driven animation with a static fallback.

**Evidence (headless Chrome, software rendering):**
- `tests/test-interactions.mjs`: 46/46 pass (Lenis active and disabled under reduced motion, story drives lamp glow, progress bars follow scroll, form validation, cursor on fine vs touch pointer, hover and keyboard preview, header hide/show, case page, tab arrows/Home, Ctrl+K palette filter/run/Esc/focus return, price animation, FAQ, no-JS visibility, no overflow at 375 and 1280, no console errors).
- `qa-render` at 375/768/1280/1920: template 9 and 10 report 0 BLOCK / 0 WARN; template 8 reports 0 BLOCK and one WARN (axe heading-order on the chapter `h3`, not fixed). `qa-static`: no blocking issues; template 10 gets two icon-button-name warnings on `role="switch"`/chip buttons that are named by `aria-labelledby`/text (static check does not resolve those; axe passes).
- Screenshots reviewed at desktop and mobile for all three.

**Defects the QA caught and I fixed:** invisible light cone (SVG gradient variables), statement words failing contrast and `aria-label` on a `<p>`, "view" cursor unreadable over blue, footer email breaking mid-word, badge text under 12px, workload bars collapsing to zero height, hero mockup and reveals starting at opacity 0 without JS, nav buttons wrapping at 375px, avatar colours failing contrast.

**Not verified / gaps:** real GPU frame rate and devicePixelRatio 2; Safari and Firefox (scroll-driven animation and `::details-content` are Chromium-first, fallbacks are by design but were only exercised via the no-JS and reduced-motion paths); real touch gestures on the horizontal gallery; screen-reader testing; a fresh-context critique of these three templates was not run. All content is placeholder by design.


## Addendum: templates 1-6 redesigned

Templates 1-6 were rebuilt to the same bar as 8-10 (details in `tests/README.md`). Template 7 was left as is (four critique rounds already applied). No fresh-agent critique was run on this batch.

**Evidence (headless Chrome, software rendering):** `tests/test-interactions-1-6.mjs` 58/58; `tests/test-interactions.mjs` 46/46; no console errors and no horizontal overflow at 1280 and 375 for all six; reduced-motion renders checked for templates 1, 3, 4. `qa-render` at 375/768/1280/1920 (profiles: app for 1 and 5, healthcare for 2, marketing for 3, 4, 6): 0 BLOCK after fixes, except template 4 (below). Screenshots reviewed for 1-6.

**Defects the tests and QA caught and I fixed:** Enter on a table row opened and instantly closed the drawer (keypress followed focus into the Close button); template 4's header background sat above the nav links (positioned overlay over unpositioned content); inactive how-it-works steps failed contrast (dimmed with opacity); icon buttons whose accessible name did not contain their visible text (2, 3); a tag at reduced opacity failed contrast; 11px text and 17px checkboxes; `100vw` widths; a before/after slider whose two panes overprinted each other.

**Open items:** template 4 `qa-render` still reports one axe contrast BLOCK at 1920 and one no-JS opacity WARN. A separate axe run after the demo finished found no contrast violations, and a JS-disabled check found no hidden text, so both are probably captured mid-transition, but I did not prove that. Template 1: `qa-static` icon-button-name WARNs are on buttons whose name comes from visually hidden text; one 11px warning at runtime was not traced. Template 5: a visually hidden file input reports as 1x1 (labelled by "Replace").

**Not verified:** real GPU performance, Safari and Firefox, screen readers, real devices, touch gestures, the Lenis-based scrolling feel beyond scripted scroll positions.

**Detector (impeccable) triage for templates 1-6:** fixed FAQ spacing attempts on 4 (no change in the result). Persisted as ignores with reasons in `.impeccable/config.json`: cramped-padding on 1, 3, 4, 6 (false positives or a 2px segmented-control inset), hero-eyebrow-chip on 3 (a scroll cue), cream-palette on 3 and 6 (deliberate paper identity), overused-font on 5 (Inter is the existing brand token), radial-halo on 6 (a loaf illustration). `detect` then reports no findings for 1-6.
