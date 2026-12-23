# STATUS — Hoglit

**Updated:** 2026-12-23 · **Stage:** 0, the skeleton · **Task:** T-01 to T-21, T-23 to T-25 done · T-22 waits

## Done
- T-19, T-23 · each night CI removes every switchable module in turn · `docs/TOUR.md` and `docs/EXTENDING.md`, whose recipes CI follows.
- T-15 to T-18, T-25 · the look, the layers, the shelf, the first run and a first Settings (language); works offline.
- T-12, T-14 · a first draft of a module from one command · `pnpm docs:check`: every module has its card, every export its words.
- T-20 · `app.config.ts` holds the public facts; the website (en, bg), store texts and README head come from it. Not public.
- T-24 · what the reader chose survives a reload: storage in the browser's IndexedDB, proven by `pnpm e2e` in Chromium.
- T-11 · the app starts: `app/src/main.web.ts` chooses the bodies, `startApp` reads the switches and starts the registry.
- T-13 · `pnpm generate` writes MODULES, EVENTS, DATA, ERRORS and the mind map from the code, and compares it with the plan.
- T-05 · the rules between modules joined `pnpm structure`: doors, needs, bodies, kits, libraries. Every finding fails.
- T-10 · storage: the port, the shared part of every body, the memory body and the kit.
- T-21 · the server with one route and the wrong-owner kit; it knows nobody (401), not deployed.
- T-07 to T-09 · results with failure codes and their words · the registry with its four switches · the event bus.
- T-06 · the contracts: `defineModule`, the thirteen events, module ids per layer (`@app/core/contracts`).
- T-04 · the six layers are declared in `structure.config.json` and held by `pnpm structure` (`docs/STACK.md`).
- SPEC and PLAN approved by Moni on 2026-12-22. T-01 to T-03 · the first documents, the workspace, `pnpm verify`; CI on every push. The rule on `main` that makes a red check block merging is not set yet (`docs/STACK.md`, "CI").

## Next
1. T-26: `app.hoglit.com` is live since 2026-12-23, uploaded by hand; a command that publishes `main` and proves it is in review. Then the task list of wave 1, for Moni to approve.

## Open for Moni
- The permanent internal id: `pagenest` is proposed; only Moni has the live app, so it can still change now.
- Wrangler, needed to deploy the server, brings LGPL-3.0 build tools: accept them or not (`docs/STACK.md`).
- Training bots of AI companies: allow or refuse. The public texts are drafts to read (`site/`, `store/`).

## Blockers
- T-22 waits for the Android shell prototype.
