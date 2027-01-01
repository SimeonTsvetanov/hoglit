<!-- gen:about -->

# Hoglit

One library for ebooks and audiobooks, with a hedgehog that grows as you read.

- Web: https://app.hoglit.com/
- Android: coming soon
- iPhone and iPad: later

<!-- /gen:about -->

**Status:** all rights reserved (public to read, no licence to use), wave 1, "First book". The app opens EPUB files and keeps the place in them.
Start with `corepack enable && pnpm install && pnpm verify`. `STATUS.md` says what is next.

## What it will do

- Open DRM-free books and audiobooks in every format that is feasible, and keep one place between text and sound.
- Work offline and without signing in, in English and Bulgarian, on phones, tablets, foldables and the web.
- Grow a hedgehog from the minutes you read or listen. It never dies, and nothing of it is sold.

## Where to start reading

1. `docs/SPEC.md` — what the app does, feature by feature.
2. `docs/ARCHITECTURE.md` — the layers, the data and the build order. `docs/MODULES.md` lists every module;
   open `docs/architecture/mind-map.html` in a browser to see them as a map.
3. `docs/PLAN.md` — how the code is written and checked, and the tasks of stage 0; `docs/WAVE-1.md` — the tasks
   of wave 1.
4. `docs/DECISIONS.md` — every decision with its reason; `docs/GLOSSARY.md` — what the words mean.

To work here, read `AGENTS.md` first.
