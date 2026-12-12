# Contributing

Thanks for helping. The rules are short.

1. **Keep `SKILL.md` small.** Detail belongs in `references/`, loaded on demand.
2. **Data lives in `data/`.** Resources go in `data/resources.json`, archetypes in `data/archetypes.json`. Regenerate the matrix with `node scripts/build-matrix.mjs`.
3. **No dependencies in `scripts/`.** Node 18+ built-ins only. `qa-render.mjs` may use the optional `playwright-core` and `axe-core`.
4. **Claims need evidence.** If you add a rule or a template, add a scenario or a check that would fail without it. Do not write "perfect" or "fully validated" anywhere.
5. **Cross-platform.** Use `node:path`, never hard-coded `/` or `\`. CI runs Linux, macOS and Windows.

Before opening a pull request:

```bash
node scripts/validate-skill.mjs
node tests/run-scenarios.mjs
```

Both must pass. For template changes also run the interaction tests (see `tests/README.md`).

Template content must stay honest: no invented metrics, logos, testimonials or reviews, and placeholders must be labelled.
