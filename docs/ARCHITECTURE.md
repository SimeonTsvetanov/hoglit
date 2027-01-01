# Hoglit — architecture and maps

> Approved by Moni on 2026-12-21 · moved here from the forge repository, `reports/reader-app/ARCHITECTURE.md`.

Status: **choices approved by Moni, 2026-12-21** (§12), before any code. What is built since then:
[`MODULES.md`](MODULES.md).
Decisions this follows: `DECISIONS.md`. Research behind it: the reports in the forge repository's `reports/`.

- **A built module describes itself**, in the manifest in its folder. **`architecture/modules.mjs`** is the approved
  plan: the only source for the modules that are not built yet. A built one may not contradict its line there; until
  its wave is finished it may do less, and `MODULES.md` names what is still to come.
- **`pnpm generate`** joins the two into one list, checks it (no cycles, nothing points upwards, no feature needs a
  feature, no module needs one built later) and writes [`MODULES.md`](MODULES.md), [`EVENTS.md`](EVENTS.md),
  [`DATA.md`](DATA.md), [`ERRORS.md`](ERRORS.md), `architecture/mind-map.html` and the two marked blocks of this page.
  `pnpm generate --check` fails when one is stale. Edit the source, never a generated text.

## 1. The whole app on one page

<!-- gen:mind -->
```mermaid
mindmap
  root((Reader app))
    Core
      contracts
      locator
      text
      pagebreak
      library
      sessions
      metrics
      companion
      items
      notes
      lookup
      rewards
      entitlements
      sync
      convert
      gamebook
    Platform
      storage
      files
      net
      media
      voice
      system
      keys
      window
      identity
      profile
      billing
      analytics
      ads
    Engines
      books
      epub
      fb2
      mobi
      plain
      narrator
      office
      pdf
      chm
      djvu
      comic
      audiofile
      pages
      fixed
      marks
      player
      speech
      backup
      convert
      dictionary
      stage
      jobs
      ai
    Shell
      registry
      events
      recorder
      import
      panes
      layers
      look
      reading
      sound
      motion
      daylight
      emblems
      words
    Features
      library
      reader
      player
      nowbar
      onboarding
      settings
      help
      notes
      search
      lookup
      readaloud
      about
      backup
      companion
      reminder
      catalogues
      pro
      profile
      sync
      kosync
      readlisten
      stats
      rewards
      converter
      noteexport
      aikeys
      aivoice
      gameplay
      gamemaker
    Edge
      licence
      profile
      relay
```
<!-- /gen:mind -->

Dependencies point one way:

```mermaid
flowchart BT
  core["Core<br/>pure rules"]
  platform["Platform<br/>device and services"]
  engine["Engines<br/>files, pages, sound"]
  shell["Shell<br/>switches, events, screens"]
  feature["Features<br/>what the user sees"]
  edge["Edge<br/>one small server"]
  platform -->|uses| core
  engine -->|uses| platform
  shell -->|uses| engine
  feature -->|uses| shell
  edge -->|uses| core
  platform -.->|HTTPS| edge
```

## 2. The six rules that keep it modular

1. **One door per module.** A module is one folder with one door, its `index.ts`. A kit has a named door,
   and in `packages/platform` a body has one too (PLAN §3). Nothing else in the folder can be imported
   from outside; `pnpm structure` holds it.
2. **Features never import features.** They talk through events (§4) and slots. The hedgehog hears
   `session.ended`; the reader does not know that a hedgehog exists.
3. **Engines and platform code sit behind our own interfaces.** Swapping the EPUB engine or going
   from web to native replaces one implementation and touches no screen.
4. **Books are stored as the original file.** Every engine reads the original; nothing is converted
   on import. A better engine later improves old books too.
5. **Places are never page numbers.** A place is a `Locator`: chapter, progress inside it, and the
   words around it. It survives a new font, screen, engine or converted file.
6. **Record first, show later.** Facts are written in the background from the first version, whether
   or not a screen shows them. Numbers are calculated from facts and never stored as the only copy.
   A screen, the hedgehog, a widget or a future feature asks for a number by name (§5).

### What a module folder looks like

```
app/src/features/notes/
  README.md      what it does, what it listens to, how to remove it (≤ 40 lines)
  index.ts       the only door: exports the manifest
  module.ts      the manifest itself
  state.ts       its data and actions
  ui/            its components
  words/         en.json · bg.json
  *.test.ts
```

```ts
export const featureNotes = defineModule({
  id: "feature.notes",
  wave: 3,
  what: "Bookmarks, highlights, notes; export to a file",
  needs: ["engine.marks", "platform.storage", "platform.files"],
  switchedOff: { by: ["release"], readerNotices: "No highlights or notes; existing ones stay saved" },   // see §3
  emits: ["note.changed"],
  hears: {},
  slots: { "reader.selection": () => import("./ui/selection-actions.tsx") },
  settings: { place: "reading", load: () => import("./ui/settings-section.tsx") },
  menu: { place: "notes", label: "menu.notes", opens: "main.notes" },
  publicWords: { sentence: "public.sentence", questions: [] },
});
```

The fields are defined in `packages/core/src/contracts/manifest.ts`; that file wins over this example.

How the code is written, documented, checked and extended — the sockets, their test kits, the module card and
stage 0 — is in `PLAN.md` (approved 2026-12-22).

### Recipes

| To… | Touch | Leave alone |
|---|---|---|
| Add a book format | one folder in `engines/formats`, one line in the registry, sample files | reader, library, sync |
| Remove a feature | its line in the registry, then its folder | everything else; the build must stay green |
| Replace the EPUB engine | the implementation behind `BookOpener` and `PageRenderer` | saved places, notes, screens |
| Add a language | its code in `APP_LANGUAGES`; one `<lang>.json` per module and its line in `defineWords`; the compiler lists what is missing | components |
| Add a statistic | one file in `core.metrics`, one line in its list | recording, screens, other statistics |
| Show a statistic somewhere new | the screen: `measure('time.read', records, { days })` | `core.metrics`, recording |
| Move a feature between Free and Pro | one row in `core.entitlements` | the feature itself |
| Add a voice or AI provider | one adapter in `engine.speech` or `engine.ai` | screens and jobs |

## 3. Four different switches

| Switch | Set by | When | Example |
|---|---|---|---|
| **Build** | us | the code is not in the app at all | ads: no SDK, no network call |
| **Release** | us | shipped but asleep, or turned off after a problem | gamebook maker before it is ready |
| **Pro** | the purchase | checked by `core.entitlements`; trials counted there | sync, note export |
| **Personal** | the user | in Settings, at once | hedgehog, reminder, sounds, statistics |

A CI test starts the app once per switchable feature with that feature off. Reading a book must
still work every time. That test is what makes "easy to switch off" true rather than hoped for.
One exception: with `engine.epub` off, the only format of wave 1, the shelf stays and says why the book
does not open (`DECISIONS.md`, 2026-12-23, wave 1, answer 7).

## 4. Every module

[`MODULES.md`](MODULES.md) lists every module of every layer: whether it is built or planned, what it does, what it uses,
sends and hears, and what stops when it is switched off.

### Events

Engines and platform code receive the bus as an argument; they never import the shell.

[`EVENTS.md`](EVENTS.md) lists every event, who sends it and who hears it.

## 5. The data

```mermaid
erDiagram
  BOOK ||--|{ EDITION : "exists as"
  EDITION ||--|| FILE : "is stored in"
  EDITION ||--o| PLACE : "remembers"
  EDITION ||--o{ NOTE : "carries"
  EDITION ||--o{ SESSION : "was read in"
  BOOK ||--o| PAIR : "links text and audio by"
  SESSION ||--o| GROWTH : "earns"
  GROWTH }o--|| HEDGEHOG : "adds up to"
  HEDGEHOG ||--o{ ITEM : "owns"
```

| Record | Holds | Synced | In the backup file |
|---|---|---|---|
| Book | title, authors, series, language, shelves | yes | yes |
| Edition | text or audio, format, length, cover, chapter list | yes | yes |
| File | the original file in OPFS, with a fingerprint | **never** | user's choice |
| Place | latest `Locator` per edition, time | yes | yes |
| Note | `Locator`, kind, colour, text | yes | yes |
| Session | one closed reading or listening session, all fields below | yes | yes |
| Fact | any other dated event: book added, finished, removed; note made; level reached. "Started" is the first session of a book | yes | yes |
| Pair | which text and audio belong together, and how exactly | yes | yes |
| Growth | one line per finished session; the hedgehog is **computed** from these lines | yes | yes |
| Item | item codes, room layout, the hedgehog's name | yes | yes |
| Job | long work and its finished parts | no | no |
| AI key | the user's own key | **never** | **never** |
| Settings | theme, fonts, switches | per device, some shared | yes |

Every field of the records of wave 1, who writes it, why, and what stays when something is deleted:
[`adr/001-what-a-reader-keeps.md`](adr/001-what-a-reader-keeps.md). Shelves and pairs come with later waves.

**Growth is a list of facts, not a number.** Two phones that were both offline simply join their
lists, so no growth is lost or counted twice. `core.companion` calculates the level from the list,
which also means the curve can be tuned later without breaking anyone's hedgehog.

### Statistics: everything is recorded from the first version

Three parts that do not know each other:

| Part | Job | Never does |
|---|---|---|
| `shell.recorder` | holds the running session, hears events, and appends sessions and facts to storage | calculates or shows |
| `core.metrics` | turns facts into one number or one series, by name | stores or shows |
| `feature.stats`, `feature.companion`, widget, export… | ask for numbers by name | read facts directly |

**What one session holds:** id, edition, mode (`read`, `listen`, `readaloud`, `linked`, `gamebook`),
start and end time, the local day and time zone at that moment, active seconds, idle seconds,
`Locator` from and to, words and the seconds spent on them, audio seconds passed, playback speed, app version, format version of
the record. It is saved every 30 seconds while open, so a crash loses at most half a minute. Which
device it was is not stored: a backup does not need it, because every session has a random id. If the sync does, a missing number means
this device ([`adr/001-what-a-reader-keeps.md`](adr/001-what-a-reader-keeps.md), "The number of the device").

**Rules**

- Facts are only added. A correction is a new fact that points at the old one. The one exception is "Delete my reading
  history": it deletes them, in one step, and still changes none.
- The local day is stored, not recalculated, so travelling never moves yesterday's reading.
- Derived daily sums are a cache for speed. Deleting the cache must give the same numbers again;
  a test proves it.
- A removed book keeps its sessions, title and author, so totals never go down.
- A fact that was not recorded cannot be recovered later. When in doubt, record it.
- Everything stays on the device, in the backup, and in the profile on our server after sign-in. None
  of it goes to analytics. Settings has "Delete my reading history" from wave 1 on, before the app
  records the first session (`DECISIONS.md`, 2026-12-23, privacy).
- Recording is not a Pro feature and has no switch in the release registry. Pro only decides which
  numbers a screen may show.

**What one metric looks like** (an illustration of the contract, not final code):

```ts
export const timeRead = defineMetric({
  id: 'time.read',
  version: 1,
  unit: 'seconds',
  by: ['day', 'week', 'month', 'year', 'total', 'book', 'author', 'language', 'hour', 'mode'],
  from: ['session'],
  add: (sum, session) => sum + session.activeSeconds,
});
```

**First set, all in wave 1:** `time.read`, `time.listened`, `time.total`, `days.active`,
`days.longestRow`, `days.currentRow`, `books.started`, `books.finished`, `books.abandoned`,
`words.read`, `pages.estimated`, `speed.words`, `speed.playback`, `sessions.count`,
`sessions.longest`, `sessions.average`, `hour.favourite`, `weekday.favourite`, `notes.made`,
`book.daysToFinish`, `book.timeSpent`, `book.timeLeft`, `growth.units`, `growth.level`.

"Pages" is an estimate from words (a reflowable book has no fixed pages) and is labelled so.

**Which numbers are free (R7).** Every number is recorded for everyone; the tier only says which screens may show
it. Everything the home screen and the room show is free.

| Tier | Numbers |
|---|---|
| Free | `time.read`, `time.listened`, `time.total`, `days.active`, `days.longestRow`, `days.currentRow`, `books.started`, `books.finished`, `pages.estimated`, `hour.favourite`, `notes.made`, `book.timeLeft`, `growth.units`, `growth.level` |
| Pro | `speed.words`, `speed.playback`, `words.read`, `sessions.count`, `sessions.longest`, `sessions.average`, `weekday.favourite`, `books.abandoned`, `book.daysToFinish`, `book.timeSpent` |

`book.timeLeft` uses the reading speed inside, but shows only the time; the speed itself is a Pro number. The split
follows F9 and is confirmed number by number in SPEC. `growth.level` is the highest level ever reached (R1).

Storage uses IndexedDB for records and small settings, and OPFS for files. The forge keeps small settings in
`localStorage`; here they are records like all others, so nothing is kept in `localStorage` alone (`DECISIONS.md`, 2026-12-23,
wave 1, answer 1). It holds one word, a copy of the chosen look, because the first paint cannot wait for IndexedDB. The forge's library Dexie is not used either (`DECISIONS.md`, T-24). SQLite-WASM is not needed
at this size of data.

## 6. How the important things happen

### Opening a file

```mermaid
sequenceDiagram
  participant U as User
  participant L as Library
  participant I as Import
  participant R as Registry
  participant E as Format engine
  participant S as Storage
  U->>L: picks or shares a file
  L->>I: the files
  I->>S: a note that this file is on its way
  I->>R: which engine knows these bytes?
  R->>E: load only that engine
  E-->>I: title, cover, or a clear reason
  I->>S: keep the original and the cover, then the records
  I-->>L: an answer for each file, and book.added
  L-->>U: the book is on the shelf
```

The note, an `arrival`, goes when the file has its answer. After a crash the next start finds it and can finish the book.
Nothing else is kept of a file that no engine opens.

Files are recognised by content, not by name. The manifest of a format engine says which files it knows. The
registry reads the first 4 KB of the file, asks every engine, those that are off too, and loads only the one that
knows it. Otherwise it says why there is none: nobody knows the file, the engine that does is switched off or did not
load, or the file cannot be read. Limits on unpacked size and entry count protect against ZIP bombs. A DRM file gets
its own message: what it is and why it cannot open.

### Making a page

1. The engine hands one chapter to `engine.pages` as a document in a sandboxed frame.
2. Our theme, font and `lang="bg"` are applied. Soft hyphens are added where the browser has no
   Bulgarian dictionary (iPhone).
3. When a saved sentence has to stand first, the engine asks `core.pagebreak` where to set a break, and sets it. Then the
   browser lays the chapter out in columns, one column per page. The page begins exactly with the sentence, and the
   page before it may be shorter (`DECISIONS.md`, 2026-12-23, wave 1, answer 4).
4. From wave 3, a rule in `core.pagebreak` looks at the end of each page. If the last sentence started within
   two lines of the bottom, it moves to the next page, unless that would leave the page less than a third full.
5. From wave 3, together with that rule, break positions are saved per chapter and per text setting, so the next
   opening is one step (`DECISIONS.md`, 2026-12-23, wave 1, answer 17).

**Tested before writing this (Chromium only).** Script: `reports/reader-app/spikes/sentence-breaks/run.cjs`
in the forge repository, 360 × 640, 18 px text, two-line tolerance, generated Bulgarian-like paragraphs:

| Chapter | Pages before → after | Page ends inside a sentence | Time | Time at 4× slower CPU |
|---|---|---|---|---|
| 30,000 characters | 38 → 39 | 31 → 9 | 36 ms | 302 ms |
| 80,000 characters | 99 → 103 | 81 → 24 | 214 ms | 1,359 ms |

So sentence-aware pages work on top of ordinary browser columns and do not need a layout engine of
our own. Long chapters are too slow to do at once, so a long chapter is laid out in pieces. That was
measured on 2026-12-23 with real books on one phone: [ADR 002](adr/002-how-a-page-of-a-book-is-shown.md).
Still untested: Safari and a slow phone. The spike used `Intl.Segmenter`; the app finds sentences by a rule of
its own, in `core.text` (`DECISIONS.md`, 2026-12-23, W1-12).

### Read ⇄ Listen

| Exactness | When | What the button does |
|---|---|---|
| Sentence | the EPUB carries its own audio timing (Media Overlays) | continues at the same sentence |
| Chapter | the chapter lists match | same chapter, proportional place inside it |
| Whole book | nothing matches | the same percentage, marked "about here" |

The user confirms the pair once. A short "Continuing at chapter 7" message always offers Undo.

### From reading to growth

```mermaid
flowchart LR
  A[Reader or player] -->|touches, turns, closing| B[Recorder stores the session]
  B --> M[core.metrics answers any screen]
  B -->|session.ended, active minutes| C[Growth line]
  C -->|sum and daily curve| D[Level, gift and currency]
  D -->|companion.grew| E[Water rises, the gift falls]
```

The reaction appears only after the book is closed, never on a reading page.

### The hedgehog's room

One tap on the hedgehog opens it. The room is a view of facts that already exist; it stores only which item stands
where.

| The room asks | For |
|---|---|
| `core.metrics` | books finished, days this month, today's minutes, level: every object that shows a number |
| `core.items` | what an item code is, where it may stand, what it does |
| `shell.daylight` | the real part of the day, from the phone's clock and time zone, never from its location |

- **An object is a small folder:** its picture, the name of one metric or none, one sentence for the panel, one screen
  to open. Adding an object changes no other object.
- **An item has one permanent code**, never renamed or reused. A profile stores codes, never pictures.
- **The light is not the look.** The look is chosen by the reader; the light in the room follows the real clock.
- Opening another screen goes through the registry, so the room works when `stats` or `player` is switched off: the
  object stays and its button is not shown.

Full design, item rules and what the profile on our server holds:
forge report `Reader app room, items and profile.md`.

### The profile on our server

| Who | What is kept there |
|---|---|
| Everyone who signs in, free | hedgehog name, level facts, item codes, room, statistics facts with book titles |
| Pro | also places, highlights and notes on every device |
| Nobody | real name, email, password, book files, AI keys |

```mermaid
sequenceDiagram
  participant A as App
  participant G as Google or Apple
  participant W as Our Worker
  A->>G: sign in
  G-->>A: signed proof of who this is
  A->>W: the proof
  W->>W: check the signature, scramble the account number
  W-->>A: session
  A->>W: changes since last time
  W-->>A: changes from other devices, granted items
```

1. The phone is the first copy. The app works without a connection and without signing in;
   `platform.profile` keeps a queue and sends it later.
2. Changes are lists of facts, so `core.sync` joins them from several devices. Nothing overwrites a list.
3. For the place in a book the latest wins, with a "Back to where this phone was" button.
4. **New phone:** sign in, and the hedgehog, room and statistics are back. Books stay on the device where they are (DECISIONS
   2026-12-27): a book is on the new phone once its file is added there, and it is recognised by its fingerprint.
5. Level gifts are worked out on the phone, without the server (R2). Special items are granted only by the server.
6. The database is created with the EU setting, which cannot be added later.

What is stored, sizes, cost and risks: forge report `Reader app room, items and profile.md` §4 and §5.

### Pro

```mermaid
sequenceDiagram
  participant A as App from Google Play
  participant P as Google Play
  participant W as Our Worker
  participant S as Website
  A->>P: buy Pro
  P-->>A: purchase token
  A->>W: check the token
  W->>P: is it real and not refunded?
  W-->>A: signed Pro pass
  Note over A,W: works without signing in
  A->>W: later, if signed in: link to a hashed account
  S->>W: the same account asks for Pro
  W-->>S: signed Pro pass
```

- The pass works offline and is renewed quietly when there is a connection.
- The Worker keeps a hashed account id, the purchase reference and its state. No name or email.
- **iPhone:** guideline 3.1.3(b) allows features bought on another platform "provided those items
  are also available as in-app purchases within the app"
  ([Apple](https://developer.apple.com/app-store/review/guidelines/), read 2026-12-21). Pro bought on
  Android can therefore work on iPhone, as long as the iPhone app also sells the same Pro.

### The user's own AI

1. The key is added and tested in Settings. It stays on that device, outside sync and backup.
2. Before starting, the app shows how much text will be sent, to whom, and an estimated cost.
3. The work is cut into parts and each finished part is saved. Closing the app loses nothing.
4. Gamebook output must pass `core.gamebook`: every choice leads somewhere, no dead loops, an
   ending exists. Failed parts are retried by themselves, not the whole book.
5. The result is an ordinary book or audiobook on the shelf.

## 7. Screens

```mermaid
flowchart TB
  L["Library: the only home"]
  L -->|tap a book| R["Reader, full screen"]
  L -->|tap an audiobook| P["Player, full screen"]
  R <-->|Read ⇄ Listen| P
  L -->|tap the hedgehog| H["The hedgehog's room"]
  L -->|tap the level| C["Growth trail"]
  H -->|ruler, gift box| C
  L -->|seven dots| T["Month, year, total"]
  L -->|Menu| M["Reading · Room · Growth · Shelf · Notes · Voices · Settings · Help"]
  L -->|+| A["Add: file, folder, free library, OPDS"]
  P -->|close| N["Now bar on shelf, month, growth, menu, room (N1)"]
  N -->|tap| P
  R -->|Aa, Contents, ⋯| S["Sheets over the page"]
```

`shell.layers` owns the order, from bottom to top: the home screens, then `companion` (the hedgehog's places),
`main`, `full` (a book), `sheet` and `alert` (a question or a message over everything); within a layer the one opened
last. Back always closes the top one. Features ask for a layer; they never place themselves. The address names the open
screens and never a book, `#full.reader`: a browser lists addresses and may send them on. Which book a screen shows stands
in the state of the history entry, which a reload keeps. A feature answers whether that book is on the shelf.
Above the pages it draws the shell notes, which cover nothing: a failure that belongs to no screen, a missing book, a new
version of the app.

**One page or two (L15).** Every screen is drawn for one page. `shell.panes` shows one page in a narrow window and
two in a wide one or across a hinge: the hedgehog's places (boat, room) on the left, everything else on the right, a
book across both. `platform.window` reports the size, the hinge and the posture. No feature knows how many pages
exist. Rules and checks: forge report `Reader app large screens.md`.

**Reader, player and first run** are drawn as three parts that the library only opens and closes (proposals
S1–S8): forge report `Reader app reading, listening and first run.md`.

**Notes with My words, and Settings** are two more such parts. The E-ink look is one block of values over the same
parts, with no screen written twice (W1–W8):
forge report `Reader app jar, words, quiet numbers and E-ink.md`.

**The small now bar** lives in the bottom row of every screen but the home screen, and the home screen has a layout for
a Fold half open on a table (N1–N7):
forge report `Reader app now bar, half-open Fold home and English first run.md`.

**KOReader Sync** (`feature.kosync`) works in the Android app only (Moni, 2026-12-22): a browser is probably refused
by KOReader's server and no relay of ours stands in between. The protocol as read from KOReader's source is in
forge report `Reader app removing a word, e-ink reader connection and English reader.md` §2.

## 8. One app, several bodies

| Need | Website / PWA | Android (Capacitor) | iPhone (Capacitor, later) |
|---|---|---|---|
| Reading | web | web, inside our own shell | the same |
| Book files | OPFS | the app's private folder | the app's private folder |
| Background audio, lock screen | Android yes · iPhone not dependable | native plugin | native plugin |
| Phone voices | web | native plugin, also reports the spoken word | native plugin or web |
| Google sign-in | web | native plugin | native plugin + a second login |
| Pro purchase | no, points to Play | Google Play plugin | App Store |
| Home-screen widget | no | yes, wave 4 | yes |
| Catalogues that refuse browsers | approved list through the relay | direct, native request | direct |
| Watched folder | no | yes | limited |

**Android uses Capacitor (A4).** What that means:

- The Android WebView has no Media Session and no `speechSynthesis`, so sound and voices depend on
  plugins from the first Android build. This is now the biggest technical risk and the first prototype.
- The website and the app do **not** share data. A reader who starts on the website moves with the
  free backup file, or with sync in Pro. From wave 3 the backup exists; since 0.49 it is restored in Settings and
  no longer from the first run (SPEC S-049; `DECISIONS.md`, 2026-12-28).
- The app carries its own copy of the screens. Fixes reach the website at once and the app through a
  Google Play update. Both must read each other's backup and sync formats, one version back.
- The five ports with native versions are `files`, `media`, `voice`, `billing` and `identity`, plus
  `net` and `system`. No feature changes.

Plugins to test (npm, 2026-12-21, all for Capacitor 9; core is 9.2.0):

| Port | Candidate | Licence |
|---|---|---|
| media | `@capgo/capacitor-native-audio` 9.0.1, `@capgo/capacitor-media-session` 9.0.2 | MPL-2.0 |
| voice | `@capacitor-community/text-to-speech` 9.0.0 (spoken-word events) | MIT |
| billing | `@capgo/native-purchases` 9.0.1 | MPL-2.0 |
| identity | `@capgo/capacitor-social-login` 9.0.3 | MPL-2.0 |
| files | `@capacitor/filesystem` 9.0.0, `@capawesome/capacitor-file-picker` 9.0.0 | MIT |
| system | `@capacitor/local-notifications` 9.0.1, `capacitor-widget-bridge` 9.0.0 | MIT |

`@jofr/capacitor-media-session` is GPL-3 and must not be used. If no audio plugin survives the
one-hour test, we write a small one of our own on Android's Media3.

### Which services accept a browser directly

| Service | Direct from the browser | Evidence |
|---|---|---|
| Google Cloud TTS, Gemini, Anthropic | yes | preflight request tested 2026-12-21 |
| Notion | no | [SDK maintainers](https://github.com/makenotion/notion-sdk-js/issues/38), secondary |
| Project Gutenberg catalogue (OPDS) | yes | response header checked 2026-12-21 |
| Project Gutenberg book files | **no** | no permission header, checked 2026-12-21 |
| Standard Ebooks catalogue (OPDS) | allowed, but it answers "401": sign-in needed | checked 2026-12-21 |
| archive.org search and item data (LibriVox audio) | yes | checked 2026-12-21; the audio file servers were not reachable |
| LibriVox's own API | **no** | no permission header; use archive.org instead |
| **chitanka OPDS** | **no** | no permission header, checked 2026-12-21 |
| Azure, ElevenLabs, OpenAI, Readwise | **unknown** | hosts blocked in this session |

**Consequence for P3:** chitanka should work inside the Android app, where requests are native; this
is part of the first prototype. On the website it opens in the browser and the downloaded file is
added by hand.

Project Gutenberg also plans to retire its XML OPDS feeds in 2027 in favour of OPDS 2
([Gutenberg](https://www.gutenberg.org/ebooks/offline_catalogs)). Internally the app uses OPDS 2 and
translates older feeds.

## 9. Technology

Versions checked with `npm view` on 2026-12-21; check again at Plan.

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict | forge rule |
| Screens | React 19.3.1, forge Level 2 | many live screens and sheets; engines stay free of React |
| Paging | `foliate-js`, copied at one pinned commit, behind our interfaces | the only MIT option found that already opens EPUB, MOBI, AZW3, FB2 and CBZ and also has OPDS and StarDict code. We copy only what earns its place |
| EPUB | our own reader, over `@zip.js/zip.js` | also works in a worker, where a browser reads no XML; follows no entity (`DECISIONS.md`, W1-13) |
| Not chosen | `@readium/navigator` 2.19.1 | better governed, but EPUB-side only: needs our own unpacker and gives nothing for MOBI, FB2 or CBZ. Stays the fallback |
| PDF | `pdfjs-dist` 6.5.438 | Apache-2.0; MuPDF is AGPL |
| CBR, CB7 | `libarchive` 3.8.11, compiled by us to plain JavaScript | BSD-2; the package `libarchive.js` needs WebAssembly and brings an OpenSSL (`DECISIONS.md`, 0.26) |
| DOCX, ODT, RTF, SFB, TXT | own small readers | `mammoth` for DOCX brings eight packages, a second ZIP reader and a second XML reader among them (`DECISIONS.md`, 0.27) |
| Audio tags and chapters | `music-metadata` 13.6.3 | MIT; both M4B chapter kinds to be tested |
| Records and files | IndexedDB without a library + OPFS | `DECISIONS.md`, T-24 |
| Hyphenation | `hyphen` 1.14.1 | has Bulgarian patterns |
| Motion | CSS and one own frame loop in `shell.motion`; no library was needed in the mockup (L11) | growth report §5 |
| Hedgehog | `@rive-app/canvas` 2.61.0 | D5, after the device test |
| Server | Cloudflare Worker + D1 with Hono | free tier fits; $5 a month in total when it does not |

`foliate-js` warns that its API may change at any time, and its npm copy is from April 2025 while the
repository moved until 1 May 2026. That is why it is copied at a fixed commit, wrapped, and covered by
our own tests with a shelf of sample books.

**Budget:** the library opens with at most 125 KB of JavaScript (gzip, forge Level 2). Every format,
engine and secondary screen loads only when first needed, then stays available offline.

## 10. Safety

- **Books are untrusted.** Three walls stand between a book and the reader
  ([ADR 002](adr/002-how-a-page-of-a-book-is-shown.md)). `engine.pages` cleans each chapter by lists of what may stay; the
  frame it is shown in may run no script; and the site's security policy blocks every script and every outside request
  that comes from a book. Each wall is tested alone, with a book that tries every trick we know.
- **Inline styles stay forbidden,** also for books, which carry their own: `engine.pages` cleans them and sets them by
  script. The policy lets pictures and sound come from memory (`img-src blob:`, `media-src 'self' blob:`), because a picture of a book has no other address,
  and allows nothing else for books (`DECISIONS.md`, 2026-12-23, wave 1, answer 5).
- **AI keys** stay on the device. Anyone who can unlock the phone can use them; Settings says so.
- **The relay** serves only an approved list of catalogue hosts, only `GET`, with size and rate
  limits. An open relay would be misused and would make us the sender of other people's files.
- **The profile:** the reader's identity comes only from the checked sign-in, never from what the app
  claims. A test tries to read and change another reader's data and must fail. Only the server grants
special items; level gifts are worked out on the phone (R2). Impossible reading time is refused. Queries are prepared,
  sizes and rates are limited.
- **What a leak could show:** reading titles, times and, for Pro, notes. No name, email or password.
  The key that scrambles account numbers is kept outside the database.
- **Deleting:** "Delete my profile" exists in the app and on a web page.
- **Secrets** (Play service account, the scrambling key) live in Worker secrets, never in the repo.

## 11. Build order

### Five throwaway prototypes first, on real phones

They use a throwaway app id and no public link (A6). The name, Hoglit, and the domain were chosen on 2026-12-22,
before them, on Moni's wish (`DECISIONS.md`).
The order, what each one measures and the proposed pass lines: forge report `Reader app prototype plan.md`.

| Prototype | Question | Decides |
|---|---|---|
| Real books | Do sentence-aware pages stay smooth on a mid-range Android and an iPhone? | engine, §12 A1 |
| **Android shell** | Do audio and read-aloud keep going for an hour with the screen off? Does chitanka open inside the app? | plugins, or our own audio plugin |
| Hedgehog | Rive against dotLottie: smoothness and battery | D5 |
| Big shelf | 500 books and a 1 GB audiobook: import time, memory, storage | storage plan |
| Gamebook | Do our instructions give a playable, checked gamebook from one real public-domain book? | whether A5 is realistic for launch |

### Then seven waves, each a working app

<!-- gen:waves -->
| Wave | Goal | New modules |
|---|---|---|
| **1 · First book** | Import an EPUB, read it offline in English and Bulgarian, come back to the same sentence. | `core.contracts`, `core.locator`, `core.text`, `core.pagebreak`, `core.library`, `core.sessions`, `core.metrics`, `core.companion`, `core.lookup`, `core.entitlements`, `platform.storage`, `platform.files`, `platform.keys`, `platform.window`, `engine.books`, `engine.epub`, `engine.pages`, `engine.fixed`, `engine.marks`, `engine.player`, `shell.registry`, `shell.events`, `shell.recorder`, `shell.import`, `shell.panes`, `shell.layers`, `shell.look`, `shell.reading`, `shell.motion`, `shell.daylight`, `shell.words`, `feature.library`, `feature.reader`, `feature.onboarding`, `feature.settings`, `feature.help`, `feature.about` |
| **2 · Listening** | Play an MP3 folder or M4B from the same shelf with lock-screen controls. | `platform.media`, `engine.audiofile`, `shell.sound`, `feature.player`, `feature.nowbar` |
| **3 · A reader to love** | Notes, search, dictionary, read-aloud, sentence-aware pages, backup. | `core.notes`, `platform.net`, `platform.voice`, `engine.narrator`, `engine.speech`, `engine.backup`, `engine.dictionary`, `feature.notes`, `feature.search`, `feature.lookup`, `feature.readaloud` |
| **4 · The hedgehog** | Levels, gifts and the month on the home screen, all calculated from facts recorded since wave 1. | `core.items`, `core.rewards`, `core.sync`, `platform.system`, `engine.stage`, `shell.emblems`, `feature.backup`, `feature.companion`, `feature.reminder`, `feature.stats`, `feature.rewards` |
| **5 · Every format** | The remaining formats and the free catalogues. | `engine.fb2`, `engine.mobi`, `engine.plain`, `engine.office`, `engine.pdf`, `engine.chm`, `engine.djvu`, `engine.comic`, `engine.jobs`, `feature.catalogues`, `edge.relay` |
| **6 · Account and Pro** | Play purchase, sign-in, the profile on our server, sync, Read ⇄ Listen, conversion, note export. | `core.convert`, `platform.identity`, `platform.profile`, `platform.billing`, `platform.analytics`, `platform.ads`, `engine.convert`, `feature.pro`, `feature.profile`, `feature.sync`, `feature.kosync`, `feature.readlisten`, `feature.converter`, `feature.noteexport`, `edge.licence`, `edge.profile` |
| **7 · Bring your own AI** | Cloud voices and gamebooks with the user's own key. | `core.gamebook`, `engine.ai`, `feature.aikeys`, `feature.aivoice`, `feature.gameplay`, `feature.gamemaker` |
<!-- /gen:waves -->

**Launch on Google Play comes after wave 7** (A5). iPhone comes after Android sells (P2). It adds native
implementations in the platform layer, not new
features.

## 12. Choices taken by Moni, 2026-12-21

| # | Choice | Decision |
|---|---|---|
| A1 | Book engine | `foliate-js`, pinned and wrapped, with our sentence rule |
| A2 | Screens | React, forge Level 2 |
| A3 | Small server | one Worker: Pro, relay and, since 2026-12-22, the profile (P12) instead of Google renewal |
| A4 | Android shell | Capacitor instead of a TWA, so that chitanka and similar catalogues can work |
| A5 | Gamebooks and AI voice | both in the launch version |
| A6 | Name and domain | after the prototypes, before any public link or Play upload |
| A7 | Hedgehog's name | each user chooses it |
| L5–L8 | Room, item codes, real light (2026-12-22) | see §6, The hedgehog's room |
| A9 | Statistics (2026-12-22) | everything is recorded in the background from the first version; showing it is separate |
| L9–L15, F9 | Fluid design, 100 levels, one motion module, wall turn, Dusk, one page or two, free month and year (2026-12-22) | see `DECISIONS.md`; this table is not the full list |
| R1–R9 | Readiness check (2026-12-22) | level never falls, the phone gives level gifts, room on tap, still reading page, currency only for variants, no welcome-back bonus, a tier per number, "My data" free, sign-in age reviewed |

## 13. Not verified

- The unknown rows of §8, and the archive.org file servers, by one request to each.
- The prototypes of §11, but "Real books" and the books half of "Big shelf": these two ran on one phone on 2026-12-23
  ([ADR 002](adr/002-how-a-page-of-a-book-is-shown.md), [ADR 003](adr/003-where-the-files-of-books-lie.md)).
- Whether Pro can always be linked when the Play and Google accounts differ.
- Every Capacitor plugin in §8 on a real phone; only versions and licences were checked.
- Accessibility of sentence spacers with TalkBack and VoiceOver.
- Performance of `music-metadata` on audiobooks over 1 GB.
