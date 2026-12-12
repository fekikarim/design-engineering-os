# Motion, interaction and scroll (Phase 6)

**Activate:** Mode E, or any mode where the direction's motion tier is above `none`. Run `direction.mjs` first: it gives the tier, one engine per surface, and which needs were dropped.

## 1. Should it animate? (decide before writing any motion)

Walk these in order (from Emil Kowalski's framework, extended):

1. **Frequency.** Used 100+ times a day (keyboard shortcuts, command palette, table row actions, tab switches)? No animation, or under 100ms. Used occasionally (dialogs, toasts)? Short, standard. Rare or first-time (onboarding, hero, empty-to-full)? You may add character.
2. **Purpose.** Animation must do one of: show spatial relationship, give feedback for an action, preserve continuity between states, direct attention, express brand personality (marketing only). "It looks cool" is not a purpose in product UI.
3. **Easing.** Entering/exiting: ease-out. Moving on screen: ease-in-out. Hover/colour: `ease`. Constant (progress, marquee): linear. Never ease-in for UI (feels slow).
4. **Duration.** Press feedback 100-160ms; tooltips/popovers 125-200ms; dialogs/drawers 200-300ms; page-level 300-500ms; marketing choreography up to 800ms per beat. UI motion above 300ms feels sluggish.

Stop at any step that says "no".

## 2. Tokens

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --dur-instant: 100ms; --dur-fast: 160ms; --dur-base: 220ms; --dur-slow: 320ms; --dur-scene: 600ms;
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 1ms; --dur-base: 1ms; --dur-slow: 1ms; --dur-scene: 1ms; }
}
```
`assets/motion.css` contains these plus reveal, press, and skeleton utilities.

Rules: animate only `transform`, `opacity` (and `filter` sparingly, `clip-path` for reveals). Never `transition: all`. Never animate `width/height/top/left/margin`; use transform, `grid-template-rows: 0fr→1fr` for height, or View Transitions. Buttons scale to 0.97 on `:active`. Popovers scale from `transform-origin` at the trigger, never from `scale(0)` (start at 0.95 + opacity). Stagger 30-60ms, cap total at ~400ms. Exits are faster than entrances (about 60-70%). Interruptible: prefer CSS transitions or springs for UI that can be re-triggered mid-flight; keyframes restart from zero.

## 3. Engine decision (one per surface)

| Need | Engine |
|---|---|
| hover, focus, press, small enter/exit, accordion | CSS (transitions, `@starting-style`, `grid-template-rows`) |
| shared-element / route transitions in the browser | View Transitions API (feature-detect) |
| React layout animation, gestures, drag, `AnimatePresence`, springs | Motion (`motion/react`) |
| framework-free enter/in-view/scroll-linked | Motion vanilla (`animate`, `inView`, `scroll`) or CSS scroll-driven animations |
| pinning, scrubbed timelines, horizontal scroll, SplitText, SVG morph/draw, complex sequencing | GSAP + ScrollTrigger |
| 3D | Three.js (see `creative-3d.md`), driven by one clock |
| already installed Anime.js and the need is covered | keep Anime.js; do not add a second engine |

Never run two engines on the same element or the same scroll surface. A page may use CSS for micro-interactions *and* one scroll engine, because they act on different properties/elements. `direction.mjs` encodes this and reports dropped needs honestly (for example "pin requested but GSAP not permitted at tier subtle").

## 4. Reduced motion (mandatory, per engine)

- **CSS:** global `@media (prefers-reduced-motion: reduce)` that removes transforms and sets durations near zero; keep opacity/colour state changes.
- **GSAP:** wrap in `gsap.matchMedia()`:
```js
const mm = gsap.matchMedia();
mm.add({ reduce: "(prefers-reduced-motion: reduce)", ok: "(prefers-reduced-motion: no-preference)" }, (ctx) => {
  const { reduce } = ctx.conditions;
  if (reduce) { gsap.set(".reveal", { opacity: 1, y: 0 }); return; }
  gsap.from(".reveal", { y: 24, opacity: 0, stagger: 0.06, duration: 0.7, ease: "power3.out",
    scrollTrigger: { trigger: ".reveal", start: "top 85%", once: true } });
});
```
 (verified against GSAP docs: `matchMedia` accepts a conditions object; the handler receives `context.conditions`; changes revert automatically.)
- **Motion React:** `<MotionConfig reducedMotion="user">` at the root. Default is `"never"`, so you must set it. `"user"` disables transform/layout animations and keeps opacity/colour.
- **Lenis:** do not initialise when reduce is set.
- **Video/auto-play/parallax/3D:** pause or replace with a static frame.
- Never rely on motion alone to convey state.

## 5. Recipes

**Lenis + GSAP ScrollTrigger (verified API)** — only for landing/portfolio/article at cinematic tier:
```js
gsap.registerPlugin(ScrollTrigger);
const lenis = new Lenis({ autoRaf: false });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```
Smooth scroll is optional: if the page works without it, ship without it. Keep native anchor, find-in-page and keyboard scrolling working; provide a way to stop it for `prefers-reduced-motion` and `data-lenis-prevent` on nested scroll areas.

**Motion vanilla in-view + scroll-linked:**
```js
import { animate, scroll, inView } from "motion";
inView(".reveal", (el) => { animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: .6, ease: [.23,1,.32,1] }); });
scroll(animate(".progress", { scaleX: [0, 1] }));   // works with Lenis, no extra setup
```
**Motion React presence/layout:** `import { motion, AnimatePresence, MotionConfig, useReducedMotion } from "motion/react"`.

**Native CSS scroll-driven (progressive enhancement):**
```css
@supports (animation-timeline: view()) {
  .reveal { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
}
@keyframes rise { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }
```
**Pinned storytelling:** prefer a CSS `position: sticky` stage inside a tall wrapper (`height: 200svh`) and drive one scrubbed GSAP timeline with `trigger: wrapper, start: "top top", end: "bottom bottom"` (no `pin`). Measured in this skill's validation: a ScrollTrigger `pin: true` section produced CLS 1.0+ in headless Chrome (the pinned element switches to `position: fixed`, which Chrome reports as a layout shift; `anticipatePin` did not help), while the sticky-wrapper version measured 0. Use `pin` only where sticky cannot work (nested scrollers, horizontal scroll), then re-measure CLS. Give the section a normal-flow fallback below 768px and under reduced motion, and test keyboard scrolling.

## 6. Scroll experience rules

- Content readable and reachable with scrolling disabled to JS. Reveals must start `opacity:1` in the no-JS/reduced state.
- No scroll hijacking: never change scroll speed globally for app/ecommerce surfaces; never capture wheel on forms.
- One pinned or horizontal moment per page is plenty; each needs an exit that doesn't trap focus.
- `ScrollTrigger.refresh()` after fonts/images load; use `ScrollTrigger.matchMedia` / `gsap.matchMedia` for breakpoints; kill triggers on unmount (framework cleanup).
- Fixed headers: set `scroll-padding-top` for anchors.
- Keep layout stable (reserve space; never animate layout properties).

## 7. Performance and verification

Budget: main-thread animation work stays under ~4ms/frame; no continuous animation of off-screen elements (pause with IntersectionObserver); `will-change` only during an animation. Verify: `qa-static.mjs` (flags `transition: all`, layout-property animation, missing reduced-motion), `qa-render.mjs` with reduced-motion emulation and CLS check, and a manual interrupt test (trigger, then reverse mid-flight).

## 8. Tier summary

| Tier | Allowed |
|---|---|
| none | state changes only (colour, focus) |
| subtle | CSS transitions, small fades/slides, skeletons |
| moderate | stagger reveals, springs for React UI, in-view and scroll-linked progress, view transitions |
| cinematic | pinning, scrubbed timelines, split text, parallax, smooth scroll, 3D, page transitions |

## Reduced-motion must also undo the scroll *layout*

A sticky/pinned section that gets its scroll distance from a tall wrapper (`height:200svh`) leaves reduced-motion users with a screen of empty scroll if you only skip the JS. In the reduced-motion media query also set the wrapper to `height:auto` and the sticky child to `position:static`, with real padding. Verify with a reduced-motion context: wrapper height, final values visible (counters show the end value), and document height.

## Lessons from the advanced templates (8-10)

- **SVG gradients do not inherit custom properties set on `<use>` ancestors.** Put variables that feed `<stop>` colours or opacities on `:root` and tween `document.documentElement`, or the gradient silently renders black.
- **Scrub colour, not opacity, for "unread to read" text.** Low-opacity unlit words fail contrast in the unscrolled state (axe reports it). Tween from a grey that already meets 4.5:1 to the final colour. Keep the real text in a visually hidden span and mark the per-word copy `aria-hidden`; `aria-label` on a `<p>` is prohibited.
- **Native `animation-timeline` reveals must never start at `opacity:0`.** Animate `transform` only (or fade from a readable value): a captured, printed, JS-less or unsupported render then still shows content. Wrap the rules in `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`.
- **Percentage heights need a definite container.** Bars styled `height:var(--h)` inside a flex row with no height collapse to zero; give the container a height.
- **Entrance keyframes with `opacity:0` on above-the-fold UI** (a hero mockup) trip no-JS checks; use transform-only entrances there too.
- **Custom cursors and magnetic effects**: gate on `(pointer:fine)` and reduced motion, create them on first pointer move, keep the native cursor, and give keyboard focus the same reveal as hover (preview card, state change).
- **Lenis with GSAP**: `autoRaf:false`, `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t*1000))`, `lagSmoothing(0)`; do not start it under reduced motion; expose the instance for tests and scroll with `lenis.scrollTo(y,{immediate:true})`.
