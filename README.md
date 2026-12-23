# Hoglit

One library for your ebooks and audiobooks, with a hedgehog that grows as you read.

**Status:** private repository, stage 0. The documents and the empty workspace are here; there is no app yet.
Start with `corepack enable && pnpm install && pnpm verify`. `STATUS.md` says what is next.

## What it will do

- Open DRM-free books and audiobooks in every format that is feasible, and keep one place between text and sound.
- Work offline and without signing in, in English and Bulgarian, on phones, tablets, foldables and the web.
- Grow a hedgehog from the minutes you read or listen. It never dies, and nothing of it is sold.

It ships as a website that installs as an app, then as an Android app, and later on iPhone.

## Where to start reading

1. `docs/SPEC.md` — what the app does, feature by feature.
2. `docs/ARCHITECTURE.md` — the layers, the data and the build order. `docs/MODULES.md` lists every module;
   open `docs/architecture/mind-map.html` in a browser to see them as a map.
3. `docs/PLAN.md` — how the code is written and checked, and the tasks of stage 0.
4. `docs/DECISIONS.md` — every decision with its reason; `docs/GLOSSARY.md` — what the words mean.

To work here, read `AGENTS.md` first.
