# platform.storage

## What it is for
Keeps records and facts on the device. It brings an older record to today's form when it is read, keeps the fields it does
not know, and never changes or removes a fact. Its one body so far keeps everything in memory; IndexedDB comes with T-24.

## Its door
`@app/platform/storage`: `storagePort` and `StoragePort` (`read`, `list`, `change`, `remove`, `add`); what `list` answers
(`RecordList`, `UnreadRecord`); the form of a step (`StorageStep`, `RawRecord`, `SavedCopy`); the manifest `platformStorage`.
A body: `createMemoryStorage` from `./storage/memory`. The kit, for tests: `STORAGE_KIT`, `StorageBench` from `./storage/kit`.

## Hears and sends
Nothing. A call answers with a `Result`: `STORAGE_FULL` and `STORAGE_BLOCKED` are its own failures.

## Data it owns
Every record, under the key `<INTERNAL_ID>:<kind>:<id>`. What is in it belongs to the module that describes the kind.

## Switches
None: reading a book needs it.

## How to extend it
**A new kind.** Describe it with `defineRecord` or `defineFact` in the module that owns it, and export it from its door.
Add a step that names it in `creates`; the version of the kind is the number of that step. Its name has no colon.

**A new step,** for a new kind or a changed meaning; an optional field needs none. Copy the two files of step 1.
1. `steps/NNN-<what-it-does>.ts` with the next number. `changes` returns the fields to set in one old record; a field
   returned as `undefined` is removed.
2. `steps/NNN-<what-it-does>.json`: what the storage holds after it, with a record of every kind the step touches.
3. One line in `steps/list.ts`, one in `SAVED_COPIES` of its test, and the number as `version` of each changed kind.
   A released step and its copy are never edited: a correction is a new step.

**A new body.** Write only a `StorageDevice` (`device.ts`) like `memory-device.ts`; `createStorage(device, STORAGE_STEPS)`
adds steps, checks and refusals. Add its entry `./storage/<body>` to `package.json`, and name it in a composition root
only. Its test runs the kit (example in `test/kit.ts`) on a `StorageBench` of its own, written like `test/memory-bench.ts`.

**A new promise of the kit** goes to its theme in `test/`, together with a body in `test/broken/` that breaks it. Older broken
bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.

## How to remove it
It cannot be removed. A body can: delete its files and its entry, and choose another one in the composition root.
