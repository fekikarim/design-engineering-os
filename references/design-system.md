# Design system and tokens (Phase 3)

**Activate:** Mode D, and the foundation step of Modes A/B/G. If a system exists (tokens, shadcn `components.json`, Storybook, Astryx, MUI theme), **extend it**; never create a parallel one.

## 1. Token tiers

1. **Primitive** (raw values): `--gray-0…950`, `--brand-50…900`, `--space-1…`, `--radius-…`. Named by scale, not by use.
2. **Semantic** (roles): `--bg`, `--bg-subtle`, `--surface`, `--border`, `--text`, `--text-muted`, `--accent`, `--accent-text`, `--danger`, `--success`, `--focus-ring`. Components only reference these.
3. **Component** (optional, only when a component needs its own override): `--button-radius`.

Themes (light/dark/high-contrast/brand) swap semantic tokens only. Dark mode is designed, not inverted: lower elevation contrast, desaturate accents, re-check contrast.

## 2. Scales (defaults; replace per direction)

- **Space:** 4px base: 0, 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- **Type:** modular ratio 1.2 (app) or 1.25-1.333 (marketing). Fluid headings with `clamp()`. Body 16px (app dense: 14px). Line-height: body 1.5, headings 1.1-1.25. Numerals: `font-variant-numeric: tabular-nums` in tables and metrics.
- **Radius:** pick one family: 0 / 2-4 / 8 / 12-16 / pill. Nested radius = outer − padding.
- **Elevation:** 0-4 levels; in dark UI prefer border + surface lightness over shadow.
- **Breakpoints:** 480, 768, 1024, 1280, 1536 (container queries preferred for components).
- **Z-index:** named layers (base, sticky, dropdown, overlay, modal, toast), no arbitrary numbers.
- **Motion:** see `motion-scroll.md` §2.

## 3. Colour construction

- Build ramps in OKLCH for even perceived steps; ship hex/rgb fallbacks if the stack needs them.
- Roles needed: brand, neutral, success, warning, danger, info, data (categorical ≤8 hues, colour-blind-safe), focus.
- Verify every text/background pair; record the ratio in DESIGN.md. Text on brand fills uses a computed on-colour. Do not rely on colour alone (add icon/label).
- Never ship a brand colour that fails contrast as text; derive a text variant.

## 4. Component state matrix (every interactive component)

default · hover · focus-visible · active/pressed · disabled · loading · selected/current · error · success · empty (for data components). Sizes (sm/md/lg), density modes, and RTL if the product is localised. Document each as props, not one-offs.

## 5. Accessibility tokens

Focus ring token (≥3:1, 2px+ offset, never `outline:none` without replacement), min target size token (24px AA, 44px preferred on touch), reduced-motion token set, forced-colors support (`@media (forced-colors: active)`), minimum text size.

## 6. Stack mapping

| Stack | Where tokens live |
|---|---|
| Tailwind v4 | `@theme { --color-brand-500: …; --spacing: 4px }` in CSS; semantic tokens as CSS vars referenced by utilities |
| Tailwind v3 | `theme.extend` in `tailwind.config`, reading CSS vars for runtime theming |
| shadcn/ui | `:root`/`.dark` CSS variables in globals; components are copied code, edit freely |
| CSS Modules / vanilla | `:root` custom properties in `tokens.css`; `@layer reset, tokens, base, components, utilities` |
| Sass | maps → emitted CSS custom properties (do not use Sass variables as the runtime theme) |
| CSS-in-JS / StyleX / Astryx | token objects (`defineVars`), same semantic names |
| Vue/Nuxt, Svelte, Angular | CSS variables + component-scoped styles; provide theme via root class/attribute |
| Flutter | `ThemeData` + `ThemeExtension` for custom tokens; `ColorScheme.fromSeed` only as a start, then verify contrast |
| React Native | token module + `useColorScheme` |

Use `assets/tokens.css` as the starting file for web.

## 7. Governance

One source of truth, versioned. A new component requires: use case ≥2 places, states matrix, accessibility notes, tokens-only styling. Document in DESIGN.md (tokens, components, do/don't). Record deviations with a reason.

## 8. Tooling

- **Impeccable** `document`/`extract` mode to write DESIGN.md from shipped code.
- **ui-ux-pro-max** `--design-system` for palette/type/style candidates (treat as candidates, verify).
- **21st.dev / Magic UI / shadcn** for component structure: take behaviour and markup, restyle with tokens.
- **Figma MCP** when the source of truth is Figma: `get_variable_defs`, `get_design_context`.
