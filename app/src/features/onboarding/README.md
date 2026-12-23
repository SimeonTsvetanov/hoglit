# feature.onboarding

## What it is for
The first run: what a new reader sees once, before the shelf. It asks for the language and leads to the privacy page;
the hedgehog and the first book follow in wave 1. It is also the example of a feature: read its files in this order.

## Its door
`app/src/features/onboarding/index.ts`: `featureOnboarding`, the manifest, and `FIRST_RUN`, the kind of record it owns. No
other module imports them: the app takes the manifest, `pnpm generate` and the tests of the storage read both.

| File | Holds |
|---|---|
| `module.ts` | the manifest: all that joins the feature to the app |
| `words.ts`, `words/` | its texts |
| `first-run.ts` | what it keeps |
| `choose-opening.ts` | when the first run comes |
| `ui/first-run-screen.tsx` | its screen |
| `ui/language-section.tsx` | its section in Settings, which the first run shows too |

## Hears and sends
Nothing yet. It will send `companion.renamed` when the reader names the hedgehog.

## Data it owns
The kind `firstRun`: one record, `app`, written when the reader leaves the first run. The language belongs to `shell.words`.

## Switches
Release: the app opens straight into the library, and Settings has no language section. It is free.

## How to extend it
**A new step of the first run** is a component that `ui/first-run-screen.tsx` shows after the language.
**A feature like this one** is a folder like this one and its two lines in `app/src/modules.ts`. A screen is a line in `slots`,
a section in Settings the line `settings`. A kind of record needs a storage step: `platform.storage`, "A new kind".
**A language** is its word file here and its line in `words.ts`, as in every module. Here it also needs its name: a key in
every word file and a line in `NAME_OF`. The compiler asks for each.

## How to remove it
Delete the folder, its two lines in `app/src/modules.ts`, `tests/e2e/pages/prepared-app/first-run.spec.ts` and the words of
`firstRun` in `site/pages/privacy/`; run `pnpm generate` and `pnpm public:write`. `settings.spec.ts` beside that spec and
`offline`, `privacy`, `screens` and `words.spec.ts` in `tests/e2e/shipped` press its buttons and need another example.
The app then follows the device's language, or the one chosen before. Storage step 3 stays: a released step never changes.
