# Project discovery and brand intelligence (Phase 1)

**Activate:** first step of every mode. Goal: replace assumptions with evidence before any design decision.

## 1. What to establish

| Area | Evidence sources | Output |
|---|---|---|
| Purpose, category, business goal | README, package description, landing copy, PRODUCT.md, the user's words | one-sentence product statement + primary user action |
| Audience | copy tone, docs, analytics notes, roles in the data model | who, their context (device, expertise, stress, frequency of use) |
| Brand identity | DESIGN.md, brand/ folders, logos, favicon, token files, Figma exports, screenshots, existing CSS custom properties, fonts in use | locked brand facts vs open choices |
| Existing design system | `components.json` (shadcn), Storybook, token files, Tailwind theme, UI libraries | inventory and conformance gaps |
| Implementation | `discover.mjs` JSON | framework/version, styling, component architecture, animation libs, bundler, TS |
| Agent environment | `.claude/skills`, `.mcp.json`, CLAUDE.md/AGENTS.md, live tool list | what you may use; conventions you must follow |
| Quality baseline | reduced-motion/focus rules, a11y lint, tests, Lighthouse notes | existing standards to meet or exceed |
| Product workflows | routes, forms, data models, empty/error handling in code | the real tasks the UI exists to support |

Run `node scripts/discover.mjs <dir> --md` first, then read files it points to. Do not infer the brand from a stock template's defaults (default shadcn neutral, default Tailwind blue) as if it were a decision: note it as "unbranded default".

## 2. Brand fidelity rules

- If DESIGN.md/tokens/logos exist, they are the brand. Extend them; do not replace palette, typeface or logo treatment without the user's explicit request and a stated justification.
- Brand colours that fail contrast get a *companion* (darker text variant, outline version) rather than being silently changed: keep the brand colour for fills and non-text, derive an accessible text variant, and document both.
- Logos and marks are never redrawn or recoloured; use supplied files.
- Voice: sample real copy (buttons, errors, empty states) and write new copy in that voice.
- A third-party brand (a reference site) is never cloned. Study structure and craft, not identity.

## 3. Brand personality capture (when nothing exists)

Ask for or infer three adjectives and three "not"s (for example: *precise, calm, humane; not playful, not loud, not corporate-cold*). Convert each to design consequences (type, colour temperature, corner radius, motion character, photo style). Put this table in PRODUCT.md so later work is consistent.

## 4. Audit deliverables (before design work)

1. **Project analysis:** purpose, audience, goals, constraints.
2. **Brand analysis:** locked vs open; assets found; inconsistencies.
3. **Technical analysis:** stack, versions, styling, component architecture, animation/3D libs, performance and a11y baselines. Mark facts from files vs assumptions.
4. **UX assessment:** top user journeys walked in the running app or screenshots; friction, missing states, unclear hierarchy, inconsistency.
5. **Opportunities and risks:** ranked; risks include licence, dependency, performance, accessibility, brand-conflict.

Keep this to one page. If the repo is empty, state "greenfield" and write down the stack decisions you make and why.

## 5. PRODUCT.md template (also in `assets/PRODUCT.md`)

```
# Product
What it is / primary action:
Audience and context of use (device, expertise, frequency, stress):
Business goal and success signal:
Brand personality (3 adjectives, 3 "nots"):
Voice samples (real strings):
Constraints (accessibility target, performance, languages, regulatory, browsers):
Existing assets (logo, palette, type, system):
Out of scope:
```
## 6. When information is missing

Prefer evidence from the repo > the user's text > one focused question > a stated assumption. Never invent: customers, metrics, testimonials, certifications, clinical or financial claims, or "brand guidelines". If you assume, write "Assumption:" in the report so the user can correct it.
