# core.contracts

## What it is for
What every layer agrees on: layers, manifests, events, what a module gets from the shell, failures and stored records. An
unknown event, layer or field, a missing field or a need that points upwards does not compile. A misspelt module name
does (`feature.nots`): the compiler knows the layers, not the modules.

## Its door
`@app/core/contracts`, which is `index.ts`.
- `defineModule`, `ManifestOf`, `ModuleManifest`: checks a manifest, and its types. `coreContracts`: the one of this module.
- `EVENTS`, `EventName`, `EventPayload`: the event map. `LayerName`, `ModuleId`, `NeededModuleId`: what ids are made of.
- `ModuleContext`, `SendEvent`, `ListenerOf`: what the shell gives a module, and how a module hears.
- `definePort`, `KitCheck`: a port as a value, and one promise of a kit. `INTERNAL_ID`: the app's permanent name.
- `Result`, `Failure`, `ERROR_CODES`, `errorWordKeys`, `APP_LANGUAGES`: failures a reader can meet, and their words.
- `defineRecord`, `defineFact`, `Stored`: kinds of stored records, each with its `check`.

## Hears and sends
Nothing. The bus that carries the events is `shell.events`.

## Data it owns
None. It checks records; `platform.storage` keeps them.

## Switches
None: it is a rule of the core and every module needs it.

## How to extend it
**To add an event,** add one row to `EVENTS` in `events.ts`; everything else is typed from it:
`"book.lent": describeEvent<{ bookId: string }>("A book was lent"),`. Add its line in `docs/GLOSSARY.md` too, and until
T-13 a sender and a listener in `docs/architecture/modules.mjs`; then run `node docs/architecture/build-maps.mjs`.

**To add to a payload,** add an optional field to its row, and to `events.test.ts` where the type-check asks for it.
After the first release any other change is a new event.

**To add a manifest field,** add it in `manifest.ts` to `ManifestBase` (every layer) or to the manifest of one layer.
Without `?`, every manifest that lacks it stops compiling, which is the list of files to edit.

**To add a layer,** add its row to `LayersNeededBy` in `layers.ts`; the compiler then asks for its manifest.

## How to remove it
It cannot be removed: every manifest is written with it.
