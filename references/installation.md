# Installation and optional integrations

The skill works standalone: Node ≥18 is the only requirement for its scripts (no npm dependencies). Everything below is optional and improves specific phases. Review each command before running it.

## 1. Install this skill

```bash
# project-local (recommended)
mkdir -p .claude/skills && ln -s /path/to/design-engineering-os .claude/skills/design-engineering-os
# or user-level
ln -s /path/to/design-engineering-os ~/.claude/skills/design-engineering-os
```
Other agents that read `SKILL.md` folders: copy or symlink the folder into their skills directory.

Verify:
```bash
node scripts/validate-skill.mjs
node scripts/discover.mjs . --md
node scripts/direction.mjs --text "Premium dashboard for a B2B analytics SaaS" --md
```

## 2. Optional QA runtime (for `qa-render.mjs`)

Needs a Chrome/Chromium on the machine plus two npm packages in a scratch folder (not in the project):
```bash
mkdir -p ~/.cache/deos-qa && cd ~/.cache/deos-qa && npm init -y && npm i playwright-core axe-core
export DEOS_QA_MODULES=~/.cache/deos-qa/node_modules
```
`qa-render.mjs` looks for modules in `DEOS_QA_MODULES`, then the project, then global. Set `CHROME_PATH` if Chrome is not auto-detected. Without these, run `qa-static.mjs` and a browser MCP instead; the report must say which checks were skipped.

## 3. Companion skills (verified commands, May 2026 research)

| Resource | Role | Install |
|---|---|---|
| Emil Kowalski skills | interaction polish | `npx skills@latest add emilkowalski/skills` |
| Impeccable | critique/polish/DESIGN.md | `npx impeccable install` |
| taste-skill | marketing art direction | `npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"` |
| Hallmark | gate tiers, anti-slop | `npx skills add nutlope/hallmark -g` |
| UI UX Pro Max | styles/palettes/fonts/charts DB | `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` then `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill` |
| gsap-skills | official GSAP guidance | `npx skills add https://github.com/greensock/gsap-skills` |
| threejs-skills | Three.js guidance | `npx skills add cloudai-x/threejs-skills` |
| marketingskills | CRO/copy | `npx skills add coreyhaines31/marketingskills` |
| claude-seo | SEO audits | `/plugin marketplace add AgriciDaniel/claude-seo` then `/plugin install claude-seo@agricidaniel-claude-seo` |
| superpowers | planning/verification discipline | `/plugin install superpowers@claude-plugins-official` |
| page-mascot | optional mascot (React) | `npx skills add nilbuild/page-mascot --skill page-mascot --global --yes` |
| wshobson/agents | optional agent library | `/plugin marketplace add wshobson/agents` |
| claude-code-templates | optional templates | `npx claude-code-templates@latest` |
| claude-mem | optional memory (telemetry on by default) | `npx claude-mem install`, then `npx claude-mem telemetry disable` |

## 4. MCP servers

| MCP | Role | Setup |
|---|---|---|
| Context7 | current library docs | `npx ctx7 setup` |
| 21st.dev Magic | component search/generation | follow 21st.dev's MCP setup (account required) |
| Awwwards | reference audit (personal/non-commercial use) | `claude mcp add awwwards -- npx -y awwwards-mcp` |
| Playwright / Chrome | live interaction and screenshots | per client docs |
| Figma | design-to-code and code-to-design | per Figma MCP docs (OAuth) |

If an MCP is missing, the fallbacks in `orchestration.md` §6 apply.

## 5. Project files the skill creates

`PRODUCT.md`, `DESIGN.md`, `design-log.md`, and QA output folders (`qa-out/`). Add `qa-out/` to `.gitignore`.

## 6. Updating

Re-run research for resources whose `lastPush`/version in `data/resources.json` is old; edit JSON, then `node scripts/build-matrix.mjs` and `node scripts/validate-skill.mjs`.

## 7. Uninstall

Remove the symlink/folder. The skill makes no global changes.
