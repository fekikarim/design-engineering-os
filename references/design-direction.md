# Design direction and creative strategy (Phase 2)

**Activate:** Modes A, B, G (and D when tokens are being defined). Goal: a defensible visual and interaction direction where every decision has a reason tied to the product, audience and brand.

## 1. The nine dials

Score each 0-10 from evidence, then justify outliers. `data/archetypes.json` holds defaults and hard caps per archetype; `direction.mjs` applies them.

| Dial | 0 | 10 |
|---|---|---|
| expressive | professional | expressive |
| richness | minimal | visually rich |
| playfulness | formal | playful |
| editorial | corporate | editorial |
| immersion | functional | immersive |
| futurism | traditional | futuristic |
| experimental | conservative | experimental |
| density | spacious | information-dense |
| motion | static | motion-driven |

**Caps protect people.** Healthcare caps experimentation at 2 and motion at 2; internal admin tools cap motion at 3. A user request can exceed a default but not a cap without an explicit, recorded, informed decision.

## 2. Archetypes (starting hypotheses)

| Archetype | Feels like | Motion ceiling | 3D | Typical risks |
|---|---|---|---|---|
| enterprise-saas | calm, dense, fast, keyboard-first | subtle | no | decorative chrome, low density, unfinished states |
| healthcare | trustworthy, legible, quiet | subtle | no | low contrast, jargon, tracking sensitive data |
| fintech-dashboard | precise, restrained, numerate | subtle | no | colour-only gain/loss, ambiguous money states |
| creative-portfolio | opinionated, cinematic, editorial | cinematic | yes | unusable on mobile, motion over content |
| ai-saas-landing | clear, modern, product-led | moderate | no | purple gradient clichés, abstract hero, fake proof |
| marketing-simple | typographic, calm, fast | subtle | no | adding effects to feel "premium" |
| ecommerce | image-led, frictionless | moderate | no | scroll hijack, layout shift, hidden costs |
| developer-tool | exact, themeable, fast | moderate | no | fake terminals, unreadable code |
| editorial-storytelling | readable, paced | cinematic | yes | motion during reading |
| immersive-3d | spatial, cinematic | cinematic | yes | no fallback, GPU-hostile |
| consumer-playful | warm, springy, rewarding | moderate | no | inconsistent illustration, noise |
| internal-admin | invisible, dense | subtle | no | prettifying instead of speeding up |

An archetype is chosen from evidence and can be blended (a fintech marketing page is `ai-saas-landing`-like in structure with `fintech-dashboard` trust constraints). When ambiguous, state the assumption.

## 3. Producing the direction (every field gets a reason)

1. **Design philosophy:** one sentence the whole team could quote ("Quiet tools for people who work all day").
2. **Visual references:** 2-3 references studied for *principles* (what makes them work), not copied. Sources: Awwwards MCP (if connected), Refero Styles DESIGN.md files, Supahero, 21st.dev sections, 60fps.design for motion, real products in the category.
3. **Colour strategy:** role-based (brand, neutral ramp, semantic, data). Specify contrast pairs. Decide dark/light/both and why.
4. **Typography system:** families (max 2, often 1), scale, line-height, measure, numerals, fallback stack, loading strategy. Candidates from UI UX Pro Max pairings, verified for licence, language coverage and performance.
5. **Spacing and layout:** base unit, scale, container widths, grid, density modes, rhythm. 
6. **Shape and geometry:** radius scale, borders vs elevation, icon geometry. One idea, applied everywhere.
7. **Iconography:** one set, one weight, sized to the type scale.
8. **Imagery and illustration:** what is shown and in what style; source and licence (CC0 libraries, commissioned, product UI).
9. **Interaction philosophy:** speed, forgiveness, feedback, keyboard, touch.
10. **Motion language:** purpose, character (mechanical / fluid / cinematic), easing family, duration scale, what never moves.
11. **Component styling:** the 8-12 components that define the look (button, input, table/card, nav, dialog...).
12. **Responsive behaviour:** what reflows, what is re-authored.

Write the result into DESIGN.md ("Direction" section) and the log.

## 4. Marketing art-direction loop (when no taste-skill/Hallmark is installed)

1. **Argument:** the one claim the page makes and the one proof that carries it.
2. **One idea:** a single visual or structural concept that only this product could have (a real object, a real data fragment, a real place, a real interface moment). If you can swap the product name and the page still works, the idea is too generic.
3. **Composition:** vary section layouts, scale and pace; one deliberate empty space; equal outer margins; one primary action.
4. **Words:** real copy from the product's facts; headline in two lines at all widths.
5. **Build, then look** at screenshots and fix, twice.

## 5. The genericness test

Fail the direction if three or more are true: could be any product with the logo swapped; uses a default component-kit look unchanged; relies on a violet-blue gradient, glass panels and glow; every section is a centred heading above a row of three icon cards; hero is abstract shapes instead of the product or subject; copy contains no specific noun from the business; motion is identical on every element. Fix by returning to the argument and the one idea.

## 6. Using inspiration responsibly

Study structure, hierarchy, pacing, motion timing. Do not reproduce another site's layout, copy, assets or brand. Paid template/prompt marketplaces (MotionSites, Spatial Sites) and paid component tiers are references unless the user holds a licence. When a reference is analysed with the Awwwards MCP, analyse only URLs you are allowed to inspect.

## 7. Handling requests that clash with the archetype

State the conflict and the cost in one or two sentences, propose the nearest good alternative (for example a restrained micro-animation instead of a 3D hero on a clinic site), and follow the user's informed choice if they confirm. Record it in `design-log.md` with the reason.
