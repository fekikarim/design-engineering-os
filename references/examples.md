# Example workflows

Each example shows the engine output (from `direction.mjs`) and the phases that follow. Real outputs from the six validation scenarios are in `tests/` and `QUALITY-REPORT.md`.

## 1. Premium enterprise SaaS (Mode A)
Brief: "Build a premium analytics dashboard for a B2B SaaS, React + Tailwind."
Engine: archetype `enterprise-saas`, tier `subtle`, engine CSS (+Motion only if layout/presence needed), no 3D/mascot, Lenis off, QA profile `app`.
Flow: discovery → DESIGN.md (tokens, density) → shell + table + KPI components (shadcn/21st structure, restyled) → states matrix → keyboard/command palette → `qa-static` + `qa-render` → critique.

## 2. Healthcare platform (Mode A)
Brief: "Patient portal for a clinic, must be trustworthy and accessible."
Engine: archetype `healthcare`, tier `subtle`, caps (experimental≤2, motion≤2), AAA-body contrast, no 3D/mascot, `mustHave` list (privacy, plain language, emergency path).
Flow: content/IA first → large-target forms with errors that keep data → AAA tokens → `qa-static --profile healthcare` → axe + manual checks; flag compliance as out of scope.

## 3. Creative portfolio (Mode A/G)
Brief: "Cinematic portfolio for a motion designer, scroll-driven, with a 3D moment."
Engine: archetype `creative-portfolio`, tier `cinematic`, GSAP for pin/scrub/split, Lenis allowed, 3D allowed (lazy, poster fallback), mascot optional.
Flow: argument + one idea → direction → build with GSAP `matchMedia` reduce path → mobile re-author → performance budget → render QA at 375/1440 with reduced-motion.

## 4. AI SaaS landing page (Mode G)
Brief: "Landing page for an AI meeting-notes product."
Engine: archetype `ai-saas-landing`, tier `moderate`, one engine (CSS or Motion), pattern policy forbids purple-gradient hero and fake logos.
Flow: claim/proof/action → product-led hero with real UI → sections varied → SEO metadata → genericness test → render QA.

## 5. Redesign preserving brand (Mode B)
Brief: "Redesign our settings area; keep our brand."
Engine: `preserveBrand: true`; brand tokens read from DESIGN.md/CSS variables; resources limited (Astryx blocked; effect kits blocked).
Flow: audit (screenshots + heuristics) → list what is locked → fix hierarchy/spacing/states using existing tokens → before/after QA → change log.

## 6. Deliberately simple landing page (Mode G)
Brief: "One calm page for a local bakery."
Engine: archetype `marketing-simple`, tier `subtle`, most effects forbidden, CSS only, no smooth scroll.
Flow: typography and spacing, one image, hours/location/CTA, metadata. The skill's job here is to *not* add things.

## 7. Audit only (Mode F)
Brief: "Audit https://staging.example.com for UI quality."
Flow: `qa-render` (if allowed to run against that URL) → rubric report with BLOCK/WARN/INFO → no code changes.

## 8. Motion add-on (Mode E)
Brief: "Make the pricing cards feel alive."
Flow: frequency/purpose check → CSS-only hover/enter with tokens → reduced-motion → verify no layout animation.

## 9. Design system extraction (Mode D)
Flow: `discover` → extract CSS variables/Tailwind theme → write tokens + DESIGN.md → state matrix gaps → document components.
