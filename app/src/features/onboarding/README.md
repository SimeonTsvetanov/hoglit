# feature.onboarding

## What it is for
The first run: what a new reader sees once, before the shelf, one thing at a time: the language, with the way to the privacy
page; the name of the hedgehog; the first book, or "Later". An app that ends in the middle goes on at the same step. It is also
the example of a feature. With `feature.profile` in the build the first screen signs in with Google, or goes on without a profile.

## Its door
`app/src/features/onboarding/index.ts`: `featureOnboarding`, the manifest. No other module imports it.

`module.ts` joins it to the app, `choose-opening.ts` says when the first run comes, `use-steps.ts`
which steps there are, where the reader is, and Back. `ui/first-run-screen.tsx` draws them, `ui/language-section.tsx` the section
in Settings, which the first run shows too.

## Hears and sends
Nothing. The name belongs to `feature.companion`: it draws that step and sends `companion.renamed`.

## Data it owns
None. It writes the kind `firstRun` of `shell.layers`, one record, `app`, at every step and when the reader is through; a backup carries
it, so whoever restores one is through as well. The language belongs to `shell.words`.

## Switches
Release: the app opens straight into the library, and Settings has no language section. It is free.

## How to extend it
**A new step of the first run** is a name in `use-steps.ts` and a component in `ui/first-run-screen.tsx`, drawn with `Step` of
`shell.layers`. **One that another module draws** comes from a slot, as `first-run.name` does; without that module it is not there. The first screen is as the picture approved on 2026-12-28: the language is a small strip in its corner (`LanguageCorner`), and the way into a profile and its small print come from the slots `first-run.sign-in` and `first-run.small-print`.
**A feature like this one** is a folder like this one and its two lines in `app/src/modules.ts`. A screen is a line in `slots`,
a section in Settings the line `settings`. A kind of record needs a storage step: `platform.storage`, "A new kind".
**A language** is its word file here and its line in `words.ts`, as in every module. Here it also needs its name: a key in
every word file and a line in `NAME_OF`. The compiler asks for each.

## How to remove it
Delete the folder, its two lines in `app/src/modules.ts`, `tests/e2e/pages/prepared-app/first-run.spec.ts`; run `pnpm generate`. The kind
`firstRun` stays in `shell.layers` for the backup. `settings.spec.ts` beside that spec and
`offline`, `privacy`, `screens` and `words.spec.ts` in `tests/e2e/shipped` press its buttons and need another example.
The app then follows the device's language, or the one chosen before. Storage step 3 stays: a released step never changes.
