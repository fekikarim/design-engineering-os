# Visual QA, test and refine (Phase 9)

**Activate:** after any implementation, and as the whole of Mode F (Audit). Nothing is "done" until the evidence below exists.

## 1. Severity model

| Level | Meaning | Gate |
|---|---|---|
| BLOCK (P0/P1) | Violates the Floor or breaks a core task | Must fix before reporting done |
| WARN (P2) | Quality defect a reviewer would flag | Fix, or list with a reason |
| INFO (P3) | Polish or opportunity | Report; fix if cheap |

Maps to Hallmark's Floor/Reflex/Finish and Impeccable's P0-P3.

## 2. Rubric (12 categories, measurable where possible)

| # | Category | Measurable check | BLOCK if |
|---|---|---|---|
| 1 | Visual hierarchy | one clear primary per view; size/weight contrast steps ≥1.25 | no discernible primary action |
| 2 | Layout & spacing | all spacing from the scale; no horizontal scroll at 320px | overflow-x at 320/375px |
| 3 | Typography | body 16px+ (14px dense UI), measure 45-80ch, line-height 1.4-1.7, ≤2 families | body <12px or unreadable |
| 4 | Colour & contrast | text 4.5:1, large 3:1, UI 3:1 (AAA-body for healthcare) | any text/UI below threshold |
| 5 | Components & states | default/hover/focus/active/disabled/loading/error/empty present | missing focus or error state |
| 6 | Responsive | 375, 768, 1280, 1920 without breakage; tap targets ≥24px (44px preferred) | broken layout at any width |
| 7 | Accessibility | axe 0 serious/critical; keyboard path; reduced-motion; labels | axe serious+, keyboard trap, no alt/labels |
| 8 | Motion | durations per tokens; transform/opacity only; reduced-motion honoured | missing reduced-motion, layout animation |
| 9 | Performance | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (lab proxies: CLS measured, console clean) | CLS >0.25, blocking errors |
| 10 | Brand fidelity | tokens used; no off-palette literals; voice matches | brand assets altered without decision |
| 11 | Content integrity | no lorem, no fake logos/metrics/testimonials/certifications | fabricated claims presented as real |
| 12 | Originality (marketing) | genericness test passes (design-direction.md §5) | WARN only |

## 3. Evidence ladder (use the highest available)

1. `node scripts/qa-static.mjs <src> --profile <app|marketing|healthcare>` — deterministic source checks.
2. `node scripts/qa-render.mjs <url|file> --out qa-out` — real Chrome via playwright-core: screenshots at 375/768/1280/1920, horizontal overflow, console errors, failed requests, axe scan, tap-target sizes, reduced-motion pass, CLS, keyboard focus walk. JSON + PNGs.
3. Playwright MCP or Chrome MCP if connected (interactive checks, hover/focus states, flows).
4. Manual reading of screenshots by you. Say honestly what you could not check (for example "no real device", "no screen reader run", "Lighthouse not run").

Never write "tested" for something you did not run. Write "not verified: ...".

## 4. Fresh-context critique ("goldfish") protocol

Self-review is biased. For Modes A/B/G and any milestone, run a critique with a clean context:

1. Prepare a bundle: screenshots (4 widths), the DESIGN.md/PRODUCT.md, the rubric, the brief. Exclude your reasoning and your intent.
2. Spawn a fresh subagent only if the user allows subagents (otherwise do it yourself after re-reading the screenshots as if new, listing what a stranger would see in 5 seconds).
3. Ask it: "What is this? Who is it for? What is the primary action? Where does your eye go first? List defects by rubric category with severity. Do not praise."
4. Compare its answers to the intended direction. Disagreement on the first three is a hierarchy bug, not a taste difference.
5. Fix BLOCK and WARN, rebuild, re-run steps 1-2. Cap at 3 loops; report remaining items.

If `elephant-goldfish` (egm) is installed it implements this; use it. Otherwise the protocol above is the fallback.

## 5. Per-surface add-ons

- **Dashboards/data viz:** every chart has title, units, legend or direct labels, accessible table fallback; colour-blind-safe palette; no truncated axes without a note; empty/loading/error states.
- **Forms:** labels, inline errors tied with `aria-describedby`, error summary, preserved input on error, autocomplete tokens, no placeholder-as-label.
- **Healthcare:** AAA-body contrast, plain language reading level, no dark patterns, consent and privacy visible, no unsupported clinical claims, error recovery that never loses entered data.
- **3D/immersive:** poster fallback, reduced-motion path, DPR cap, GPU-failure path, interactivity not required for content.
- **Landing pages:** one primary CTA, proof is real or absent, LCP element identified, metadata/OG present.

## 6. Report

Use `assets/report-template.md`: scope, what was run, results table by category, BLOCK/WARN/INFO lists with file:line or screenshot references, what was fixed, what remains, what was not verified. No "perfect" or "fully validated".

## 7. Refinement loop

Fix by category order: BLOCK first, then hierarchy and spacing (they cascade), then typography and colour, then states, then motion, then polish. After each batch re-run the cheapest check that covers it. Stop when no BLOCK remains and WARN items are fixed or consciously accepted.

## Full-page screenshots misrepresent scroll-driven sections

A full-page capture shows sticky/pinned/scrubbed sections unscrolled: a tall wrapper looks like a huge empty void. Before acting on a "dead space" finding from a screenshot-only critic, capture the section in a real scrolled viewport (scroll to its start, middle and end). Treat the critic's finding as a hypothesis, then check it. In the validation build the "void" was a capture artifact, but checking it exposed a real reduced-motion defect (the same wrapper left an empty scroll for users with motion reduced).

## Regressions come from fixes

In the validation build, three of the defects found after round 1 were introduced by a previous fix (caption collision, selector leak, a start-opacity tween that failed axe contrast) and one was an earlier fix's side effect (removing the header background exposed header text over a light section). After every fix batch re-run the automated checks AND re-capture the affected viewports; do not trust a passing test alone, and do not trust a screenshot-only critic's capture without checking the capture itself.
