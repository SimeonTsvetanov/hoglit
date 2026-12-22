# STATUS — Hoglit

**Updated:** 2026-12-22 · **Stage:** 0, the skeleton · **Task:** T-03 done · next T-04

## Done
- T-03 · CI on every push and pull request: `verify`, and `dependencies` (licences, audit). Not run on GitHub yet; the
  rule on `main` that makes a red check block merging is not set yet (`docs/STACK.md`, "CI").
- T-02 · workspace and tools: pnpm with the supply-chain rules, one strict TypeScript project per layer, lint, format,
  unit tests; `pnpm verify` runs lint, typecheck, test and build (`docs/STACK.md`). The layers hold placeholders.
- T-01 · the first documents: `AGENTS.md`, this file, `docs/` (decisions, SPEC, plan, architecture, glossary, ADR).
- SPEC and the plan for the code approved by Moni on 2026-12-22 (`docs/SPEC.md`, `docs/PLAN.md`).
- Name chosen (Hoglit) and `hoglit.com` registered until 2029-12-22 (`docs/DECISIONS.md`).

## Next
1. T-04 · layers: the structure check, one failing example per forbidden import.
2. T-05 · `module-check`: the rules between modules that the structure check does not cover.

## Open for Moni
- The permanent internal id: not chosen yet, needed before T-10.
- Training bots of AI companies: allow or refuse.

## Blockers
- None for T-04. T-10 waits for the internal id; T-22 waits for the Android shell prototype.
