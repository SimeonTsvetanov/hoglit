# STATUS — Hoglit

**Updated:** 2026-12-23 · **Stage:** 0, the skeleton · **Task:** T-04, T-06 done · T-07, T-08, T-10, T-21 being built

## Done
- T-06 · the contracts: `defineModule`, the thirteen events, module ids per layer, behind the door
  `@app/core/contracts` (its README is the first module card).
- T-04 · the six layers are declared in `structure.config.json` and held by `pnpm structure`, a step of `verify`; one
  broken file per layer proves it (`docs/STACK.md`, "The structure check").
- T-03 · CI on every push: `verify`, and `dependencies` (licences, audit). Green on GitHub since 2026-12-22. The rule
  on `main` that makes a red check block merging is not set yet (`docs/STACK.md`, "CI").
- T-02 · workspace and tools: pnpm with the supply-chain rules, one strict TypeScript project per layer, lint, format,
  unit tests; `pnpm verify` runs every check (`docs/STACK.md`). The layers hold placeholders.
- T-01 · the first documents: `AGENTS.md`, this file, `docs/` (decisions, SPEC, plan, architecture, glossary, ADR).
- SPEC and the plan for the code approved by Moni on 2026-12-22 (`docs/SPEC.md`, `docs/PLAN.md`).
- Name chosen (Hoglit) and `hoglit.com` registered until 2029-12-22 (`docs/DECISIONS.md`).

## Next
1. T-05 · `module-check`: the rules between modules that the structure check does not cover; warnings that fail.
2. T-07, T-08, T-10, T-21 side by side; their borders are already in the code as declarations.

## Open for Moni
- The permanent internal id: `pagenest` is proposed; it can change until the first public build.
- Training bots of AI companies: allow or refuse.

## Blockers
- T-22 waits for the Android shell prototype.
