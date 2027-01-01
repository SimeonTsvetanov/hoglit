# Glossary

One word per thing. Code, word keys, style names, events and documents use the word in the first column and no other
for the same thing. The meanings come from `SPEC.md`, `PLAN.md`, `ARCHITECTURE.md`, `DECISIONS.md` and the generated
`MODULES.md` and `EVENTS.md`; the last column says where. A new module or event gets its line here in the same commit.

Where the approved documents use one word for two things (stage, library, reader, page, place, licence,
publication), its line says which is which.

## Layers

A module id is `<layer>.<name>`. The layer in the id is singular; the folder can differ.

| Word | Meaning | From |
|---|---|---|
| core | pure rules and calculations in `packages/core`; no screen, storage or network | MODULES |
| platform | doors to the device and to outside services in `packages/platform`; one port, several bodies | MODULES |
| engine | opens files, lays out pages, plays sound, in `packages/engines`; no buttons, no React | MODULES |
| shell | holds the modules together in `app/src/shell`: switches, events, screens, look, languages | MODULES |
| feature | what the reader sees, one folder per feature in `app/src/features`; never imports another feature | MODULES |
| edge | one small Cloudflare Worker with one database, in `edge` | MODULES |

## Module names

One line per name; a name used in several layers has one line that covers them all.

| Word | Modules | Meaning |
|---|---|---|
| about | `feature.about` | what Hoglit is, which version runs, what is new in it, and how it comes to the home screen |
| ads | `platform.ads` | an empty slot; no ad code is in the build (D9) |
| ai | `engine.ai` | talks to the reader's own AI provider; the cost estimate comes first |
| aikeys | `feature.aikeys` | adds, tests and deletes the reader's own AI key |
| aivoice | `feature.aivoice` | turns a book into audio with a cloud voice |
| analytics | `platform.analytics` | usage counters without an identifier (Umami) |
| audiofile | `engine.audiofile` | opens MP3, M4B/M4A, Opus, Vorbis, FLAC and WAV with chapters, cover and tags |
| books | `engine.books` | what the engines for texts share: files in a ZIP, markup, chapters in HTML |
| backup | `engine.backup`, `feature.backup` | everything in one file, and back again: the engine writes and reads the file, the feature decides what goes in and what becomes of it |
| billing | `platform.billing` | the store purchase: Google Play, App Store later |
| catalogues | `feature.catalogues` | free libraries and "Add OPDS catalog" |
| chm | `engine.chm` | opens CHM, the help files of Windows in which many books were given on |
| djvu | `engine.djvu` | opens DjVu, the format of scanned books, and draws their pages |
| comic | `engine.comic` | opens CBZ, CBR, CB7 and CBT |
| companion | `core.companion`, `feature.companion` | the hedgehog: core holds its growth curve, levels, stars, ages, gifts and finds; the feature shows it, its boat and its room |
| contracts | `core.contracts` | the types and checks every layer shares: records, events, module manifest |
| convert | `core.convert`, `engine.convert` | what an opened book or recording can become, and what writes it as a file of that format |
| converter | `feature.converter` | the screen that converts a book or a recording and repairs pictures and covers for an e-ink reader |
| daylight | `shell.daylight` | the real part of the day from the phone's clock: day, sunset or night, how dark, where the sun is |
| dictionary | `engine.dictionary` | reads StarDict and dictd dictionaries, offline |
| entitlements | `core.entitlements` | the Free/Pro table and the free trials |
| epub | `engine.epub` | opens EPUB 2/3 and KEPUB |
| events | `shell.events` | the event bus |
| fb2 | `engine.fb2` | opens FB2 and FB2.ZIP |
| files | `platform.files` | pick, drop, share-in, open-with, save-out |
| fixed | `engine.fixed` | shows fixed pages (PDF, comics): zoom, fit, spreads |
| gamebook | `core.gamebook` | the gamebook format: dice, choices, checks for dead ends |
| gamemaker | `feature.gamemaker` | turns a book into a gamebook with the reader's AI |
| gameplay | `feature.gameplay` | plays a gamebook: choices, dice, character sheet |
| help | `feature.help` | help, privacy, licences, report a problem |
| identity | `platform.identity` | optional sign-in: Google; a second login on iPhone |
| import | `shell.import` | the one way in for every book: recognises the file, keeps the original and its record, sends `book.added` |
| items | `core.items` | only the catalogue of things for the room: permanent code, kind of place, how each is received |
| rewards | `core.rewards`, `feature.rewards` | the 100 rewards that reading earns, and the seal of every year |
| search | `feature.search` | finds words in the open book and leads to them; the search over the shelf is in `library` |
| jobs | `engine.jobs` | long work that survives closing the app: imports, conversion, AI |
| keys | `platform.keys` | volume keys, keyboards and Bluetooth page turners as page-turn buttons; not AI keys (see aikeys) |
| kosync | `feature.kosync` | keeps the place in step with an e-ink reader through a KOReader Sync server the reader names |
| layers | `shell.layers` | what lies over what in the window (see layer, under Screens and looks); the Back button. Not the six layers of the code |
| library | `core.library`, `feature.library` | the reader's books: core holds metadata, series, editions, sorting and search; the feature is the home screen with the shelf. In `PLAN.md` "outside library" means a code package |
| licence | `edge.licence` | checks a store purchase and links it to a hashed Google account. Not the licence of an outside package (see software licence) |
| locator | `core.locator` | makes and reads a `Locator` (see place); maps text to audio |
| look | `shell.look` | one replaceable block of values: colours, fonts, corners, surfaces, shadows, motion (A8) |
| lookup | `core.lookup`, `feature.lookup` | the selected word in the dictionaries of the reader, and the list of the words that were looked up |
| marks | `engine.marks` | draws highlights, search hits and the spoken sentence over the text |
| media | `platform.media` | lock-screen controls, background audio, keep-screen-on |
| metrics | `core.metrics` | one small named query per number, calculated from facts |
| mobi | `engine.mobi` | opens MOBI and AZW3 without a lock (DRM) |
| motion | `shell.motion` | all movement in one place; stops by itself, off with "less motion" |
| net | `platform.net` | requests with limits, retries and offline state |
| noteexport | `feature.noteexport` | sends notes to Obsidian, Notion or Readwise by itself |
| notes | `core.notes`, `feature.notes` | bookmarks, highlights and notes; export to a file |
| nowbar | `feature.nowbar` | the now bar: the small bar that shows what is playing (N1–N5) |
| narrator | `engine.narrator` | six Bulgarian voices of our own, which speak on the device |
| office | `engine.office` | opens DOCX, DOC, ODT and RTF |
| onboarding | `feature.onboarding` | the first run: language, name the hedgehog, first book |
| pagebreak | `core.pagebreak` | decides where a page has to begin: at a saved sentence ("start here"), or where a rule ends the page before; the rest is plain fill |
| pages | `engine.pages` | lays out flowing text in pages; themes, fonts, page turns |
| emblems | `shell.emblems` | the picture and the name of every reward, for each screen that shows one |
| panes | `shell.panes` | one page or two, and where each stands in the window; the hinge between them, swapping the sides |
| pdf | `engine.pdf` | opens PDF files, page by page, with their text |
| plain | `engine.plain` | opens TXT, Markdown, HTML, MHTML and SFB |
| player | `engine.player`, `feature.player` | listening: the engine is one audio timeline over many files; the feature is the listening screen |
| pro | `feature.pro` | what Pro gives, buy, restore |
| profile | `platform.profile`, `feature.profile`, `edge.profile` | what our server keeps for a signed-in reader under a scrambled account number: the app's side, the screen, the server's side |
| readaloud | `feature.readaloud` | reads the open book aloud with a voice of the device; not the player, which plays recordings |
| reader | `feature.reader` | the reading screen: the page of a book, turned with a tap. In the other documents "the reader" is also the person who uses the app |
| reading | `shell.reading` | the open book for every module that adds something to it: its page, what is selected, the way to a place. "A reading" is also one book from opening to closing |
| readlisten | `feature.readlisten` | Read ⇄ Listen: one place for a book and its audiobook |
| recorder | `shell.recorder` | writes every reading fact in the background, whether or not a screen shows it |
| registry | `shell.registry` | the list of modules and their switches; loads a module when first needed |
| relay | `edge.relay` | fetches for the website from approved free catalogues that refuse browsers |
| reminder | `feature.reminder`, `platform.reminder` | the one notification of the app: once a day at most, at an hour the reader picks, planned on the phone itself |
| sessions | `core.sessions` | what counts as active reading and, from wave 2, listening; reading speed and time left |
| settings | `feature.settings` | all settings; every module adds its own section |
| sound | `shell.sound` | what the player and the voice that reads aloud share: speed, sleep timer, the sessions and the place of what is heard |
| speech | `engine.speech` | reads a book aloud, sentence by sentence, with a voice of the device |
| stage | `engine.stage` | plays the hedgehog animation. In the plan, "stage 0" is the skeleton built before wave 1 |
| stats | `feature.stats` | the month that opens first and folds into the home screen; year and total |
| storage | `platform.storage` | records and small settings in IndexedDB, book files in OPFS (DECISIONS, 2026-12-23, wave 1, answer 1) |
| sync | `core.sync`, `feature.sync` | core joins what two devices, or a device and a backup, have of one reader without losing anything; the feature keeps places, highlights and notes on every device |
| system | `platform.system` | haptics, sounds |
| text | `core.text` | sentences with their abbreviations and dialogue dashes, the number of characters and words, hyphenation points, Cyrillic charset detection |
| voice | `platform.voice` | the voices of the device, and six of our own beside them |
| car | `feature.player` | the screen of a car with Android Auto, which lists the recordings of the phone and plays them |
| widget | `feature.companion` | the hedgehog on the home screen of an Android phone, outside the app: what was read today and a button to go on |
| window | `platform.window` | the window: its size, a hinge that divides it, how the device is held |
| words | `shell.words` | the app's texts in English and Bulgarian, one small file per module. "My words" is the reader's list of looked-up words |

## Events

An event is a message on the bus; features talk to each other only through events. Its name is
`<thing>.<what happened>`.

| Event | Meaning |
|---|---|
| `book.added` | a file was imported or downloaded |
| `book.removed` | a book left the library |
| `book.finished` | a book was read or heard to its end, not skipped or jumped to |
| `position.changed` | the reading or listening place moved |
| `session.ended` | a reading or listening session closed, with its active minutes |
| `session.removed` | the reader has taken back time that they had written down by hand |
| `chapter.ended` | a chapter was finished, by reading or by listening |
| `note.changed` | a highlight, note or bookmark was added, edited or deleted |
| `companion.grew` | growth, a new level or its gift, or a find from the sea |
| `pro.changed` | Pro was bought, restored or refunded |
| `job.changed` | a long job made progress, finished or failed |
| `room.changed` | a thing in the room was placed or moved |
| `companion.renamed` | the hedgehog got its name, or a new one |
| `history.deleted` | the reader has deleted the reading history on this device |
| `look.changed` | the look of the app was changed, or set to follow the day |
| `reward.earned` | the reader has earned a reward |

The words after the dot, for a new event to reuse:

| Word | Used when |
|---|---|
| added | a thing came into the library |
| removed | a thing left the library |
| changed | a thing has a new state, whatever the kind of change |
| ended | a stretch of reading or listening closed (session, chapter) |
| finished | a whole book was read or heard to its end |
| grew | the hedgehog gained growth, a level, a gift or a find |
| renamed | a thing got its name, or a new one |

## Things the app keeps

| Word | Meaning | From |
|---|---|---|
| book | title, authors, series, language and shelves; it exists as one or more editions | ARCHITECTURE §5 |
| series | several books that belong together, each with its number when it is known; 1.5 is one too | `library/records.ts` |
| edition | one text or audio version of a book: format, length, cover, chapter list | ARCHITECTURE §5 |
| file | the original file of an edition, kept unconverted, with a fingerprint | ARCHITECTURE §2, §5 |
| chapter | in a text, one part of the file in its reading order, counted from 0; a title page is one too, and what the book itself calls a chapter is an entry of the contents. In a recording, one part of its chapter list. `chapter.ended` speaks of what the book calls a chapter, or of a part of the recording | `locator.ts`, EVENTS |
| piece of a chapter | in a text, a part of a long chapter that is laid out on its own, cut between two blocks. Not a piece that fills a socket, which has its own line | `core.pagebreak`, the page of W1-02 |
| border | in a text, a gap between two blocks of a chapter where a piece may begin | `find-borders.ts` in `engine.pages` |
| paragraph | in a text, what stands between two edges of blocks: also a heading, a cell or an item of a list. A sentence never goes beyond it | `paragraphs.ts` in `engine.pages` |
| break | in a text, a spot where a page has to end although it is not full. Ours stands before the place and is taken out before each new layout; one of the book is a style | `core.pagebreak`, `page-break.ts` in `engine.pages` |
| character | in a text, one UTF-16 unit, as `length` counts it: a letter is one, most emoji are two or more | `locator.ts` |
| word | in a text, what holds a letter or a digit and ends at a gap, a dash or an ellipsis: "по-добре" is one | `core.text` |
| sentence | in a text, the part of one heading or paragraph up to a stop behind which a new one begins; the gap behind it belongs to it, the dash of a dialogue to the next | `core.text`, `samples/README.md` |
| place | where the reader is in an edition; never a page number. In the room (`room.changed`, `core.items`) it is the spot where an item stands | ARCHITECTURE §2, MODULES, EVENTS, SPEC DEF-05 |
| `Locator` | how a place is written: chapter, characters before it, the words around it, progress inside the chapter, and the version of the counting rule | ARCHITECTURE §2, `locator.ts` |
| counting rule | which characters of a text count, so that a number of characters means the same everywhere; it has a version | `adr/001-what-a-reader-keeps.md`, `core.text` |
| outline | what the app knows of a counted text without opening the file: the length of each chapter and the contents | `edition.ts` |
| snippet | in a text, 20 of the characters kept around a place; one that is still whole leads back to it | `locator/find-changed-words.ts` |
| point | a place reduced to chapter and characters, counted by the rule of the outline at hand; where a link or an entry of the contents leads. A place is never stored in this form; an entry is, together with the rule | `edition.ts`, `sessions/text-length.ts` |
| position | the word for a place in the event `position.changed` only; everywhere else, place | EVENTS |
| note | a highlight, a note or a bookmark: `Locator`, kind, colour, text | ARCHITECTURE §5, EVENTS |
| pair | which text and audio belong together, and how exactly | ARCHITECTURE §5 |
| reading | one book from the moment its screen opens until it closes: opening it, turning, keeping the place. Not a session, which counts the time and is a record. On the shelf `Reading` says how far a book is read | `reading.ts` of `feature.reader`, `arrange-shelf.ts` |
| session | one closed stretch of reading or listening, with its active seconds | ARCHITECTURE §5 |
| by hand | a session that the reader has written down: a book of paper, another reader or app, on a day and at an hour of their choice. Its `editionId` is `BY_HAND` | `sessions/by-hand.ts` |
| open session | the session that goes on now: a state, saved every 30 seconds, that becomes a session when it ends | `adr/001-what-a-reader-keeps.md` |
| running session | the open session in memory, with what the count needs; `toRecord` makes the stored open session of it | `sessions/running-session.ts` |
| arrival | a file on its way to the shelf; it lets the next start finish or name what a crash has interrupted | `adr/001-what-a-reader-keeps.md` |
| shelf claim | the right to change the shelf, which one import at a time holds, or the deletion of the history, in all windows together; a claim of the storage | `import/shelf-claim.ts`, `adr/001-what-a-reader-keeps.md` |
| values | of a failure: what its words say besides themselves, such as the name of a format; in the texts their names stand in braces | `contracts/errors.ts`, `layers/failure-text.ts` |
| answer | what became of one file of an import: added, already there, or refused with a code | `shell.import` |
| persistence request | the record that the browser was asked to promise that it keeps the data, and where: in a tab or in the installed app | `adr/001-what-a-reader-keeps.md` |
| earlier growth | the growth of sessions that the reader has deleted; new growth is added to it. Stored as `earlierGrowth` | `adr/001-what-a-reader-keeps.md`, `companion/records.ts` |
| state | a stored record of which only the latest form is kept, such as a place; the opposite is a fact | `adr/001-what-a-reader-keeps.md` |
| fact | a dated record of something that happened; only ever added, never changed | ARCHITECTURE §5, PLAN §5 |
| reading history | the sessions, the open one too, and the facts about books. The reader deletes it with "Delete my reading history", and with it everything about books off the shelf | SPEC S-072, `recorder/what-goes.ts` |
| eraser | the port of the storage that can delete facts, for the reading history alone; `erase` does it in one step: it shows a `StorageView`, all that is stored at that moment, and is answered with an `Erasure`, what goes and what stays | `storage/eraser-port.ts` |
| recorded event | an event that becomes a fact, one of `RECORDED_EVENTS` | `sessions/recorded-events.ts` |
| moment | one look at the clock and the time zone of the device; in a stored record only the milliseconds of it | `sessions/moment.ts`, `adr/001-what-a-reader-keeps.md` |
| touch | whatever shows that the reader is there: a touch, a key, a turned page, or the page coming back to the front | SPEC DEF-11, `sessions/continue-session.ts` |
| active, idle | active time counts as reading: at most 5 minutes after the last touch. The rest of a session is idle | SPEC DEF-11, `sessions/continue-session.ts` |
| skipped | of pages: turned faster than 1,000 words a minute. Their words do not count, and no chapter or book ends by them | `canBeReadIn` in `sessions/speed.ts`, `what-was-read.ts` |
| jump | to open a place that the contents or a link name; what lies between was not read | `sessions/continue-session.ts` |
| recording | what an audiobook holds: its length, its chapters by the second, and its parts. On a shelf one says audiobook | `contracts/edition.ts` |
| part (of a recording) | one sound file inside the kept file, by its bytes; a book of thirty MP3 has thirty | `contracts/edition.ts` |
| gather | find out which of the chosen sound files are one book, and make one file of them | `SoundOpener.gather`, `audiofile/gather.ts` |
| listening | one recording from the moment its player opens until it closes; like "reading" for a text, and not a session | `player/listening.ts` of `feature.player` |
| speed | how many words a minute this reader reads, learned from the sessions; `playbackSpeed` is that of a recording, and `readingVoice` has that of a voice | `sessions/speed.ts` |
| kind | the description of one sort of stored record or fact: its permanent name, its version and its fields; made with `defineRecord` or `defineFact` | `record.ts` |
| unread record | a stored record that is kept but cannot be shown, because it is damaged or newer than the app; the reader is told | `storage/port.ts` |
| metric | one number or series calculated from facts, asked for by name; never the only copy | ARCHITECTURE §5 |
| job | one piece of long work and its finished parts | ARCHITECTURE §5 |
| item | a thing for the room, with one permanent code that is never renamed or reused. In `engine.epub` a `PackageItem` is one file that the package document lists | ARCHITECTURE §6, L6 |
| private folder | where the files of books, their covers and own fonts lie. On the web it is OPFS, which only our address can see; in the Android app it is the app's own folder | ARCHITECTURE §8, ADR 003; its body for the web is `createPrivateFolder` in `platform.storage` |
| shelf | the reader's books as the library shows them | MODULES |
| drawn cover | the cover that the app makes from the title and the authors for a book without a picture: one flat field, a sun and two hills | `shell.look`, `DrawnCover` |
| book to continue | the one read last, unless it is finished; it stands large on top of the shelf | `feature.library`, `arrange-shelf.ts` |
| plank | one of the three shelves that a reader knows: started, finished, want to read; new books lie between them on no plank | `planks.tsx` in feature.library |
| wish | a book on the plank "want to read"; its sign on a cover is the ribbon, and the reader puts the wishes in order | `choose-shelf.ts` in feature.library |
| own shelf | a shelf that the reader has made and named; a book can stand on several, besides its usual place | `core.library`, `own-shelves.ts` in feature.library |
| paper book | a book without an edition: only a title, which the reader moves from plank to plank by hand | `choose-shelf.ts` in feature.library |
| opinion | 1 to 5 paws and one sentence for a finished book, in its record; for the reader alone | `library/records.ts` in core.library |
| spine | the narrow side of a finished book, with its title, behind the covers that stand in front | `spine.tsx` in feature.library |
| goal of the year | how many books the reader wants to finish in a year; not the goal of a day, which counts minutes | `year-goal.ts` in feature.library |
| My words | every looked-up word with its sentence, book and chapter | C3, W3 |
| My data | everything we hold about the reader, as a file, free | R8 |
| internal id | the permanent name of the storage, the backup files and the Android package; not the brand name. It is `pagenest`, `INTERNAL_ID` in code | PLAN §5, DECISIONS |

## The hedgehog and growth

| Word | Meaning | From |
|---|---|---|
| hedgehog | what readers see; `companion` in code | D2a, MODULES |
| active minute | 60 active seconds, summed per local day; the seconds left over at the end of the day do not count | SPEC DEF-11, `companion/units.ts` |
| growth | what all reading has earned so far, as two sums: growth units, stored in whole tenths, and days with a book. It belongs to days, not to sessions: two sessions of one day can earn less together than each would alone | `companion/units.ts` |
| growth unit | what active minutes earn: the first 30 of a day in full, 30–90 at half, 90–180 at a fifth, nothing after; at most 78 a day | SPEC S-051 |
| day with a book | a day with at least 60 active seconds in any mode | SPEC DEF-13 |
| level | 1 to 100, from growth units; the highest one reached never falls | L10, R1 |
| star | what growth gives after level 100, without an end; each costs as much as the last level | L10, `companion/levels.ts` |
| age | one of six stages of the hedgehog's life: `baby` from level 1, `littleOne` 8, `explorer` 16, `bookLover` 30, `storyteller` 55, `sage` 100 | DEC 2026-12-25, `companion/ages.ts` |
| find | what the boat brings from the sea with a step; the number of the step says which. It waits in the boat until the reader takes it out, then it is in the jar. Not a gift, which a level gives | SPEC S-055, core.companion |
| clothes | what the hedgehog wears on its head, its eyes or its neck: its own, which come with an age, and one more piece with every finished book. Not a gift, which stands in the room | SPEC S-102, core.companion |
| medal | an earned reward as a thing in the room: its emblem on a ribbon. In the code `reward-` and the code of the reward | SPEC S-103, `thing-codes.ts` in feature.companion |
| guest | an animal out of an old book that leans on the window sill of the room, one with every fifth step until the next step; in `core.companion` a visitor. The guest book keeps who was here | SPEC S-104, `guests/` in feature.companion |
| wardrobe | the sheet in which the reader chooses them; what hangs in it follows from the number of finished books | `wardrobe/` in feature.companion |
| gift | the one named thing for the room that a level gives. It waits in the box until it is unwrapped; then it is at a place, or in the chest | SPEC S-052, core.companion |
| reward | something earned once and kept for ever, for what was really read: five hours on one day, a hundred days with a book. Not a gift, which a level gives | core.rewards |
| currency | earned only, never sold; changes colours and variants of things already owned | R5 |
| room | the hedgehog's room: a view of facts that already exist, which the reader arranges | L5, ARCHITECTURE §6 |
| jar | the glass jar on the floor of the room that holds the finds | W1 |
| boat | where the hedgehog sits on the home screen; in the player, the handle on the water line | S4 |
| water line | in the player, the line that is the chapter | S4 |
| the tide | the fluid design: one living scene without cards and windows | L9 |
| growth trail | the screen that opens from the level | R3 |

## Screens and looks

| Word | Meaning | From |
|---|---|---|
| Glass, Dusk | the look by day and the look in the evening | L1, L14 |
| look | how the whole app looks: one block of values, in `looks/<look>.css`, chosen by `<html data-look>`: `glass` or `dusk` | PLAN §4, `shell.look` |
| Automatic | the choice of a look for a reader who has chosen none: Glass by day, Dusk from the first orange light of the evening to sunrise | DEF-30, `look-choice.ts` |
| first look | the look that a small script chooses before the first paint; the same script changes it in the evening and in the morning | `first-look.ts` |
| token | one named value of a style. `--look-…` belongs to a look; `--text-`, `--space-`, `--size-` and `--safe-` are the same in every look | `design/tokens.css` |
| water | the still water on which the lower part of a screen stands: the component `Water`; it belongs to the tide | `shell.look` |
| E-ink look | black on white, nothing moves; chosen by hand; after the first release | C7, W7 |
| page colour | the colour of the reading page: Paper, Sepia, Graphite or Night; separate from the look | S3, A8 |
| sheet | a panel that lies over the page and never moves the text; only an alert lies higher | S2, ARCHITECTURE §7 |
| quiet line | the one line below the page of a book: the minutes to the end of the chapter and the per cent of the book. Pressed, it shows the bars | S1, `feature.reader` |
| bars | the two panels that a tap in the middle lays over the page of a book: the way out and the chapter above, the sheets and the buttons that turn the page below | S2, `feature.reader` |
| tap bands | the three bands that show once, over the first book, where a tap does something | S-009, `tap-hint.ts` of `feature.reader` |
| step back | a Back that returns to something inside the top screen, as to the page before a jump, and closes nothing | `back-steps.ts` of `shell.layers` |
| alert | a question before something that cannot be undone, or a message that has to be read first; the highest layer. Its first button changes nothing | ARCHITECTURE §7, `shell.layers` |
| now bar | the small bar that shows what is playing; `nowbar` in code | N1 |
| page | in the window: one of the one or two places a screen is drawn for, at most 800 wide; in a book: one screenful of text; on the web and in tests: an HTML page. A page of the book on paper is always called a printed page | L15, ARCHITECTURE §6 |
| translate | what a format engine does to a chapter: it becomes HTML with names for its addresses, and what no reader sees is left out before the text is counted | `engine.books`, `chapter/translate-chapter.ts` |
| clean | what `engine.pages` does to every chapter before it is shown: takes out what could run or fetch, never a text | ADR 002 |
| link name | what stands in `data-link` in the place of an address, for `findLink` | `publication.ts` |
| veil | a transparent element of our page over the pages of a book, which takes the taps where the frame is deaf; not a layer of `shell.layers` | ADR 002, `veil.ts` in `engine.pages` |
| deaf | of a frame: the browser calls no listener of ours in it, as Safari does while it may run no script | ADR 002, `veil.ts` |
| wall | one of the three things that stand between a book and the reader: the cleaning, the locked frame, the policy | ADR 002 |
| sentence rule | a sentence that begins within two lines of the bottom of a page moves to the next page (wave 3) | A1, ADR 002 |
| hinge | the fold that divides the window of a foldable. It runs down, between left and right, and then nothing lies on it but a book, which takes both pages, or across, between top and bottom | L15, S8 |
| posture | how a foldable is held: flat, or half open like a book or on a table | L15, `platform.window` |
| screen | what the reader opens and closes as a whole, such as the shelf or Settings; it has a name, a heading and a place in the address | ARCHITECTURE §7 |
| history entry | one step of the browser's Back, with an address, which the browser lists and may send on, and a state, which only the app reads. The address names the open screens, the state says which books they show | `history-entries.ts` of `shell.layers` |
| home screen | a screen that is always there, below the others; closing it only puts it back there | `shell.layers` |
| layer | in the window: what decides which screen lies over which: companion, main, full, sheet or alert, from bottom to top. In the code: core, platform and so on, see Layers above | ARCHITECTURE §7 |
| part | what the shell loads from a module and draws in its place: a screen, or a section of one. Of a session: what midnight leaves on one day; all its parts count as one session | `shell.layers`, `sessions/continue-session.ts` |
| movement | something that code moves frame by frame, until it says that it is still; what the style files move is a transition | L11, `shell.motion` |
| quiet numbers | one switch that hides minutes, days and the calendar | C2, W6 |
| first screen | what is drawn when the app opens and nothing is remembered: the shelf, for a new reader under the first run. Its script has a limit | PLAN §9.4 |
| shell note | a message above the pages that covers nothing: a failure that belongs to no screen, a missing book, a held-back book, a new version of the app. Not a note of the reader | `ui/shell-notes.tsx` of `shell.layers` |
| mark | the record `unshownBook`: this book is being opened and has shown no page yet. Not the marks of `engine.marks` | `mark-unshown.ts` of `feature.reader` |
| held-back book | a book whose opening ended the app last time (it filled the memory). The next start does not open it by itself: it shows the shelf, and a shell note with "Try again" | slot `app.held-back`; the mark is the record `unshownBook` of `feature.reader` |
| start note | the text in the page for an app that does not open, in every language: `APP_NOT_STARTED` and a link that loads the page again. It is seen after 10 seconds, and the first drawing removes it | `app/build/start-note.ts` |
| not-kept note | the page that stands in for a page of a later part which is not on the device yet: `PAGE_NOT_KEPT` in every language, and a link that tries again | `app/build/not-kept-note.ts` |
| first run | what a new reader sees once, before the shelf: language, name the hedgehog, first book; `onboarding` in code. Until its three steps are built it is one screen with the language | S6, T-18 |
| settings section | the part of Settings that belongs to one module: the field `settings` of its manifest. It comes and goes with the module | PLAN §4, T-25 |

## How the code is built

| Word | Meaning | From |
|---|---|---|
| module | one folder with one door | ARCHITECTURE §2 |
| door | the one place a module exports from: `index.ts`, or a named entry in the package's `exports` map | PLAN §3 |
| manifest | a module's description as data: id, wave, what it does and needs, events heard and sent, its switches; features add slots, settings and public words | PLAN §3 |
| module list | every module, planned and built; generated into `MODULES.md` | STACK, "The generator" |
| module plan | the approved list of modules in `docs/architecture/modules.mjs`: the source for those not built yet, and what a built one may not contradict. Not `PLAN.md` | STACK, "The generator" |
| wave mark | "from wave 3" behind an event that a line of the module plan hears: nobody sends the event before that wave, so until then the module may be finished without the listener | STACK, "The generator" |
| built, planned | a built module has a folder with a manifest; a planned one has only its line in the module plan. Its wave says when it is finished | STACK, "The generator" |
| generated document | a file, or a marked block of one, that a command writes from the code; never edited by hand | PLAN §7.3 |
| failure | something that went wrong and that the reader may meet; it has a code (`ERROR_CODES`), a sentence and a next step. A mistake in the code is a bug and has none | PLAN §6, `errors.ts` |
| word file | `words/<language>.json` in the folder of a module: one flat JSON object, key → text. The `defineWords` of the module, usually in `words.ts` beside the folder, names the files of all languages | PLAN §3 |
| module card | the module's `README.md`, at most 40 lines, with the same seven headings everywhere | PLAN §3, §7.2 |
| port | an interface to the device or to a service; everything imports ports | PLAN §2 |
| body | one way to fulfil a port (web, Android, later iOS). In `edge` also the content of a request or an answer | PLAN §2 |
| composition root | one of the two files that choose bodies and hand them to the shell: `main.web.ts`, `main.android.ts` | PLAN §2 |
| socket | a small interface, with a place where new pieces of one kind go | PLAN §4 |
| piece | one thing that fills a socket, such as one book format. In `engine.pages` it is also one part of a long chapter, laid out by itself; no other module knows of it | PLAN §4, ADR 002 |
| format engine | an engine that opens a book format: its manifest has `opens`. No module needs one by name | `book-opener.ts` |
| opener | the part of a format engine that opens a file: a `BookOpener`. "To know" a file is to say by its first bytes that it is one's own | `book-opener.ts` |
| `Publication` | an opened book, as a format engine gives it, until it is closed. Not a publication of the app, which has its own line | `publication.ts` |
| first bytes | the beginning of a file, at most 4 KB, by which the engine for it is found | `book-file.ts` |
| archive | the ZIP that an EPUB and other books are, opened within limits; one file of it is unpacked at a time | `books/archive/open-archive.ts` |
| package document | the file of an EPUB (`.opf`) that lists its files, their reading order and what the book says of itself | `epub/package-document.ts` |
| spine | the files of the chapters in their reading order, as the package document lists them | `epub/package-document.ts` |
| lock | the encryption with which a shop closes a book (DRM); scrambled fonts are none | `epub/find-lock.ts` |
| renderer | the part of a page engine that shows a `Publication`: a `PageRenderer`. The place on the screen that it fills is its host | `page-renderer.ts` |
| dress | how the pages of a book look: font, size, spacing, margins, colours, columns. Not the look, which is that of the app | `page-renderer.ts` |
| route | one address of the server and what it answers; the socket `ServerRoute`, one file in `edge/src/routes` | PLAN §4 |
| guard | a check that stands before every route of the server: headers, origin, limits. The browser's question before a request (OPTIONS) is answered by the origin guard and meets no limit | `create-server.ts` |
| account | the scrambled account number under which the server keeps a reader's records; never the number Google or Apple gives | `sign-in.ts` |
| address | in `edge`: the part of a URL that leads to a route. Where a caller comes from on the internet is the network address | `route.ts` |
| refusal | an answer of the server that says no: a code, a sentence and the id of the request. Its codes are the server's own, not error codes of `core.contracts`. In `stored-fields.ts` it is the sentence that says what a field of a stored record has to be. In `platform.files` a refused item is something handed over that the app does not take; it has a failure of `core.contracts`, with a sentence and a next step. In `shell.import` a refused file is one that did not become a book; its answer has such a failure too | `server-errors.ts`, `stored-fields.ts`, `files/port.ts`, `shell.import` |
| migration | one numbered SQL file that changes the server's database; never edited after release. On the device the word is storage step | `edge/migrations` |
| kit | the ready set of tests every piece of a socket must pass | PLAN §4 |
| module plan | the approved list of modules in `docs/architecture/modules.mjs`. Not `PLAN.md` | STACK, "The scaffold commands" |
| draft | the first version of a module or a piece, written by `pnpm new:module` or `pnpm new:piece`: it passes the checks, and its TODOs and todo tests say what is missing | STACK, "The scaffold commands" |
| recipe | how one more piece of a kind is added, as numbered steps that the test follows too | `docs/EXTENDING.md` |
| claim | in the storage: the hold of one window on one record, which ends with the window; only the window that has it closes a session that was left. In a recipe: a sentence about what fails, and with which words, when one step is forgotten | `storage/port.ts`, `scripts/recipes/` |
| bench | what the test of a piece hands to the kit: the piece, and the means to try it, such as a device that refuses to write | `contracts/kit.ts` |
| test page | a page in `tests/e2e/pages/` that holds one part of the app and nothing else, for tests that need a real browser | STACK, Browser tests |
| module context | what the shell gives a module while the app runs: sending its events, the bodies of the ports it needs, the contexts of the modules it needs, and the engine that opens a file | `context.ts` |
| listener | the function of a module that reacts to one event; its manifest names it under `hears` | `context.ts` |
| file window | the window of the system in which the reader chooses files; in a browser an `<input type="file">` opens it | `files/port.ts` |
| delivery | what reached the app at once without the file window: files, and what was refused with its reason. The stored `arrival` begins later, when `shell.import` takes a file | `files/port.ts` |
| receiver | the part of the app that takes deliveries; of several, the newest | `files/port.ts` |
| subscriber | a function that is called after something has changed, such as a switch, the window or the open screens; it hears no events | `createSubscribers` |
| slot | a named place on a screen that a module may fill | PLAN §4 |
| host folder | the one folder that may import an outside library | PLAN §4 |
| copied library | code of others that no package brings, kept in `packages/engines/src/vendor/` as its originals and our changes | STACK, "Copied libraries" |
| original | in a copied library, a file as its author wrote it. Not the original of a book, which is the line "file" | `scripts/copied-libraries/` |
| used file | in a copied library, an original with our changes made in it by `pnpm copied:write`; the only one that is imported | `scripts/copied-libraries/` |
| software licence | what the author of an outside package allows us to do with it; `licence` in `scripts/licences/` and `LICENCES.md`. A store purchase is the module name `licence` | STACK, "CI" |
| storage step | one file that moves stored records to the next version; never edited after release | PLAN §5 |
| release record | the fingerprints of all released storage steps, in `released-steps.json`; a released step that has changed fails the tests | STACK, "The lock on storage steps" |
| saved copy | what the storage held after one storage step, as a JSON file beside it; a test opens it with the steps of today | PLAN §5, `storage/step.ts` |
| storage device | the part of a storage body that touches the device: it keeps plain records by key and knows no kinds, versions or checks; the rest of a body is shared | `storage/device.ts` |
| stored file | a file that lies on the device whole, under its fingerprint; `StoredFile`. A kept file is another thing: a generated public file | `files/port.ts` in `platform.storage` |
| unfinished file | the beginning of a file that is being copied onto the device, or was when the app ended; it is counted, never listed | `files/port.ts` in `platform.storage` |
| piece of a file | at most 4 MB of a file, the most of it that is in memory while it is copied onto the device; `PIECE_BYTES`. Not a piece that fills a socket, which has its own line | `files/keep-file.ts` in `platform.storage` |
| sample shelf | the folder `samples/`: test books and texts, later sounds, each with its licence and source in a `record.json`; tests ask for one by name | PLAN §2, `samples/README.md` |
| sound book | a sample book with nothing wrong in it, which has to open; not an audiobook | `samples/src/names.ts` |
| marked text | a chapter in which each sentence stands on a line of its own, marked by hand | `samples/README.md` |
| switch | one of four ways to turn a module off: build, release, Pro, personal | ARCHITECTURE §3 |
| switchable | said of a module that a switch can turn off: its manifest names the switches in `switchedOff`. The opposite is "never off", `switchedOff: "never"` | ARCHITECTURE §3 |
| sleeping module | a module that ships but is off for everybody, because its id stands in `DORMANT`; the opposite is awake | `app/src/dormant.ts` |
| build-off | said of a module outside core whose folder is in the repository but which `MODULES` does not list; nothing of it may be in the built files | PLAN §8 |
| switch-off test | CI starts the app once per switchable module with it off; reading a book must still work, except with `engine.epub` off (DECISIONS, 2026-12-23, wave 1, answer 7) | ARCHITECTURE §3, PLAN §4 |
| removal test | `pnpm test:removal`: each switchable module is deleted in turn from a copy of the repository, and the rest is type-checked, built, tested and opened, screen by screen. CI runs it at night | PLAN §4; STACK, "The removal test" |
| facts file | `app.config.ts`: name, address, platforms, formats and public sentences, from which every public surface is generated; the price joins when it is decided; not a store of facts | PLAN §9.1 |
| public surface | what people outside read about the app: the website, the store texts, the head of `README.md`, and the files for search engines and assistants | PLAN §9.1 |
| kept file | a generated public file that is in the repository, so that a changed text is seen in review: store texts, the head of `README.md`, the change dates. The website is built, not kept | STACK, The public layer |
| publication | one version of the app or of the website put on its address by `pnpm publish:app` or `pnpm publish:site`, and proved there. Not a release in a store, and not the opened book, `Publication` | STACK, "Publishing the app" |
| live | what a reader gets from the address of the app at this moment | STACK, "Publishing the app" |
| live check | every file of the build is fetched from the live address and compared, and what two settings at Cloudflare do is looked for: no answer tells a browser to report, and `http` leads to `https`; the last step of a publication, and all of `pnpm publish:check` | `scripts/publish/live-check.ts` |
| new version | a build of the app that is whole on the device and waits beside the one that runs, until the reader taps "Update" or closes every window | `app-versions.ts`, STACK, "The first screen and the built app" |
| later part | files that a device keeps, all together, from their first use on and not at the first visit, such as one reading font. Not a script that is merely loaded with `import("…")`: that one is kept at the first visit. Not the part of a screen, `Part`, and not one from a later wave | `app/build/later-parts.ts`; STACK, "The first screen and the built app" |
| put back | to show readers again the version from before a publication that failed | `scripts/publish/put-back.ts` |
| upload manifest | the list that opens an upload: each file of the build with its hash and size. Not the manifest of a module, and not the web manifest | `scripts/publish/upload-manifest.ts` |
| fingerprint | in `scripts/publish/`: what one address answered before a publication, in short; it shows whether a put back brought the same again. The fingerprint of a book file is in the line "file", that of a storage step in "release record" | `scripts/publish/fingerprints.ts` |
| platform state | `available`, `soon` or `later`: whether the web app, the Android app or the iPhone app can be had. This platform is a kind of device, not the layer | DECISIONS |
| screen matrix | every screen in every test window, look and language, checked for what is cut, covered, too pale or out of reach of the keys | PLAN §8, `tests/e2e/README.md` |
| screen check | one question the matrix asks of every screen, such as `cut`; it answers in sentences | `matrix/screen-checks.ts` |
| bad screen | a screen of a test page that is wrong on purpose, to prove that a screen check finds it | `tests/e2e/README.md` |
| sound screen | the screen of a test page on which nothing is wrong, though it looks so; no screen check may blame it | `tests/e2e/README.md` |
| played foldable | the answers of a foldable about hinge and posture, given by a test in a browser that knows neither | `support/played-foldable.ts` |
| exception | a test that one browser cannot pass, with the reason; it has to fail there, or is left out where it hangs | `support/exceptions.ts` |
| test window | one window the app is tested in, with its hinge and posture: from a phone of 320 px to a monitor | `support/windows.ts` |
| test page | a small page that holds one part of the app, for tests that need a real browser; never shipped | `tests/e2e/README.md` |
| wave | one of seven build steps, each a working app | ARCHITECTURE §11 |
| gate | a point where work stops until Moni approves: SPEC, then the task list of a stage or wave | PLAN §1 |
| `noLayer` | the setting that lists files and folders in no layer: they build, check or start the app | STACK, "The structure check" |
| `entries` | the setting that lists files which a page or a command starts, so no import leads to them | STACK, "The structure check" |
| `libraries` | the setting that names the host folder of each outside library that ships, also of each file of a copied one | STACK, "The structure check" |
| `awaited` | the setting that lists findings a coming task will settle, each with that task | STACK, "The structure check" |
| prose | what people wrote for people: a Markdown document, or the comments of another file. `docs:check` looks for cited files, sections and decisions only there | STACK, "The documentation check" |
| fixture | a file in `tests/structure/` that breaks one rule on purpose, to prove that the check refuses it | PLAN §12, T-04 |
| ADR | architecture decision record: a decision too long for one bullet, as a page in `docs/adr/` | PLAN §7 |
| the forge | the repository `simeonts-microapp-forge`: the standards, skills and checks this app is built with, and its research reports | DECISIONS |
| reader app | the working title of Hoglit in the reports and drawings before 2026-12-22 | DECISIONS |

## Free, Pro and the outside world

| Word | Meaning | From |
|---|---|---|
| Free, Pro | the two tiers; Pro is one purchase, with no subscription | P5 |
| tier | whether a module or a number is Free, Pro, or Free with a Pro part | R7, MODULES |
| privacy page | the page that says what the app keeps and what reaches us, at `privacyPath`; plain HTML beside the app, no screen of it | STACK |
| open fact | a fact in `app.config.ts` that nobody has given yet, written in square brackets: `[NAME]`; publishing refuses a page that shows one | STACK |
| pass | the signed proof of Pro; works offline and without signing in | ARCHITECTURE §6 |
| BYOAI | bring your own AI: AI features run with the reader's own key; we host no AI | P4, P5 |
| Read ⇄ Listen | switching between the text and the audiobook of one book at the same place | F4, ARCHITECTURE §6 |
| KOReader Sync | a sync server the reader names; carries only the place, to and from a pocket e-ink reader | C1 |
| OPDS | the feed format of book catalogues; the app uses OPDS 2 inside and translates older feeds | ARCHITECTURE §8 |
| OPFS | the browser's private file storage, where book files are kept on the web | ARCHITECTURE §5, §8 |
| Capacitor | the shell that carries the web app as an Android app, and later an iPhone app | A4, P2 |
