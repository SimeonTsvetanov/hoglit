# shell.recorder

## What it is for
Writes what somebody reads and what else happens, whether or not a screen shows it. It holds the running session of an open
book, and a killed app loses at most 30 seconds of it. What counts as reading is decided in `core.sessions`.

## Its door
`app/src/shell/recorder/index.ts`.
- `openBook(context, { editionId, from })`: for a reading screen, with the context of this module
  (`context.contextOf("shell.recorder")`). It gives back an `OpenBook`: `tell` for each `ReaderMove` (a touch, a turn, a jump,
  the page hidden or shown again), `close` when the screen closes. Nothing in it waits, and nothing fails.
- `startRecorder`: for `show-app.tsx` alone. `shellRecorder`: the manifest.

## Hears and sends
Hears every name in [`RECORDED_EVENTS`](../../../../packages/core/src/sessions/recorded-events.ts): each becomes one fact.
Sends `session.ended` for each session once its fact is stored, also for one that a killed app has left. **A reading screen
does not send it itself:** it would count twice.

## Data it owns
None: it writes the kinds of `core.sessions` ([every field, and why](../../../../docs/adr/001-what-a-reader-keeps.md)).
`openSession` is saved at the start, every 30 seconds and when the page is hidden; at the end it becomes `session`, in one step.
A claim of the browser tells another window that somebody still reads in it.

What the storage refuses the reader hears once, in a note above all screens, and reading goes on. A session is tried again with
the next save; a refused fact is lost. A session of a killed app that is damaged is removed, and told as `SESSION_DAMAGED`.

## Switches
None: what was not recorded can never be recovered.

## How to extend it
- **A kind of recorded fact:** a name in `RECORDED_EVENTS` ([recipe](../../../../docs/EXTENDING.md)). Nothing changes here.
- **Something else a reader does:** a kind of `Seen` in `core.sessions`, and in `ReaderMove`.

`open-book.ts` has the timer, `session-keeper.ts` the count and the order of the stores, `open-session.ts` the stored side,
`session-claims.ts` its claims, `left-sessions.ts` the next start, `tools.ts` clock and ids. `test/reader-window.ts` is a window
whose clock a test moves.

## How to remove it
It cannot be removed: growth and every number come from what it writes.
