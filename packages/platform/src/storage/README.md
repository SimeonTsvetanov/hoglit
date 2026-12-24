# platform.storage

## What it is for
Keeps records and facts on the device, reads older records in today's form, keeps unknown fields, and only adds facts.
Keeps files beside them, such as books, covers and fonts: each once, under the SHA-256 of its bytes, its fingerprint.

## Its door
`@app/platform/storage`: `storagePort` and `StoragePort`: `read`, `list`, `change`, `remove`, `add`; `turnInto`, a record that
becomes facts or its next form in one step; `claim`, a record that one window at a time works on. The types of what they take and
answer; `saveChoice`, for a choice of the reader; the form of a step (`StorageStep`); the manifest `platformStorage`.
For files: `storedFilesPort` and `StoredFilesPort`, what it answers, and `fileOfBlob`, which makes a file from a `Blob`.
Bodies: `createIndexedDbStorage` from `./storage/indexed-db`, `createMemoryStorage` from `./storage/memory`; for files
`createPrivateFolder` from `./storage/private-folder`, `createMemoryFiles`, over a `createMemoryDisk`, from
`./storage/memory-files`. For tests, from `./storage/kit`: `STORAGE_KIT`, `STORED_FILES_KIT` and their benches.

## Hears and sends
Nothing. A call answers with a `Result`: `STORAGE_FULL` and `STORAGE_BLOCKED` are its own failures.

## Data it owns
Every record, under the key `<INTERNAL_ID>:<kind>:<id>`: in a browser in the store `records` of the IndexedDB database
`<INTERNAL_ID>`, in a test in memory. What is in it belongs to the module that describes the kind. Every file, in a browser
in its private folder, `<INTERNAL_ID>/files`. What a file is stands in a record, which is written after it.

## Switches
None: reading a book needs it.

## How to extend it
**A new kind.** Describe it with `defineRecord` or `defineFact` in the module that owns it, and export it from its door.
Add a step that names it in `creates`; the version of the kind is the number of that step. Its name has no colon.
**A new step,** for a new kind or a changed meaning; an optional field needs none. `pnpm new:piece storage-step
<what-it-does>` drafts it. You write `creates`, or `changes`, which returns the fields to set (`undefined` removes one); into
the saved copy a record of every kind it touches; its number as `version` of each. `pnpm steps:record` locks it, or it waits
for the first book (`docs/STACK.md`). Its correction is a new step.
**A new body.** `pnpm new:piece storage-body <name>` drafts it; you write its `StorageDevice` (`device.ts`). One for files
is a `FilesDevice` with a `FileFolder`, as in `files/memory-files.ts`. Each passes its kit where its device exists.
**A new promise of a kit** goes to its theme in `test/`, with a broken body that breaks it; `kit.test.ts` shows which others do.

## How to remove it
It cannot be removed. A body can: delete its files and its entry, and choose another one in the composition root.
