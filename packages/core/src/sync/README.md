# core.sync

## What it is for
Two devices of one reader, or a device and a backup, have two versions of the same record: this module says what becomes of them. It
also finds what is new on a device since it last agreed with the server. It sends nothing and stores nothing.

## Its door
`@app/core/sync`, which is `index.ts`. `coreSync`: the manifest.
- `JOIN_RULES`: a `JoinRule` for each kind that belongs to the profile, in the order in which they come in. Its `join` gets a
  `Meeting` (what is here, what is coming, and whether the one here was changed) and is a `Join`; its `strip` takes out what
  never leaves the device, its `renameBooks` puts another name for a book, `isBookList` marks what needs consent, and `isOfProfile` chooses the records that may leave the device. `NOTHING_EARLIER`: the sum that goes in first whenever sessions come in.
- `markOf`, `keyOfChange`, `Marks`: the short form of a record, by which a device knows later what has changed; `GONE`: the mark of
  what was deleted.
- `findChanges`: each `Change` since the marks were made, from the `HeldRecords`. `divideChanges`: in pieces, within `PieceLimits`; the server takes `RECORDS_IN_REQUEST` at once.
- `booksNamedIn`: the books that a record names, by whatever ids it has for them.
- `BOOK_LIST_CHOICE`, `BOOK_LIST_CHOICE_ID`, `BookListChoice`: what a reader answered when versions up to 0.44 asked for the list of books; since 0.45 that list never leaves a device.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kind `bookListChoice`. The marks are kept by `platform.profile`.

## Switches
None: a rule of the core is always there.

## How to extend it
**A kind joins the profile** with a line in `JOIN_RULES`, behind the kinds that its rule looks at; `edge.profile` takes every kind that has
one. What it holds of the text of a book goes in `strip`, the id of a book in `renameBooks`. The privacy page has to name it in the same commit.
**What only a backup carries** has its rule in `app/src/features/backup/carried-kinds.ts`.

## How to remove it
`feature.backup` joins by its rules and `edge.profile` keeps its kinds, so both go with it.
