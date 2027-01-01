// @ts-check
/**
 * The approved list of modules: the plan of those that are not built yet, and what each built one is compared with.
 *
 * A module is built when its folder holds a manifest, `module.ts`. `pnpm generate` then fails while the manifest and the
 * line here contradict each other. Until its wave is finished, the manifest may lack needs and events that the line
 * names; it may never have one that the line does not. Only two needs may stand in one of the two alone, because every
 * manifest uses them: `core.contracts`, and in a feature `shell.layers`. The file goes when every module is built
 * (docs/PLAN.md §3). The events are not listed here: `EVENTS` in packages/core/src/contracts/events.ts is their one
 * home.
 *
 * "from wave N" says that a part of a module comes later than its wave. In `what` it is a sentence for people. In
 * `hears` it is a wave mark that `pnpm generate` reads: 'note.changed from wave 3' has no sender before wave 3, so the
 * module may go without that listener until then. When wave 3 is finished the mark has to go.
 *
 * "answer N" behind a line: the answer of Moni that changed it (docs/DECISIONS.md, 2026-12-23, wave 1).
 *
 * m(id, what, needs, { tier, off, wave, emits, hears, slot })
 *   tier : free | pro | mixed (free with a Pro part) | none (invisible plumbing)
 *   off  : what the user notices when the module is switched off; "—" = cannot be switched off
 *   wave : build order, see WAVES
 *   hears: events, each alone or with the mark above
 *   slot : where the reader finds it, in words; the manifest then names the slots
 */
/** @typedef {import('../../scripts/generate/module-row.ts').ModuleRow} ModuleRow */

/**
 * The six layers with their folders, each with its rule in a sentence.
 *
 * @type {readonly import('../../scripts/generate/module-row.ts').LayerRow[]}
 */
export const LAYERS = [
  { id: 'core', name: 'Core', path: 'packages/core', rule: 'Pure rules and calculations. No screen, no storage, no network.' },
  { id: 'platform', name: 'Platform', path: 'packages/platform', rule: 'Doors to the device and to outside services. One port, several implementations.' },
  { id: 'engine', name: 'Engines', path: 'packages/engines', rule: 'Open files, lay out pages, play sound. No buttons, no React.' },
  { id: 'shell', name: 'Shell', path: 'app/src/shell', rule: 'Holds the modules together: switches, events, screens, theme, languages.' },
  { id: 'feature', name: 'Features', path: 'app/src/features', rule: 'What the user sees. A feature never imports another feature.' },
  { id: 'edge', name: 'Edge', path: 'edge', rule: 'One small Cloudflare Worker with one database. Never stores book files, names, emails or AI keys.' },
];

/**
 * The seven steps in which the app is built. After each one it is a working app.
 *
 * @type {readonly import('../../scripts/generate/module-row.ts').WaveRow[]}
 */
export const WAVES = [
  { n: 1, name: 'First book', goal: 'Import an EPUB, read it offline in English and Bulgarian, come back to the same sentence.' },
  { n: 2, name: 'Listening', goal: 'Play an MP3 folder or M4B from the same shelf with lock-screen controls.' },
  { n: 3, name: 'A reader to love', goal: 'Notes, search, dictionary, read-aloud, sentence-aware pages, backup.' },
  { n: 4, name: 'The hedgehog', goal: 'Levels, gifts and the month on the home screen, all calculated from facts recorded since wave 1.' },
  { n: 5, name: 'Every format', goal: 'The remaining formats and the free catalogues.' },
  { n: 6, name: 'Account and Pro', goal: 'Play purchase, sign-in, the profile on our server, sync, Read ⇄ Listen, conversion, note export.' },
  { n: 7, name: 'Bring your own AI', goal: 'Cloud voices and gamebooks with the user\'s own key.' },
];

/**
 * How many waves are finished. Raised when a wave ends: its modules then have to be built and do all their lines say,
 * but for what a line leaves to a later wave. Every wave mark with the number of the finished wave has to go.
 */
export const FINISHED_WAVES = 0;

/**
 * Writes one line of the list: only what differs from the usual has to be said.
 *
 * @param {ModuleRow['id']} id
 * @param {string} what
 * @param {ModuleRow['needs']} [needs]
 * @param {Partial<ModuleRow>} [o]
 * @returns {ModuleRow}
 */
const m = (id, what, needs = [], o = {}) => {
  const dot = id.indexOf('.');
  const layer = /** @type {ModuleRow['layer']} */ (id.slice(0, dot)); // because an id begins with its layer
  return {
    id, layer, name: id.slice(dot + 1), what, needs,
    tier: 'none', off: '—', wave: 1, emits: [], hears: [], slot: '', ...o,
  };
};

/** Every module that is approved, built or not, layer by layer. */
export const MODULES = [
  // ── Core ──────────────────────────────────────────────────────────────────
  m('core.contracts', 'Shared types and checks: Publication, Locator, Edition, Session, events, module manifest'),
  m('core.locator', 'A place in a book that survives font, screen and engine changes; maps text to audio from wave 6', ['core.contracts', 'core.text']), // answer 16; W1-16: core.text, the home of the counting rule
  m('core.text', 'Sentences, Bulgarian abbreviations and dialogue dashes, the search in a text, telling a Bulgarian text by its letters; Cyrillic charset detection from wave 5', ['core.contracts']), // answer 16
  m('core.pagebreak', 'Decides where a page may end: plain fill first, sentence or clause ends from wave 3', ['core.contracts']), // W1-17: core.text comes back with the rule of wave 3
  m('core.library', 'Metadata clean-up, series, text and audio editions of one book, sorting, search', ['core.contracts', 'core.text']),
  m('core.sessions', 'What counts as active reading and, from wave 2, listening; reading speed and time left', ['core.contracts']),
  m('core.metrics', 'One small named query per number, over everything, some days or one book', ['core.sessions', 'core.companion', 'core.library', 'core.locator']), // answer 1; W1-32: the forms of a book and of a place
  m('core.companion', 'Growth curve, 100 levels and stars after them, six ages, the gift of each level for the room and the find from the sea of each step; from wave 4 it also knows the highest level reached, which never falls, and the earned currency', ['core.contracts']), // answer 16; W1-31: the sessions arrive as arguments
  m('core.items', 'Only the catalogue of things for the room: permanent code, kind of place, how it is received', ['core.contracts'], { wave: 4 }),
  m('core.notes', 'Bookmarks, highlights and notes: their record, their order, and the file that they go out in', ['core.contracts', 'core.locator'], { wave: 3 }),
  m('core.lookup', 'Looked-up words and the dictionaries of the reader: their records, and which forms of a word a dictionary could have', ['core.contracts', 'core.text']), // begun with wave 3; shell.import has to know which files a dictionary names
  m('core.rewards', 'The 100 rewards and the seal of every year: what each is earned for, how far the reader is, and which were earned for ever', ['core.contracts', 'core.metrics', 'core.sessions'], { wave: 4 }),
  m('core.entitlements', 'The Free/Pro table; the free trials from wave 6', ['core.contracts']), // answer 16
  m('core.sync', 'What of a reader goes from one device to another, how two versions of it join, and what is new since the last time', ['core.companion', 'core.contracts', 'core.library', 'core.rewards', 'core.sessions'], { wave: 4 }),
  m('core.convert', 'What a book can be converted into, for which screens, and under which name', ['core.contracts'], { wave: 6 }),
  m('core.gamebook', 'Gamebook format, dice and choices, checks for dead ends', ['core.contracts'], { wave: 7 }),

  // ── Platform ──────────────────────────────────────────────────────────────
  m('platform.storage', 'Records and settings in IndexedDB, book files in OPFS', ['core.contracts']), // answer 1
  m('platform.files', 'Pick, drop, share-in, open-with; save-out from wave 3', ['core.contracts']), // answer 16
  m('platform.net', 'Requests with limits, retries and offline state', ['core.contracts'], { wave: 3 }), // answer 2
  m('platform.media', 'What plays now, on the lock screen and the buttons of a headset; keep-screen-on later', ['core.contracts'], { wave: 2 }),
  m('platform.voice', 'The voices of the device, and six of our own beside them', ['core.contracts', 'platform.net'], { wave: 3 }),
  m('platform.system', 'Haptics, sounds', ['core.contracts'], { wave: 4 }),
  m('platform.reminder', 'Lets the phone remind the reader at the planned moments, also while the app is closed, and asks whether it may', ['core.contracts'], { wave: 4 }),
  m('platform.keys', 'Volume keys, keyboards and Bluetooth page turners as page-turn buttons', ['core.contracts']),
  m('platform.window', 'The window: its size, a hinge that divides it, how the device is held; says when they change', ['core.contracts']),
  m('platform.identity', 'Optional Google sign-in; a second login on iPhone', ['core.contracts'], { wave: 6 }),
  m('platform.profile', 'The app\'s side of the profile on our server: sends what is new here, brings in what is new there', ['core.companion', 'core.sessions', 'core.sync', 'platform.identity', 'platform.net', 'platform.storage'], { wave: 6 }),
  m('platform.billing', 'Google Play purchase; App Store later', ['platform.net'], { wave: 6 }),
  m('platform.analytics', 'Counters without an identifier (Umami)', ['platform.net'], { wave: 6, off: 'Nothing visible; no usage counters' }),
  m('platform.ads', 'Empty slot. No ad code is in the build', ['core.contracts'], { wave: 6, off: 'Already off (D9)' }),

  // ── Engines ───────────────────────────────────────────────────────────────
  m('engine.books', 'What the engines for texts share: files in a ZIP, markup as a tree, a chapter in HTML with its measures', ['core.contracts', 'core.text']),
  m('engine.epub', 'EPUB 2/3, KEPUB', ['core.contracts', 'engine.books'], { tier: 'free', off: 'EPUB files do not open' }), // answer 1
  m('engine.fb2', 'FB2, FB2.ZIP', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'FB2 files do not open' }),
  m('engine.mobi', 'MOBI, AZW3 without a lock', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'MOBI and AZW3 files do not open' }),
  m('engine.plain', 'TXT, Markdown, HTML, MHTML, SFB', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'Plain-text files do not open' }),
  m('engine.narrator', 'Six Bulgarian voices of our own, which speak on the device', ['core.contracts', 'platform.voice'], { wave: 3 }),
  m('engine.office', 'DOCX, DOC, ODT, RTF', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'Office documents do not open' }),
  m('engine.pdf', 'PDF: its pages as they are, and the text in them', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'PDF files do not open' }),
  m('engine.chm', 'CHM, the help of Windows', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'CHM files do not open' }),
  m('engine.djvu', 'DjVu: scanned books, and the text behind their pages', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'DjVu files do not open' }),
  m('engine.comic', 'CBZ, CBR, CB7 and CBT: pictures in an archive, one for each page', ['core.contracts', 'engine.books'], { tier: 'free', wave: 5, off: 'Comics do not open' }),
  m('engine.audiofile', 'MP3, M4B/M4A, Opus, Vorbis, FLAC, WAV: chapters, cover, tags; several files as one book', ['core.contracts'], { tier: 'free', wave: 2, off: 'Audio files do not open' }),
  m('engine.pages', 'Lays out flowing text in pages; themes, fonts, page turns', ['core.library', 'core.locator', 'core.text', 'core.pagebreak', 'engine.marks']), // W1-44: core.library says which colours can be read,
  m('engine.fixed', 'Shows fixed pages (PDF, comics): zoom, fit, spreads; a second page renderer that the reader shows through the same socket', ['core.locator', 'engine.pages'], { wave: 1 }), // built with 0.24; the wave is that of the reader, which needs it
  m('engine.marks', 'Draws highlights, search hits and the spoken sentence behind the letters of a page', ['core.contracts'], { wave: 1 }), // engine.pages finds the places; this only paints
  m('engine.player', 'One audio timeline over many files: speed, pauses, loudness', ['core.contracts'], { wave: 1 }), // begun in wave 1 (DECISIONS, 2026-12-24); the shelf needs it to close an open recording
  m('engine.speech', 'Reads a book aloud, sentence by sentence, with a voice of the device', ['core.contracts', 'core.text', 'core.locator', 'platform.voice'], { wave: 3 }),
  m('engine.backup', 'The backup file: a ZIP with all records and, if the reader wants them, the books', ['core.contracts', 'engine.books'], { wave: 3 }),
  m('engine.convert', 'Writes an opened book as a file of another format, with pictures that an e-ink reader can show, and cuts and joins recordings without changing their sound', ['core.contracts', 'core.convert', 'core.text', 'engine.books'], { wave: 6 }),
  m('engine.dictionary', 'StarDict and dictd dictionaries, offline', ['core.contracts', 'core.text'], { wave: 3 }),
  m('engine.stage', 'Plays the hedgehog animation (Rive, dotLottie as fallback)', ['core.contracts'], { wave: 4 }),
  m('engine.jobs', 'Long work that survives closing the app: imports, conversion, AI', ['platform.storage'], { wave: 5, emits: ['job.changed'] }),
  m('engine.ai', 'Talks to the user\'s own AI provider; cost estimate first', ['platform.net', 'platform.storage', 'engine.jobs'], { wave: 7 }),

  // ── Shell ─────────────────────────────────────────────────────────────────
  m('shell.registry', 'List of modules and their switches; loads a module when first needed', ['core.contracts', 'core.entitlements', 'shell.events']),
  m('shell.events', 'The event bus', ['core.contracts']),
  m('shell.recorder', 'Writes every reading fact in the background, whether or not a screen shows it', ['shell.events', 'shell.import', 'core.sessions', 'core.companion', 'core.library', 'core.locator', 'core.metrics', 'platform.storage'], { emits: ['session.ended', 'session.removed'],
    hears: ['book.added', 'book.removed', 'book.finished', 'note.changed from wave 3', 'companion.grew from wave 4', 'room.changed from wave 4',
      'companion.renamed from wave 4', 'reward.earned from wave 4', 'look.changed'] }), // answer 1
  m('shell.import', 'The one way in for every book: recognises the file, keeps the original and its record, says that a book was added', ['core.library', 'core.lookup', 'platform.files', 'platform.storage', 'shell.registry', 'shell.events'], { emits: ['book.added'] }), // answer 1
  m('shell.panes', 'One page or two, and where each stands in the window; the hinge between them, swapping the sides', ['platform.window', 'platform.storage']),
  m('shell.layers', 'Library below, reader and player above, then sheets, an alert on top; the Back button', ['platform.storage', 'shell.registry', 'shell.motion', 'shell.panes', 'shell.look', 'shell.words']),
  m('shell.look', 'Replaceable looks (one value file each), fonts, motion setting; follows the day when set to Automatic; E-ink mode after the first release', ['core.library', 'platform.storage', 'shell.daylight']), // answer 16; W1-44: the pair of colours of the reader
  m('shell.reading', 'The open book for every module that adds to it: its page, what is selected, the marks on it, the way to a place', ['core.contracts', 'core.library', 'core.sessions', 'platform.storage', 'shell.layers']),
  m('shell.sound', 'What the player and the voice share: speed, sleep timer, the sessions and the place of what is heard', ['core.contracts', 'core.locator', 'engine.player', 'platform.storage', 'shell.look', 'shell.recorder', 'shell.words'], { wave: 2 }),
  m('shell.motion', 'All movement in one place: springs, the water surface, flights between screens; stops by itself, off with less motion', ['shell.look']),
  m('shell.daylight', 'The real part of the day from the phone\'s clock: day, sunset or night, how dark, where the sun is', ['core.contracts', 'core.sessions']),
  m('shell.emblems', 'The emblem and the name of every reward, for each screen that shows one', ['core.rewards', 'shell.words'], { wave: 4 }),
  m('shell.words', 'English and Bulgarian texts, one small file per module', ['platform.storage']),

  // ── Features ──────────────────────────────────────────────────────────────
  m('feature.library', 'The home screen: the book to continue, shelf, import, search', ['core.library', 'core.locator', 'core.metrics', 'core.sessions', 'engine.player', 'platform.files', 'platform.storage', 'shell.daylight', 'shell.import', 'shell.layers', 'shell.look', 'shell.motion', 'shell.recorder', 'shell.registry', 'shell.words'], { tier: 'free', emits: ['book.removed', 'book.finished', 'position.changed'], hears: ['book.added', 'position.changed', 'book.finished'], slot: 'home' }), // W1-27: core.locator for the order, core.sessions for the per cent; W1-45: shell.recorder says whether a book is open; engine.player: "From the start" closes a recording that is open; 2026-12-30: core.metrics and shell.daylight count the books of this year for its goal
  m('feature.reader', 'Reading screen: pages, contents, Aa; what others add to it stands on it', ['engine.pages', 'engine.fixed', 'core.locator', 'core.library', 'core.sessions', 'core.text', 'platform.storage', 'platform.files', 'platform.keys', 'shell.import', 'shell.registry', 'shell.recorder', 'shell.layers', 'shell.look', 'shell.motion', 'shell.panes', 'shell.reading', 'shell.words'], { tier: 'free', emits: ['position.changed', 'chapter.ended', 'book.finished'], slot: 'full screen' }), // answer 1; W1-44: shell.import holds the shelf while a font is kept
  m('feature.player', 'Listening screen: chapters, speed, sleep timer, sound', ['core.contracts', 'core.library', 'core.locator', 'engine.player', 'platform.media', 'platform.storage', 'shell.recorder', 'shell.layers', 'shell.look', 'shell.motion', 'shell.reading', 'shell.sound', 'shell.words'], { tier: 'free', wave: 2, emits: ['position.changed', 'chapter.ended', 'book.finished'], hears: ['book.added', 'book.removed'], slot: 'full screen', off: 'Audiobooks stay on the shelf but do not play' }),
  m('feature.nowbar', 'The small bar that shows what is playing', ['engine.player', 'shell.layers', 'shell.look', 'shell.words'], { tier: 'free', wave: 2, slot: 'above the bottom edge', off: 'No mini player; the player still works' }),
  m('feature.onboarding', 'Language, meet the hedgehog, first free book', ['platform.files', 'platform.storage', 'shell.import', 'shell.layers', 'shell.look', 'shell.registry', 'shell.words'], { tier: 'free', slot: 'first run', off: 'The app opens straight into the library' }), // answer 1
  m('feature.settings', 'All settings; every module adds its own section', ['shell.registry', 'shell.panes', 'shell.look', 'shell.words', 'shell.layers'], { tier: 'free', emits: ['look.changed'], slot: '⋯ menu' }), // answer 1
  m('feature.help', 'Help, privacy, licences, report a problem', ['shell.recorder', 'shell.layers', 'shell.look', 'shell.words'], { tier: 'free', emits: ['history.deleted'], slot: '⋯ menu' }), // answer 1; the deletion of the history: W1-57
  m('feature.notes', 'Bookmarks, highlights, notes; export to a file', ['core.library', 'core.locator', 'core.notes', 'engine.player', 'platform.files', 'platform.storage', 'shell.layers', 'shell.look', 'shell.reading', 'shell.sound', 'shell.words'], { tier: 'free', wave: 3, emits: ['note.changed'], slot: 'text selection, reader ⋯', off: 'No highlights or notes; existing ones stay saved' }),
  m('feature.search', 'Finds words in the open book, shows each place with what stands around it, and marks them on the page', ['core.contracts', 'core.locator', 'core.sessions', 'core.text', 'shell.layers', 'shell.look', 'shell.reading', 'shell.words'], { tier: 'free', wave: 3, slot: 'reader ⋯', off: 'No search inside a book' }),
  m('feature.lookup', 'Dictionaries for the selected word, and the list My words', ['core.contracts', 'core.lookup', 'core.text', 'engine.dictionary', 'platform.files', 'platform.storage', 'shell.import', 'shell.layers', 'shell.look', 'shell.reading', 'shell.words'], { tier: 'free', wave: 3, slot: 'text selection, notes, settings', off: 'No Dictionary button, and no tab My words' }),
  m('feature.readaloud', 'Reads the open book aloud with a voice of the device, marks the sentence and turns the pages', ['core.contracts', 'core.library', 'core.locator', 'core.sessions', 'engine.player', 'engine.speech', 'platform.media', 'platform.storage', 'platform.voice', 'shell.layers', 'shell.look', 'shell.reading', 'shell.recorder', 'shell.sound', 'shell.words'], { tier: 'free', wave: 3, emits: ['position.changed', 'chapter.ended', 'book.finished'], slot: 'reader ⋯, below the page', off: 'No read-aloud' }),
  m('feature.about', 'What Hoglit is, which version runs and what is new in it; the way to the home screen', ['core.sessions', 'platform.storage', 'shell.layers', 'shell.look', 'shell.words'], { tier: 'free', hears: ['session.ended'], slot: '⋯ menu, shelf, settings', off: 'No About in the menu, and nobody offers to install the app; reading is unchanged' }), // the review of 2026-12-24
  m('feature.backup', 'Everything in one file, and back again', ['core.companion', 'core.contracts', 'core.library', 'core.locator', 'core.lookup', 'core.notes', 'core.rewards', 'core.sessions', 'core.sync', 'engine.backup', 'platform.files', 'platform.storage', 'shell.import', 'shell.layers', 'shell.look', 'shell.panes', 'shell.recorder', 'shell.registry', 'shell.words'], { tier: 'free', wave: 4, slot: 'settings, first run', off: 'No manual backup' }),
  m('feature.companion', 'The hedgehog on its boat, its name, its level, its growth trail and the numbers of the reader; its ship, which grows with the levels from one cabin to nine, with the gifts, the furniture from the sea and the rewards, which the reader arranges, the finds from the sea, the wardrobe with the clothes that finished books bring, the guests at its window, and how it brings a new book, opens one, starts a recording and puts them back; what the widget of an Android phone shows, and the picture that a reader can share', ['core.companion', 'core.items', 'core.library', 'core.metrics', 'core.rewards', 'core.sessions', 'engine.player', 'engine.stage', 'platform.files', 'platform.storage', 'platform.system', 'shell.daylight', 'shell.emblems', 'shell.import', 'shell.layers', 'shell.look', 'shell.motion', 'shell.recorder', 'shell.words'], { tier: 'free', wave: 4, emits: ['companion.grew', 'room.changed', 'companion.renamed'], hears: ['session.ended', 'session.removed', 'chapter.ended', 'book.finished', 'reward.earned'], slot: 'home and menu', off: 'No hedgehog anywhere; reading is unchanged' }), // begun in wave 1 (DECISIONS, 2026-12-24)
  m('feature.reminder', 'Reminds the reader of the book once a day on an Android phone, at an hour that they choose and only while the goal of the day is not reached', ['core.companion', 'core.metrics', 'core.sessions', 'platform.reminder', 'platform.storage', 'shell.daylight', 'shell.layers', 'shell.look', 'shell.recorder', 'shell.words'], { tier: 'free', wave: 4, hears: ['session.ended', 'session.removed'], slot: 'settings', off: 'No reminder' }),
  m('feature.catalogues', 'Free books and recordings that nobody has a right in any more: lists to look through, and one tap that brings a book from its library to the shelf', ['core.contracts', 'core.text', 'platform.files', 'platform.net', 'shell.import', 'shell.layers', 'shell.look', 'shell.words'], { tier: 'free', wave: 5, slot: '⋯ menu, empty shelf', off: 'Books come only from files' }),
  m('feature.pro', 'What Pro gives, buy, restore', ['core.entitlements', 'platform.billing', 'platform.identity'], { tier: 'free', wave: 6, emits: ['pro.changed'], slot: 'settings, locked buttons', off: 'Nothing can be bought; the free app is unchanged' }),
  m('feature.profile', 'Sign in and never lose the hedgehog: name, level, items, room, statistics; new phone; "My data" as a file and delete', ['core.library', 'core.sync', 'platform.files', 'platform.identity', 'platform.profile', 'platform.storage', 'shell.layers', 'shell.look', 'shell.words'], { tier: 'free', wave: 6, hears: ['session.ended', 'session.removed', 'book.removed', 'reward.earned', 'history.deleted', 'companion.renamed'], slot: 'settings', off: 'The hedgehog lives only on this phone and in the backup file' }),
  m('feature.sync', 'Places, highlights and notes on every device', ['core.sync', 'platform.profile', 'platform.storage'], { tier: 'pro', wave: 6, hears: ['position.changed', 'note.changed', 'pro.changed'], slot: 'settings', off: 'Places and notes stay on each device' }),
  m('feature.kosync', 'Keeps the place in step with an e-ink reader through a KOReader Sync server the reader names; Android app only, the web version says so', ['core.locator', 'platform.net', 'platform.storage'], { tier: 'free', wave: 6, hears: ['position.changed'], slot: 'settings', off: 'The place stays inside this app' }),
  m('feature.readlisten', 'One place for the book and its audiobook', ['core.locator', 'core.library', 'platform.storage'], { tier: 'mixed', wave: 6, hears: ['position.changed'], slot: 'reader bar, player bar', off: 'Text and audio keep separate places' }),
  m('feature.stats', 'The month as a calendar of days with a book, the year and the total; the month that opens first comes later in wave 4', ['core.companion', 'core.metrics', 'core.sessions', 'platform.storage', 'shell.daylight', 'shell.layers', 'shell.look', 'shell.motion', 'shell.recorder', 'shell.registry', 'shell.words'], { tier: 'mixed', wave: 4, hears: ['session.ended', 'session.removed', 'book.finished'], slot: 'opening, home and menu', off: 'No statistics on screen; everything is still recorded' }), // begun in wave 1
  m('feature.rewards', 'The cabinet with the 100 rewards and the seals of the years; says once when a new one was earned', ['core.metrics', 'core.rewards', 'core.sessions', 'platform.storage', 'shell.daylight', 'shell.emblems', 'shell.layers', 'shell.look', 'shell.recorder', 'shell.words'], { tier: 'free', wave: 4, emits: ['reward.earned'], hears: ['session.ended'], slot: 'menu, home screen', off: 'No rewards; the hedgehog still grows' }),
  m('feature.converter', 'Converts a book into another format, repairs its pictures and cover for an e-ink reader, and cuts or joins a recording by its chapters', ['core.contracts', 'core.convert', 'core.library', 'engine.convert', 'platform.files', 'platform.storage', 'shell.import', 'shell.layers', 'shell.look', 'shell.registry', 'shell.words'], { tier: 'free', wave: 6, slot: 'menu, book ⋯', off: 'Only the original file can be saved out' }),
  m('feature.noteexport', 'Notes to Obsidian, Notion or Readwise by themselves', ['platform.net', 'platform.storage', 'engine.jobs'], { tier: 'pro', wave: 6, hears: ['note.changed'], slot: 'settings', off: 'Notes are exported by hand to a file' }),
  m('feature.aikeys', 'Add, test and delete the user\'s own AI key', ['engine.ai', 'platform.storage'], { tier: 'mixed', wave: 7, slot: 'settings', off: 'No AI features at all' }),
  m('feature.aivoice', 'Turn a book into audio with a cloud voice', ['engine.ai', 'engine.speech', 'engine.jobs', 'shell.import'], { tier: 'mixed', wave: 7, hears: ['job.changed'], slot: 'book ⋯, voice picker', off: 'Only phone voices' }),
  m('feature.gameplay', 'Play a gamebook: choices, dice, character sheet', ['core.gamebook', 'engine.pages', 'core.sessions', 'platform.storage', 'shell.recorder'], { tier: 'free', wave: 7, emits: ['book.finished'], slot: 'full screen', off: 'Gamebooks stay on the shelf but do not open' }),
  m('feature.gamemaker', 'Turn a book into a gamebook with the user\'s AI', ['core.gamebook', 'engine.ai', 'engine.jobs', 'shell.import'], { tier: 'pro', wave: 7, hears: ['job.changed'], slot: 'book ⋯', off: 'Gamebooks can be played, not made' }),

  // ── Edge ──────────────────────────────────────────────────────────────────
  m('edge.licence', 'Checks a store purchase and links it to a hashed Google account', ['core.contracts', 'core.entitlements'], { wave: 6, off: 'Pro works only on the phone that bought it' }),
  m('edge.profile', 'Keeps each profile under a scrambled account number; grants special items; refuses impossible data', ['core.contracts', 'core.companion', 'core.items', 'core.library', 'core.rewards', 'core.sessions', 'core.sync', 'core.entitlements'], { wave: 6, off: 'Nothing new is saved on the server; every phone keeps its own copy and sends it later' }),
  m('edge.relay', 'Fetches for the website from approved free catalogues that refuse browsers', ['core.contracts'], { wave: 5, off: 'Those catalogues open in the browser instead' }),
];
