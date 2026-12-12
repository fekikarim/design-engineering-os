<div align="center">

<img src="docs/banner.svg" alt="Design Engineering OS" width="100%">

<br>

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-3c873a?style=flat-square&logo=node.js&logoColor=white)](#requirements)
[![Dependencies](https://img.shields.io/badge/dependencies-0-7c9cff?style=flat-square)](#requirements)
[![Platforms](https://img.shields.io/badge/macOS%20%C2%B7%20Linux%20%C2%B7%20Windows-supported-555?style=flat-square)](#install)
[![Agent Skills](https://img.shields.io/badge/format-SKILL.md-ff7a59?style=flat-square)](SKILL.md)
[![Validate](https://img.shields.io/github/actions/workflow/status/fekikarim/design-engineering-os/validate.yml?branch=main&style=flat-square&label=validate)](https://github.com/fekikarim/design-engineering-os/actions)

**A design engineer for your AI agent.**<br>
It reads your project, picks a design direction that fits it, builds the interface, and proves the result in a real browser.

[Install](#install) · [How it works](#how-it-works) · [Gallery](#gallery) · [Compatibility](#works-with) · [Evidence](#evidence-and-honest-limits) · [Contributing](CONTRIBUTING.md)

</div>

---

## Why this exists

Most AI-generated interfaces look alike: the same gradients, the same hero, the same card grid. They also skip the unglamorous parts: keyboard access, reduced motion, empty states, real-browser checks.

Design Engineering OS gives an agent a method instead of a style:

- **Every project gets its own identity.** A clinical portal, a trading dashboard and a motion portfolio should not share a look. Direction is derived from the brief, the audience and the existing brand.
- **Motion is earned.** Animation, scroll storytelling and 3D are used only when the project justifies them, with one animation engine per surface and a reduced-motion equivalent for every effect.
- **Claims are verified.** The agent renders the result in Chrome, runs axe, checks overflow, focus order and contrast, and reports only what it measured.

## What you get

| | |
|---|---|
| **7 modes** | Create, Redesign, Enhance, Design system, Motion, Audit, Landing page. Picked automatically from the request. |
| **9-phase lifecycle** | Discovery, strategy, design system, UX architecture, implementation, motion, creative/3D, responsive and accessible, test and refine. |
| **12 archetypes** | Enterprise SaaS, healthcare, fintech dashboard, creative portfolio, AI SaaS landing, simple marketing, e-commerce, developer tool, editorial, immersive 3D, consumer playful, internal admin. Each has dials, hard caps and a pattern policy. |
| **Direction engine** | `scripts/direction.mjs` proposes mode, archetype, motion tier and tools, with a reason for each. It is a proposal the agent can override with evidence. |
| **40 researched resources** | Skills, libraries, component kits and MCP servers, each with a verdict, limits and licence notes in [`data/resources.json`](data/resources.json). |
| **Verification scripts** | Static checks and a real-Chrome render check (axe, overflow, CLS, focus walk, reduced motion). |
| **10 worked examples** | Built with the skill and tested. See the [gallery](#gallery). |
| **Zero dependencies** | Pure Node 18+. The render check optionally uses `playwright-core` and `axe-core`. |

## Install

Requires [Node.js 18+](https://nodejs.org). Works on macOS, Linux and Windows.

```bash
git clone https://github.com/fekikarim/design-engineering-os.git
cd design-engineering-os
node install.mjs --agent claude
```

That links the skill into `~/.claude/skills/`. Other targets:

```bash
node install.mjs --agent claude --project   # this project only (./.claude/skills)
node install.mjs --agent codex              # ~/.codex/skills
node install.mjs --dir /path/to/skills      # any agent that reads SKILL.md folders
node install.mjs --agent generic            # any agent: appends a pointer to ./AGENTS.md
node install.mjs --agent claude --copy      # copy instead of symlink (also if symlinks are blocked)
```

Check it:

```bash
node scripts/validate-skill.mjs
```

Then ask your agent for UI work in plain language. For example: *"Redesign the dashboard in this repo"* or *"Build a landing page for a meeting-notes app with a pricing toggle."* The skill is described to trigger on create, redesign, enhance, audit or polish requests for any interface.

### Optional: render checks

The render check needs a Chrome, Chromium or Edge on the machine and two packages in a scratch folder (not in your project):

```bash
mkdir ~/.cache/deos-qa && cd ~/.cache/deos-qa && npm init -y && npm i playwright-core axe-core
export DEOS_QA_MODULES=~/.cache/deos-qa/node_modules      # Windows PowerShell: $env:DEOS_QA_MODULES="$HOME\.cache\deos-qa\node_modules"
node scripts/qa-render.mjs http://localhost:3000 --out qa-out --profile marketing
```

Profiles: `app`, `marketing`, `healthcare`. Set `CHROME_PATH` if the browser is not auto-detected. Without these packages the agent falls back to `qa-static.mjs` and says which checks it skipped.

## Works with

The skill is a plain folder: a `SKILL.md` entry point, Markdown references, JSON data and Node scripts. Nothing in it is tied to one vendor.

| Agent | How it loads the skill | Status |
|---|---|---|
| **Claude Code** | Native `SKILL.md` skill (`node install.mjs --agent claude`) | Developed and tested here |
| **Agents that read `SKILL.md` folders** (Codex CLI and others) | `--agent codex` or `--dir <their skills folder>` | Same format; folder locations vary by version, so confirm yours |
| **Cursor, GitHub Copilot, Gemini CLI, Windsurf, Aider, Zed, and any agent that reads `AGENTS.md`** | `node install.mjs --agent generic` adds a pointer; the agent then reads `SKILL.md` and runs the scripts through its shell | Instruction-level support; not tested in each product |
| **Claude, ChatGPT or any chat without a shell** | Paste `SKILL.md` and the reference the mode names; run scripts by hand | Works for guidance; no automated checks |

The scripts only need Node, so they behave the same on every OS. The skill is also stack-neutral: it reads `package.json`, config and styles to adapt to React, Next.js, Vue, Nuxt, Svelte, Astro, Angular, Solid, plain HTML/CSS, Tailwind, CSS Modules, styled-components and similar. Guidance for choosing and mixing libraries is in [`references/stack-compat.md`](references/stack-compat.md).

## How it works

```mermaid
flowchart LR
  A[Request] --> B[discover.mjs<br/>stack, brand, tools]
  B --> C[direction.mjs<br/>mode, archetype, dials,<br/>motion tier, engines]
  C --> D[Design system<br/>tokens and states]
  D --> E[Build<br/>in your stack]
  E --> F[Motion, scroll, 3D<br/>only if justified]
  F --> G[qa-static + qa-render<br/>axe, overflow, focus, contrast]
  G -->|findings| E
  G --> H[Honest report]
```

**Rule precedence** when sources disagree:

1. The Floor: accessibility, truthfulness, user safety, data privacy. Never waived.
2. The user's explicit, informed decision.
3. The existing brand and design system.
4. The archetype's pattern policy.
5. External skill defaults.
6. Trends. Last.

**The Floor** includes: AA contrast, keyboard access, a reduced-motion equivalent for every animation, content visible without JavaScript, no invented metrics, testimonials or logos, no sensitive data in URLs or logs, and no horizontal overflow from 320 to 1920 px.

## Gallery

Ten pages built and tested with the skill. All content is placeholder and labelled as such. Sources live in [`tests/implementations`](tests/implementations).

| | | |
|:--:|:--:|:--:|
| <img src="docs/screens/1-enterprise-saas.jpg" alt="Enterprise dashboard"><br>**Enterprise dashboard**<br><sub>chart, table, palette, drawer</sub> | <img src="docs/screens/2-healthcare.jpg" alt="Healthcare booking"><br>**Healthcare booking**<br><sub>accessible wizard</sub> | <img src="docs/screens/3-portfolio.jpg" alt="Motion portfolio"><br>**Motion portfolio**<br><sub>Lenis, GSAP, sticky reel</sub> |
| <img src="docs/screens/4-ai-landing.jpg" alt="AI landing page"><br>**AI landing page**<br><sub>live demo, pricing switch</sub> | <img src="docs/screens/5-brand-redesign.jpg" alt="Brand-preserving redesign"><br>**Brand-preserving redesign**<br><sub>tokens kept, live preview</sub> | <img src="docs/screens/6-simple-landing.jpg" alt="Bakery landing page"><br>**Simple landing**<br><sub>CSS scroll timeline, no JS needed</sub> |
| <img src="docs/screens/7-portfolio-3d.jpg" alt="3D portfolio"><br>**3D hero**<br><sub>Three.js with poster fallback</sub> | <img src="docs/screens/8-lumen-story.jpg" alt="Scroll story"><br>**Scroll story**<br><sub>Lenis + ScrollTrigger</sub> | <img src="docs/screens/9-studio-editorial.jpg" alt="Editorial studio"><br>**Editorial studio**<br><sub>cursor, view transitions</sub> |
| <img src="docs/screens/10-saas-interactive.jpg" alt="Interactive SaaS"><br>**Interactive SaaS**<br><sub>native scroll-driven CSS</sub> | | |

Template 5 deliberately keeps the existing brand tokens (colour, radius, font) from its fixture project, as the Redesign mode requires.

## Repository layout

```text
SKILL.md                 entry point and orchestration protocol (kept short on purpose)
install.mjs              cross-platform installer
AGENTS.md                instructions for any agent working with this repo
references/              17 on-demand modules (modes, direction, design system, UX, motion, 3D, a11y, QA, ...)
data/                    resources.json (40) and archetypes.json (12)
scripts/                 discover, direction, qa-static, qa-render, validate-skill, build-matrix
assets/                  tokens.css, motion.css, PRODUCT/DESIGN/report templates
tests/                   fixture projects, scenario runner, interaction tests, 10 example pages
QUALITY-REPORT.md        what was tested, what was fixed, what is not verified
```

## Evidence and honest limits

What has been run, in headless Chrome with software rendering:

- `validate-skill.mjs`: 24 structural checks. `run-scenarios.mjs`: 63 decision tests across six fundamentally different fixture projects.
- Interaction tests: 46 (templates 8 to 10), 58 (templates 1 to 6) and 17 for the 3D page.
- `qa-render` at 375, 768, 1280 and 1920 px on the example pages, with defects found and fixed along the way. [`QUALITY-REPORT.md`](QUALITY-REPORT.md) lists them, plus the findings that are still open.

What has **not** been verified: real screen readers, physical devices, GPU frame rates, Safari and Firefox behaviour, field performance data, and each non-Claude agent product. The report template makes the agent state these gaps instead of hiding them.

## Requirements

- Node.js 18 or newer. No `npm install` is needed for the skill.
- Optional: Chrome, Chromium or Edge plus `playwright-core` and `axe-core` for render checks.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). CI runs the validation and scenario tests on Linux, macOS and Windows.

## Author

Created by **[fekikarim](https://github.com/fekikarim)**.

If this saves you time, a star on the repository helps others find it.

## License

[MIT](LICENSE) © 2026 [fekikarim](https://github.com/fekikarim). Third-party libraries and resources referenced in `data/resources.json` keep their own licences.
