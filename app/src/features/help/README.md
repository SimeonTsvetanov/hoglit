# feature.help

## What it is for
What a reader asks about the app itself. Three screens: `main.help` with short answers, `main.licences` with the licences of
others' work, to which `feature.about` leads, `main.report` with a letter that the reader sends with their own mail program. In Settings the section
"Privacy": the way to the privacy page, and "Delete my reading history". The app itself sends nothing.

## Its door
`app/src/features/help/index.ts`: `featureHelp`, the manifest; `REPORT_ADDRESS`, for the test that compares it with
`app.config.ts`. The privacy page itself is no part of the module, because it has
to open without a script: its texts are in `site/pages/privacy/`, and the build puts it beside the app.

## Hears and sends
Sends `history.deleted`, so that the profile of a signed-in reader loses the history too.

## Data it owns
None. `shell.recorder` deletes the history; here is the question before it (`ui/delete-history-alert.tsx`), and what the reader
hears of it (`deletion.ts`, `ui/history-deletion.tsx`).

## Switches
None: the way to the privacy page and the deletion have to be there for every reader. It is free.

## How to extend it
**The app keeps or sends something new.** Whoever does that changes the texts of the privacy page in the same commit, in
every language, and runs `pnpm public:write`. `docs/STACK.md`, "The privacy page", says what a check finds and what it
cannot.
**The deletion takes something more, or leaves it.** Say so in `deletion.goes` or `deletion.stays`, and on the privacy page.
**An answer** is a line in `TOPICS` (`ui/help-screen.tsx`) and its two texts in `help-words/`. It says only what the app does today, so whoever changes
the app changes the answer. **What the letter says:** `write-report.ts` and `ui/report-screen.tsx`, never a book.

## How to remove it
Delete the folder, its two lines in `scripts/lint/deletion-of-facts.js`, in `scripts/lint.test.ts` the constant
`DELETION_CALLER` and the test that uses it, its two lines in `app/src/modules.ts`, `app/test/report-address.test.ts` and
`tests/e2e/shipped/help.spec.ts`; then run `pnpm generate`. The page stays, and the first run still leads there.
`tests/e2e/shipped/privacy.spec.ts` and, in `tests/e2e/pages/prepared-app`, `settings.spec.ts` and `delete-history.spec.ts` need
its section. Whoever removes it owes the reader another place for the deletion.
