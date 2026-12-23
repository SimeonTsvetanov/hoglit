# edge.profile

## What it is for
Keeps what the server holds for a signed-in reader, under a scrambled account number. So far it can only find one
record: nothing writes to the database before wave 6 and the legal review (`docs/SPEC.md` §8). Its route is
`edge/src/routes/profile-record.ts`; the guards before every route are in `edge/src/create-server.ts`.

## Its door
`index.ts`, for the files in `edge/src/routes`.
- `findRecord(database, reader, key)`: a reader's own record as the JSON text that was stored, or `undefined`.
- `RecordKey`: the kind and the id of a record. `edgeProfile`: the manifest.

## Hears and sends
Nothing: the event bus does not reach the server.

## Data it owns
The table `profile_record` (`edge/migrations/`): account, kind, id and the record as the app sent it. Never a real name,
an email, a password or a book file (P12).

## Switches
Free. Build: without its line in `edge/src/routes/index.ts` the server has no such address. The reader then notices that
nothing new is saved on the server; every phone keeps its own copy and sends it later.

## How to extend it
**To add a query,** add a function to `records.ts` that takes the `Reader` and names the account in its SQL. Values go
through `bind`; SQL built from values does not compile.

**To add a route** (the socket `ServerRoute`), follow the recipe at the top of `edge/src/routes/index.ts`.

**To change the table,** add the next numbered file to `edge/migrations`. A released one is never edited.

## How to remove it
Delete this folder, `edge/src/routes/profile-record.ts` with its line in `ROUTES`, and `edge/test/profile` with the sample
in `edge/test/support/route-bench.ts`. A new migration drops the table. No other test knows this module.
