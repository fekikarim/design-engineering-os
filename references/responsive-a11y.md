# Responsive design and accessibility (Phase 8)

## 1. Responsive method

- **Mobile-first, content-out:** write base styles for 320-375px, add complexity with `min-width` queries at the points where the content breaks, not at device names.
- **Container queries** for components (`container-type: inline-size`) so they work in any slot.
- **Fluid type and space:** `clamp(1rem, 0.9rem + 0.5vw, 1.125rem)` for body; `clamp(2rem, 1.2rem + 4vw, 4.5rem)` for display. Test at zoom 200%.
- **Layout primitives:** CSS grid (`repeat(auto-fit, minmax(min(100%, 18rem), 1fr))`), flex with `gap`, `min-width: 0` on flex children, `aspect-ratio`, `100dvh` (not `100vh`) for full-height, `env(safe-area-inset-*)` for notched devices.
- **Never** `100vw` for widths (scrollbar overflow), `overflow-x: hidden` as a fix for overflow (find the cause), fixed pixel widths on containers, hover-only functionality.
- **Re-author, don't shrink:** on mobile, reorder and simplify (tabs vs. sidebar, bottom nav, stacked tables → cards or horizontal scroll with sticky first column). Tap targets ≥44px (24px AA minimum), spacing ≥8px between.
- **Input modes:** `(hover: hover) and (pointer: fine)` for hover effects; `(pointer: coarse)` for larger targets.
- **Test widths:** 320, 375, 768, 1024, 1280, 1440, 1920, plus landscape phone. Orientation and text zoom.
- **Images:** `srcset`/`sizes`, AVIF/WebP, explicit `width`/`height`, `loading="lazy"` below the fold, art direction with `<picture>` when crops differ.

## 2. Accessibility baseline (WCAG 2.2 AA, plus AAA-body where the archetype requires)

| Area | Requirement |
|---|---|
| Structure | `lang` on `<html>`; one `<h1>`; ordered headings; landmarks (`header nav main footer`); skip link |
| Contrast | text 4.5:1; large text and UI components 3:1; focus indicators 3:1; AAA body 7:1 for healthcare |
| Keyboard | everything operable; visible `:focus-visible`; logical order; no traps; focus not obscured by sticky UI (2.4.11); roving tabindex for composite widgets; Escape closes overlays and returns focus |
| Target size | 24×24 CSS px minimum (2.5.8); 44px preferred |
| Names/labels | every control has an accessible name; icons-only buttons have `aria-label`; form labels programmatic; `aria-describedby` for hints/errors |
| Semantics first | use native `<button>`, `<a>`, `<dialog>`, `<details>`, `<input>`; ARIA only to fill gaps; never `div` as button |
| Dynamic content | `aria-live="polite"` for status, `role="alert"` for errors; route changes move focus to the heading/main and update `document.title` |
| Motion | `prefers-reduced-motion`; no auto-playing moving content >5s without pause; no flashes >3/s |
| Media | captions, transcripts, no autoplay with sound, alt text (empty alt for decorative) |
| Dragging | provide non-drag alternative (2.5.7) |
| Reflow | no 2-D scroll at 320px (1.4.10) except data tables/maps; text spacing overrides don't break layout (1.4.12) |
| Zoom | never `user-scalable=no` or `maximum-scale<5` |
| Forced colors | test `forced-colors: active`; borders on controls so they don't vanish |
| Authentication | no cognitive-function tests; allow paste and password managers (3.3.8) |
| Consistent help | help in the same place across pages (3.2.6) |

## 3. Custom widgets

Prefer a headless, accessible primitive library (Radix, React Aria, Headless UI, Ark, native `<dialog>`/popover API) over hand-rolled combobox, menu, tabs, dialog, tooltip. If you hand-roll, follow the ARIA Authoring Practices pattern exactly, and test keyboard + screen reader.

## 4. Testing

1. `qa-static.mjs` for source patterns.
2. `qa-render.mjs`: axe-core scan, overflow checks, tap-target measurement, keyboard focus walk, reduced-motion pass.
3. Manual: tab through the page, zoom to 200%, turn on forced colours, read with a screen reader if available (VoiceOver on macOS: say "not run" if you didn't).
4. Automated tools catch roughly a third to half of issues; never report "accessible", report "no axe violations found and these manual checks were done".
5. Optional: `design-skills:accessibility-audit`, `design:accessibility-review`.

## 5. Common failures to grep for

`outline: none`, `tabindex` > 0, `div onClick`, `<img>` without `alt`, `placeholder` as only label, `aria-hidden` on focusable elements, colour-only state, `100vh`, `user-scalable=no`, text in images, auto-playing video, non-descriptive "click here", hover-only menus.
