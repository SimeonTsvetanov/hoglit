# shell.recorder

## What it is for
Writes what somebody reads and what else happens, whether or not a screen shows it. It holds the running session of an open
book, and a killed app loses at most 30 seconds of it. What counts as reading is decided in `core.sessions`.

## Its door
`app/src/shell/recorder/index.ts`.
- `openBook(context, { editionId, from, mode })`: for a reading or listening screen, with the context of this module
  (`context.contextOf("shell.recorder")`). Its `OpenBook` has `tell`, for each `ReaderMove`, `msOnPage` and `close`. None waits or fails.
- `finishBook(context, bookId)`: a book was read or heard to its end. Sends `book.finished` in the name of the feature that asks.
- `deleteHistory(context)`: "Delete my reading history". Only `feature.help` calls it, which asks first; lint keeps it so.
- `addByHand(context, time)`, `removeByHand(context, id)`: time with a book of paper or in another app, and taking it back; no other session can be taken back.
- `readKeptReading(storage, today)`: all that was ever read, as `core.metrics` wants it (`KeptReading`), for every screen with numbers.
- `appVersionOf(context)`: the version of the app, as a reader can read it out. `isBeingRead(context, editionIds)`: whether any window reads in them. `startRecorder`: for `show-app.tsx` alone. `shellRecorder`: the manifest.

## Hears and sends
Hears every name in [`RECORDED_EVENTS`](../../../../packages/core/src/sessions/recorded-events.ts): each becomes one fact.
Sends `session.ended` once a session is stored, also one that a killed app has left, and `session.removed`. **No reading screen sends it:** it would count twice.

## Data it owns
None: it writes the kinds of `core.sessions`, and `earlierGrowth` of `core.companion`
([every field, and why](../../../../docs/adr/001-what-a-reader-keeps.md)). `openSession` is saved at the start, every 30 seconds
and when the page is hidden; at the end it becomes `session`, in one step. A claim tells other windows that it is still read.
What the storage refuses the reader hears once, and reading goes on. A session is tried again with the next save; a refused fact
is lost. A damaged session of a killed app is removed, and told as `SESSION_DAMAGED`. **The deletion** is one step: all or nothing.
While an import holds the shelf it answers `BOOKS_ARRIVING`, because a book that would go may be coming back.

## Switches
None: what was not recorded can never be recovered.

## How to extend it
- **A kind of recorded fact:** a name in `RECORDED_EVENTS` ([recipe](../../../../docs/EXTENDING.md)). It goes with the history,
  unless `STAYING_FACTS` in `what-goes.ts` names it. For a new kind of record `app/test/deleted-history.test.ts` asks.
- **Something else a reader does:** a kind of `Seen` in `core.sessions`, and in `ReaderMove`.

Files: `open-book.ts` the timer, `session-keeper.ts` the count, `open-session.ts` the stores, `session-claims.ts` their claims, `left-sessions.ts` the next start, `delete-history.ts` the deletion, `what-goes.ts` its choice, `deletion-count.ts` how often.

## How to remove it
It cannot be removed: growth and every number come from what it writes.
