# Performance (design-aware)

## 1. Targets (Core Web Vitals "good", 75th percentile)

LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1. Lab proxies in this skill: CLS measured in `qa-render.mjs`; LCP element identified; long tasks and console errors reported. Real LCP/INP need Lighthouse/field data: say "not measured" if you didn't.

**Budgets by archetype** (from `archetypes.json` `performance`): `strict` for apps/healthcare/simple (JS < 170KB gz first load, no render-blocking effects), `balanced` for landing, `budgeted` for cinematic/3D (lazy-loaded effects, poster fallback, mid-phone 60fps).

## 2. Rules that design decisions control

- **LCP:** the hero image/heading is the LCP element. Preload it, set `fetchpriority="high"`, size it, serve AVIF/WebP; no lazy-loading above the fold; no JS-gated hero (don't hide it until animation starts).
- **Fonts:** ≤2 families, ≤4 files, WOFF2, `font-display: swap` (or `optional` for non-critical), `<link rel="preload" as="font" crossorigin>` for the primary; subset to needed scripts; use `size-adjust`/fallback metric overrides to avoid CLS; variable fonts when ≥3 weights used.
- **CLS:** reserve space (width/height or `aspect-ratio`), skeletons match final layout, no injected banners above content, animate transform not layout, font fallbacks metric-matched.
- **INP:** keep handlers < 50ms; avoid layout thrash in scroll/resize; debounce; `content-visibility: auto` on long off-screen sections; virtualise long lists; avoid large synchronous React renders on input (transition APIs).
- **JS cost:** each animation/3D library is an explicit budget line (GSAP core ~30KB gz + ScrollTrigger ~15KB; Motion `animate` mini ~2KB / full React ~30KB+; Lenis ~4KB; three ~150KB+). Import only what you use, dynamic-import below-fold effects, no two engines.
- **CSS:** prefer native CSS effects over JS; avoid huge `filter: blur()` and `backdrop-filter` on large/animated areas (GPU cost); limit box-shadow layers; `will-change` only on elements animating now.
- **Images/video:** responsive sources, `loading="lazy"`, `decoding="async"`, compress video (H.264/AV1, <2MB hero loop, poster image), no autoplay on `saveData`/reduced-motion.
- **Third parties:** load after interaction/idle; self-host fonts; audit analytics, chat widgets.
- **Network:** preconnect only to critical origins; HTTP caching headers for static assets; avoid waterfalls (CSS @import).

## 3. Measuring

1. `qa-render.mjs --out qa-out`: CLS, console, failed requests, resource counts and sizes, long-task count when available.
2. If Lighthouse is available (`npx lighthouse` — ask first, it downloads), run mobile preset; otherwise report as not run.
3. Chrome DevTools/Playwright traces via MCP if connected.
4. Compare before/after for redesigns (Mode B/C): record baseline first.

## 4. Failure responses

If a visual idea breaks a budget: lower fidelity (poster instead of live 3D, CSS gradient instead of canvas), defer (idle load), or cut. Report the trade-off; do not silently ship a heavy page.
