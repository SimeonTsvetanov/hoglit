# MODULES — every module

Written by `pnpm generate`; never edited by hand. A built module has a folder with a manifest, `module.ts`, which describes it; its tier is in `core.entitlements`. A planned one is described by its line in [`architecture/modules.mjs`](architecture/modules.mjs). The wave says when a module is finished. Until then a built one may still lack a part of what it uses, sends or hears: “Still to come” names it. An event that is heard “from wave 3” has no sender before that wave.

**98 modules: 78 built, 20 planned.** “Switched off” is what the reader then notices. A column in which a whole layer has nothing to say is left out. The same list as a map to click through: [`architecture/mind-map.html`](architecture/mind-map.html).

## Core — `packages/core`

Pure rules and calculations. No screen, no storage, no network.

| Module | State | What it does | Uses | Wave |
|---|---|---|---|---|
| `core.contracts` | [built](../packages/core/src/contracts/) | Shared types and checks: Publication, Locator, Edition, Session, events, module manifest | — | 1 |
| `core.locator` | [built](../packages/core/src/locator/) | A place in a book that survives font, screen and engine changes; maps text to audio from wave 6 | `core.contracts`, `core.text` | 1 |
| `core.text` | [built](../packages/core/src/text/) | Sentences, Bulgarian abbreviations and dialogue dashes, the search in a text, telling a Bulgarian text by its letters; Cyrillic charset detection from wave 5 | `core.contracts` | 1 |
| `core.pagebreak` | [built](../packages/core/src/pagebreak/) | Decides where a page may end: plain fill first, sentence or clause ends from wave 3 | `core.contracts` | 1 |
| `core.library` | [built](../packages/core/src/library/) | Metadata clean-up, series, text and audio editions of one book, sorting, search | `core.contracts`, `core.text` | 1 |
| `core.sessions` | [built](../packages/core/src/sessions/) | What counts as active reading and, from wave 2, listening; reading speed and time left | `core.contracts` | 1 |
| `core.metrics` | [built](../packages/core/src/metrics/) | One small named query per number, over everything, some days or one book | `core.sessions`, `core.companion`, `core.library`, `core.locator` | 1 |
| `core.companion` | [built](../packages/core/src/companion/) | Growth curve, 100 levels and stars after them, six ages, the gift of each level for the room and the find from the sea of each step; from wave 4 it also knows the highest level reached, which never falls, and the earned currency | `core.contracts` | 1 |
| `core.items` | planned | Only the catalogue of things for the room: permanent code, kind of place, how it is received | `core.contracts` | 4 |
| `core.notes` | [built](../packages/core/src/notes/) | Bookmarks, highlights and notes: their record, their order, and the file that they go out in | `core.contracts`, `core.locator` | 3 |
| `core.lookup` | [built](../packages/core/src/lookup/) | Looked-up words and the dictionaries of the reader: their records, and which forms of a word a dictionary could have | `core.contracts`, `core.text` | 1 |
| `core.rewards` | [built](../packages/core/src/rewards/) | The 100 rewards and the seal of every year: what each is earned for, how far the reader is, and which were earned for ever | `core.contracts`, `core.metrics`, `core.sessions` | 4 |
| `core.entitlements` | [built](../packages/core/src/entitlements/) | The Free/Pro table; the free trials from wave 6 | `core.contracts` | 1 |
| `core.sync` | [built](../packages/core/src/sync/) | What of a reader goes from one device to another, how two versions of it join, and what is new since the last time | `core.companion`, `core.contracts`, `core.library`, `core.rewards`, `core.sessions` | 4 |
| `core.convert` | [built](../packages/core/src/convert/) | What a book can be converted into, for which screens, and under which name | `core.contracts` | 6 |
| `core.gamebook` | planned | Gamebook format, dice and choices, checks for dead ends | `core.contracts` | 7 |

## Platform — `packages/platform`

Doors to the device and to outside services. One port, several implementations.

| Module | State | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|---|
| `platform.storage` | [built](../packages/platform/src/storage/) | Records and settings in IndexedDB, book files in OPFS | `core.contracts` | — | 1 |
| `platform.files` | [built](../packages/platform/src/files/) | Pick, drop, share-in, open-with; save-out from wave 3 | `core.contracts` | — | 1 |
| `platform.net` | [built](../packages/platform/src/net/) | Requests with limits, retries and offline state | `core.contracts` | — | 3 |
| `platform.media` | [built](../packages/platform/src/media/) | What plays now, on the lock screen and the buttons of a headset; keep-screen-on later | `core.contracts` | — | 2 |
| `platform.voice` | [built](../packages/platform/src/voice/) | The voices of the device, and six of our own beside them | `core.contracts`, `platform.net` | — | 3 |
| `platform.system` | planned | Haptics, sounds | `core.contracts` | — | 4 |
| `platform.reminder` | [built](../packages/platform/src/reminder/) | Lets the phone remind the reader at the planned moments, also while the app is closed, and asks whether it may | `core.contracts` | — | 4 |
| `platform.keys` | [built](../packages/platform/src/keys/) | Volume keys, keyboards and Bluetooth page turners as page-turn buttons | `core.contracts` | — | 1 |
| `platform.window` | [built](../packages/platform/src/window/) | The window: its size, a hinge that divides it, how the device is held; says when they change | `core.contracts` | — | 1 |
| `platform.identity` | [built](../packages/platform/src/identity/) | Optional Google sign-in; a second login on iPhone | `core.contracts` | — | 6 |
| `platform.profile` | [built](../packages/platform/src/profile/) | The app's side of the profile on our server: sends what is new here, brings in what is new there | `core.companion`, `core.sessions`, `core.sync`, `platform.identity`, `platform.net`, `platform.storage` | — | 6 |
| `platform.billing` | planned | Google Play purchase; App Store later | `platform.net` | — | 6 |
| `platform.analytics` | planned | Counters without an identifier (Umami) | `platform.net` | Nothing visible; no usage counters | 6 |
| `platform.ads` | planned | Empty slot. No ad code is in the build | `core.contracts` | Already off (D9) | 6 |

## Engines — `packages/engines`

Open files, lay out pages, play sound. No buttons, no React.

| Module | State | What it does | Uses | Sends | Switched off | Wave |
|---|---|---|---|---|---|---|
| `engine.books` | [built](../packages/engines/src/books/) | What the engines for texts share: files in a ZIP, markup as a tree, a chapter in HTML with its measures | `core.contracts`, `core.text` | — | — | 1 |
| `engine.epub` | [built](../packages/engines/src/formats/epub/) | EPUB 2/3, KEPUB | `core.contracts`, `engine.books` | — | EPUB files do not open | 1 |
| `engine.fb2` | [built](../packages/engines/src/formats/fb2/) | FB2, FB2.ZIP | `core.contracts`, `engine.books` | — | FB2 files do not open | 5 |
| `engine.mobi` | [built](../packages/engines/src/formats/mobi/) | MOBI, AZW3 without a lock | `core.contracts`, `engine.books` | — | MOBI and AZW3 files do not open | 5 |
| `engine.plain` | [built](../packages/engines/src/formats/plain/) | TXT, Markdown, HTML, MHTML, SFB | `core.contracts`, `engine.books` | — | Plain-text files do not open | 5 |
| `engine.narrator` | [built](../packages/engines/src/narrator/) | Six Bulgarian voices of our own, which speak on the device | `core.contracts`, `platform.voice` | — | — | 3 |
| `engine.office` | [built](../packages/engines/src/formats/office/) | DOCX, DOC, ODT, RTF | `core.contracts`, `engine.books` | — | Office documents do not open | 5 |
| `engine.pdf` | [built](../packages/engines/src/formats/pdf/) | PDF: its pages as they are, and the text in them | `core.contracts`, `engine.books` | — | PDF files do not open | 5 |
| `engine.chm` | [built](../packages/engines/src/formats/chm/) | CHM, the help of Windows | `core.contracts`, `engine.books` | — | CHM files do not open | 5 |
| `engine.djvu` | [built](../packages/engines/src/formats/djvu/) | DjVu: scanned books, and the text behind their pages | `core.contracts`, `engine.books` | — | DjVu files do not open | 5 |
| `engine.comic` | [built](../packages/engines/src/formats/comic/) | CBZ, CBR, CB7 and CBT: pictures in an archive, one for each page | `core.contracts`, `engine.books` | — | Comics do not open | 5 |
| `engine.audiofile` | [built](../packages/engines/src/formats/audiofile/) | MP3, M4B/M4A, Opus, Vorbis, FLAC, WAV: chapters, cover, tags; several files as one book | `core.contracts` | — | Audio files do not open | 2 |
| `engine.pages` | [built](../packages/engines/src/pages/) | Lays out flowing text in pages; themes, fonts, page turns | `core.library`, `core.locator`, `core.text`, `core.pagebreak`, `engine.marks` | — | — | 1 |
| `engine.fixed` | [built](../packages/engines/src/fixed/) | Shows fixed pages (PDF, comics): zoom, fit, spreads; a second page renderer that the reader shows through the same socket | `core.locator`, `engine.pages` | — | — | 1 |
| `engine.marks` | [built](../packages/engines/src/marks/) | Draws highlights, search hits and the spoken sentence behind the letters of a page | `core.contracts` | — | — | 1 |
| `engine.player` | [built](../packages/engines/src/player/) | One audio timeline over many files: speed, pauses, loudness | `core.contracts` | — | — | 1 |
| `engine.speech` | [built](../packages/engines/src/speech/) | Reads a book aloud, sentence by sentence, with a voice of the device | `core.contracts`, `core.text`, `core.locator`, `platform.voice` | — | — | 3 |
| `engine.backup` | [built](../packages/engines/src/backup/) | The backup file: a ZIP with all records and, if the reader wants them, the books | `core.contracts`, `engine.books` | — | — | 3 |
| `engine.convert` | [built](../packages/engines/src/convert/) | Writes an opened book as a file of another format, with pictures that an e-ink reader can show, and cuts and joins recordings without changing their sound | `core.contracts`, `core.convert`, `core.text`, `engine.books` | — | — | 6 |
| `engine.dictionary` | [built](../packages/engines/src/dictionary/) | StarDict and dictd dictionaries, offline | `core.contracts`, `core.text` | — | — | 3 |
| `engine.stage` | planned | Plays the hedgehog animation (Rive, dotLottie as fallback) | `core.contracts` | — | — | 4 |
| `engine.jobs` | planned | Long work that survives closing the app: imports, conversion, AI | `platform.storage` | `job.changed` | — | 5 |
| `engine.ai` | planned | Talks to the user's own AI provider; cost estimate first | `platform.net`, `platform.storage`, `engine.jobs` | — | — | 7 |

## Shell — `app/src/shell`

Holds the modules together: switches, events, screens, theme, languages.

| Module | State | What it does | Uses | Sends | Hears | Still to come | Wave |
|---|---|---|---|---|---|---|---|
| `shell.registry` | [built](../app/src/shell/registry/) | List of modules and their switches; loads a module when first needed | `core.contracts`, `core.entitlements`, `shell.events` | — | — | — | 1 |
| `shell.events` | [built](../app/src/shell/events/) | The event bus | `core.contracts` | — | — | — | 1 |
| `shell.recorder` | [built](../app/src/shell/recorder/) | Writes every reading fact in the background, whether or not a screen shows it | `shell.events`, `shell.import`, `core.sessions`, `core.companion`, `core.library`, `core.locator`, `core.metrics`, `platform.storage` | `session.ended`, `session.removed` | `book.added`, `book.removed`, `book.finished`, `note.changed from wave 3`, `companion.grew from wave 4`, `room.changed from wave 4`, `companion.renamed from wave 4`, `reward.earned from wave 4`, `look.changed` | `note.changed`, `companion.grew`, `room.changed` | 1 |
| `shell.import` | [built](../app/src/shell/import/) | The one way in for every book: recognises the file, keeps the original and its record, says that a book was added | `core.library`, `core.lookup`, `platform.files`, `platform.storage`, `shell.registry`, `shell.events` | `book.added` | — | — | 1 |
| `shell.panes` | [built](../app/src/shell/panes/) | One page or two, and where each stands in the window; the hinge between them, swapping the sides | `platform.window`, `platform.storage` | — | — | — | 1 |
| `shell.layers` | [built](../app/src/shell/layers/) | Library below, reader and player above, then sheets, an alert on top; the Back button | `platform.storage`, `shell.registry`, `shell.motion`, `shell.panes`, `shell.look`, `shell.words` | — | — | — | 1 |
| `shell.look` | [built](../app/src/shell/look/) | Replaceable looks (one value file each), fonts, motion setting; follows the day when set to Automatic; E-ink mode after the first release | `core.library`, `platform.storage`, `shell.daylight` | — | — | — | 1 |
| `shell.reading` | [built](../app/src/shell/reading/) | The open book for every module that adds to it: its page, what is selected, the marks on it, the way to a place | `core.contracts`, `core.library`, `core.sessions`, `platform.storage`, `shell.layers` | — | — | — | 1 |
| `shell.sound` | [built](../app/src/shell/sound/) | What the player and the voice share: speed, sleep timer, the sessions and the place of what is heard | `core.contracts`, `core.locator`, `engine.player`, `platform.storage`, `shell.look`, `shell.recorder`, `shell.words` | — | — | — | 2 |
| `shell.motion` | [built](../app/src/shell/motion/) | All movement in one place: springs, the water surface, flights between screens; stops by itself, off with less motion | `shell.look` | — | — | — | 1 |
| `shell.daylight` | [built](../app/src/shell/daylight/) | The real part of the day from the phone's clock: day, sunset or night, how dark, where the sun is | `core.contracts`, `core.sessions` | — | — | — | 1 |
| `shell.emblems` | [built](../app/src/shell/emblems/) | The emblem and the name of every reward, for each screen that shows one | `core.rewards`, `shell.words` | — | — | — | 4 |
| `shell.words` | [built](../app/src/shell/words/) | English and Bulgarian texts, one small file per module | `platform.storage` | — | — | — | 1 |

## Features — `app/src/features`

What the user sees. A feature never imports another feature.

| Module | State | What it does | Uses | Sends | Hears | Still to come | Tier | Appears in | Switched off | Wave |
|---|---|---|---|---|---|---|---|---|---|---|
| `feature.library` | [built](../app/src/features/library/) | The home screen: the book to continue, shelf, import, search | `core.library`, `core.locator`, `core.metrics`, `core.sessions`, `engine.player`, `platform.files`, `platform.storage`, `shell.daylight`, `shell.import`, `shell.layers`, `shell.look`, `shell.motion`, `shell.recorder`, `shell.registry`, `shell.words` | `book.removed`, `book.finished`, `position.changed` | `book.added`, `position.changed`, `book.finished` | — | Free | main.shelf, sheet.menu, sheet.book, sheet.pick-book, sheet.finished-book, sheet.wishes, sheet.choose-own-shelf, sheet.own-shelf, sheet.fill-own-shelf, sheet.year-goal, alert.remove-book, alert.add-shared, app.to-continue, app.has-book, settings, menu | — | 1 |
| `feature.reader` | [built](../app/src/features/reader/) | Reading screen: pages, contents, Aa; what others add to it stands on it | `engine.pages`, `engine.fixed`, `core.locator`, `core.library`, `core.sessions`, `core.text`, `platform.storage`, `platform.files`, `platform.keys`, `shell.import`, `shell.registry`, `shell.recorder`, `shell.layers`, `shell.look`, `shell.motion`, `shell.panes`, `shell.reading`, `shell.words` | `position.changed`, `chapter.ended`, `book.finished` | — | — | Free | sheet.text, sheet.text-of-new-books, sheet.own-colours, full.reader, sheet.more, sheet.contents, sheet.book-note, alert.picture, app.held-back, settings | — | 1 |
| `feature.player` | [built](../app/src/features/player/) | Listening screen: chapters, speed, sleep timer, sound | `core.contracts`, `core.library`, `core.locator`, `engine.player`, `platform.media`, `platform.storage`, `shell.recorder`, `shell.layers`, `shell.look`, `shell.motion`, `shell.reading`, `shell.sound`, `shell.words` | `position.changed`, `chapter.ended`, `book.finished` | `book.added`, `book.removed` | — | Free | full.player, sheet.chapters, sheet.speed, sheet.sound, app.car, sheet.sleep | Audiobooks stay on the shelf but do not play | 2 |
| `feature.nowbar` | [built](../app/src/features/nowbar/) | The small bar that shows what is playing | `engine.player`, `shell.layers`, `shell.look`, `shell.words` | — | — | — | Free | app.bar | No mini player; the player still works | 2 |
| `feature.onboarding` | [built](../app/src/features/onboarding/) | Language, meet the hedgehog, first free book | `platform.files`, `platform.storage`, `shell.import`, `shell.layers`, `shell.look`, `shell.registry`, `shell.words` | — | — | — | Free | app.opening, main.first-run, settings | The app opens straight into the library | 1 |
| `feature.settings` | [built](../app/src/features/settings/) | All settings; every module adds its own section | `shell.registry`, `shell.panes`, `shell.look`, `shell.words`, `shell.layers` | `look.changed` | — | `shell.panes` | Free | main.settings, settings, menu | — | 1 |
| `feature.help` | [built](../app/src/features/help/) | Help, privacy, licences, report a problem | `shell.recorder`, `shell.layers`, `shell.look`, `shell.words` | `history.deleted` | — | — | Free | main.help, main.licences, main.report, alert.delete-history, settings, menu | — | 1 |
| `feature.notes` | [built](../app/src/features/notes/) | Bookmarks, highlights, notes; export to a file | `core.library`, `core.locator`, `core.notes`, `engine.player`, `platform.files`, `platform.storage`, `shell.layers`, `shell.look`, `shell.reading`, `shell.sound`, `shell.words` | `note.changed` | — | — | Free | main.notes, sheet.notes, sheet.note, reader.opened, reader.selection, reader.button, player.button, reader.sign, menu | No highlights or notes; existing ones stay saved | 3 |
| `feature.search` | [built](../app/src/features/search/) | Finds words in the open book, shows each place with what stands around it, and marks them on the page | `core.contracts`, `core.locator`, `core.sessions`, `core.text`, `shell.layers`, `shell.look`, `shell.reading`, `shell.words` | — | — | — | Free | sheet.search, reader.opened | No search inside a book | 3 |
| `feature.lookup` | [built](../app/src/features/lookup/) | Dictionaries for the selected word, and the list My words | `core.contracts`, `core.lookup`, `core.text`, `engine.dictionary`, `platform.files`, `platform.storage`, `shell.import`, `shell.layers`, `shell.look`, `shell.reading`, `shell.words` | — | — | — | Free | reader.word, sheet.word, notes.words, settings | No Dictionary button, and no tab My words | 3 |
| `feature.readaloud` | [built](../app/src/features/readaloud/) | Reads the open book aloud with a voice of the device, marks the sentence and turns the pages | `core.contracts`, `core.library`, `core.locator`, `core.sessions`, `engine.player`, `engine.speech`, `platform.media`, `platform.storage`, `platform.voice`, `shell.layers`, `shell.look`, `shell.reading`, `shell.recorder`, `shell.sound`, `shell.words` | `position.changed`, `chapter.ended`, `book.finished` | — | — | Free | reader.row, reader.voice, sheet.voice | No read-aloud | 3 |
| `feature.about` | [built](../app/src/features/about/) | What Hoglit is, which version runs and what is new in it; the way to the home screen | `core.sessions`, `platform.storage`, `shell.layers`, `shell.look`, `shell.words` | — | `session.ended` | — | Free | main.about, sheet.install, shelf.news, settings, menu | No About in the menu, and nobody offers to install the app; reading is unchanged | 1 |
| `feature.backup` | [built](../app/src/features/backup/) | Everything in one file, and back again | `core.companion`, `core.contracts`, `core.library`, `core.locator`, `core.lookup`, `core.notes`, `core.rewards`, `core.sessions`, `core.sync`, `engine.backup`, `platform.files`, `platform.storage`, `shell.import`, `shell.layers`, `shell.look`, `shell.panes`, `shell.recorder`, `shell.registry`, `shell.words` | — | — | — | Free | sheet.backup, sheet.restore, settings | No manual backup | 4 |
| `feature.companion` | [built](../app/src/features/companion/) | The hedgehog on its boat, its name, its level, its growth trail and the numbers of the reader; its ship, which grows with the levels from one cabin to nine, with the gifts, the furniture from the sea and the rewards, which the reader arranges, the finds from the sea, the wardrobe with the clothes that finished books bring, the guests at its window, and how it brings a new book, opens one, starts a recording and puts them back; what the widget of an Android phone shows, and the picture that a reader can share | `core.companion`, `core.items`, `core.library`, `core.metrics`, `core.rewards`, `core.sessions`, `engine.player`, `engine.stage`, `platform.files`, `platform.storage`, `platform.system`, `shell.daylight`, `shell.emblems`, `shell.import`, `shell.layers`, `shell.look`, `shell.motion`, `shell.recorder`, `shell.words` | `companion.grew`, `room.changed`, `companion.renamed` | `session.ended`, `session.removed`, `chapter.ended`, `book.finished`, `reward.earned` | `core.items`, `engine.stage`, `platform.system`, `companion.grew`, `room.changed`, `chapter.ended` | Free | first-run.name, first-run.picture, companion.home, main.growth, stats.companion, shelf.companion, menu.companion, companion.finds, sheet.wardrobe, sheet.card, sheet.year, sheet.by-hand, sheet.guests, sheet.finds, alert.bringing, shelf.bringing, app.seeker, app.work, app.monocle, app.widget, companion.room, main.tour, settings, menu | No hedgehog anywhere; reading is unchanged | 4 |
| `feature.reminder` | [built](../app/src/features/reminder/) | Reminds the reader of the book once a day on an Android phone, at an hour that they choose and only while the goal of the day is not reached | `core.companion`, `core.metrics`, `core.sessions`, `platform.reminder`, `platform.storage`, `shell.daylight`, `shell.layers`, `shell.look`, `shell.recorder`, `shell.words` | — | `session.ended`, `session.removed` | `session.removed` | Free | app.reminder, settings | No reminder | 4 |
| `feature.catalogues` | [built](../app/src/features/catalogues/) | Free books and recordings that nobody has a right in any more: lists to look through, and one tap that brings a book from its library to the shelf | `core.contracts`, `core.text`, `platform.files`, `platform.net`, `shell.import`, `shell.layers`, `shell.look`, `shell.words` | — | — | — | Free | main.free-books, sheet.free-book, menu | Books come only from files | 5 |
| `feature.pro` | planned | What Pro gives, buy, restore | `core.entitlements`, `platform.billing`, `platform.identity` | `pro.changed` | — | — | Free | settings, locked buttons | Nothing can be bought; the free app is unchanged | 6 |
| `feature.profile` | [built](../app/src/features/profile/) | Sign in and never lose the hedgehog: name, level, items, room, statistics; new phone; "My data" as a file and delete | `core.library`, `core.sync`, `platform.files`, `platform.identity`, `platform.profile`, `platform.storage`, `shell.layers`, `shell.look`, `shell.words` | — | `session.ended`, `session.removed`, `book.removed`, `reward.earned`, `history.deleted`, `companion.renamed` | — | Free | main.profile, alert.delete-profile, first-run.sign-in, first-run.small-print, shelf.news, settings, menu | The hedgehog lives only on this phone and in the backup file | 6 |
| `feature.sync` | planned | Places, highlights and notes on every device | `core.sync`, `platform.profile`, `platform.storage` | — | `position.changed`, `note.changed`, `pro.changed` | — | Pro | settings | Places and notes stay on each device | 6 |
| `feature.kosync` | planned | Keeps the place in step with an e-ink reader through a KOReader Sync server the reader names; Android app only, the web version says so | `core.locator`, `platform.net`, `platform.storage` | — | `position.changed` | — | Free | settings | The place stays inside this app | 6 |
| `feature.readlisten` | planned | One place for the book and its audiobook | `core.locator`, `core.library`, `platform.storage` | — | `position.changed` | — | Free + Pro | reader bar, player bar | Text and audio keep separate places | 6 |
| `feature.stats` | [built](../app/src/features/stats/) | The month as a calendar of days with a book, the year and the total; the month that opens first comes later in wave 4 | `core.companion`, `core.metrics`, `core.sessions`, `platform.storage`, `shell.daylight`, `shell.layers`, `shell.look`, `shell.motion`, `shell.recorder`, `shell.registry`, `shell.words` | — | `session.ended`, `session.removed`, `book.finished` | — | Free + Pro | main.stats, menu | No statistics on screen; everything is still recorded | 4 |
| `feature.rewards` | [built](../app/src/features/rewards/) | The cabinet with the 100 rewards and the seals of the years; says once when a new one was earned | `core.metrics`, `core.rewards`, `core.sessions`, `platform.storage`, `shell.daylight`, `shell.emblems`, `shell.layers`, `shell.look`, `shell.recorder`, `shell.words` | `reward.earned` | `session.ended` | — | Free | main.rewards, sheet.reward, shelf.news, menu | No rewards; the hedgehog still grows | 4 |
| `feature.converter` | [built](../app/src/features/converter/) | Converts a book into another format, repairs its pictures and cover for an e-ink reader, and cuts or joins a recording by its chapters | `core.contracts`, `core.convert`, `core.library`, `engine.convert`, `platform.files`, `platform.storage`, `shell.import`, `shell.layers`, `shell.look`, `shell.registry`, `shell.words` | — | — | — | Free | sheet.convert, menu | Only the original file can be saved out | 6 |
| `feature.noteexport` | planned | Notes to Obsidian, Notion or Readwise by themselves | `platform.net`, `platform.storage`, `engine.jobs` | — | `note.changed` | — | Pro | settings | Notes are exported by hand to a file | 6 |
| `feature.aikeys` | planned | Add, test and delete the user's own AI key | `engine.ai`, `platform.storage` | — | — | — | Free + Pro | settings | No AI features at all | 7 |
| `feature.aivoice` | planned | Turn a book into audio with a cloud voice | `engine.ai`, `engine.speech`, `engine.jobs`, `shell.import` | — | `job.changed` | — | Free + Pro | book ⋯, voice picker | Only phone voices | 7 |
| `feature.gameplay` | planned | Play a gamebook: choices, dice, character sheet | `core.gamebook`, `engine.pages`, `core.sessions`, `platform.storage`, `shell.recorder` | `book.finished` | — | — | Free | full screen | Gamebooks stay on the shelf but do not open | 7 |
| `feature.gamemaker` | planned | Turn a book into a gamebook with the user's AI | `core.gamebook`, `engine.ai`, `engine.jobs`, `shell.import` | — | `job.changed` | — | Pro | book ⋯ | Gamebooks can be played, not made | 7 |

## Edge — `edge`

One small Cloudflare Worker with one database. Never stores book files, names, emails or AI keys.

| Module | State | What it does | Uses | Switched off | Wave |
|---|---|---|---|---|---|
| `edge.licence` | planned | Checks a store purchase and links it to a hashed Google account | `core.contracts`, `core.entitlements` | Pro works only on the phone that bought it | 6 |
| `edge.profile` | [built](../edge/src/profile/) | Keeps each profile under a scrambled account number; grants special items; refuses impossible data | `core.contracts`, `core.companion`, `core.items`, `core.library`, `core.rewards`, `core.sessions`, `core.sync`, `core.entitlements` | Nothing new is saved on the server; every phone keeps its own copy and sends it later | 6 |
| `edge.relay` | planned | Fetches for the website from approved free catalogues that refuse browsers | `core.contracts` | Those catalogues open in the browser instead | 5 |
