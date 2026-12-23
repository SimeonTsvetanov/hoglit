# feature.help

## What it is for
What a reader asks about the app itself: help, privacy, licences, a problem to report. So far it has one section in
Settings, with the way to the privacy page. The other parts, and the menu that leads to them, follow in wave 1.

## Its door
`app/src/features/help/index.ts`: `featureHelp`, the manifest. The page itself is no part of the module, because it has
to open without a script: its texts are in `site/pages/privacy/`, and the build puts it beside the app.

## Hears and sends
Nothing.

## Data it owns
None.

## Switches
None: the way to the privacy page has to be there for every reader. It is free.

## How to extend it
**The app keeps or sends something new.** Whoever does that changes the texts of the privacy page in the same commit, in
every language, and runs `pnpm public:write`. `docs/STACK.md`, "The privacy page", says what a check finds and what it
cannot.
**A new part** is a screen of its own: a line in `slots` and a link or a button in the section.

## How to remove it
Delete the folder, its two lines in `app/src/modules.ts` with the comment above the second, and
`app/test/settings-order.test.ts`; then run `pnpm generate`. The page stays, and the first run still leads there.
In `docs/EXTENDING.md`, take out what the recipe "A settings section" says about that order: step 4, the test in its
proof and the line "Without step 4". `pnpm test:recipes` proves it; `pnpm verify` does not follow the recipes.
`tests/e2e/shipped/privacy.spec.ts` and `tests/e2e/pages/prepared-app/settings.spec.ts` name its section.
