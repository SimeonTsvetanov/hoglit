# shell.registry

## What it is for
Holds the modules of this build together. It checks their list at the start, connects their listeners, gives each module
what its manifest names and nothing more, and says which modules are on. It reads manifests and never imports a module.

## Its door
`app/src/shell/registry/index.ts`.
- `startRegistry`, `RegistryOptions`: the start, called once by `start-app.ts`. It throws when the list is wrong; the
  message names the module and the repair.
- `Registry`: `running` and `subscribe`, `offBy` for the reason why a module is off, `setPersonal` for Settings,
  `contextOf` for screen parts, `modules` for the whole build.
- For components: `useRunningModules`, which draws again when a switch moves; `useRegistry`; `RegistryContext`.
- `AppModule`: a manifest that may stand in the list. `SwitchStates`, `PERSONAL_SWITCH`: the switches, and how the
  reader's own are stored. `hasSwitch`: whether a manifest names a switch. `shellRegistry`: the manifest.

## Hears and sends
Nothing. It starts the bus of `shell.events` and is the only one that does.

## Data it owns
The kind `personalSwitch`: one record for each module whose switch the reader has moved. `start-app.ts` reads and writes
the records; the registry is only told.

## Switches
None: without it nothing starts. The four switches of all other modules are decided in one function, `switchedOffBy`.

## How to extend it
**To add a module,** write its manifest and add one line to `MODULES` in `app/src/modules.ts`. A platform module also
needs a body for its port: one line in `AppBodies` (`app/src/start-app.ts`), and the compiler then asks for the line that
binds it and for the body in both roots. A core module is not listed: it is imported directly.
**To add a check of the list,** add it in `check-module-list.ts`, with a test of its whole message.
**To let modules do something new,** add a member to `ModuleContext` in `core.contracts` and its body in `contexts.ts`;
it throws for what the manifest does not name.

`switches.ts` decides which switch keeps a module off; `live-switches.ts` holds who is on now and moves the reader's
switch. `test/example-modules.ts` is for tests: made-up manifests and a start that needs only what a test is about.
`test/made-up-tiers.ts` stands in for the Free/Pro table, so that moving a real row breaks no test.

## How to remove it
It cannot be removed: it is what makes every other module removable.
