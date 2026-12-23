# STATUS — Hoglit

**Updated:** 2026-12-23 · **Stage:** wave 1, "First book" (`docs/WAVE-1.md`) · **Task:** W1-04 to W1-07, W1-10, W1-22 done · next W1-02, W1-03

## Done in wave 1
- W1-01 · Moni approved the wave and the 17 answers (`docs/DECISIONS.md`, 2026-12-23, wave 1).
- W1-04 · One design for all stored data, `docs/adr/001-what-a-reader-keeps.md`; place, edition and session are in code.
- W1-05 · Firefox and WebKit test the screens and the storage on GitHub too; a commit is checked once (`docs/COSTS.md`).
- W1-06, W1-07 · Sockets for engines, a file finds its engine by content (`openerOf`); test books and texts in `samples/`.
- W1-10 · `core.library`: book, edition, file; clean titles, order, search. Released storage steps are locked (`docs/STACK.md`).
- W1-22 · `core.sessions`: what counts as reading, midnight, speed and time left, facts. Nobody writes one before W1-25.
- Green commits on `main` are published at `app.hoglit.com` by GitHub. A privacy page stands beside the app, `/privacy/`.
- The app reports nothing to Cloudflare and carries the licence texts of its packages (`docs/DECISIONS.md`, 2026-12-23).

## Next
1. W1-02, prototype "Real books": the reading frame on the Poco and the tablet, and, if they can be borrowed, an iPhone
   and an open Fold. The page of its result opens the way for the reading engine (W1-08).
2. W1-03, prototype "Big shelf": 500 imports on the Poco, and what an installed web app receives from other apps.
3. What does not wait for a device goes on meanwhile: the list in `docs/WAVE-1.md` §4.

## Waiting for Moni
- A lawyer for the open points of the legal check; W1-48 to W1-51 cannot be finished without the answers, and W1-30 and
  W1-56 wait with them. A clean source for „Бай Ганьо“, or another book.
- About an hour with the two test pages, as soon as they are ready (Look 1, `docs/WAVE-1.md` §5).
- The rule that makes a red check block merging into `main`, and a yes or no to Wrangler with its LGPL-3.0 (`docs/STACK.md`).
- Training bots of AI companies: allow or refuse. The public texts are drafts to read (`site/`, `store/`).

## Done before: stage 0, the skeleton
T-01 to T-21 and T-23 to T-26 (`docs/PLAN.md` §12): an empty app in which every promise is checked, on its own address.
T-22, the Android shell, waits for its prototype; wave 1 may close without it (W1-53).
