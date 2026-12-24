# feature.settings

## What it is for
The screen Settings: every feature brings its own section, and this one puts them one under the other. So it knows no
other module, and their settings never change it. It has no section of its own yet. In wave 1 it brings the choice of a
look, because `shell.look` is no feature and cannot have a section.

## Its door
`app/src/features/settings/index.ts`: `featureSettings`, the manifest. The shell finds the screen there, under the slot
`main.settings`; a button that leads to it asks `useHasScreen("main.settings")` first.

## Hears and sends
Nothing yet. It will send `look.changed` when the reader chooses a look.

## Data it owns
None. What is set belongs to the module of the section.

## Switches
None: the reader has to reach the settings of every other module. It is free.

## How to extend it
**A section** is one line in the manifest of the feature it belongs to; nothing changes in the screen:
```ts
settings: () => import("./ui/language-section.tsx").then((file) => file.LanguageSection),
```
The component is a `<section>` with an `<h2>`, named by it (`aria-labelledby`), and takes at most the prop `context`. It says
a failure itself, beside what was pressed. `feature.onboarding` has the example to copy.

The sections stand in the order of `MODULES`, which has to follow W5: Look, Numbers, Reading, E-ink reader, Language;
Privacy is last, and the space that the books use comes first so far (`feature.library`). A module that is off has
none. One that fails to load leaves a note with "Try again" in its place, and the others stay.

## How to remove it
Delete the folder, its spec `tests/e2e/pages/prepared-app/settings.spec.ts` and its two lines in `app/src/modules.ts`,
then run `pnpm generate`. The button on the shelf and the note in the first run go by themselves, and nobody can change
a setting any more. These specs in `tests/e2e` open Settings and need another screen: `look`, `offline`, `privacy`,
`screens` and `words.spec.ts` in `shipped`, `pages/app/off.spec.ts`, and in `first-run.spec.ts` the double tap and the
first run without Settings.
