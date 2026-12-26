# shell.registry

## What it is for
Holds the modules of this build together. It checks their list at the start (tests and development), connects their listeners, gives each module
what its manifest names and nothing more, says which modules are on, and finds the engine that knows a file by its content.

## Its door
`app/src/shell/registry/index.ts`.
- `startRegistry`, `RegistryOptions`: the start, called once by `start-app.ts`. For a wrong list it throws, with the repair.
- `Registry`: `running` and `subscribe`, `offBy` for the reason why a module is off, `setPersonal` for Settings,
  `contextOf` for screen parts, `modules` for the whole build. `shellRegistry`: the manifest.
- For components: `useRunningModules`, which draws again when a switch moves; `useRegistry`; `RegistryContext`.
- `AppModule`: a manifest that may stand in the list. `SwitchStates`, `PERSONAL_SWITCH`: the switches, and how the
  reader's own are stored. `hasSwitch`: whether a manifest names a switch. `opensOf`: which files it opens, if any.
- In the context of a module that needs it: `openerOf(file)`, the engine that opens a file, or why there is none.

## Hears and sends
Nothing. It starts the bus of `shell.events`. Its failures: `FORMAT_UNKNOWN`, `FORMAT_OFF`, `ENGINE_NOT_LOADED`.

## Data it owns
The kind `personalSwitch`: one record for each module whose switch the reader has moved. `start-app.ts` reads and writes
the records; the registry is only told.

## Switches
None: without it nothing starts. `switchedOffBy` decides the four switches of all others.

## How to extend it
**To add a module,** write its manifest and add one line to `MODULES` in `app/src/modules.ts`. A platform module also
needs a body for its port: one line in `AppBodies` (`app/src/start-app.ts`), and the compiler then asks for the line that
binds it and for the body in both roots. A core module is not listed: it is imported directly.
**To add a book format,** say under `opens` in the manifest of its engine which files it knows. No `needs` may name it.
**To add a check of the list,** add it in `check-module-list.ts`, with a test of its whole message.
**To let modules do something new,** add a member to `ModuleContext` in `core.contracts` and its body in `contexts.ts`;
it throws for what the manifest does not name.

`switches.ts` decides which switch keeps a module off, `live-switches.ts` holds who is on now. For tests:
`test/example-modules.ts` makes manifests, `test/made-up-tiers.ts` stands in for the Free/Pro table.

## How to remove it
It cannot be removed: it is what makes every other module removable.
