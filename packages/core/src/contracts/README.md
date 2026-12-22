# core.contracts

## What it is for
What every layer agrees on: the six layers, the manifest a module describes itself with, and the events modules send
each other. An unknown event, layer or field, a missing field or a need that points upwards does not compile. A misspelt
module name does (`feature.nots`): the compiler knows the layers, not the modules.

## Its door
`@app/core/contracts`, which is `index.ts`.
- `defineModule`: checks a manifest and returns it; `ManifestOf`, `ModuleManifest` and the types of the fields.
- `EVENTS`: the event map; `EventName`, `EventPayload`, `ListenerOf` for whoever sends, carries or hears.
- `LayerName`, `ModuleId`, `NeededModuleId`: the words module ids are made of.
- `contracts`: the manifest of this module.

## Hears and sends
Nothing. The bus that carries the events is `shell.events`.

## Data it owns
None.

## Switches
None: it is a rule of the core and every module needs it.

## How to extend it
**To add an event,** add one row to `EVENTS` in `events.ts`; everything else is typed from it:
`"book.lent": describeEvent<{ bookId: string }>("A book was lent"),`. Until T-13 a test then asks for it, a sender and a
listener in `docs/architecture/modules.mjs`; run `node docs/architecture/build-maps.mjs`. Its line in `docs/GLOSSARY.md`
belongs to the same commit.

**To add something to a payload,** add an optional field (`note?: string`) to its row. For the payloads that
`events.test.ts` lists, the type-check asks for it there too. After the first release any other change is a new event.

**To add a manifest field,** add it in `manifest.ts` to `ManifestBase` (every layer) or to the manifest of one layer.
Without `?`, every manifest that lacks it stops compiling, which is the list of files to edit.

**To add a layer,** add its row to `LayersNeededBy` in `layers.ts`; the compiler then asks for its manifest in
`manifest.ts`. Export that type from `index.ts` too.

## How to remove it
It cannot be removed: every manifest is written with it.
