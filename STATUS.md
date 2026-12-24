# STATUS — Hoglit

**Updated:** 2026-12-23 · **Stage:** wave 1, "First book" (`docs/WAVE-1.md`)

## Done in wave 1
Tasks W1-01 to W1-08, W1-10 to W1-13, W1-16, W1-17, W1-21, W1-22, W1-25, W1-26, W1-31. What each decided stands under its
number in `docs/DECISIONS.md`, what each built in the card of its module (`docs/MODULES.md`). To know without looking
further:
- All stored data has one design, `docs/adr/001-what-a-reader-keeps.md`. Released storage steps are locked (`docs/STACK.md`).
- A file finds its engine by content (`openerOf`). Test books and texts in both languages lie in `samples/`.
- Chromium, Firefox and WebKit test the screens and the storage on GitHub; a commit is checked once (`docs/COSTS.md`).
- Green commits on `main` are published at `app.hoglit.com` by GitHub. A privacy page stands beside the app, `/privacy/`.
- The app reports nothing to Cloudflare and carries the licence texts of its packages.

## Next
The shortest way to the first book that opens: W1-08, 09, 13, 14, 15, 18, 19, 23, 27, 28, 30. The rest goes on beside it, in
the order of `docs/WAVE-1.md` §4.

## Waiting for Moni
- A lawyer for the open points of the legal check; W1-48 to W1-51 cannot be finished without the answers, and W1-30 and
  W1-56 wait with them. A clean source for „Бай Ганьо“, or another book.
- By hand on the Poco, once a book opens: kill the app while reading, and what ten years of sessions weigh (W1-25).
- The rule that makes a red check block merging into `main`, and a yes or no to Wrangler with its LGPL-3.0 (`docs/STACK.md`).
- Training bots of AI companies: allow or refuse. The public texts are drafts to read (`site/`, `store/`).

## Done before: stage 0, the skeleton
T-01 to T-21 and T-23 to T-26 (`docs/PLAN.md` §12): an empty app in which every promise is checked, on its own address.
T-22, the Android shell, waits for its prototype; wave 1 may close without it (W1-53).
