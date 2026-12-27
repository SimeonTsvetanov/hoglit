# edge.profile

## What it is for
Keeps what the server holds for a signed-in reader, under a scrambled account number, and lets the reader's phones catch
up with each other. It joins nothing: a phone does that, by the rules of the app. Its addresses are in
`edge/src/routes/profile-actions.ts` and `profile-record.ts`; the guards before them in `edge/src/create-server.ts`.

## Its door
`index.ts`, for the files in `edge/src/routes`.
- `findRecord(database, reader, key)`: a reader's own record as the JSON text that was stored, or `undefined`.
- `exchange`: takes what is new on a phone and gives what came after the last change it has seen. `Exchange`, `Exchanged`,
  `SentRecord`: what goes there and back. `RECORDS_IN_ANSWER`, `RECORDS_IN_A_DAY`, `MOST_BYTES_SENT`: its limits; `TooMuch`: why it took nothing.
- `readPart`, `ProfilePart` and `AboutProfile`: everything we hold, part by part, for "My data". `deleteProfile`: all of it gone.
- `forgetOld`: once a day, what nobody has used or needed for its times: `UNUSED_PROFILE_DAYS`, `DELETED_MARK_DAYS`,
  `DELETED_READER_DAYS`.
- `RecordKey`: the kind and the id of a record. `edgeProfile`: the manifest.

## Hears and sends
Nothing: the event bus does not reach the server.

## Data it owns
The tables `profile_record` (account, kind, id, the record, the number of its last change; `null` for one that was deleted)
`profile_sent` and `deleted_reader` (read there what to do before the database is set back), in `edge/migrations/`. Only the kinds in
`kept-kinds.ts` get in. Never a real name, an email, a password or a book file (P12); a book is a random number, and the list of books is there only while `bookListChoice` says yes.

## Switches
Free. Build: without its line in `edge/src/routes/list.ts` the server has no such address. The reader then notices that
nothing new is saved on the server; every phone keeps its own copy and sends it later.

## How to extend it
**To keep another kind,** add it to `kept-kinds.ts`, and to what the app sends.

**To add a query,** add a function to `records.ts` that takes the `Reader` and names the account in its SQL. Values go
through `bind`; SQL built from values does not compile.

**To change the table,** add the next numbered file to `edge/migrations`. A released one is never edited.

## How to remove it
Delete this folder, both files of `edge/src/routes` named above with their lines in `list.ts`, and `edge/test/profile` with the sample
in `edge/test/support/route-bench.ts`. A new migration drops the table. No other test knows this module.
