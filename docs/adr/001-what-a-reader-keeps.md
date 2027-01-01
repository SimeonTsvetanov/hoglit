# 001 · What a reader keeps: one design for all stored data of wave 1

- **Date:** 2026-12-23
- **Status:** the forms of books, places and reading are frozen since W1-30 (2026-12-24): a change is a new storage step.
  Each setting may still be corrected until the task that first stores it
- **Decision id:** `DECISIONS.md`, 2026-12-23, W1-04

## Context

From W1-30 on, readers' own devices hold what this page describes. A mistake in a screen is gone with the next version; a
mistake here has to be carried along for years, and what was not recorded can never be recovered. So the data are designed
once, together, before the first module stores any of them.

Fixed before this page: the records, the statistics and their rules ([`ARCHITECTURE.md`](../ARCHITECTURE.md) §5), how data
grow ([`PLAN.md`](../PLAN.md) §5), and how a kind is written, checked and moved to a new version
([`record.ts`](../../packages/core/src/contracts/record.ts), [the card of the
storage](../../packages/platform/src/storage/README.md)). New here: which records there are, what is in each, and what
happens to each when a book or the history is deleted.

**Four words.** A **kind** is one sort of record, such as `book`. A **state** can change, and only its latest form is kept
(`defineRecord`). A **fact** says what happened and is only ever added (`defineFact`). A **fingerprint** is computed from
all bytes of a file: the same bytes always give the same fingerprint, whatever the file is called.

## Decision

Thirty-seven kinds: thirty-four states and three facts. States say how things are now: the shelf, the places, the settings. Facts say
what happened, and every number about reading is calculated from them.

### The records

"Same" says when two records are one: a second import, or a second try after a crash, then repeats nothing. Only a
`fact` can stand twice, and no number counts it twice ("Two windows, and a crash at any moment"). An id is only ever
compared, never taken apart. The owner is the module that describes the kind; the task beside it adds the description and
the storage step.

| Kind | Kept as | Its id, and so what makes it the same | Owner, task | Written by, and when |
|---|---|---|---|---|
| `book` | state | the id of the edition it began with: the same file gives the same book on every device | `core.library`, W1-10 | `shell.import` when a book is added; `feature.library` when it leaves the shelf, when it hears `book.finished`, when the reader wants it, says what they think of it, or adds a book of paper |
| `edition` | state | the fingerprint of its original file | `core.library`, W1-10 | `shell.import`, with the outline when the text can be counted |
| `file` | state | the fingerprint of its bytes, so also the id of its edition | `core.library`, W1-10 | `shell.import`, only after every byte is kept |
| `arrival` | state | a random id for each file that was handed over | `shell.import`, W1-15 | `shell.import` before it reads the first byte; removed when the book is on the shelf, or the reader was told why not |
| `persistenceRequest` | state | `app`: there is one | `shell.import`, W1-15 | `shell.import` after an import, before it asks the browser to promise that it keeps the data |
| `place` | state | the id of the edition: one place for each | `core.locator`, W1-16 | `feature.reader` after a turn by the reader, `feature.library` for "From the start" and back |
| `unshownBook` | state | a random id for each opening, so that one of two at once does not remove the mark of the other | `feature.reader`, W1-28 | `feature.reader` before it opens a book; removed when the first page is shown, or the reader was told why not |
| `openSession` | state | the random id that the session will have | `core.sessions`, W1-22 | `shell.recorder` at the start, then every 30 seconds; removed when the session is closed |
| `session` | **fact** | the same id: closing it twice adds it once | `core.sessions`, W1-22 | `shell.recorder` when the session ends, or at the next start after a crash |
| `fact` | **fact** | a random id | `core.sessions`, W1-22 | `shell.recorder` when it hears one of its events |
| `earlierGrowth` | state | `app`: there is one | `core.companion`, W1-57 | `shell.recorder`, only by "Delete my reading history" (W1-57) |
| `companionName` | state | `app`: there is one | `core.companion`, W1-32 | `feature.companion` when the reader names the hedgehog, or renames it |
| `dailyGoal` | state | `app`: there is one | `core.companion`, wave 4 | `feature.companion` when the reader chooses a goal in Settings |
| `reminder` | state | `app`: there is one | `core.companion`, wave 4 | `feature.reminder` when the reader turns the reminder on or off or moves its hour |
| `yearGoal` | state | the year, YYYY | `core.library`, wave 3 | `feature.library` when the reader chooses how many books to finish in a year |
| `reward` | state | the permanent code of the reward, so it is earned once | `core.rewards`, wave 4 | `feature.rewards` after a session that has earned it, and when the reader has seen it |
| `roomThing` | state | the permanent code of the gift or of the piece of furniture, so it is unwrapped once; or `reward-` and that of the reward | `core.companion`, wave 4 | `feature.companion` when the reader unwraps a gift, puts it somewhere or takes it away |
| `openedFinds` | state | one record: "app" | `core.companion`, wave 4 | `feature.companion` when the reader takes the finds out of the boat |
| `outfit` | state | one record: "app" | `core.companion`, wave 4 | `feature.companion` when the reader opens the wardrobe or dresses the hedgehog |
| `voyage` | state | one record: "app" | `core.companion`, wave 4 | `feature.companion` when a level is higher than ever before, and when the reader has seen a cabin open |
| `cabinColours` | state | the permanent code of the cabin | `core.companion`, wave 4 | `feature.companion` when the reader paints the furniture of a cabin |
| `note` | state | a random id | `core.notes`, wave 3 | `feature.notes` when the reader marks a place or a text, writes to it or removes it |
| `dictionary` | state | the fingerprint of the file in which it is kept: the same dictionary is there once | `core.lookup`, wave 3 | `feature.lookup` when the reader adds a dictionary or removes it |
| `savedWord` | state | a random id; the same word of the same book is found before one is made | `core.lookup`, wave 3 | `feature.lookup` when a dictionary has found a word, and when the reader removes it |
| `bookNumber` | fact | the number itself: `n-` and a random UUID | `core.sessions`, wave 4 | `platform.profile` before a session or a fact of a book goes to the server for the first time |
| `bookListChoice` | state | one record: "app" | `core.sync`, wave 4 | `feature.profile`, once, when it ends the list of books that a version before 0.45 has shared |
| `signedIn` | state | `app`: there is one, and none while nobody is signed in | `platform.profile`, wave 6 | `platform.profile` when the reader signs in, and each time the device has caught up with the server; removed when the reader signs out |
| `readingSettings` | state | `app` for the reader's own, or the id of a book for what that book remembers | `core.library`, W1-38 | `feature.reader` when something is chosen, and when a book is opened for the first time |
| `playbackSpeed` | state | the id of the edition: each recording has its own | `core.library`, wave 2 | `feature.player` when a speed is chosen |
| `recordingSound` | state | the id of the edition, as above | `core.library`, wave 3 | `feature.player` when the listener skips the silences or makes the voice louder |
| `readingVoice` | state | the language, such as "bg": no voice speaks two | `core.library`, wave 3 | `feature.readaloud` when a voice or a speed is chosen |
| `ownFont` | state | the fingerprint of its first file; the others of the family join it | `core.library`, W1-44 | `feature.reader` when a font is added |
| `ownPageColours` | state | the two colours, text first: `3b2f2f-f3e9dc` | `core.library`, W1-44 | `feature.reader` when a pair is made; the one before it goes |
| `ownShelf` | state | a random id | `core.library`, wave 2 | `feature.library`: the reader makes, names, fills and removes it |
| `hint` | state | the module and the name of the hint | `shell.layers`, W1-28 | the feature whose hint it is, once it was seen |
| `look` | state | `app` | `shell.look`, W1-41 | `shell.look`, when Settings asks for it |
| `swappedPages` | state | `app` | `shell.panes`, W1-42 | `shell.panes`, when Settings asks for it |

`readingSettings` belongs to `core.library`, although only the reader's screen writes it: "Delete my reading history"
removes the record of a book that is off the shelf, and what a feature owns can be imported by nobody else.

Two more settings and one more state are older than this page and stay as they are ([`DATA.md`](../DATA.md)): `language`,
`personalSwitch` and `firstRun`. Since storage step 17 `firstRun` also says at which step a first run that is not done was left.

Every record also has its `id` and its `version`, the number of the storage step that last changed its kind. The `1` in the
samples below stands for a number that is taken when the step is merged. The samples belong together: one reader, one
book, one evening.

**How to read the tables.** "Moment" is a whole number: milliseconds since 1970-01-01 UTC. A field in *italics* may be
missing. A test, `app/test/stored-records-page.test.ts`, compares each table with its sample, and with the code
where the code has the kind already ("Which checks are code now").

### `book`

What stands on the shelf. It is a state and no fact, because a title can be corrected.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `title` | text, never empty | the shelf shows and sorts it; cleaned once, so that it is the same everywhere |
| `authors` | list of texts, empty when unknown | the shelf, the search, numbers by author |
| *`series`* | object: `name` text, *`number`* number | the order of the books of a series; 1.5 is a number too |
| *`language`* | text, a language tag such as "bg" | hyphens and letters of the page; numbers by language |
| `addedAt` | moment | a book that was never opened has no place to sort it by |
| `isOnShelf` | yes or no | a removed book keeps its title and author, and past reading its name |
| `isFinished` | yes or no | the shelf stops offering it, and `book.finished` is sent once; the fact alone would go with the history |
| *`finishedAt`* | moment | the finished books stand in the order in which they were finished; missing for one that was finished before 0.77 |
| *`wish`* | object: `since` moment, `place` number | "I want to read it": the wish ends when the place of the book is newer than `since`; `place` is the order of the reader |
| *`opinion`* | object: *`paws`* whole number 1 to 5, *`sentence`* text | what the reader thinks of a finished book, in their own words. It never leaves the device but in a backup |
| *`paper`* | object: *`startedAt`* moment | only a book of paper has it. It has no edition, no file and no place, so its beginning stands here |

```json book
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "title": "Alice's Adventures in Wonderland",
  "authors": ["Lewis Carroll"],
  "series": { "name": "Alice", "number": 1 },
  "language": "en",
  "addedAt": 1797753600000,
  "isOnShelf": true,
  "isFinished": false
}
```

### `edition`

One text or audio version of a book. The code: [`edition.ts`](../../packages/core/src/contracts/edition.ts).

| Field | Type and unit | Why it is stored |
|---|---|---|
| `bookId` | text | one book can have a text and a recording |
| `medium` | text: "text" or "audio" | which screen opens it |
| `format` | text, such as "epub" | which engine opens it, and what to call the file when it is saved out |
| *`cover`* | object: `fingerprint` text, `mediaType` text | the shelf draws it without opening the book |
| *`outline`* | object: `countingRule` whole number, `chapters` list, `contents` list | per cent of the book, minutes to its end, and the contents, all without the file |

A chapter has its length in `characters` and `words`. An entry of the contents has a `title`, its `depth`, the `chapter` and
the `charactersBefore` where it begins, and *`printedPage`* when the file knows the page of the printed book. Characters
decide where something is; words decide how long it takes.

**Of a recording** (wave 2, storage step 16) an edition has `recording` instead of the outline: `seconds`, the length;
`chapters`, each with its `title` and the second at which it `startsAt`; and `parts`, one for each sound file in the kept file:
the bytes `from` and `to`, its `mediaType` and its `seconds`. So the player opens at the place without reading the file.

```json edition
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "bookId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "medium": "text",
  "format": "epub",
  "cover": {
    "fingerprint": "548a7d6802374a46232d7a35e700c15c8f5e0febefc42a41a0328faa285c773e",
    "mediaType": "image/jpeg"
  },
  "outline": {
    "countingRule": 1,
    "chapters": [
      { "characters": 46, "words": 6 },
      { "characters": 11400, "words": 2130 },
      { "characters": 10900, "words": 2100 }
    ],
    "contents": [
      { "title": "Down the Rabbit-Hole", "depth": 0, "chapter": 1, "charactersBefore": 0, "printedPage": "1" },
      { "title": "The Pool of Tears", "depth": 0, "chapter": 2, "charactersBefore": 0, "printedPage": "15" }
    ]
  }
}
```

### `file`

The original file is on this device. That the record exists is the message: a book that came from another device, or was
taken off the shelf, has none. It is never synced.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `bytes` | whole number, bytes | the app says how much space books use without opening each file |

```json file
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "bytes": 189412
}
```

The bytes themselves are no record. `platform.storage` keeps them under the fingerprint, those of covers and own fonts too.
**Bytes are removed only when no record names them any more**, because two books can share one cover.

### `arrival`

A file on its way to the shelf. When the app is killed in the middle, the next start finds this record, finishes the
book if its bytes are whole, and otherwise says by name what did not arrive. It also stays, together with the bytes,
when a record of a refused book could not be taken back: the next start then finishes that book. A file that another
window is importing at that moment it leaves alone ("Two windows, and a crash at any moment"). All files that were
handed over together get their arrival before the first one is read, so a file that was still waiting is named too. That
of a refused file stays until the end of the import, when the reader hears of it.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `name` | text that may be empty, the file name as it was given | the only name there is before the file was opened |
| `bytes` | whole number, bytes | finds the kept bytes when the app was killed after the last of them and before their fingerprint stood here |
| `number` | whole number, the place among the files of the import, from 1 | tells which file was under way when several have that size: they are taken in this order |
| `isRefused` | yes or no | the app can end before the reader hears of a refused file: the next start names it, and gives it no bytes |
| *`editionId`* | text | which bytes to finish or to remove; missing until the fingerprint is known |

```json arrival
{
  "id": "263620b1-78c6-41db-9784-e4e2dfdebbc6",
  "version": 1,
  "name": "alice.epub",
  "bytes": 189042,
  "number": 1,
  "isRefused": false,
  "editionId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710"
}
```

### `persistenceRequest`

The browser was asked to promise that it keeps the data. It is asked once, and once more in the installed app when it said no
in the tab, because installing can change its answer ([003](003-where-the-files-of-books-lie.md), "The promise to keep the
data"). Whether it has promised is not stored: the browser says so whenever it is asked.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `askedIn` | text: "tab" or "installedApp", where it was asked last | in Firefox each time is a question to the reader |

```json persistenceRequest
{ "id": "app", "version": 1, "askedIn": "tab" }
```

### `place`

Where the reader is in an edition. The code of the `Locator`: [`locator.ts`](../../packages/core/src/contracts/locator.ts).

| Field | Type and unit | Why it is stored |
|---|---|---|
| `locator` | place | opens the book at the same sentence |
| `movedAt` | moment | the book read last stands on top; of two devices the later one wins |

A `Locator` has five fields. It has no page number, because pages change with every font, and no CFI, the usual path
into the HTML of an EPUB, because cleaning the book or replacing the engine changes that path.

| Field of a `Locator` | Type and unit | Why it is stored |
|---|---|---|
| `chapter` | whole number, from 0 in the reading order of the file | where to look; a part of a chapter that an engine cuts is not counted |
| `charactersBefore` | whole number, characters | finds the letter at once |
| `countingRule` | whole number, from 1 | says which characters count (a soft hyphen does not). After a new rule an old count is only a hint |
| `around` | object: `before` text that may be empty, `after` text that may be empty; each at most 200 characters | the words win when the count disagrees |
| `progress` | number, 0 to 1: the share of the chapter before the place | the last hint, when the words are gone as well |

In a recording (wave 2) a place has a sixth field, `secondsBefore`: whole seconds from the beginning of the recording. It alone
says where the listener is; `chapter` and `progress` stand beside it, and the characters are 0.

**A character is one UTF-16 unit,** here, in `around` and in the outline of an edition. `length`, `slice` and the
offsets of a browser count the same way, so two writers get the same number and nobody converts. A letter is one unit,
most emoji are two or more.

```json place
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "locator": {
    "chapter": 2,
    "charactersBefore": 0,
    "countingRule": 1,
    "around": { "before": "", "after": "\"Curiouser and curiouser!\" cried Alice (she was so much surp" },
    "progress": 0
  },
  "movedAt": 1798053360000
}
```

### `unshownBook`

A book that is being opened. A book can fill the memory of the browser, and then the tab ends in the middle; the browser
would open the same book again with the page, and end again. So this record is written before a book is opened and removed
once its first page is shown. A start that finds one which no window holds any more opens the shelf instead, says that the
book could not be shown, and removes the record. It says something about this device and not about the reader, so it does
not travel to another one.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `bookId` | text | the note names the book, and "Try again" opens it |

```json unshownBook
{
  "id": "0b7f6a52-3c1e-4d7a-9a4e-2f5d8c61e0b3",
  "version": 1,
  "bookId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710"
}
```

### `openSession` and `session`

One stretch of reading or listening, first while it is open, then closed. Both have the same fields. The code:
[`session.ts`](../../packages/core/src/contracts/session.ts).

| Field | Type and unit | Why it is stored |
|---|---|---|
| `editionId` | text | leads to the book, its author and its language; for time that the reader has written down by hand, always `n-00000000-0000-4000-8000-000000000000`, which is no book |
| `mode` | text: "read", "listen", "readaloud", "linked" or "gamebook" | tells reading from listening |
| `startedAt` | moment | the hour of the day; of time by hand the hour that the reader chose, since 0.80 |
| `endedAt` | moment | for the reader's own list of sessions; never used for the length. Time by hand that ends where it begins has no known hour |
| `day` | text, YYYY-MM-DD | the day on the reader's own calendar; a later journey moves no reading |
| `timeZone` | text, such as "Europe/Sofia" | explains the day |
| `utcOffsetMinutes` | whole number, minutes to add to UTC | gives the local hour without asking a clock |
| `activeSeconds` | whole number, seconds | the length: nearly every number and all growth come from it |
| `idleSeconds` | whole number, seconds | the time in which the book was open and nothing counted, also while the page was hidden |
| `from` | place | which part was read |
| `to` | place | which part was read |
| `words` | whole number, words really read; skipped ones do not count | the speed, and pages |
| `wordSeconds` | whole number, seconds | the active time on the pages of those `words`, for the speed: the page that is open at the end has time and no words |
| `audioSeconds` | whole number, seconds of the recording | how much was heard: at double speed twice `activeSeconds` |
| `playbackSpeed` | number, 1 for the speed of the recording; null when nothing was played | the average speed of listening |
| `appVersion` | text | finds what a mistake of ours has touched |
| *`continues`* | text | the id of the part before midnight; both parts count as one session |

- **Closing.** In one step of the database the fact is added and the open session removed, and only if the open session is
  still there. Then `session.ended` is sent. If it is gone, nothing is added and nothing is sent: its history was deleted
  in another window. A next start that finds an open session closes it in the same way, unless another window is still
  reading in it ("Two windows, and a crash at any moment"). Only an app that dies between the step and the event sends no
  event; no number is lost, because numbers come from the fact.
- **Midnight.** The session is closed and the next one opened at once with `continues`. So a session never spans two days.
  Days on which the book only lay open make no session: the next one then begins with today, and their idle time is not kept.

```json openSession
{
  "id": "296ba7ee-a9f5-417c-8c95-ac44b29f5e0d",
  "version": 1,
  "editionId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "mode": "read",
  "startedAt": 1798052700000,
  "endedAt": 1798053330000,
  "day": "2026-12-23",
  "timeZone": "Europe/Sofia",
  "utcOffsetMinutes": 120,
  "activeSeconds": 570,
  "idleSeconds": 60,
  "from": {
    "chapter": 1,
    "charactersBefore": 1150,
    "countingRule": 1,
    "around": {
      "before": "wn a large rabbit-hole under the hedge. ",
      "after": "In another moment down went Alice after it, never once consi"
    },
    "progress": 0.1009
  },
  "to": {
    "chapter": 1,
    "charactersBefore": 10560,
    "countingRule": 1,
    "around": {
      "before": " would be of very little use without my ",
      "after": "shoulders. Oh, how I wish I could shut up like a telescope! "
    },
    "progress": 0.9263
  },
  "words": 1760,
  "wordSeconds": 440,
  "audioSeconds": 0,
  "playbackSpeed": null,
  "appVersion": "0.1.0"
}
```

```json session
{
  "id": "296ba7ee-a9f5-417c-8c95-ac44b29f5e0d",
  "version": 1,
  "editionId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "mode": "read",
  "startedAt": 1798052700000,
  "endedAt": 1798053360000,
  "day": "2026-12-23",
  "timeZone": "Europe/Sofia",
  "utcOffsetMinutes": 120,
  "activeSeconds": 600,
  "idleSeconds": 60,
  "from": {
    "chapter": 1,
    "charactersBefore": 1150,
    "countingRule": 1,
    "around": {
      "before": "wn a large rabbit-hole under the hedge. ",
      "after": "In another moment down went Alice after it, never once consi"
    },
    "progress": 0.1009
  },
  "to": {
    "chapter": 2,
    "charactersBefore": 0,
    "countingRule": 1,
    "around": { "before": "", "after": "\"Curiouser and curiouser!\" cried Alice (she was so much surp" },
    "progress": 0
  },
  "words": 1915,
  "wordSeconds": 480,
  "audioSeconds": 0,
  "playbackSpeed": null,
  "appVersion": "0.1.0"
}
```

### `fact`

Every other dated event: each event that `shell.recorder` hears becomes one fact. `session.ended` is not among them: the
recorder sends it itself, once the `session` is stored.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `what` | text, the name of the event | any text: a fact of a later wave is then no damage to an older app |
| `at` | moment | the order of events |
| `day` | text, YYYY-MM-DD | the reader's own day, as in a session |
| `timeZone` | text | as in a session |
| `utcOffsetMinutes` | whole number, minutes to add to UTC | as in a session |
| `details` | object, what the event carried | which book, which name; the recorder needs no change for a new event |

In wave 1 `what` is `book.added`, `book.finished`, `book.removed`, `companion.renamed` or `look.changed`; wave 4 adds `reward.earned`. The name of the
hedgehog is the `companionName` below; the event only says that it changed. "Started" is the first session of a book and has no fact. A correction is a new
fact whose `details` name the wrong one.

```json fact
{
  "id": "1def0f04-0efc-4a99-a4a4-f89c43211e34",
  "version": 1,
  "what": "book.added",
  "at": 1797753600000,
  "day": "2026-12-20",
  "timeZone": "Europe/Sofia",
  "utcOffsetMinutes": 120,
  "details": { "bookId": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710" }
}
```

### `earlierGrowth`

What stays of the sessions that the reader has deleted: two sums, without a book and without a date, and the random ids of those sessions. It exists only after
"Delete my reading history"; a second deletion adds to it.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `tenths` | whole number, tenths of a growth unit | the level stays the same and never falls |
| `days` | whole number: different days with at least 60 active seconds, as in `days.active` | the finds of the sea go on (L16) |
| *`counted`* | list of the ids of the deleted sessions, since 0.21 | an older backup that brings them back does not count them twice |

**Tenths,** because until 2026-12-25 an active minute earned a whole unit, a half or a fifth, so 10, 5 or 2 tenths. A step,
twenty minutes of a day, is 300 of them, as half an hour was: what was stored before keeps its worth. Whole numbers add up
exactly. A sum of fractions such as 0.2 does not, and could end a hair below the limit of a level.

```json earlierGrowth
{ "id": "app", "version": 1, "tenths": 1385, "days": 9 }
```

### `companionName`

The name of the hedgehog. It exists only after the reader has given one: until then the app suggests one in the language of
the app, and the suggestion is not stored.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `name` | text, 1 to 24 characters as the app writes it; an older app takes any length | the reader chose it |

```json companionName
{ "id": "app", "version": 1, "name": "Quill" }
```

### `dailyGoal`

How many minutes a day the reader wants to read. It exists only after another goal than the usual 30 minutes was chosen.
It says nothing about what was read, so it stays when the history is deleted.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `minutes` | whole number, minutes, at least 1; the app offers 5 to 180 | the bar beside the hedgehog fills up to it |

```json dailyGoal
{ "id": "app", "version": 1, "minutes": 45 }
```

### `reminder`

Whether and when an Android phone reminds the reader of the book. It exists only after the reader has chosen something in Settings;
without it the phone reminds at 20:00, if the reader has allowed notifications. It says nothing about what was read, so it stays
when the history is deleted. Kotlin keeps the planned reminders themselves, with their words, in a file of the app.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `isOn` | yes or no | the reader chose it |
| `minute` | whole number, the minute of the day on the clock of the reader; the app offers 6:00 to 23:30 | the hour of the reminder |

```json reminder
{ "id": "app", "version": 1, "isOn": true, "minute": 1290 }
```

### `yearGoal`

How many books the reader wants to finish in a year. It exists only for a year for which they have chosen a number. How many are
finished is never stored: `books.finished` counts them. It says nothing about what was read, so it stays when the history is deleted.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `books` | whole number, at least 1 | "9 of 12 books for 2026" |

```json yearGoal
{ "id": "2026", "version": 1, "books": 12 }
```

### `ownShelf`

A shelf that the reader has made and named: a collection. A book can stand on several, and keeps its usual place among the started,
the finished and the wanted ones as well. The books are in the record of the shelf, not the shelf in the record of the book: their
order belongs to the shelf, and one write changes it.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `name` | text of the reader, never empty | the name of the plank. No two shelves have the same one |
| `madeAt` | moment | the shelf made last stands first |
| `books` | list of `book.id`, the first one first; may be empty | which books stand there, in their order |

```json ownShelf
{"id": "3f0c1c52-6d1b-4f6e-9a57-2f2f0d6f7a10", "version": 1, "name": "За морето", "madeAt": 1798700000000, "books": ["c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710"]}
```

### `reward`

One for each reward that was earned. It is never taken away again: extras are kept for ever, as the level is. So it stays when
the history is deleted, and because of that it does not say when it was earned. The day is in the fact `reward.earned`, which goes.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `isSeen` | yes or no | a new reward is told once, and not again after the reader has looked at it |

```json reward
{ "id": "day-300", "version": 1, "isSeen": false }
```

### `roomThing`

One for each gift that the reader has unwrapped, and for each earned reward that was put somewhere. What the levels have given is worked out from the growth, so a gift without a
record waits in its box. It says nothing about what was read or when, so it stays when the history is deleted.

| Field | Type and unit | Why it is stored |
|---|---|---|
| *`place`* | text, missing while it lies in the chest: the permanent name of a place in the room; an older app takes one that it does not know | the reader has put it there |

```json roomThing
{ "id": "mug", "version": 1, "place": "shelf-1" }
```

### `openedFinds`

One record, with the id "app". With every step the boat brings a find, and which one is known from the number of the step. It says
nothing about what was read or when, so it stays when the history is deleted.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `count` | whole number: the finds of how many steps the reader has taken out of the boat; it never becomes less | those after it still wait in the boat |

```json openedFinds
{ "id": "app", "version": 1, "count": 12 }
```

### `outfit`

One record, with the id "app": what the hedgehog wears. Which pieces there are is known from the number of finished books. It stays
when the history is deleted, and so do the pieces.

| Field | Type and unit | Why it is stored |
|---|---|---|
| *`head`* | text: the permanent code of a piece, or "none" for nothing | what the reader has chosen for the head; without it the hedgehog wears what belongs to its age |
| *`eyes`* | text: the same | the same for the eyes |
| *`neck`* | text: the same | the same for the neck |
| `seen` | whole number: how many pieces the reader has seen in the wardrobe; it never becomes less | a new one is told of once, and none is lost with the history |

```json outfit
{ "id": "app", "version": 1, "head": "beret", "eyes": "none", "seen": 3 }
```

### `voyage`

One record, with the id "app": how far this device has seen the ship grow. It says nothing about what was read or when, so it stays
when the history is deleted. It is about one device and does not go to the server.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `level` | whole number, 1 or more: the highest level ever reached; it never becomes less | the level is counted anew from the sessions each time. Should some of them be missing one day, the hedgehog stays as grown as it was, and no cabin closes |
| `cabins` | whole number: how many cabins the reader has seen open; 0 until the story of the ship was told | a new cabin is built before the eyes of the reader once, and the story is told once |

```json voyage
{ "id": "app", "version": 1, "level": 20, "cabins": 3 }
```

### `cabinColours`

One record for each cabin that the reader has painted. Its id is the code of the cabin.

| Field | Type and unit | Why it is stored |
|---|---|---|
| *`wood`* | text: the permanent code of a paint | the colour of all that is of wood there; without it each piece has its own |
| *`cloth`* | text: the same | the same for the cloth |

```json cabinColours
{ "id": "galley", "version": 1, "wood": "paint.wood.honey", "cloth": "paint.cloth.berry" }
```

### `note`

A bookmark or a highlight, and what the reader has written to it. It stays when the book leaves the shelf and when the history is
deleted: it is the reader's own work, and only the reader removes it.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `bookId` | text | the list groups the notes by book, and a tap opens the book |
| `editionId` | text | the places are counted in the text of this edition |
| `what` | text: "bookmark" or "highlight" | a bookmark is a place, a highlight is a text |
| `from` | place | where it begins; a tap leads there |
| *`to`* | place | only of a highlight: the place behind its last letter |
| `quote` | text | the words of the highlight, or how the text goes on at a bookmark; the list and the file show them without opening the book, and also when it is gone |
| *`colour`* | text: the permanent code of a colour | only of a highlight: what the reader has chosen |
| *`text`* | text | what the reader has written; without it there is only the mark |
| `madeAt` | moment | the list says when it was made |
| `changedAt` | moment | of two devices the later one wins |

```json note
{ "id": "n1", "version": 1, "bookId": "b1", "editionId": "e1", "what": "bookmark", "quote": "Reading",
  "from": { "chapter": 3, "charactersBefore": 0, "countingRule": 1, "around": { "before": "", "after": "Reading" }, "progress": 0 },
  "madeAt": 1798138900000, "changedAt": 1798138900000 }
```

### `dictionary`

A dictionary that the reader has added. Its one file holds the list of its words and then their texts, as `engine.dictionary` has
written it, and lies among the files of the books.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `name` | text | what the dictionary calls itself; Settings and the sheet of a word show it |
| `wordCount` | whole number | Settings shows it |
| `bytes` | whole number | Settings shows the size |
| `indexBytes` | whole number, bytes | where in the file the list of the words ends and the texts begin |
| `form` | text: the word of the engine for how the texts are written | a text is marked up in one of several ways |
| `addedAt` | moment | the older one answers first |

```json dictionary
{ "id": "f00d", "version": 1, "name": "English (WordNet 3.1)", "wordCount": 147859, "bytes": 11700000, "indexBytes": 2500000,
  "form": "stardict h", "addedAt": 1798138900000 }
```

### `savedWord`

A word that was looked up, for the list My words. It is written by itself when a dictionary has found it, and only the reader removes
it. Like a note it stays when the book leaves the shelf and when the history is deleted, and both texts say so.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `word` | text | as it stands in the book |
| *`headword`* | text | only when the dictionary writes it otherwise: "begin" for "began" |
| *`meaning`* | text, one line | the first meaning, so that the list can be read without the dictionary |
| `sentence` | text | the sentence in which it was looked up last; also when the book is gone |
| `bookId` | text | the list names the book, and a tap opens it |
| `editionId` | text | the place is counted in the text of this edition |
| `place` | place | a tap leads there |
| `savedAt` | moment | the latest word comes first |

```json savedWord
{ "id": "w1", "version": 1, "word": "began", "headword": "begin", "meaning": "take the first step", "sentence": "It began to rain.",
  "bookId": "b1", "editionId": "e1", "savedAt": 1798138900000,
  "place": { "chapter": 3, "charactersBefore": 3, "countingRule": 1, "around": { "before": "It ", "after": "began" }, "progress": 0 } }
```

### `bookNumber`

What the server calls a book. The id of a book comes from the bytes of its file, so whoever has the same file could find out by it what
somebody reads. A random number says nothing. This record tells whose number it is, and never leaves the device. A
session that came from another device keeps its number for ever; whoever counts asks `withKnownBooks` first.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `standsFor` | text, the id of a `book` or an `edition` | the device that gave the number knows which of its books it stands for |

```json bookNumber
{ "id": "n-3b2f7c1e-0f5a-4a57-9a39-0a9c1a2f6b11", "version": 1, "standsFor": "e1" }
```

### `bookListChoice`

What a reader answered when versions up to 0.44 asked whether the server may keep `book`, `edition` and `bookNumber`. Since 0.45 nobody is asked
and these three never leave the device. A record with the text 1 is from then: the app takes the books without a file off the shelf of
this device, they came from another one, and writes a no with the text 2, which goes along with the profile. Two answers at once: the no holds.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `isKept` | yes or no | the answer |
| `at` | moment | we have to be able to show when it was given |
| `text` | number, from 1 | 1: the text that the reader was asked with; 2: no text, the app has ended the list by itself |

```json bookListChoice
{ "id": "app", "version": 1, "isKept": false, "at": 1798138900000, "text": 2 }
```

### `signedIn`

What the device remembers of the profile on our server. It holds the key to the profile, so it never leaves the device.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `session` | text | the server knows the reader by it. It comes from the server and says nothing about the Google account |
| `since` | number, from 0 | the last change of the server that has come in, so only what is newer is asked for |
| `marks` | object with one short text under each `kind:id` | the mark of every record that both sides had in common then: what has another one has changed here, and what is missing was deleted here |
| `step` | number, from 0 | the newest storage step of the profile then. A newer app has everything once more, because it may understand more of it |

```json signedIn
{ "id": "app", "version": 1, "session": "c2Vzc2lvbg", "since": 7, "marks": { "companionName:app": "1x2y3z" }, "step": 29 }
```

### The settings

**`readingSettings`.** One form serves the reader and every book, and a field that is missing is the app's default. So a
default can improve for everyone who never chose. By S-013 of the SPEC a book remembers `font`, `size`, `lineSpacing`,
`usesPublisherStyle` and `fit`; the others belong to the reader. What is chosen in a book is written into both records. A book
that is opened for the first time gets a record of its own, with those five as they were chosen last (W1-38). From then on
a choice in another book does not change it, also in a field that is missing in its record.

| Field | Type and unit | Why it is stored |
|---|---|---|
| *`font`* | text, the name of one of our fonts or the id of an `ownFont` | each book keeps the letters chosen for it (AC-10) |
| *`size`* | number, CSS pixels | the size itself and not a step of our scale: a new scale then changes no book |
| *`lineSpacing`* | number, times the size | the page looks the same after a restart (AC-10) |
| *`usesPublisherStyle`* | yes or no | our style spoils some books, their own spoils others (AC-10) |
| *`fit`* | text: "page" or "width" | a comic is seen whole, a page of a newspaper is not (AC-59); missing: whole |
| *`margins`* | number, CSS pixels on the left and on the right | the length of a line that suits this reader (S-011) |
| *`pageColour`* | text: "paper", "sepia", "graphite", "night" or the id of an `ownPageColours` | missing: it follows the look, Graphite in the evening |
| *`columns`* | whole number, 1 or 2 | the choice on a large window; missing: as the window allows |
| *`flow`* | text: "pages" or "roll" | some would rather scroll down through the whole book than turn pages (0.62); missing: pages |
| *`usesHyphens`* | yes or no | some readers read a divided word with more effort, others want straight edges (0.50); missing: no |
| *`warmLight`* | whole number, 0 to 100 | how much of the warmest light lies over the pages (0.61): a percent and not a mark of our line, so the marks can move; missing: 0, none |
| *`turnsWithVolume`* | yes or no | some want the volume keys of the phone for the volume alone (0.88); missing: yes |

```json readingSettings
{
  "id": "app",
  "version": 1,
  "font": "source-serif-4",
  "size": 19,
  "lineSpacing": 1.5,
  "usesPublisherStyle": false,
  "fit": "width",
  "margins": 24,
  "pageColour": "sepia",
  "columns": 1,
  "flow": "pages",
  "usesHyphens": false,
  "warmLight": 50,
  "turnsWithVolume": true
}
```

This is the reader's own record. That of a book looks the same, has the id of the book, and holds only the first four
fields.

**`playbackSpeed`.** How fast a recording is played. A recording without one is played as it was recorded.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `speed` | number, times the speed of the recording | every voice wants a speed of its own (S-032) |

```json playbackSpeed
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "speed": 1.25
}
```

**`recordingSound`.** What is done to the sound of a recording. One without it sounds as it was recorded.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `skipsSilence` | yes or no | the pauses between the sentences go by faster (S-032) |
| `louderBy` | whole number, decibels | a voice that was recorded too quietly is lifted by so much; 0 leaves it as it is (S-032) |

```json recordingSound
{
  "id": "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710",
  "version": 1,
  "skipsSilence": true,
  "louderBy": 6
}
```

**`readingVoice`.** Who reads a language aloud, and how fast. A language without one is read by the voice that the device puts
first, at its own speed.

| Field | Type and unit | Why it is stored |
|---|---|---|
| *`voiceId`* | text, the device's own name for the voice | the reader hears the voice that he has chosen; on another device nobody may have that name, and then the first one speaks |
| `speed` | number, times the speed of the voice | a voice is mostly too slow for whoever knows it, and each language is followed at another speed |

```json readingVoice
{ "id": "bg", "version": 1, "voiceId": "bg-BG-default", "speed": 1.25 }
```

**`ownFont`.** The record of a font that the reader has added; its bytes lie beside those of the books. When a chosen
font is not there any more, the app takes the default. Until W1-44 this page had one file for each font; a family has several.
The kind is in the core, because `shell.import` has to know which files a record names.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `name` | text, the family as the font calls itself | what the list of fonts shows, and what a new file joins |
| `files` | list, each with `fingerprint` text, `bytes` whole number, `style` "normal" or "italic", `weight` text as in CSS | the page needs to know which file is the bold one; it uses space, as a book does |
| `hasCyrillic` | yes or no | the reader hears that a font lacks the letters of his language |

```json ownFont
{
  "id": "b0a6e9f033657ae8a47262d32fb46b7c2f79990681bf25e68358611595dfd3b2",
  "version": 1,
  "name": "My Garamond",
  "files": [
    {
      "fingerprint": "b0a6e9f033657ae8a47262d32fb46b7c2f79990681bf25e68358611595dfd3b2",
      "bytes": 84210,
      "style": "normal",
      "weight": "400"
    }
  ],
  "hasCyrillic": false
}
```

**`ownPageColours`.** Two colours. They are the id too, so `pageColour` alone says how to paint the page. There is one pair: a
changed one takes the place of the one before.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `text` | text, `#rrggbb` | the colour of the letters |
| `paper` | text, `#rrggbb` | the colour behind them |

```json ownPageColours
{ "id": "3b2f2f-f3e9dc", "version": 1, "text": "#3b2f2f", "paper": "#f3e9dc" }
```

**`hint`.** Something that is shown once.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `isShown` | yes or no | it does not come back, also after a kill |

```json hint
{ "id": "feature.reader.tap-bands", "version": 1, "isShown": true }
```

**`look`.** The look of the whole app.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `look` | text: "automatic", "glass" or "dusk" | any text, as in `look.changed`; a look that this version does not know counts as "automatic" |

```json look
{ "id": "app", "version": 1, "look": "automatic" }
```

A copy of this one word lies in `localStorage`, for the first paint: the storage answers only after it. It is written in the
moment of the choice and the record a little later, so where the two differ the app was closed in between: the copy holds, and the
record follows it (`look-copy.ts`). Without a copy the record brings it back.

**`swappedPages`.** Which side the two pages of a large window stand on.

| Field | Type and unit | Why it is stored |
|---|---|---|
| `isSwapped` | yes or no | the choice survives a restart |

```json swappedPages
{ "id": "app", "version": 1, "isSwapped": true }
```

### The 24 numbers, and the fields each comes from

"Day" is `session.day`; per book, author or language leads from `session.editionId` through `edition.bookId` to the
`book`. A number is calculated when it is asked for and never stored as the only copy. The exact rule of each is
beside its code, in `packages/core/src/metrics/numbers/`.

| Number | From these fields | In wave 1 |
|---|---|---|
| `time.read` | `session.activeSeconds`, `session.mode` | yes |
| `time.listened` | `session.activeSeconds`, `session.mode` | yes |
| `time.total` | `session.activeSeconds` | yes |
| `days.active` | `session.day`, `session.activeSeconds`: at least 60 in the day | yes |
| `days.longestRow` | as `days.active`: `session.day`, `session.activeSeconds` | yes |
| `days.currentRow` | as `days.active`: `session.day`, `session.activeSeconds`; today is an argument | yes |
| `books.started` | `session.editionId`, `edition.bookId`: different books | yes |
| `books.finished` | `fact.what` = `book.finished`, `fact.details`: different books | yes |
| `books.abandoned` | started, with neither a `book.finished` nor `book.isFinished`: `session.editionId`, `edition.bookId`, `session.day`, `fact.what`, `fact.details` | yes |
| `words.read` | `session.words` | yes |
| `pages.estimated` | `session.words` | yes |
| `speed.words` | `session.words`, `session.wordSeconds`, `session.mode` | yes |
| `speed.playback` | `session.playbackSpeed`, `session.audioSeconds` | yes |
| `sessions.count` | `session.id`, `session.continues`: parts of one count once | yes |
| `sessions.longest` | `session.id`, `session.continues`, `session.activeSeconds` | yes |
| `sessions.average` | `session.id`, `session.continues`, `session.activeSeconds` | yes |
| `hour.favourite` | `session.startedAt`, `session.utcOffsetMinutes`, `session.activeSeconds` | yes |
| `weekday.favourite` | `session.day`, `session.activeSeconds` | yes |
| `notes.made` | `fact.what` = `note.changed`, `fact.details` | 0 until notes, wave 3 |
| `book.daysToFinish` | the first `session.day` of the book: `session.editionId`, `edition.bookId`; and the first `fact.day` of its `book.finished`: `fact.what`, `fact.details` | yes |
| `book.timeSpent` | `session.activeSeconds`, `session.editionId`, `edition.bookId` | yes |
| `book.timeLeft` | `edition.outline`, `place.locator`, and the speed: `session.words`, `session.wordSeconds`, `session.mode` | yes |
| `growth.units` | `session.activeSeconds`, `session.day`, `earlierGrowth.tenths` | yes |
| `growth.level` | as `growth.units`: `session.activeSeconds`, `session.day`, `earlierGrowth.tenths` | yes |

So wave 1 cannot fill three of them: `time.listened` and `speed.playback` wait for listening, `notes.made` for notes.

### What stays when something is deleted

| Record | A book is taken off the shelf (W1-45) | "Delete my reading history" (W1-57) |
|---|---|---|
| `book` | stays, `isOnShelf` becomes no | stays; of a book off the shelf it **goes** |
| `edition` | stays without `cover` | as `book` |
| `file`, and the bytes of the book and its cover | **go**: the space is free | stay |
| `place`, `playbackSpeed`, `recordingSound`, and the book's `readingSettings` | stay: the same file finds its old place | as `book` |
| `session` | stays | **goes** |
| `fact` | stays, and `book.removed` is added | **goes**, but `companion.renamed` and `look.changed` stay |
| `bookNumber` | stays | **goes**: only a book of which something was sent has one |
| `openSession` | is closed first | **goes**; reading on begins a new one |
| `earlierGrowth` | – | grows by the units and the days of the deleted sessions, the open one too, and names them in `counted` |
| `ownShelf` | stays without the id of the book | stays: no book off the shelf is named there |
| all others | stay | stay |

- **Undo needs no record.** Nothing is written until its six seconds are over, so a kill leaves the book whole. When the
  same file is added again, `isOnShelf` becomes yes and `addedAt` is new; everything else is found by its id.
- **All 24 numbers are the same after a book was removed,** because everything they come from stays, the outline too.
- **A finished book stays finished,** because `isFinished` is no fact. A reader can say "finished" and "not finished" by hand too. Read again after a deletion, it counts as started
  and never as abandoned. `books.finished` does not count it and `book.daysToFinish` has no answer, because
  `book.finished` is not sent a second time.
- **The list of facts that stay is the short one.** A fact that a later wave invents goes with the history unless its task
  decides otherwise: forgetting to decide then deletes too much and never keeps what a reader wanted gone. For the same
  reason a session or fact that this version cannot read goes too.
- **It is one step of the database,** the sum included: all or nothing. It is the only exception to "facts are only added".
  Facts are deleted there, but still never changed. `app/test/deleted-history.test.ts` compares the code with this table and
  asks the same of every new kind.
- **It holds the shelf meanwhile,** like an import, and does not wait for one: an import may be bringing back the very book whose
  records go, and would leave it without its edition. The reader then hears that books are being added.
- **When there is growth to add, a damaged sum is written over.** Its growth is lost already, and it must not keep the history.
  A sum that a newer app has written is not: then nothing is deleted, and the reader hears `RECORD_NEWER`. When nothing was
  earned, the sum is not touched and stops nothing.
- **A session that this version cannot read goes with its growth,** because nobody can count it. One that a newer app has
  written is there only while an old window is still open beside an updated one. The level then falls, but by no
  more than those sessions have earned.
- **A book that cannot be read stays,** because nobody can tell whether it is on the shelf, and so do its edition and its
  place. An edition that cannot be read does not name its book: it goes when it has the id of a book off the shelf, or when
  no book stays that it could belong to. An edition or a place without any book goes, because no later deletion would find it.
- **The day itself** begins again: who reads on after deleting can earn the step of that day a second time,
  and the day counts twice in `days`. Preventing it would mean to store the day.
- **`days.active` and the other numbers begin again.** `days` serves only the finds; no list of numbers shows it, or the
  reader would see a trace of what was deleted.

### Two windows, and a crash at any moment

**Whose record is it?** An `openSession`, an `arrival` or an `unshownBook` that is found at a start is left over from a crash,
or belongs to another window that is still busy with it. The record cannot tell which. Closing a session that somebody still reads
in would lose the rest of it without a word: the first fact of an id stays, so the longer one is dropped. The browser
knows which windows live, so it is asked. For a session:

1. A window takes a lock of the browser, named after the id of its session, before it writes the record, and holds it until
   the record is removed. The browser frees the lock when the window is gone, however it went.
2. A start closes a session only when it gets that lock at once, and holds it while it does so. A session whose lock is
   taken is left alone. With the lock in hand it reads the record again, because the other window may have finished since
   the records were listed. A record that is gone needs nothing more.
3. A window that finds its open session gone, because the history was deleted, there or in another window, never writes that id
   again, neither as an open session nor as a fact. Looking and writing are one step of the database, for each save as for
   the closing: between two steps a deletion would fit. Who is still reading then begins a new session with a new id. A
   session that the storage has refused so far has no record that could be gone. So a window also counts its own deletions;
   of one in another window such a session does not learn (`DECISIONS.md`, 2026-12-24, W1-57).

**An import holds one lock for all of it,** not one for each arrival (W1-20). Two windows can bring the same file, or two
books with one cover, and when one of them fails it takes back what it wrote: with a lock for each arrival it would take
the records and the bytes of the other window too. So one window at a time imports, and the next one waits. The start
takes the same lock before it lists the arrivals, so each that it finds is left over; when the lock is taken, it leaves
all of them to a later start. Whoever keeps or removes bytes or takes a book off the shelf (W1-45) holds this lock as well.

The lock is `navigator.locks` (Web Locks), which is older than every browser we support (MDN, read on 2026-12-23).
It lives in `platform.storage` as `claim`, and the step "only if the open session is still there" as `turnInto`; W1-25 has
added both. W1-25 tests two windows with a session: one that is still busy, and one that finishes after the start has
listed the record and before it has the lock. W1-20 tests two windows that import at once, and a start beside an import.
W1-57 tests a history that is deleted in one window between the last save and the closing in another.

**What is written first?** An event is heard in the background: `send` returns before `shell.recorder` has added the
fact. So the order comes from the bus, which lets features hear an event only after every shell module is done with it.

- **Finishing.** `feature.reader` sends `book.finished`, the recorder adds the fact, and only then `feature.library`
  hears the event and stores `isFinished`. A crash in between cannot lose the fact: the event is sent again when the end
  is next reached. The fact may then stand twice, which changes nothing, because `books.finished` counts different books
  and `book.daysToFinish` takes the first one.
- **Adding and removing.** The `book` is stored, then the event is sent; when a book was added, the `arrival` is removed
  last. A crash in that moment can leave out the fact, or double that of an added book. No number comes from these two
  facts, and what the app needs stands in `addedAt` and `isOnShelf`.

### What a backup takes along

Decided and built with `feature.backup` (0.21, 2026-12-26). The table in the code is `carried-kinds.ts`; `app/test/backup.test.ts`
asks about every new kind. All of it comes in as one step of the database, after the files are on the device and proven.

| Kind | When it is on the device already |
|---|---|
| `session`, `fact`, `bookNumber` | the one here stays: neither ever changes under its id |
| `earlierGrowth` | both are joined, see below |
| `book` | the one here stays, but on the shelf or finished in one of the two means so in both. A wish, an opinion, a day of finishing and a book of paper that only the backup knows come along |
| `edition` | the one here stays, and gets the cover, the outline or the recording that it lacks |
| `file`, `dictionary` | the one here stays. A new one comes only with its bytes |
| `place`, `note` | the later one, by `movedAt` and `changedAt` |
| `savedWord` | the one here stays |
| `reward`, `hint` | seen in one of the two is seen |
| `openedFinds`, `voyage`, and `seen` of `outfit` | the larger number |
| `roomThing` | the place of the backup, unless something else stands there: then it waits in the chest |
| `ownFont` | the files of both |
| `ownShelf` | the name of the backup, and the books of both |
| `firstRun` | done in one of the two is done, so whoever restores is not greeted as a new reader |
| what the reader has chosen: `companionName`, `outfit`, `cabinColours`, `dailyGoal`, `reminder`, `yearGoal`, `readingSettings`, `playbackSpeed`, `recordingSound`, `readingVoice`, `ownPageColours`, `look`, `language`, `swappedPages`, `personalSwitch` | the one of the backup, because whoever restores wants it back |

**Left behind:** `openSession` and `arrival`, the unfinished work of one device, and `persistenceRequest` and `unshownBook`, which are about
one browser, and `bookListChoice`, which holds for the profile in which it was given. `signedIn` stays too: it holds the key to the profile. No key of the reader ever goes along.

**A book without its file** stays on the shelf, with all that belongs to it. The same file, added again, has the same id and finds
everything at its place.

**No hour counts twice.** A backup from before a deletion brings the deleted sessions back, and `earlierGrowth` has them already. So
"Delete my reading history" also writes `counted`: the ids of the sessions that the sum stands for. They are random and say nothing of a
book or a day. Whichever of them is there again leaves the sum (`joinGrowth` of `core.companion`). Two sums that name different sessions
add up; of two that share some the larger one counts, and so it is with a sum from before 0.21, which names none. Restored once or
twice, on the device that made it or on an empty one, the growth is the same (AC-38, IN-9).

### The number of the device

No record holds one, and the backup of 0.21 needs none: an id is random, so the sessions of two devices never have the same one. Should
the sync want to say on which device something was read, `session`, `fact` and `place` get the optional field `deviceId`, and **a missing
number means "this device"**. A new optional field needs no storage step (`PLAN.md` §5), so nothing has to be prepared.

### A record of a newer version

It happens: an old tab stays open beside a new one, or a backup comes from a newer app.

- **A new field** in a known version is ignored and kept, at any depth. It goes into a backup and back untouched.
- **A higher version** is not guessed at: `RECORD_NEWER`. The record is not shown, not counted and never overwritten,
  and the reader is told to update. One such record hides no other.
- **An older version** passes through the later storage steps when it is read. A fact is read in the new form and stays
  stored in the old one.

### What the prototype confirmed and corrected

After each turn the engine tells the chapter and the first letter on the page. The characters before it and the words
around it are read from there. W1-02 tried this on a real phone on 2026-12-23
([002](002-how-a-page-of-a-book-is-shown.md)): the words find the place, and a page can always begin with the saved
sentence. The five fields stayed as they are. The details:

| Detail | What holds | Where it is written |
|---|---|---|
| which characters count | all of the text but soft hyphens | rule 1, in `core.text` (W1-12) before W1-30 |
| how many words around | about 40 characters before and 60 after; the check allows 200 | a constant of `core.locator` |
| what the place points at | the beginning of the sentence in which the page begins, no longer the first letter of the page; for a very long sentence see 002, point 5 | `engine.pages` (W1-23), by answer 4 |
| `chapter` when a long chapter is cut into pieces | the chapter of the file | nowhere else: the pieces are the engine's own business |

### How many bytes a year of reading takes

Taken for a keen reader: three sessions every day, 50 new books a year with 40 chapters each, in Bulgarian, whose letters
take two bytes. As JSON text:

| What | How many | Bytes each | Bytes a year |
|---|---|---|---|
| `session` | 3 × 365 = 1,095 | 970, of them 400 for the words around two places | 1,060,000 |
| `edition` | 50 | 400 + 40 chapters × 35 + 40 entries × 105 = 6,000 | 300,000 |
| `fact` | 50 × 3: added, finished, removed | 250 | 37,500 |
| `book`, `file`, `place`, `readingSettings` | 50 of each | 270 + 100 + 380 + 210 = 960 | 48,000 |
| **Together** | | | **about 1.4 MB** |

A browser needs more for the same. Measured on 2026-12-23 in Chromium on Linux with made-up sessions of this form: 1,095
of them take 1.8 MB and are read in 17 ms; ten years, 10,950 sessions, take 16 MB and are read in 0.5 seconds. With the
same surplus for the rest, a year of reading takes **about 2.5 MB**. The files of those 50 books take almost four times
as much, if each is as small as the plain "Alice" (190 KB): the books fill the storage, not the history. An
`openSession` is one record that is written over, so it adds nothing.

Measured again with the storage and the count that the app has now (W1-25, the same day, the same browser, a machine busy with
other work): sessions as `core.sessions` makes them, with other words in each, read after the browser was closed and opened
again. One year takes 1.9 MB and is read in 0.05 seconds, ten years take 8.9 MB, of 11.2 MB as JSON, and are read in 0.2
seconds. The browser packs old records together at a time of its own choice, so between 9 and 16 MB may lie on a device. A
real phone was not measured before W1-30 released the forms. It still has to be; a later storage step can change a form.

### Which checks are code now

| Sample | Checked by | Why |
|---|---|---|
| book, edition, file | the kinds of `core.library` | W1-10 has built them |
| open session, session, fact | the kinds of `core.sessions` | W1-22 has built them |
| place | the kind of `core.locator` | W1-16 has built it |
| unshown book | the kind of `feature.reader` | W1-28 has built it |
| earlier growth | the kind of `core.companion` | W1-57 has built it |
| arrival, persistence request | the kinds of `shell.import` | W1-15 has built them |
| the `Locator` in a place, an open session and a session | its schema in `core.contracts`, which also has the fields of an edition and of a session | engines, recorder and statistics all need these forms, so they belong to the module that every layer shares |
| all others | their table on this page, field by field | each belongs to one module of a later task. A schema in `core.contracts` now would be a second home for it |

A later task copies its table into a `defineRecord` or `defineFact` and its sample into the saved copy of its storage
step. From then on the code is the home of that kind, and [`DATA.md`](../DATA.md) lists it. A field that is added later
stands in the code and in `DATA.md`, not here.

### What was considered and not taken

- **A random id for a book.** Two devices that add the same file would have two books to join, and an import repeated after
  a crash would make a second one.
- **Fields of a removed book copied into each fact.** The title would stand in a thousand places and could not be corrected.
- **A kind for each sort of fact.** Every new event would need a storage step, and an older app could not even keep it.
- **`earlierGrowth` as a fact.** Several sums would show how often, and by their order when, somebody deleted.
- **Stored sums for each day.** They hold days and minutes, so they are a second history. In wave 1 nobody shows a number;
  until a measurement asks for more, `core.metrics` keeps its sums in memory. If they are ever stored, W1-57 deletes them.
- **Growth lines and saved page breaks:** waves 4 and 3 (`WAVE-1.md` §7). The first follow from the sessions.

## Consequences

- **Easier:** no task of the wave has to invent a record; a new event, format or setting is a value or an optional
  field; after a crash or a second import every number is the same.
- **Harder:** everything is calculated from sessions, so `core.metrics` has to be quick with some thousands of them.
- **To be checked:** each kind against its table by the task that builds it; two windows by W1-20 and W1-25; the bytes
  on a real phone by W1-25, before the forms are frozen, because W1-03 did not count them.
- **Two lines of the approved module list become longer** when their task is built. `feature.library` also needs
  `core.locator`, because the shelf is sorted by `place.movedAt` (W1-27). `shell.recorder` also needs `core.companion` for
  the sums that stay, `core.library` and `core.locator` for the books off the shelf, and `shell.import` for the hold of the
  shelf (W1-57, answer 1 below).
- **Later waves change it by one step each:** a place in a recording is a second form of the `Locator` with seconds
  instead of characters (wave 2). `outline` gets a sister for the length of a recording, an optional field. A recording
  made of many files needs a rule for its fingerprint. Shelves that a reader names himself are an optional field of the
  `book`.
- **We decide again** when a place is not found by its words in a real book, or when the storage plan of
  [003](003-where-the-files-of-books-lie.md) does not hold.

### What Moni answered about deleting

Asked on 2026-12-23, answered the same day with "И трите да" (yes to all three):

1. After "Delete my reading history" nothing is left of a book that was **taken off the shelf earlier**: its title and place
   say what was read, and nothing shows them any more.
2. The place of a book **on** the shelf stays, and with it the moment it last moved and whether the book is finished. The
   question of the button says so.
3. The number of **days with a book** stays as a bare number, like the units, so that the finds of the sea (L16) go on.

Taking a book off the shelf deletes no history: its hours, its days and that it was read all stay. Only the button deletes them.
