# shell.events

## What it is for
The event bus. One module says what happened, others react, and neither names the other: a feature can be added or
removed and the rest does not notice.

## Its door
`app/src/shell/events/index.ts`.
- `createEventBus`: starts a bus and returns the function that sends. Only `shell.registry` calls it. Everybody else
  sends with `send` of the module context and hears through `hears` in the manifest.
- `shellEvents`: the manifest.

## Hears and sends
Nothing of its own. It carries every event of the map in `core.contracts`, by these rules:
- **Who hears** an event is fixed when it is sent. `send` returns before anyone has heard it.
- **Record first, show later.** Platform, engine and shell modules hear it first; features when all of those are done.
- **One at a time.** A module hears its events in the order they were sent, the next one when it is done with the last.
- **Loaded late.** A listener's file is loaded at the first event it hears; the events wait for it.
- **A failure stays where it is.** A listener that does not load, throws or rejects is reported with `console.error`,
  with its module, the event and the cause. The others hear the event, the module hears the next one, and the sender
  never learns of it: a sender stores first and then sends.

A listener has to come to an end. The later events of its module wait for it, and for a listener outside the features
every feature waits too. Long work belongs to a job (`engine.jobs`), not to a listener.

## Data it owns
None. An event that nobody has heard yet is gone when the app closes, which is one more reason to store first.

## Switches
None: without it no two features could talk. A module that is off hears nothing, because the registry leaves it out.

## How to extend it
**To add an event,** add its row in `core.contracts` (see its card). Nothing changes here.
**To hear one,** name it in the manifest under `hears`, with the function that loads the listener:
`"book.added": () => import("./on-book-added.ts").then((file) => file.onBookAdded),`

## How to remove it
It cannot be removed: every feature that reacts to another depends on it.
