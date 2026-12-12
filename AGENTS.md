# Agent instructions

This repository is the **Design Engineering OS** skill. If you are an AI agent asked to design, build, redesign, audit or polish a UI with this skill:

1. Read [`SKILL.md`](SKILL.md). It is the entry point and is short on purpose.
2. Run `node scripts/discover.mjs <project> --md`, then `node scripts/direction.mjs --text "<request>" --dir <project> --md`.
3. Load only the files in `references/` that the mode table in `SKILL.md` names.
4. Verify with `scripts/qa-static.mjs` and `scripts/qa-render.mjs`, and report only what you verified.

If you are changing this repository itself, run `node scripts/validate-skill.mjs` and `node tests/run-scenarios.mjs` before finishing. Both must pass.
