# platform.storage

## What it is for
Keeps records and facts on the device, reads older records in today's form, keeps unknown fields, and only adds facts.

## Its door
`@app/platform/storage`: `storagePort` and `StoragePort` (`read`, `list`, `change`, `remove`, `add`); what `list` answers
(`RecordList`, `UnreadRecord`); the form of a step (`StorageStep`, `RawRecord`, `SavedCopy`); the manifest `platformStorage`.
Bodies: `createIndexedDbStorage` from `./storage/indexed-db`, `createMemoryStorage` from `./storage/memory`. The kit, for
tests: `STORAGE_KIT`, `StorageBench` from `./storage/kit`.

## Hears and sends
Nothing. A call answers with a `Result`: `STORAGE_FULL` and `STORAGE_BLOCKED` are its own failures.

## Data it owns
Every record, under the key `<INTERNAL_ID>:<kind>:<id>`: in a browser in the store `records` of the IndexedDB database
`<INTERNAL_ID>`, in a test in memory. What is in it belongs to the module that describes the kind.

## Switches
None: reading a book needs it.

## How to extend it
**A new kind.** Describe it with `defineRecord` or `defineFact` in the module that owns it, and export it from its door.
Add a step that names it in `creates`; the version of the kind is the number of that step. Its name has no colon.

**A new step,** for a new kind or a changed meaning; an optional field needs none. Copy the two files of step 1.
1. `steps/NNN-<what-it-does>.ts`, the next number. `changes` returns the fields to set; one set to `undefined` is removed.
2. `steps/NNN-<what-it-does>.json`: what the storage holds after it, with a record of every kind the step touches.
3. One line in `steps/list.ts`, one in `SAVED_COPIES` of its test, and the number as `version` of each changed kind.
   A released step and its copy are never edited: a correction is a new step.

**A new body.** Write only a `StorageDevice` (`device.ts`) like `memory-device.ts`; `createStorage(device, STORAGE_STEPS)`
adds steps, checks and refusals. Add its entry `./storage/<body>` to `package.json`; only a composition root names it. Its
test runs the kit on its own `StorageBench`: `memory.test.ts` in Vitest, `tests/e2e/pages/storage/` in a real browser.

**A new promise of the kit** goes to its theme in `test/`, together with a body in `test/broken/` that breaks it. Older broken
bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.

## How to remove it
It cannot be removed. A body can: delete its files and its entry, and choose another one in the composition root.
