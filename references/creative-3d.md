# Creative, 3D and immersive experiences

**Activate:** only when `direction.mjs` reports `allow3d: true` and the brief wants it (archetypes creative-portfolio, immersive-3d, editorial-storytelling; sometimes ai-saas-landing for a single hero object). Never for healthcare, enterprise-saas, fintech-dashboard, internal-admin or marketing-simple.

## 1. Decide whether 3D earns its cost

3D must express something the product/subject is (a physical object, a space, data in space, a signature brand moment). Otherwise use CSS/SVG/video. Budget it: JS +150-250KB gz (three core), assets ≤2MB total for the first view, 60fps on a mid phone or fall back.

## 2. Architecture

- **Lazy-load** three and the scene after first paint (`import()` on idle/in-view). The page's message and CTA render without it.
- **Poster first:** a static image/gradient of the scene occupies the same box (fixed aspect, no CLS). Swap when ready.
- **Fallbacks:** no WebGL (`!canvas.getContext("webgl2")`), `prefers-reduced-motion`, `navigator.connection.saveData`, low-end (`hardwareConcurrency<=4` is a weak signal), context loss → show poster, no error.
- **One clock:** a single `requestAnimationFrame` loop (or GSAP ticker if GSAP drives scroll); pause when off-screen (IntersectionObserver) or tab hidden.
- **Renderer settings:** `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` (1.5 on mobile), `antialias` only if needed, `powerPreference: "high-performance"` sparingly, dispose geometries/materials/textures on unmount, never create objects in the loop.
- **Assets:** glTF/GLB with Draco or Meshopt, KTX2/Basis textures, power-of-two sizes, baked lighting where static, ≤100k tris for hero, instancing for repeats, environment map ≤512px HDR/EXR→PMREM.
- **Framework:** React → React Three Fiber/drei if already present or if scene is stateful; otherwise vanilla three in a module. Do not add R3F to a non-React project.
- **Scroll-driven 3D:** map scroll progress to camera/object uniforms through one engine (GSAP ScrollTrigger scrub or Motion `scroll`), not both.
- **Shaders:** keep fragment cost low; test on integrated GPU; avoid full-screen post-processing on mobile.

## 3. Accessibility and UX

Content duplicated in DOM text (headings, descriptions); canvas has `role="img"` + `aria-label` (or `aria-hidden` if purely decorative); interactions have keyboard/touch equivalents; no scroll trapping; motion respects reduced-motion (static pose or very slow ambient); no flashing >3Hz; controls (orbit/zoom) have visible, labelled buttons for non-pointer users.

## 4. Version and API

Pin three (verified npm: 0.187.0 at research time; threejs-skills targets r186). Check the migration notes of the installed version through Context7 before using renderer/colour-management APIs (`renderer.outputColorSpace`, `ColorManagement`). Import via ESM (`import * as THREE from "three"`) or an import map with a pinned CDN version for no-build pages.

## 5. Mascots and illustration

`page-mascot` (React only, optional) allowed when `allowMascot` and the brief wants a character; it must be skippable, non-blocking, reduced-motion safe, and not obscure content or CTAs. Illustration/3D-icon sources: Open Peeps (CC0), 3dicons (CC0), unDraw (custom licence: check terms; free for commercial use without redistribution as a tool). Keep one style per page; never mix illustration families.

## 6. Spatial/immersive references

Spatial Sites, MotionSites, 60fps.design, Awwwards are inspiration only (paid/proprietary content is not copied). Extract principles: scale contrast, camera restraint, slow ease, one focal object, clear content layer.

## 7. Verification

`qa-render.mjs` at 375 and 1440 with WebGL on and reduced-motion on; measure CLS; confirm poster appears when WebGL disabled; check console for context-loss/shader errors; check memory by navigating away and back (no growth); record real fps if a browser MCP provides traces, otherwise say "fps not measured".

## 8. Lessons from the validation build (tests/implementations/7-portfolio-3d)

- **Make the object carry the craft.** A generic glossy knot was rejected by a fresh-context critic as "could belong to any designer". The replacement is an easing curve rendered solid (tube = the site's own cubic-bezier, octahedra = keyframes, lines = handles, sphere = playhead). Ask: what does this person/product actually make?
- **Label what it is** (a small caption) or most viewers read it as decoration.
- **Keep text and object in separate columns** on desktop; do not let large type cross bright specular areas (contrast). On mobile, stack the stage above the copy at about 32svh so both CTAs stay above the fold; thicken thin geometry on narrow stages.
- **Measure the canvas, not its wrapper**, when reserving a caption strip; derive camera distance from the aspect so the object always fits.
- **Poster = the designed resting pose**, rendered to a transparent PNG (`tests/make-poster.mjs`, ~40 KB). It serves as the LCP image, the no-WebGL and save-data fallback, and the context-loss fallback; reduced motion renders the same pose once.
- **Do not put a header background over the stage**; a flat band cut the first knot in half.
- **CSS specificity trap:** a stage caption `<p>` inside `.hero` inherited `.hero p` styles and the GSAP `.hero p` fade. Scope selectors.
- Three 0.187 ships unminified ES modules (`three.module.js` + `three.core.js`): use an import map and an HTTP server (not `file://`), and bundle/minify for production.
- Behavioural test: `tests/test-3d.mjs` (renders pixels, loop running, pauses off-screen, reduced motion, no-WebGL, save-data, context loss, mobile).
