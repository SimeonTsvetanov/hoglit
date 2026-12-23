# AGENTS.md — Hoglit

Hoglit is one library for ebooks and audiobooks, with a hedgehog that grows as you read. It ships first as a PWA, then
as an Android app, later on iPhone. The repository is private. The owner is Moni.

## Read first (in this order, only what the task needs)
1. `STATUS.md` — where we are, what is next, what waits for Moni.
2. `docs/PLAN.md` — how the code is written and checked; §12 holds the tasks T-01 … T-26. Read your task's
   reading list.
3. `docs/DECISIONS.md` — decisions already taken. It wins over every other document. Never re-decide silently.
4. `docs/ARCHITECTURE.md` — layers, rules, data, waves · `docs/MODULES.md`, `docs/EVENTS.md` — every module and event ·
   `docs/SPEC.md` — features and acceptance checks.
5. `docs/GLOSSARY.md` — the words to use everywhere · `docs/TOUR.md` — ten files to read · `docs/EXTENDING.md` — recipes.
6. `LEARNINGS.md` — Moni's corrections. Every task is checked, then reviewed by an independent reader, then committed.

## Language
Talk to Moni in **Bulgarian**. Everything in files, commits and issues is in **English**; the app's own texts are in
English and Bulgarian, in word files.

## Layout (PLAN §2; a folder that is missing comes with its task)
```
packages/core/       pure rules                              imports nothing of ours
packages/platform/   ports to device and services, bodies    imports core
packages/engines/    open files, lay out pages, play sound   imports core, platform ports
app/src/shell/       registry, events, layers, look, words   imports core, platform, engines
app/src/features/    one folder per feature                  imports all above, never another feature
edge/                one Cloudflare Worker, one database     imports core only
android/ · samples/ · site/ · store/ · docs/ · scripts/ · tests/{e2e,structure}/
```

## Hard rules (each becomes a check that fails the build, PLAN §8)
- One folder, one door, one manifest, one card (`README.md`) per module. Named exports only, never `export *`.
- Bodies are imported only in `app/src/main.web.ts` and `app/src/main.android.ts`; an outside library only in its
  host folder.
- Core never reads the clock, makes an id or draws a random number; they arrive as arguments. React stays in `app/`.
- Strict TypeScript, no `any`, TSDoc on every export. At most 300 lines a file and 60 a function; aim for 200 and 40.
- No text in a component: every text is a key, in both languages. Every failure has a code, a sentence and a next step.
- Facts are only added. Stored records carry a version and keep unknown fields. Released storage steps never change.
- Reading a book works with any switchable module off or deleted. A new piece passes the kit of its socket.
- A fact lives in one place. Code and its documents change in one commit; generated blocks are never edited by hand.
- Never put secrets or personal data in the repository. Test books are public domain, with licence and source.

## Gates
- The first commit is on `main`; every later task is built on a branch and reaches `main` when its checks pass.
- No code beyond the approved stage. Approved now: **stage 0**, tasks T-01 … T-23, one at a time, in dependency order.
  The tasks of each wave are approved by Moni before that wave is built.
- Small design choices are taken and written down with the reason. Money, privacy, legal matters and changes to an
  earlier decision are asked first.
- Public, approved by Moni: the app at `app.hoglit.com`. Not yet, ask first: the website, any upload to Google Play. The permanent internal id is `INTERNAL_ID` in
  `core.contracts`: never use the brand name as a storage prefix, package scope or Android id.

## Commands
```bash
corepack enable && pnpm install   # once (Node 26: install pnpm 10+ instead of corepack); pnpm is pinned
pnpm verify                       # every check, in the order of PLAN §8: must pass
# one step: pnpm lint · typecheck · test · docs:check · structure · build · format · licences:write (new package)
pnpm new:module <layer.name>      # a first draft that passes verify · the same: pnpm new:piece <socket> <name>
pnpm -F @app/app dev · pnpm e2e   # the web app on this computer · its tests in a real browser, not in verify (docs/STACK.md)
```
Green `main` is published by GitHub; `pnpm publish:check` tells whether this commit is live. After changing a manifest, event, kind, error code or word file: `pnpm generate`; `app.config.ts` or `site/`: `pnpm public:write`. CI, set-up, gotchas: `docs/STACK.md`.
