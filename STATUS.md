# STATUS — Hoglit

**Updated:** 2026-12-23 · **Stage:** wave 1, "First book" (`docs/WAVE-1.md`) · **Task:** W1-01 done · next W1-02, W1-03

## Done in wave 1
- W1-01 · Moni approved the wave and the 17 answers (`docs/DECISIONS.md`, 2026-12-23, wave 1). Answers 1, 2, 6, 7, 8, 16
  and 17 stand in the plan; each other one is written there by the first task that depends on it. `docs:check` knows the
  tasks W1-NN, and a listener whose sender comes later is marked "from wave N" in the module plan.

## Next
1. W1-02, prototype "Real books": the reading frame on the Poco and the tablet, and, if they can be borrowed, an iPhone
   and an open Fold. The page of its result opens the way for the reading engine (W1-08).
2. W1-03, prototype "Big shelf": 500 imports on the Poco, and what an installed web app receives from other apps.
3. What does not wait for a device goes on meanwhile: W1-04, W1-05, then the list in `docs/WAVE-1.md` §4.
4. The legal check of the books and of the privacy text is made (`docs/DECISIONS.md`, 2026-12-23, privacy): "Delete my
   reading history" joins the wave as W1-57, and a short privacy page is being built.

## Waiting for Moni
- The two settings on GitHub, a token and the account number (`docs/STACK.md`, "The two settings"). Until then
  `app.hoglit.com` shows the build uploaded by hand on 2026-12-23, and the workflow "Publish" says what is missing.
- A lawyer for the open points of the legal check; W1-48 to W1-51 cannot be finished without the answers, and W1-30 and
  W1-56 wait with them. A clean source for „Бай Ганьо“, or another book.
- About an hour with the two test pages, as soon as they are ready (Look 1, `docs/WAVE-1.md` §5).
- The rule on `main` that makes a red check block merging (`docs/STACK.md`, "The rule on `main`").
- Wrangler, needed to deploy the server, brings LGPL-3.0 build tools: accept them or not (`docs/STACK.md`).
- Training bots of AI companies: allow or refuse. The public texts are drafts to read (`site/`, `store/`).

## Done before: stage 0, the skeleton
T-01 to T-21 and T-23 to T-26 (`docs/PLAN.md` §12): an empty app in which every promise is checked, on its own address.
T-22, the Android shell, waits for its prototype; wave 1 may close without it (W1-53).
