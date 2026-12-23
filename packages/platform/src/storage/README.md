# platform.storage

## What it is for
Keeps records and facts on the device, reads older records in today's form, keeps unknown fields, and only adds facts.

## Its door
`@app/platform/storage`: `storagePort` and `StoragePort` (`read`, `list`, `change`, `remove`, `add`); what `list` answers
(`RecordList`, `UnreadRecord`); `saveChoice`, which saves a choice of the reader; the form of a step
(`StorageStep`, `RawRecord`, `SavedCopy`); the manifest `platformStorage`.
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

**A new step,** for a new kind or a changed meaning; an optional field needs none. `pnpm new:piece storage-step
<what-it-does>` drafts it with its number, its saved copy, its test and its line in both lists. You write `creates`, or
`changes`, which returns the fields to set (one set to `undefined` is removed); into the copy a record of every kind the step
touches; and the number as `version` of each changed kind. A released step is never edited: a correction is a new step.

**A new body.** `pnpm new:piece storage-body <name>` drafts it over memory, with its entry and its test. You write only its
`StorageDevice` (`device.ts`); only a composition root names it. The kit runs on its own `StorageBench`: `memory.test.ts` in
Vitest, `tests/e2e/pages/storage/` in a real browser.

**A new promise of the kit** goes to its theme in `test/`, together with a body in `test/broken/` that breaks it. Older broken
bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.

## How to remove it
It cannot be removed. A body can: delete its files and its entry, and choose another one in the composition root.
