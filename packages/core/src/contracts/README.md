# core.contracts

## What it is for
What every layer agrees on: layers, manifests, events, what a module gets from the shell, failures, stored records, and
the sockets for engines. A misspelt module name (`feature.nots`) compiles; an unknown event, layer or field does not.

## Its door
`@app/core/contracts`. `defineModule`, `ManifestOf`, `ModuleManifest`: checks a manifest, and its types. `coreContracts`: the one of this module.
- `SETTINGS_PLACES`, `MENU_PLACES`: the order of the sections of Settings and of the rows of the menu. `EVENTS`: the event map. `ModuleContext`: what the shell gives a module. Permanent: `INTERNAL_ID`, `privacyPath`, `textPagePath`, with its `TextPage`.
- `OpensBooks` in the manifest of an engine, with its `KnowsFile`, `BookOpener`, `Publication`: from a `BookFile`, which can have a `FilePlace` on the device, known by its `FIRST_BYTES` (`charactersOf` and `firstNameInZip` look into them), to an
  opened book. `PageRenderer`: shows one. `definePort`: a port as a value. `createSubscribers`: the list behind `subscribe`. `measurePicture`: how large a picture is, from its first bytes.
- `KitCheck`: one promise of a kit. For tests, from `@app/core/contracts/kit`: `OPENER_KIT`, `loadTextOpener`, `RENDERER_KIT` with `ESCAPE_HOST`,
  `ESCAPE_MESSAGE`, `PLAIN_DRESS`, `beginningOf`, `roughPlace`, and `findLostPlaces` for a book of your own; `valueOf`, `assertEqual`, `assertFails`, `assertRejects`, `listBrokenPromises`; what each event carried at its release, `SAVED_PAYLOADS`; for wrong values in a record `listWrongValues`, `putInto`, `assertRefused`.
- `Result`, `Failure`, `ERROR_CODES`, `VALUES_IN_WORDS`, `errorWordKeys`, `APP_LANGUAGES`: failures a reader can meet, their words, their values.
- `defineWords`: the texts of a module. `defineRecord`, `defineFact`: kinds of stored records, each with its `check`. Fields:
  `filledTextField`, `wholeNumberField`, `refusalOf`. Shared: `Locator`, `Edition`, `Session`, `locatorField`, `EDITION_FIELDS`, `SESSION_FIELDS`.

## Hears and sends
Nothing. `shell.events` carries the events.

## Data it owns
None. `platform.storage` keeps the records.

## Switches
None: it is a rule of the core and every module needs it.

## How to extend it
- **An event:** its row in `EVENTS` and its line in `docs/GLOSSARY.md`; a sender and a listener in `docs/architecture/modules.mjs`
  and the manifests; `pnpm generate`. **A field of a payload:** optional; after a release any other change is a new event.
- **A promise of every format:** `test/opener-kit.ts`, broken openers in `broken-openers.ts`, files in `OpenerBench`. **A format:** its sound file joins the `foreign` of the others.
  **A promise of every renderer:** `renderer-kit.ts`, `turning-promises.ts` or `place-promises.ts`, broken ones in `broken-renderers.ts`. **A socket:** a file named in `kit.ts`.
- **A manifest field:** in `manifest.ts`, for every layer or for one. Without `?` the compiler lists the manifests to edit.
- **A layer:** its row in `LayersNeededBy` (`layers.ts`). **A language:** its code in `APP_LANGUAGES` (`errors.ts`). The compiler lists what is missing.
- **An error code:** one row in `ERROR_CODES` (`errors.ts`), with the module that can fail; for a value in its words one in `VALUES_IN_WORDS`. `pnpm test` names the texts.
- **A kind of record:** `defineRecord` (latest state) or `defineFact` (all kept), exported by its owner; its `version` is the
  number of its storage step. **A field:** `z.optional`, its reader has the default; any other change after a release is a step.

## How to remove it
It cannot be removed: every manifest is written with it.
