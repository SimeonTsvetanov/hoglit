# Hoglit — architecture and maps

> Approved by Moni on 2026-12-21 · moved here from the forge repository, `reports/reader-app/ARCHITECTURE.md`.

Status: **choices approved by Moni, 2026-12-21** (§12). No app code exists.
Decisions this follows: `DECISIONS.md`. Research behind it: the reports in the forge repository's `reports/`.

- **`architecture/modules.mjs`** is the single source for every module, link, event and build wave.
- **`node docs/architecture/build-maps.mjs`** checks it (no cycles, nothing points upwards, no
  feature imports a feature, no module needs one built later) and rewrites the tables below and
  `architecture/mind-map.html`. `--check` fails when they are stale. Edit the source, never a generated block.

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
      epub
      fb2
      mobi
      plain
      office
      pdf
      comic
      audiofile
      pages
      fixed
      marks
      player
      speech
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
      motion
      daylight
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
      lookup
      readaloud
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

1. **One door per module.** A module is one folder with one door, its `index.ts`. In `packages/platform`
   a body and a kit have a named door each (PLAN §3). Nothing else in the folder can be imported from
   outside; `pnpm structure` holds it.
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
export const notes = defineModule({
  id: "feature.notes",
  wave: 3,
  what: "Bookmarks, highlights, notes; export to a file",
  needs: ["engine.marks", "platform.storage", "platform.files"],
  switchedOff: { by: ["release"], readerNotices: "No highlights or notes; existing ones stay saved" },   // see §3
  emits: ["note.changed"],
  hears: {},
  slots: { "reader.selection": () => import("./ui/selection-actions.tsx") },
  settings: () => import("./ui/settings-section.tsx"),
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
| Add a language | one `<lang>.json` per module; the build lists missing texts | components |
| Add a statistic | one file in `core.metrics`, one line in its list | recording, screens, other statistics |
| Show a statistic somewhere new | the screen: `metrics.get('time.read', { by: 'month' })` | `core.metrics`, recording |
| Move a feature between Free and Pro | one row in `core.entitlements` | the feature itself |
| Add a voice or AI provider | one adapter in `engine.speech` or `engine.ai` | screens and jobs |

## 3. Four different switches

| Switch | Set by | When | Example |
|---|---|---|---|
| **Build** | us | the code is not in the app at all | ads: no SDK, no network call |
| **Release** | us | shipped but dormant, or turned off after a problem | gamebook maker before it is ready |
| **Pro** | the purchase | checked by `core.entitlements`; trials counted there | sync, converter |
| **Personal** | the user | in Settings, at once | hedgehog, reminder, sounds, statistics |

A CI test starts the app once per switchable feature with that feature off. Reading a book must
still work every time. That test is what makes "easy to switch off" true rather than hoped for.

## 4. Every module

<!-- gen:tables -->
### Core — `packages/core`

Pure rules and calculations. No screen, no storage, no network.

| Module | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|
| `contracts` | Shared types and checks: Publication, Locator, Edition, Session, events, module manifest | — | — | 1 |
| `locator` | A place in a book that survives font, screen and engine changes; maps text to audio | `core.contracts` | — | 1 |
| `text` | Sentences, Bulgarian abbreviations and dialogue dashes, hyphenation points, Cyrillic charset detection | `core.contracts` | — | 1 |
| `pagebreak` | Decides where a page may end: plain fill first, sentence or clause ends from wave 3 | `core.text` | — | 1 |
| `library` | Metadata clean-up, series, text and audio editions of one book, sorting, search | `core.contracts` | — | 1 |
| `sessions` | What counts as active reading or listening; reading speed and time left | `core.contracts` | — | 1 |
| `metrics` | One small named query per number: day, week, month, year, total, book, author, hour, mode | `core.sessions` | — | 1 |
| `companion` | Growth curve, 100 levels and stars after them, six ages; alone decides the gift of each level; the highest level reached never falls; finds from the sea between levels; earned currency | `core.sessions` | — | 1 |
| `items` | Only the catalogue of things for the room: permanent code, kind of place, how it is received | `core.contracts` | — | 4 |
| `entitlements` | The Free/Pro table and the free trials | `core.contracts` | — | 1 |
| `sync` | Merges change logs from several devices without losing anything | `core.contracts` | — | 6 |
| `convert` | Publication → EPUB, KEPUB, TXT or Markdown | `core.contracts`, `core.text` | — | 6 |
| `gamebook` | Gamebook format, dice and choices, checks for dead ends | `core.contracts` | — | 7 |

### Platform — `packages/platform`

Doors to the device and to outside services. One port, several implementations.

| Module | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|
| `storage` | Records in IndexedDB, book files in OPFS, settings in localStorage | `core.contracts` | — | 1 |
| `files` | Pick, drop, share-in, open-with, save-out | `core.contracts` | — | 1 |
| `net` | Requests with limits, retries and offline state; uses the relay when allowed | `core.contracts` | — | 1 |
| `media` | Lock-screen controls, background audio, keep-screen-on | `core.contracts` | — | 2 |
| `voice` | The phone's own voices | `core.contracts` | — | 3 |
| `system` | Haptics, sounds, local reminder, widget data | `core.contracts` | — | 4 |
| `keys` | Volume keys, keyboards and Bluetooth page turners as page-turn buttons | `core.contracts` | — | 1 |
| `window` | The window: its size, a hinge that divides it, how the device is held; says when they change | `core.contracts` | — | 1 |
| `identity` | Optional Google sign-in; a second login on iPhone | `platform.net` | — | 6 |
| `profile` | The app's side of the profile on our server: sends changes, keeps a queue while offline | `platform.identity`, `platform.net`, `platform.storage` | — | 6 |
| `billing` | Google Play purchase; App Store later | `platform.net` | — | 6 |
| `analytics` | Counters without an identifier (Umami) | `platform.net` | Nothing visible; no usage counters | 6 |
| `ads` | Empty slot. No ad code is in the build | `core.contracts` | Already off (D9) | 6 |

### Engines — `packages/engines`

Open files, lay out pages, play sound. No buttons, no React.

| Module | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|
| `epub` | EPUB 2/3, KEPUB | `core.contracts` | EPUB files do not open | 1 |
| `fb2` | FB2, FB2.ZIP | `core.contracts` | FB2 files do not open | 5 |
| `mobi` | MOBI, AZW3 without DRM | `core.contracts` | Kindle files do not open | 5 |
| `plain` | TXT, Markdown, HTML, SFB | `core.contracts`, `core.text` | Plain-text files do not open | 5 |
| `office` | DOCX, ODT, RTF | `core.contracts` | Office documents do not open | 5 |
| `pdf` | PDF through PDF.js | `core.contracts` | PDF files do not open | 5 |
| `comic` | CBZ, CBR, CB7, CBT | `core.contracts` | Comics do not open | 5 |
| `audiofile` | MP3, M4B/M4A, Opus, Vorbis, FLAC, WAV: chapters, cover, tags | `core.contracts` | Audio files do not open | 2 |
| `pages` | Lays out flowing text in pages; themes, fonts, page turns | `core.locator`, `core.text`, `core.pagebreak` | — | 1 |
| `fixed` | Shows fixed pages (PDF, comics): zoom, fit, spreads; a second page renderer that the reader shows through the same socket | `core.locator` | — | 5 |
| `marks` | Draws highlights, search hits and the spoken sentence over the text | `core.locator` | — | 3 |
| `player` | One audio timeline over many files; speed, silence skipping, equalizer | `core.locator`, `platform.media` | — | 2 |
| `speech` | Reads sentence by sentence with a phone voice or a cloud voice | `core.text`, `core.locator`, `platform.voice`, `platform.media` | — | 3 |
| `dictionary` | StarDict and dictd dictionaries, offline | `platform.storage` | — | 3 |
| `stage` | Plays the hedgehog animation (Rive, dotLottie as fallback) | `core.contracts` | — | 4 |
| `jobs` | Long work that survives closing the app: imports, conversion, AI | `platform.storage` | — | 5 |
| `ai` | Talks to the user's own AI provider; cost estimate first | `platform.net`, `platform.storage`, `engine.jobs` | — | 7 |

### Shell — `app/src/shell`

Holds the modules together: switches, events, screens, theme, languages.

| Module | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|
| `registry` | List of modules and their switches; loads a module when first needed | `core.contracts`, `core.entitlements`, `shell.events` | — | 1 |
| `events` | The event bus | `core.contracts` | — | 1 |
| `recorder` | Writes every reading fact in the background, whether or not a screen shows it | `shell.events`, `core.sessions`, `platform.storage` | — | 1 |
| `import` | The one way in for every book: recognises the file, keeps the original and its record, says that a book was added | `core.library`, `platform.files`, `platform.storage`, `shell.events` | — | 1 |
| `panes` | One page or two: which screen stands on which page, the hinge between them, swapping the sides | `platform.window`, `platform.storage` | — | 1 |
| `layers` | Library below, reader and player above, sheets on top; the Back button | `shell.registry`, `shell.motion`, `shell.panes` | — | 1 |
| `look` | Replaceable looks (one value file each), fonts, motion setting, E-ink mode; follows the day when set to Automatic | `platform.storage`, `shell.daylight` | — | 1 |
| `motion` | All movement in one place: springs, the water surface, flights between screens; stops by itself, off with less motion | `shell.look` | — | 1 |
| `daylight` | The real part of the day from the phone's clock: day, sunset or night, how dark, where the sun is | `core.contracts` | — | 1 |
| `words` | English and Bulgarian texts, one small file per module | `platform.storage` | — | 1 |

### Features — `app/src/features`

What the user sees. A feature never imports another feature.

| Module | What it does | Tier | Appears in | Switched off | Wave |
|---|---|---|---|---|---|
| `library` | The home screen: the book to continue, shelf, import, search | Free | home | — | 1 |
| `reader` | Reading screen: pages, contents, Aa; search inside from wave 3 | Free | full screen | — | 1 |
| `player` | Listening screen: chapters, speed, sleep timer, bookmarks | Free | full screen | Audiobooks stay on the shelf but do not play | 2 |
| `nowbar` | The small bar that shows what is playing | Free | above the bottom edge | No mini player; the player still works | 2 |
| `onboarding` | Language, meet the hedgehog, first free book | Free | first run | The app opens straight into the library | 1 |
| `settings` | All settings; every module adds its own section | Free | ⋯ menu | — | 1 |
| `help` | Help, privacy, licences, report a problem | Free | ⋯ menu | — | 1 |
| `notes` | Bookmarks, highlights, notes; export to a file | Free | text selection, reader ⋯ | No highlights or notes; existing ones stay saved | 3 |
| `lookup` | Dictionary and translation of the selected word | Free | text selection | No Define or Translate button | 3 |
| `readaloud` | The Listen button when there is no audiobook | Free | reader bar | No read-aloud | 3 |
| `backup` | Everything in one file, and back again | Free | settings | No manual backup | 3 |
| `companion` | The hedgehog on its boat and its room, levels, gifts, growth trail | Free | home and menu | No hedgehog anywhere; reading is unchanged | 4 |
| `reminder` | One local reminder a day at a time the user picks | Free | settings | No reminder | 4 |
| `catalogues` | Free libraries and "Add OPDS catalog" | Free | library: add | Books come only from files | 5 |
| `pro` | What Pro gives, buy, restore | Free | settings, locked buttons | Nothing can be bought; the free app is unchanged | 6 |
| `profile` | Sign in and never lose the hedgehog: name, level, items, room, statistics; new phone; "My data" as a file and delete | Free | settings, once after the first growth | The hedgehog lives only on this phone and in the backup file | 6 |
| `sync` | Places, highlights and notes on every device | Pro | settings | Places and notes stay on each device | 6 |
| `kosync` | Keeps the place in step with an e-ink reader through a KOReader Sync server the reader names; Android app only, the web version says so | Free | settings | The place stays inside this app | 6 |
| `readlisten` | One place for the book and its audiobook | Free + Pro | reader bar, player bar | Text and audio keep separate places | 6 |
| `stats` | The month that opens first and folds into the home screen; year and total | Free + Pro | opening, home and menu | No statistics on screen; everything is still recorded | 4 |
| `converter` | Convert and prepare for Kindle or Kobo | Pro | book ⋯ | Only the original file can be saved out | 6 |
| `noteexport` | Notes to Obsidian, Notion or Readwise by themselves | Pro | settings | Notes are exported by hand to a file | 6 |
| `aikeys` | Add, test and delete the user's own AI key | Free + Pro | settings | No AI features at all | 7 |
| `aivoice` | Turn a book into audio with a cloud voice | Free + Pro | book ⋯, voice picker | Only phone voices | 7 |
| `gameplay` | Play a gamebook: choices, dice, character sheet | Free | full screen | Gamebooks stay on the shelf but do not open | 7 |
| `gamemaker` | Turn a book into a gamebook with the user's AI | Pro | book ⋯ | Gamebooks can be played, not made | 7 |

### Edge — `edge`

One small Cloudflare Worker with one database. Never stores book files, names, emails or AI keys.

| Module | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|
| `licence` | Checks a store purchase and links it to a hashed Google account | `core.contracts`, `core.entitlements` | Pro works only on the phone that bought it | 6 |
| `profile` | Keeps each profile under a scrambled account number; grants special items; refuses impossible data | `core.contracts`, `core.companion`, `core.items`, `core.sync`, `core.entitlements` | Nothing new is saved on the server; every phone keeps its own copy and sends it later | 6 |
| `relay` | Fetches for the website from approved free catalogues that refuse browsers | `core.contracts` | Those catalogues open in the browser instead | 5 |
<!-- /gen:tables -->

### Events

Engines and platform code receive the bus as an argument; they never import the shell.

<!-- gen:events -->
| Event | Meaning | Sent by | Heard by |
|---|---|---|---|
| `book.added` | A file was imported or downloaded | `import` | `recorder`, `library`, `profile` |
| `book.removed` | A book left the library | `library` | `recorder`, `profile` |
| `book.finished` | The last page or minute was reached | `reader`, `player`, `readaloud`, `gameplay` | `recorder`, `library`, `companion`, `profile`, `stats` |
| `position.changed` | The reading or listening place moved | `reader`, `player`, `readaloud` | `library`, `nowbar`, `sync`, `kosync`, `readlisten` |
| `session.ended` | A reading or listening session closed, with its active minutes | `reader`, `player`, `readaloud`, `gameplay` | `recorder`, `companion`, `reminder`, `profile`, `stats` |
| `chapter.ended` | A chapter was finished, by reading or by listening | `reader`, `player` | `companion` |
| `note.changed` | A highlight, note or bookmark was added, edited or deleted | `notes` | `recorder`, `reader`, `sync`, `noteexport` |
| `companion.grew` | Growth, a new level or its gift, or a find from the sea | `companion` | `recorder`, `profile` |
| `pro.changed` | Pro was bought, restored or refunded | `pro` | `sync` |
| `job.changed` | A long job made progress, finished or failed | `jobs` | `converter`, `aivoice`, `gamemaker` |
| `room.changed` | A thing in the room was placed or moved | `companion` | `recorder`, `profile` |
| `companion.renamed` | The hedgehog got its name, or a new one | `onboarding`, `companion` | `recorder`, `profile` |
| `look.changed` | The look of the app was changed, or set to follow the day | `settings` | `recorder` |
<!-- /gen:events -->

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
| Place | latest `Locator` per edition, time, device | yes | yes |
| Note | `Locator`, kind, colour, text | yes | yes |
| Session | one closed reading or listening session, all fields below | yes | yes |
| Fact | any other dated event: book added, started, finished, removed; note made; level reached | yes | yes |
| Pair | which text and audio belong together, and how exactly | yes | yes |
| Growth | one line per finished session; the hedgehog is **computed** from these lines | yes | yes |
| Item | item codes, room layout, the hedgehog's name | yes | yes |
| Job | long work and its finished parts | no | no |
| AI key | the user's own key | **never** | **never** |
| Settings | theme, fonts, switches | per device, some shared | yes |

**Growth is a list of facts, not a number.** Two phones that were both offline simply join their
lists, so no growth is lost or counted twice. `core.companion` calculates the level from the list,
which also means the curve can be tuned later without breaking anyone's hedgehog.

### Statistics: everything is recorded from the first version

Three parts that do not know each other:

| Part | Job | Never does |
|---|---|---|
| `shell.recorder` | hears events and appends facts to storage | calculates or shows |
| `core.metrics` | turns facts into one number or one series, by name | stores or shows |
| `feature.stats`, `feature.companion`, widget, export… | ask for numbers by name | read facts directly |

**What one session holds:** id, edition, mode (`read`, `listen`, `readaloud`, `linked`, `gamebook`),
start and end time, the local day and time zone at that moment, active seconds, idle seconds,
`Locator` from and to, words and audio seconds passed, playback speed, device, app version, format
version of the record. It is saved every 30 seconds while open, so a crash loses at most half a
minute.

**Rules**

- Facts are only added. A correction is a new fact that points at the old one.
- The local day is stored, not recalculated, so travelling never moves yesterday's reading.
- Derived daily sums are a cache for speed. Deleting the cache must give the same numbers again;
  a test proves it.
- A removed book keeps its sessions, title and author, so totals never go down.
- A fact that was not recorded cannot be recovered later. When in doubt, record it.
- Everything stays on the device, in the backup, and in the profile on our server after sign-in. None
  of it goes to analytics. Settings has "Delete my reading history".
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

Storage follows the forge rule: Dexie for records, OPFS for files, `localStorage` for small
settings. SQLite-WASM is not needed at this size of data.

## 6. How the important things happen

### Opening a file

```mermaid
sequenceDiagram
  participant U as User
  participant L as Library
  participant R as Registry
  participant E as Format engine
  participant S as Storage
  U->>L: picks or shares a file
  L->>R: which engine knows these bytes?
  R->>E: load only that engine
  E-->>L: title, cover, chapters, or a clear reason
  L->>S: keep the original and the record
  L-->>U: the book is on the shelf
```

Files are recognised by content, not by name. Limits on unpacked size and entry count protect
against ZIP bombs. A DRM file gets its own message: what it is and why it cannot open.

### Making a page

1. The engine hands one chapter to `engine.pages` as a document in a sandboxed frame.
2. Our theme, font and `lang="bg"` are applied. Soft hyphens are added where the browser has no
   Bulgarian dictionary (iPhone).
3. The browser lays the chapter out in columns, one column per page.
4. From wave 3, `core.pagebreak` looks at the end of each page. If the last sentence started within
   two lines of the bottom, it moves to the next page.
5. Break positions are saved per chapter and per text setting, so the next opening is one step.

**Tested before writing this (Chromium only).** Script: `reports/reader-app/spikes/sentence-breaks/run.cjs`
in the forge repository, 360 × 640, 18 px text, two-line tolerance, generated Bulgarian-like paragraphs:

| Chapter | Pages before → after | Page ends inside a sentence | Time | Time at 4× slower CPU |
|---|---|---|---|---|
| 30,000 characters | 38 → 39 | 31 → 9 | 36 ms | 302 ms |
| 80,000 characters | 99 → 103 | 81 → 24 | 214 ms | 1,359 ms |

So sentence-aware pages work on top of ordinary browser columns and do not need a layout engine of
our own. Long chapters are too slow to do at once, so the page being read comes first and the rest
is done in the background. Still untested: Safari, real books with images, tables and footnotes, and
real phones. `Intl.Segmenter` also needs our list of Bulgarian abbreviations.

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
  A[Reader or player] -->|session.ended| B[Recorder saves the session]
  B --> M[core.metrics answers any screen]
  B -->|active minutes| C[Growth line]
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
4. **New phone:** sign in, and the hedgehog, room, statistics and list of books are back. A book opens
   after its file is added again; it is recognised by its fingerprint.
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

`shell.layers` owns the order: library, then full screen, then sheet, then alert. Back always closes
the top one. Features ask for a layer; they never place themselves.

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
free backup file, or with sync in Pro. The first run has the weak button "I already have a hedgehog" for this (drawn;
  SPEC S-049).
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
| Book parsing and paging | `foliate-js`, copied at one pinned commit, behind our interfaces | the only MIT option found that already opens EPUB, MOBI, AZW3, FB2 and CBZ and also has OPDS and StarDict code |
| Not chosen | `@readium/navigator` 2.19.1 | better governed, but EPUB-side only: needs our own unpacker and gives nothing for MOBI, FB2 or CBZ. Stays the fallback |
| PDF | `pdfjs-dist` 6.5.438 | Apache-2.0; MuPDF is AGPL |
| CBR, CB7 | `libarchive.js` 2.0.2 | MIT; last changed January 2024, so test it early |
| DOCX | `mammoth` 1.13.1 | BSD-2 |
| ODT, RTF, SFB, TXT | own small readers | no library chosen yet for RTF |
| Audio tags and chapters | `music-metadata` 13.6.3 | MIT; both M4B chapter kinds to be tested |
| Records and files | `dexie` 4.4.7 + OPFS | forge rule |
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

- **Books are untrusted.** They are shown in a sandboxed frame, and the site's security policy blocks
  every script and every outside request that comes from a book.
- **One exception to record at Plan:** books carry their own styles, so the reader page must allow
  inline styles. Scripts stay limited to our own files.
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
| **1 · First book** | Import an EPUB, read it offline in English and Bulgarian, come back to the same sentence. | `core.contracts`, `core.locator`, `core.text`, `core.pagebreak`, `core.library`, `core.sessions`, `core.metrics`, `core.companion`, `core.entitlements`, `platform.storage`, `platform.files`, `platform.net`, `platform.keys`, `platform.window`, `engine.epub`, `engine.pages`, `shell.registry`, `shell.events`, `shell.recorder`, `shell.import`, `shell.panes`, `shell.layers`, `shell.look`, `shell.motion`, `shell.daylight`, `shell.words`, `feature.library`, `feature.reader`, `feature.onboarding`, `feature.settings`, `feature.help` |
| **2 · Listening** | Play an MP3 folder or M4B from the same shelf with lock-screen controls. | `platform.media`, `engine.audiofile`, `engine.player`, `feature.player`, `feature.nowbar` |
| **3 · A reader to love** | Notes, search, dictionary, read-aloud, sentence-aware pages, backup. | `platform.voice`, `engine.marks`, `engine.speech`, `engine.dictionary`, `feature.notes`, `feature.lookup`, `feature.readaloud`, `feature.backup` |
| **4 · The hedgehog** | Levels, gifts and the month on the home screen, all calculated from facts recorded since wave 1. | `core.items`, `platform.system`, `engine.stage`, `feature.companion`, `feature.reminder`, `feature.stats` |
| **5 · Every format** | The remaining formats and the free catalogues. | `engine.fb2`, `engine.mobi`, `engine.plain`, `engine.office`, `engine.pdf`, `engine.comic`, `engine.fixed`, `engine.jobs`, `feature.catalogues`, `edge.relay` |
| **6 · Account and Pro** | Play purchase, sign-in, the profile on our server, sync, Read ⇄ Listen, conversion, note export. | `core.sync`, `core.convert`, `platform.identity`, `platform.profile`, `platform.billing`, `platform.analytics`, `platform.ads`, `feature.pro`, `feature.profile`, `feature.sync`, `feature.kosync`, `feature.readlisten`, `feature.converter`, `feature.noteexport`, `edge.licence`, `edge.profile` |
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
- Everything in §11's prototypes; no real phone has been used.
- Whether Pro can always be linked when the Play and Google accounts differ.
- Every Capacitor plugin in §8 on a real phone; only versions and licences were checked.
- Accessibility of sentence spacers with TalkBack and VoiceOver.
- Performance of `music-metadata` on audiobooks over 1 GB.
