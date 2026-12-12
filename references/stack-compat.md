# Technology compatibility

Principle: **adapt to the stack in the repo.** `discover.mjs` reports it; don't migrate frameworks or styling systems unless asked.

## 1. Matrix

| Stack | Styling approach | Animation | Notes |
|---|---|---|---|
| React / Vite | Tailwind, CSS Modules, or existing | Motion (`motion/react`), GSAP via `useGSAP`/`gsap.context` | cleanup effects; avoid mixing engines |
| Next.js (App Router) | Tailwind/CSS Modules; Server Components by default | animation in `"use client"` leaf components; `next/font`, `next/image` | don't import GSAP/Motion in Server Components; dynamic-import 3D with `ssr:false` |
| Next.js (Pages) | same | same | `_app` for global CSS and fonts |
| Vue 3 / Nuxt | scoped CSS, Tailwind | Motion vanilla, GSAP in `onMounted`, `<Transition>`/`<TransitionGroup>` | kill triggers in `onBeforeUnmount`; Nuxt: client-only wrappers for effects |
| Svelte / SvelteKit | scoped CSS, Tailwind | Svelte transitions/`motion` stores for simple; Motion vanilla/GSAP for complex | `use:action` for lifecycle |
| Astro | scoped CSS, Tailwind | islands (`client:visible`) for animated components; View Transitions built in | ship zero JS by default; hydrate only what animates |
| Angular | component styles, Tailwind, Angular Material theme | Angular animations or GSAP in `ngAfterViewInit`, `NgZone.runOutsideAngular` | run RAF outside zone |
| Vanilla HTML/CSS/JS | CSS custom properties, `@layer` | CSS first; Motion vanilla or GSAP via pinned CDN/ESM import | no build step: pin versions and add `integrity` for CDN scripts when available |
| Tailwind v3/v4 | tokens in config/`@theme` | classes + CSS vars | don't build dynamic class names (`bg-${x}`); use mapped objects |
| CSS Modules / Sass | tokens as CSS vars | as above | Sass only compiles to CSS vars |
| Flutter | `ThemeData`, `ThemeExtension`, `Material 3` | implicit animations, `AnimatedBuilder`, `flutter_animate`; respect `MediaQuery.disableAnimations` | no web libs; semantics widgets for a11y |
| React Native / Expo | token module | Reanimated; `useReducedMotion` | `animate-expo` skill if present |
| Native iOS/Android | platform design systems | platform motion APIs | out of scope for web scripts; use platform skills |
| WordPress/CMS themes | theme.json, CSS vars | enqueue pinned scripts, no bundler assumptions | keep editor compatibility |

## 2. Dependency-evaluation checklist (before adding anything)

1. Is it needed? Could CSS, an existing library or a native API do it?
2. Licence compatible with the project (MIT/Apache/CC0 fine; custom/Commons-Clause/paid → check; GSAP is free but under its own licence).
3. Size and cost (bundlephobia-like budget); tree-shakeable?
4. Maintenance: last release/push, open issues, TypeScript types, framework support (React 19, SSR).
5. Accessibility and reduced-motion support.
6. Overlap with an installed library (one engine per surface).
7. Security: no install scripts you haven't read; pin versions; prefer `npm view` to confirm the real package name/version first.
8. Reversibility: easy to remove.
Record the decision in `design-log.md`.

## 3. Component libraries and copy-paste kits

shadcn/21st.dev/Magic UI/Aceternity/React Bits are *copy-in* code: you own it after copying. Check each component's licence (React Bits: MIT + Commons Clause; Aceternity free tier vs paid), restyle with project tokens, strip unused animation deps, add reduced-motion and focus states, and credit if required. Never paste a paid component.

## 4. Versions to verify at use time

Pinned at research time (re-check with `npm view <pkg> version`): gsap 3.15.1, motion 15.0.2, animejs 5.0.1, three 0.187.0, lenis 1.3.30. For any API question, use Context7 for the project's installed version rather than memory.

## 5. SSR/hydration cautions

No `window`/`document` access at module scope; register GSAP plugins in client code; avoid layout differences between server and client (don't read viewport in render); use `useLayoutEffect` guards or `useGSAP`; reduced-motion checks run on the client and default to the safe (no motion) state before hydration.
