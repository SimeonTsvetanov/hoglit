# core.contracts

## What it is for
What every layer agrees on: layers, manifests, events, what a module gets from the shell, failures and stored records.
An unknown event, layer or field does not compile. A misspelt module name (`feature.nots`) does: only layers are known.

## Its door
`@app/core/contracts`. `defineModule`, `ManifestOf`, `ModuleManifest`: checks a manifest, and its types. `coreContracts`: the one of this module.
- `EVENTS`, `EventName`, `EventPayload`: the event map. `LayerName`, `ModuleId`, `NeededModuleId`: what ids are made of.
- `ModuleContext`, `SendEvent`, `ListenerOf`: what the shell gives a module, and how a module hears.
- `definePort`, `KitCheck`: a port as a value, and one promise of a kit. `createSubscribers`: the list behind `subscribe`.
- `Result`, `Failure`, `ERROR_CODES`, `errorWordKeys`, `APP_LANGUAGES`: failures a reader can meet, and their words.
- `defineWords`, `WordFiles`, `WordFile`: texts of a module. Permanent: `INTERNAL_ID`, `privacyPath` (where that page stands).
- `defineRecord`, `defineFact`, `Stored`: kinds of stored records, each with its `check`. `filledTextField`,
  `wholeNumberField`, `refusalOf`: fields of a kind that name themselves when they are refused.
- `Locator`, `Edition`, `Session` with `locatorField`, `EDITION_FIELDS`, `SESSION_FIELDS`: stored forms that layers share.

## Hears and sends
Nothing. The bus that carries the events is `shell.events`.

## Data it owns
None. It checks records; `platform.storage` keeps them.

## Switches
None: it is a rule of the core and every module needs it.

## How to extend it
- **An event:** one row in `EVENTS` (`events.ts`) and its line in `docs/GLOSSARY.md`; a sender and a listener in
  `docs/architecture/modules.mjs`, each in its manifest with the code; then `pnpm generate`.
- **A field of a payload:** optional, in its row and, if listed there, in `events.test.ts`. After a release any other change is a new event.
- **A manifest field:** in `manifest.ts`, for every layer or for one. Without `?` the compiler lists the manifests to edit.
- **A layer:** its row in `LayersNeededBy` (`layers.ts`). **A language:** its code in `APP_LANGUAGES` (`errors.ts`). The compiler lists what is missing.
- **An error code:** one row in `ERROR_CODES` (`errors.ts`), with the module that can fail. `pnpm test` names the texts to write.
- **A kind of record:** `defineRecord` (the latest state) or `defineFact` (every one is kept), exported from the door of
  the module that owns it. Its `version` is the number of the storage step that creates it.
- **A field of a kind:** `z.optional`; the `version` stays, and whoever reads the field supplies the default. After a
  release any other change is a storage step, whose number is the new `version`.

## How to remove it
It cannot be removed: every manifest is written with it.
