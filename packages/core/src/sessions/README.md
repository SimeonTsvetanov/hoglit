# core.sessions

## What it is for
What counts as reading, how fast this reader reads, and how much is left. It looks at no clock and has no timer: the time
arrives as an argument. It stores nothing and does not know what a level or a statistic is.

## Its door
`@app/core/sessions`, which is `index.ts`. `coreSessions`: the manifest.
- `startSession`, `continueSession`, `endSession`: a session from its first touch to what is stored of it (`SessionRecord`).
  `continueSession` is told what was `Seen` and the `Moment`, and gives back the `RunningSession` and the parts that midnight
  has ended. `toRecord`: what is saved while it goes on. `startAnew`: a new one in its place, when its history was deleted.
- `learnSpeed`: words per minute, from the sessions; `FIRST_WORDS_PER_MINUTE` for a new reader. `measureLeft`: the text to the
  end of the chapter and of the book. `secondsToRead`: how long it takes.
- `canBeReadIn`: the line between reading and skipping. `countWordsBetween`: the words between two places;
  `measureBook`: those of the whole book; `lengthsOf`: those of each chapter, or a page for each in a book without a letter. `localTimeOf`: the reader's day at a moment. `writeByHand`, `HAND_MINUTES`, `BY_HAND`, `isByHand`: time that the reader writes down; `knowsHour`: whether a session may be asked for its hour. `endsChapter`, `hasChapters`: the chapters as the contents name them;
  `findEntryAt`, `measureEntries`: in which entry a place lies, and how many words each has.
- `RECORDED_EVENTS`, `factOf`: which events are kept, and the fact that one becomes.
- `BOOK_NUMBER`, `BookNumber`, `bookNumberFrom`, `isBookNumber`: the random number of a book on the server. `renameInSession`, `renameInFact`
  put it in (`NameOfBook`); `withKnownBooks` gives reading of another device its books back.
- `SESSION`, `OPEN_SESSION`, `FACT`: the kinds. `Session` itself is in `core.contracts`.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kinds `session`, `openSession`, `fact` and `bookNumber`
([every field and why](../../../../docs/adr/001-what-a-reader-keeps.md)).

## Switches
None: a rule of the core is always there.

## How to extend it
- **A kind of recorded fact:** a name in `RECORDED_EVENTS` ([recipe](../../../../docs/EXTENDING.md)). It needs no storage step.
- **Something else that a reader does:** a kind of `Seen` in `continue-session.ts`; the compiler asks what it counts for.
- **Listening** counts by other rules (`docs/SPEC.md` DEF-11): the clock while the sound plays, up to three hours after a touch.
  The `mode` of `SessionStart` chooses them.
- **A number about reading** belongs to `core.metrics`.

## How to remove it
It cannot be removed: reading, growth and statistics need it. Its storage steps stay for ever.
