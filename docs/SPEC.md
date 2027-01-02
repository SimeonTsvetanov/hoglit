# SPEC — the app (reading and listening, with a hedgehog that grows)

> Approved by Moni on 2026-12-22 · moved here from the forge repository, `reports/reader-app/SPEC.md`.

> Status: **approved 2026-12-22 by Moni** ("Да одобрявам", with the five proposals named below) · assembled
> from the decisions.
> The name, Hoglit, was chosen on 2026-12-22, after this file was written: it still says "the app".
> Nothing here is new design. Every requirement cites a decision id or a report section. Proposals appear only
> where a row says **PROPOSED** (mostly §12). Where sources differ, `DECISIONS.md` wins.
> Read in full and checked against the decisions and the drawings on 2026-12-22; the five conflicts it found are
> settled in §13. **Five proposals touch money or privacy and are Moni's to confirm:** what a refund does (E-10),
> the list of book titles in the profile (§5), Notion export in the Android app only (DEF-09), the steps of
> deleting a profile (DEF-22), and no limits while offline (DEF-23). The other proposals are small choices taken
> under the working rule of 2026-12-22 and can be changed at any time.

Short names for the sources: in this folder **DEC** `DECISIONS.md` · **ARCH** `ARCHITECTURE.md` · **CODE** `PLAN.md`;
in the forge repository, under `reports/`: **READY** readiness check · **PROTO** prototype plan ·
**RLF** reading, listening and first run · **LARGE** large screens · **GROW** growth and statistics · **ROOM** room,
items and profile · **JAR** jar, words, quiet numbers and E-ink · **NOW** now bar, half-open Fold home and English
first run · **KO** removing a word, e-ink reader connection and English reader · **CP** CrossPoint research ·
**DESIGN** design and mascot · **PASS2** research second pass · **FORM** formats and features.

## 1. Problem and users

- **Problem:** a person with DRM-free ebooks and audiobooks has no single app that opens all of them, keeps one
  place between text and sound, and gives a reason to come back without guilt (FORM summary; P1, P10, F4, L4, R6).
- **Who uses it:** readers and listeners aged 13+ (D10) with their own DRM-free files (P1), in English or Bulgarian
  (DEC 2026-12-21), on phones, tablets, foldables and the web (L15, P2); owners of pocket e-ink readers (C1).
- **Example:** an EPUB picked on the phone → a book on the shelf that reopens at the same sentence (ARCH §11,
  wave 1). 20 active minutes in one day → one step, one floor more on the lighthouse and a larger dot for today (S-051).

## 2. Reuse

- Catalog apps or cores reused: **none** — no app in the forge catalogue (`AGENTS.md`, apps table) has a reader,
  a player or a companion.
- Forge parts reused: the engineering rules in full (CODE §6); the structure, `seo-check`, `geo-check` and
  `perf-check` checks (CODE §8, §9); the `guided-start` rule (S6). The departures from the standard: CODE §11.
- Outside code: `foliate-js`, copied at one pinned commit behind our interfaces (A1); the libraries of ARCH §9.

## 3. Features

Grouped by the seven waves of ARCH §11. Each wave is a working app; the Google Play launch comes after wave 7 (A5).
Tier: **Free**, **Pro** (one-time, P5) or "—" (a rule, not a tier). "From" = decision ids or report sections.

### 3.1 Wave 1 · First book

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-001 | Every text of the app exists in English and Bulgarian and comes from word files, not from components | Free | DEC 2026-12-21, N12, CODE §3 | AC-01 |
| S-002 | The first run has three steps: language, name the hedgehog, first book. No sign-in, no notification request in between, no paywall. The language buttons act at once; the phone's language is chosen first | Free | S6, P6, N7 | AC-02 |
| S-003 | Step 2 has a name already in the field ("Бодли" in Bulgarian, "Quill" in English); Next accepts it | Free | A7, S6, NOW §3 | AC-02 |
| S-004 | Step 3 offers three bundled public-domain books in the chosen language, one marked short (10 minutes), and "Add your own book" | Free | P7, S6, RLF §8, NOW §3 | AC-03 |
| S-005 | An EPUB 2/3 or KEPUB comes in by pick, drop, share-in or open-with; it is recognised by content, and the original file is kept unconverted | Free | P10, ARCH §2 rule 4, §6 | AC-04 |
| S-006 | The home screen shows the book to continue and the shelf | Free | ARCH §4 `feature.library` | AC-04 |
| S-007 | The reading page is still: the text and one quiet line (minutes to the end of the chapter left, per cent of the book right) | Free | S1, R4 | AC-05 |
| S-008 | Taps: the left quarter goes back, the next 37.5 % shows or hides the bars, the last 37.5 % goes forward; a page turn is immediate | Free | S1, RLF §2 | AC-06 |
| S-009 | At the first opening three tinted bands show the tap zones for 3 seconds, or until a tap, and are never shown again | Free | RLF §2 | AC-06 |
| S-010 | Bars and sheets lie over the text and never move it. Upper bar: Close, title, chapter, Bookmark. Lower bar: line of the book with its chapters, minutes, per cent and four buttons with words: Contents, Text, Listen, More. Only what acts is shown: Contents and Text in wave 1, all four and Bookmark from wave 3 | Free | S2; DEC 2026-12-23, wave 1, answer 6 | AC-07 |
| S-011 | Text sheet: four page colours (Paper, Sepia, Graphite, Night), size, four fonts (Source Serif 4 by default, Merriweather, Lora, Sofia Sans), spacing and margins; a warm light over the pages from 0 to 100 percent (0.61); page by page, or the whole book scrolled down, chapters, PDF pages and comics alike (0.62, off until chosen); own fonts and own themes (their wave is not stated) | Free | S2, S3, P9, DEC Free and Pro table | AC-08 |
| S-012 | Contents sheet: chapters with minutes, the current one marked, nested chapters; printed page numbers when the book carries them | Free | S2, C4 | AC-09 |
| S-013 | A book remembers its own font, size, spacing and "publisher's style on or off" | Free | C4 | AC-10 |
| S-014 | A place is a `Locator` (chapter, progress, the words around it): the book reopens at the same sentence after a new font, size or screen | Free | ARCH §2 rule 5 | AC-11 |
| S-015 | Bulgarian text is tagged `lang="bg"`, shows Bulgarian letterforms and can be hyphenated (a switch of the sheet "Text", off until the reader wants it, since 0.50); the interface font is Sofia Sans | Free | P9, D4, ARCH §6 | AC-12 |
| S-016 | Two looks: Glass by day, Dusk in the evening. One look is one block of values; screens name no colour, font or radius | Free | L1, L14, A8 | AC-13 |
| S-017 | All movement lives in `shell.motion`, stops by itself and obeys "less motion"; sheets take 480 ms, short changes at most 300 ms | — | L11, D3, GROW §5 | AC-14 |
| S-018 | A picture never covers text: text is measured first, and an automatic check runs on every screen at several sizes and with larger text | — | L2 | AC-15 |
| S-019 | One page or two: under 640 wide or under 560 tall, one; 640 × 560 and more, two equal; a hinge that runs down, one on each side, at most 800 wide, or one page on the larger side when the other has less than 320; a hinge that runs across changes nothing; over 1600, two pages of 800 centred. Only a text and a window with a hinge that has a width use the two: there the hedgehog's places go left, everything else right, a book takes both. In every other window each screen fills all of it, with lines of at most 40 rem, the shelf 64 | Free | L15, LARGE §1 | AC-16 |
| S-020 | Reading on a large window: two text pages at 960 or wider or with a hinge, else one page of text that fills the window, centred and at most 960 wide; a setting forces one or two columns; Contents opens beside the text; nothing lies on the hinge | Free | S8, LARGE §3, RLF §6 | AC-17 |
| S-021 | Folding, turning or resizing reloads nothing and keeps the open screen; one setting swaps the two pages | Free | LARGE §4 | AC-18 |
| S-022 | Pages turn with the keyboard on the website (arrows, space, Page Up/Down) and with the volume keys or a Bluetooth page turner in the Android app; the volume keys only in a text read in silence, and a setting leaves them to the volume; Escape closes the top layer | Free | C5, LARGE §4 | AC-19 |
| S-023 | Back always closes the top layer: alert, sheet, full screen, then the library | — | ARCH §7 | AC-20 |
| S-024 | Every session is recorded in the background from this wave, with the fields of ARCH §5, and saved every 30 seconds; the first 24 numbers exist | — | A9, ARCH §5 | AC-21 |
| S-025 | The app opens and reads offline after the first load | Free | ARCH §11 wave 1, CODE T-16 | AC-22 |
| S-026 | Settings, in order: Look · Goal · Reminder (Android) · Numbers · Reading · E-ink reader · Language; each module adds its own section | Free | W5 | AC-23 |
| S-027 | Help holds help, privacy, licences and "report a problem" | Free | ARCH §4 `feature.help` | AC-23 |
| S-028 | Four switches (build, release, Pro, personal); with any switchable module off, reading a book still works; the one exception is `engine.epub`, without which no EPUB opens | — | ARCH §3, CODE §4; DEC 2026-12-23, wave 1, answer 7 | AC-24 |

### 3.2 Wave 2 · Listening

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-029 | Audio opens from the same shelf: MP3 (file, folder, ZIP), M4B/M4A, Opus, Vorbis, FLAC, WAV, with chapters, cover and tags; many files play as one timeline | Free | P10, ARCH §4 | AC-25 |
| S-030 | Player: Close, title, chapter (opens the list), Bookmark; the cover; time passed and left in the chapter and time of the book left at the chosen speed; previous chapter, 15 s back, Play/Pause, 30 s forward, next chapter | Free | S4, RLF §3 | AC-26 |
| S-031 | The water line is the chapter and the boat is the handle on it; every pull also has a button, and the line is a slider for keyboard and screen readers | Free | S4 | AC-26 |
| S-032 | Speed from 0.75× to 2×; sleep timer of 5, 15, 30 or 45 minutes or the end of the chapter, with a countdown; skip silence, voice boost and equalizer | Free | RLF §3, DEC Free and Pro table, F6 | AC-27 |
| S-033 | Closing the player keeps the sound; the home button becomes "Pause" and the book on the home screen opens the player again | Free | S5 | AC-28 |
| S-034 | The small now bar shows what is playing on the shelf, month, growth, menu and in the room; not on the home screen, in the reader or player, or with two pages | Free | N1 | AC-29 |
| S-035 | The bar is a pill in one bottom row: cover, title, chapter, minutes left (from 380 px wide), Pause/Play, a line for the place; a tap opens the player; it has its own name for screen readers. Pausing keeps the bar; it leaves on the home screen with the sound off; in the room it gives way to a card or the tray | Free | N2, N3, N4 | AC-29 |
| S-036 | The bottom row is always kept free: shelf covers shrink, and menu rows close up on phones shorter than 600 px | — | N5 | AC-29 |
| S-037 | Sound continues with the screen off; lock-screen and headphone controls work | Free | ARCH §11 wave 2, §8 | AC-30 |
| S-038 | On a wide window the player opens beside the text; on a Fold half open on a table the scene is above, the controls below and the water line on the hinge | Free | S8, LARGE §3 | AC-17 |

### 3.3 Wave 3 · A reader to love

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-039 | Bookmarks, highlights and notes; a word that is held is chosen with a handle at each side at once, and a handle takes more or fewer letters; chosen words show at most five actions: colour, Note, Dictionary, Translation, more | Free | DEC Free and Pro table, S2 | AC-31 |
| S-040 | Notes and My words are one page with two tabs, opened from Menu → Notes | Free | W3 | AC-32 |
| S-041 | Looking a word up saves it by itself with its sentence, book and chapter; the dictionary sheet says so | Free | C3, W4 | AC-32 |
| S-042 | A word is removed at once, with an undo line until the list closes and no confirmation question | Free | N8 | AC-33 |
| S-043 | Dictionary of the selected word from StarDict or dictd files, offline; translation of the selected word | Free | ARCH §4 `engine.dictionary`, `feature.lookup` | AC-32 |
| S-044 | Notes and words export to a file | Free | DEC Free and Pro table, C3 | AC-34 |
| S-045 | More sheet: search in the book, notes and bookmarks, read aloud, share a quote, about the book | Free | S2, RLF §2 | AC-35 |
| S-046 | Read-aloud with the phone's voice, also in the background and with the screen locked; the spoken sentence is marked on the page | Free | F3, P4, ARCH §4 `engine.marks` | AC-36 |
| S-047 | Sentence-aware pages: a sentence that starts within two lines of the bottom moves to the next page; the page being read is laid out first | Free | A1, ARCH §6 | AC-37 |
| S-048 | Manual backup and restore as one file; the AI key is never in it; book files are in it by the reader's choice | Free | F1, ARCH §5 | AC-38 |
| S-049 | A reader who already has a hedgehog gets it back by signing in on step 1 of the first run, or from a backup file in Settings. The button "I already have a hedgehog" of the first run is gone since 0.49 (`DECISIONS.md`, 2026-12-28) | Free | RLF §4, ARCH §8 | AC-38 |

### 3.4 Wave 4 · The hedgehog

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-050 | The companion is a hedgehog that never dies; its heart is the reading of today: a bar that begins empty every morning and is full with the reader's own goal, 30 minutes when nothing else is chosen in Settings; how it feels is seen on its face: proud with the goal, fishing while it waits for the next story after two whole days without a book, asleep after five days, rolled up into a ball after a week; the reader names it; it is the accent of the shelf and of the menu, with its level and the reading of today; it lives on a boat that grows with the level into a great ship of eight cabins and a lookout, which the reader furnishes with what bites on every sixth day with a book; all of it is free and nothing of it is sold | Free | DEC 2026-12-21, D2a, D8, A7 | AC-39 |
| S-051 | Growth is counted in steps: a day with 20 active minutes of reading or listening is one step, more on that day is no second one, and shorter days are added up; what days up to 2026-12-25 earned by the older rule stays | Free | DEC 2026-12-25 | AC-40 |
| S-052 | 100 levels: 2 and 3 after 2 and 10 minutes, from level 4 on after `floor(4 × (n − 1)^2.07 / 30)` steps; six ages from levels 1, 8, 16, 30, 55 and 100, a star for every 37 steps after 100; each level from 2 to 51 gives exactly one named gift, later ones follow, and the next is visible; the app speaks of minutes when today can still bring the level, else of days | Free | L10, L3, DEC 2026-12-25 | AC-40 |
| S-053 | The highest level reached is its own stored fact and never falls; the phone works out level gifts without sign-in and without the server | Free | R1, R2 | AC-41 |
| S-054 | The earned currency only changes colours and variants of things already owned; it is never sold | Free | R5, D6 | AC-42 |
| S-055 | Finds from the sea come between levels, one with every step; which find comes is fixed by the count: a rare one with every seventh step, a treasure out of a classic with every thirtieth. A shell lies on the boat until it is tapped; then a sheet shows what came, and the jar in the room holds it. All 42 stand in a collection, those not found yet as shapes | Free | L16, S7, W1, W2, DEC 2026-12-25 | AC-43 |
| S-056 | Home order: continue the book (largest button, chapter and per cent), the next gift and how close it is, the week (seven dots and today's minutes), the rest one tap away; the level shows on the home screen and in the menu | Free | L12, L3, L9 | AC-44 |
| S-057 | A tap on the hedgehog opens its room; a tap on the level opens the growth trail | Free | L5, R3 | AC-45 |
| S-058 | The room looks 3D and fills almost the whole screen; each object has a real function (ROOM §1 table); a tap brings it near and shows words in a panel; the scene holds no text. A gift waits in the box until the reader unwraps it, then goes where the reader wants it: a tap on it says what it is and how the reader came by it, and it stays there; “Move” takes it into the hand, and the places where it fits shine; “Put away” lays it into the chest, where all lies that is nowhere | Free | L5, L7, ROOM §1, DEC 2026-12-25 | AC-46 |
| S-059 | A tap on a wall turns it to face the reader with position, slant, size and opacity only; things on it stay tappable; "Back to the room" turns it back | Free | L13 | AC-47 |
| S-060 | The room follows the real world: the clock shows the phone's time with hands only; day and night come from the clock and time zone, never from a location, and do not depend on the look | Free | L8, ROOM §2 | AC-48 |
| S-061 | Every item has one permanent code; an older app shows an unknown code as a wrapped gift with "Update the app to open it" | Free | L6, ROOM §3 | AC-49 |
| S-062 | Once a day at opening, this month fills day by day and folds into the home screen after about 3 seconds; a tap keeps it open | Free | L4, GROW §4 | AC-50 |
| S-063 | Today, month calendar, year and total; the seven dots open the month | Free | F9, R7 | AC-51 |
| S-064 | Speed, per-book detail, comparisons and "Statistics as a table" (sold from wave 6) | Pro | F6, F9, R8 | AC-51 |
| S-065 | Gentle rules: "10 of 13 days", never red or crossed; counting starts on the first day of use; the row of days is a quiet fact under Total; no welcome-back bonus | — | R6, GROW §4 | AC-52 |
| S-066 | Quiet numbers: one switch hides minutes, days and the calendar as in the W6 table; the hedgehog still grows and recording never stops | Free | C2, W6 | AC-53 |
| S-067 | The hedgehog reacts on the home screen, in the room and in the player, never over the text, and only after the book is closed; `chapter.ended` reaches it | — | R4 | AC-54 |
| S-068 | One local reminder a day at an hour the reader can move, on from the start at 20:00 (Moni, 2027-01-02); on the home screen after the first run Android asks once whether it may, and Settings turn it on and off. It comes only while the goal of the day is not reached, every day for a week, then once a week, and after four weeks without the app no more | Free | ARCH §4 `feature.reminder`, RLF §4 | AC-55 |
| S-069 | Haptics are on and sounds are off by default; a small set of short sounds can be switched on | Free | D12 | AC-56 |
| S-070 | A home-screen widget in the Android app shows companion data | Free | D7, A4, ARCH §8 | AC-57 |
| S-071 | With two pages a room object opens its real screen on the right page at once; on a Fold half open on a table the hinge is the horizon of the home screen | Free | LARGE §2, N6 | AC-45 |
| S-072 | Settings has "Delete my reading history", from wave 1 on | Free | ARCH §5; DEC 2026-12-23, privacy | AC-58 |

### 3.5 Wave 5 · Every format

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-073 | Also opens FB2 and FB2.ZIP, MOBI, PRC and AZW3 without DRM, TXT, HTML, MHTML, Markdown, SFB, DOCX, DOC, ODT, RTF, CHM, DJVU, PDF, CBZ, CBR, CB7 and CBT. Excluded: KFX, LIT, PDB, Audible files, WMA, AMR. Fixed pages (PDF, comics) have zoom, fit and spreads | Free | P10, F5, ARCH §4 `engine.fixed` | AC-59 |
| S-074 | Search in free libraries: Project Gutenberg, and LibriVox audio through archive.org, in lists that come with the app (`docs/DECISIONS.md`, 2026-12-30; Standard Ebooks lets no app fetch its books) | Free | P7, ARCH §8 | AC-60 |
| S-075 | "Add OPDS catalog": several catalogues, results page by page, download a whole page. chitanka.info is not listed or bundled; it works in the Android app, and on the website it opens in the browser | Free | P3, A4, C6 | AC-60 |
| S-076 | The relay serves the website only from an approved list of catalogue hosts, only `GET`, with size and rate limits | — | A3, ARCH §10 | AC-61 |
| S-077 | Long work (import, conversion, AI) survives closing the app, reports progress and can be cancelled | — | ARCH §4 `engine.jobs`, CODE §6 | AC-62 |

### 3.6 Wave 6 · Account and Pro

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-078 | Pro is one purchase, with no subscription and no yearly plan, sold only on Google Play at first; working price €9.99, final before launch | Pro | P5, F7, F8 | AC-63 |
| S-079 | The Pro pass works without sign-in and offline; the website runs the free version and points to Play; a buyer who signs in with Google also has Pro on the website | Pro | F8, ARCH §6 Pro | AC-63 |
| S-080 | Sign-in is optional and the app works fully without it; it is offered once, after the first growth | Free | P6, ROOM §4 | AC-64 |
| S-081 | After sign-in our server keeps the hedgehog's name, level, item codes, room and statistics. Never: real name, email, password, book files | Free | P12 | AC-65 |
| S-082 | Special items with a code are granted only by the server; the server refuses impossible data (over the daily maximum, days in the future) | Free | R2, L6, ROOM §5 | AC-65 |
| S-083 | New phone: sign in and the hedgehog, room and statistics are back; books stay on their device, and a book is there after its file is added, recognised by its fingerprint | Free | P12, ARCH §6 | AC-66 |
| S-084 | "My data" gives everything we hold as a file; "Delete my profile" exists in the app and on a web page | Free | R8, ROOM §5 | AC-67 |
| S-085 | Automatic sync of places, highlights and notes; for a place the latest wins, with "Back to where this phone was" | Pro | F1, P12, ARCH §6 | AC-68 |
| S-086 | KOReader Sync in the Android app only: one page from Settings (server, name, password, sign in or new profile); it says that only the place is sent; the web version says it works in the Android app. KOReader's rules are mirrored: send on closing, fetch on opening, ask before going forward (one switch, on), never go back by itself; the question speaks in per cent with two answers | Free | C1, N9, N10, N11, DEC 2026-12-22 (C1) | AC-69 |
| S-087 | Read ⇄ Listen: one place for a book and its audiobook, exact to the sentence, the chapter or the whole book (ARCH §6); the pair is confirmed once; a message with Undo follows every switch. First book free | Free + Pro | F4, ARCH §6 | AC-70 |
| S-088 | A book of the shelf or any file becomes a file for another reader: EPUB, KEPUB, FB2, DOCX, HTML, TXT, Markdown, a comic also CBZ; pictures and cover are made right for a small, a medium or a large screen, or stay as they are. A recording becomes one file with chapters or a file for each chapter, and its sound is never packed anew (since 0.64). Exporting the original file is free | Free since 0.63, one row makes it Pro (F5) | F5, ARCH §4 `core.convert` | AC-71 | The converter writes valid, complete files in every format: EPUBCheck finds no error, FB2 fits its schema, no letter is lost, a progressive JPEG or a WebP comes out as a plain JPEG within the box of the screen; a recording that is cut or joined decodes to the same samples, with its chapters; by hand before release they open on the Picco and the Kindle; saving the original out works without Pro |
| S-089 | Automatic export of notes to Obsidian, Notion or Readwise | Pro | F6 | AC-72 |
| S-090 | No ads: no ad code is in the build; the slot is empty and off | — | D9 | AC-73 |
| S-091 | Usage counters without an identifier (Umami) in the app and Cloudflare Web Analytics on the website; cohort analytics only after opt-in; reading facts never go to analytics | — | D11, ARCH §5 | AC-73 |

### 3.7 Wave 7 · Bring your own AI

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-092 | The reader adds, tests and deletes an own AI key in Settings; it stays on that device, outside sync and backup. Before any AI work the app shows how much text is sent, to whom, and an estimated cost | Free + Pro | P4, ARCH §6 | AC-74 |
| S-093 | A cloud voice turns a book into audio with the reader's key; one chapter is free as a trial; the result is an audiobook on the shelf. The work is cut into parts, each finished part is saved, and failed parts are retried alone | Pro | P4, F2, A5, ARCH §6 | AC-75 |
| S-094 | Playing gamebooks (choices, dice, character sheet); one sample is included | Free | F2, DEC Free and Pro table | AC-76 |
| S-095 | Turning a book into a gamebook with the reader's AI; the output must pass `core.gamebook` (every choice leads somewhere, no dead loops, an ending exists) | Pro | F2, A5, ARCH §6 | AC-77 |

### 3.8 Launch and after

| ID | Feature | Tier | From | AC |
|---|---|---|---|---|
| S-096 | A public website in English and Bulgarian, generated from one facts file, readable without script | — | CODE §9.1, §9.2 | AC-78 |
| S-097 | The store listing is generated from the same file, says "DRM-free files only" and declares 13+ | — | P1, D10, CODE §9.3 | AC-79 |
| S-098 | WCAG 2.2 AA on every screen and sheet | — | CODE §9.5 | AC-80 |
| S-099 | After the first release: an E-ink look chosen by hand in Settings (black on white, nothing moves, 2 px lines, one white page) | Free | C7, W7, W8 | AC-81 |
| AC-82 | A book left open for five hours without a turned page earns nothing; five hours of turned pages and playing sound on one day earn the medal, once, also with two windows; the history deleted, every reward is still there without its day |
| AC-83 | Clothes: the third finished book brings the third piece; a book that was only marked as finished brings none; a choice holds after a restart, on the shelf, in the menu and in the room; what was seen stays after the history is deleted |
| AC-84 | In a book with a note, a tap on its mark shows the words of that note and not of the next one, and the page stays; "Go to the note" shows its page, and Back the page before. A tap on another link shows its place. No address of a link survives the cleaning, only the name that the engine gave it |
| S-100 | After Android sells: the iPhone app, as native bodies in the platform layer and no new features | — | P2, ARCH §11 | — |
| S-101 | 100 rewards for a whole life of reading, in a cabinet of their own: for one day and one sitting, for days, whole weeks and months, hours, finished books, listening, times of day, special days, years together and variety; three that are close stand on top with how far they are; each year has a seal in bronze, silver or gold. Only honest reading counts, nothing is ever taken away, and a new one is told by one quiet note on the shelf | Free | Moni, 2026-12-25 | AC-82 |
| S-102 | Every finished book brings a piece of clothing for the hedgehog, 24 in a fixed order; the wardrobe under the bed shows which book brings which, and a tap puts it on the head, the eyes or the neck, or takes off what is there. It wears it wherever it is drawn | Free | DEC 2026-12-25 | AC-83 |
| S-103 | An earned reward can hang in the room: “Hang it in the room” beside it leads there with the medal in the hand, the places where it fits shine, and a tap puts it down. One that hangs nowhere lies in the chest, in a row of its own | Free | DEC 2026-12-25 | AC-83 |
| S-104 | With every fifth step a guest leans on the sill of the window, one of 12 animals out of old books, and stays until the next step; the guest book behind the window shows who was here and when the next one comes. Outside the window it is the season of the reader | Free | DEC 2026-12-25 | AC-83 |
| S-105 | A link inside a book works: a tap on the mark of a note, such as "[1]" or "*", or just beside it, shows the note on a sheet over the page, with the way to the place where it stands; any other link leads to its place, and Back returns. A link out of the book stays a text | Free | DEC 2026-12-28 | AC-84 |

### 3.9 The edges of every flow

Each row is its own acceptance line: a test produces the situation and sees exactly this (yes or no).

| ID | Situation | What the reader sees | From |
|---|---|---|---|
| E-01 | A damaged file | Code `READER_FILE_DAMAGED` with one sentence and a next step; nothing is added to the shelf | CODE §6 |
| E-02 | A format on the excluded list or not recognised | A clear reason that names the format; nothing is added | ARCH §6, P10 |
| E-03 | A file with DRM | Its own message: what it is and why it cannot open | P1, ARCH §6 |
| E-04 | An archive over the limit of file size, unpacked size or entry count | Over a limit of §7: refused with a message before anything is unpacked. One that lies about its size is stopped while it is unpacked, as soon as more comes out than it said | ARCH §6; DEC 2026-12-23, W1-02 and W1-03 |
| E-05 | No storage left during an import | **PROPOSED:** the import of this file stops, nothing of it is left, the shelf is unchanged, and a message says how much space the app uses and how much the file needs | CODE §9.4 "on disk" |
| E-06 | Offline | Reading, listening, growth, level gifts and finds work; changes wait in a queue; catalogues, sign-in, purchase, sync and AI wait for a connection and say so | ARCH §6, R2, ARCH §4 `platform.net` |
| E-07 | The same book file imported twice | The file is stored once; **PROPOSED:** the book already on the shelf is shown with its place, and a line says it was already there | CODE §9.4, ARCH §5 |
| E-08 | The same book as text and as audio | One book with two editions; the pair is confirmed once | ARCH §4 `core.library`, §6 |
| E-09 | A book removed while its sound plays | **PROPOSED:** the sound stops, the now bar leaves and the session is closed and recorded. Its sessions, title and author stay, so totals never go down | ARCH §5 |
| E-10 | The purchase is refunded | `pro.changed` is sent; Pro features lock at the next renewal of the pass; places and notes stay on each device. **PROPOSED:** nothing already on a device is deleted | ARCH §4 events, §6 Pro |
| E-11 | Sign-in refused or cancelled | **PROPOSED:** one line with "Try again"; the app works as before and the hedgehog stays on this phone and in the backup file | P6, ARCH §4 `feature.profile` |
| E-12 | Wrong name or password for the e-reader's server | An alert that says what to do | N9, KO §2.1 |
| E-13 | Two devices moved the place of the same book | The latest wins; "Back to where this phone was" is offered. For the room, the name or one note: DEF-21 | ARCH §6, READY C |
| E-14 | The e-reader is further on, or behind | Further: a sheet with both per cents and two answers. Behind: nothing happens | N10, N11 |
| E-15 | An empty shelf | **PROPOSED:** the shelf with one line and the Add entry (file, folder, free library, OPDS); with the first run switched off the app opens straight into it | ARCH §7, CODE T-16, T-19 |
| E-16 | A book or audiobook with no chapters | **PROPOSED:** Contents shows one entry; the chapter line has no ticks; "to the end of the chapter" counts to the end of the book; no `chapter.ended` is sent | — (gap) |
| E-17 | A 1 GB audiobook in one file | It imports with the screen usable (no pause over 100 ms), starts in under 2 seconds and jumps to any place at once (PROTO §2.4, proposed lines). If that fails, the storage plan changes (§10) | PROTO §2.4 |
| E-18 | The app closes or crashes in the middle of an import or of a session | Import: the shelf is whole at the next opening, and what did not arrive is named; from wave 5 the job continues. Session: at most 30 seconds are lost (DEF-04) | PROTO §2.4, ARCH §4 `engine.jobs`, ARCH §5; DEC 2026-12-23, wave 1, answer 17 |
| E-19 | The window becomes narrow while a book is open | The book stays open and becomes one column | RLF §6 |
| E-20 | A record or backup from a newer version | It is stored and sent back untouched; nothing breaks on the older app | CODE §5 |
| E-21 | New phone, the book file not added yet | The shelf shows titles, places and notes; the book opens after its file is added again | ROOM §4 |
| E-22 | A module is switched off | Its object stays in the room without its button; audiobooks stay on the shelf but do not play | ARCH §6 room, §4 |
| E-23 | An AI part fails, or the gamebook fails its check | Failed parts are retried alone; a gamebook that fails the check is not put on the shelf | ARCH §6 |
| E-24 | A catalogue refuses the browser (website) | Gutenberg: the page of the book opens and the file is added by hand. Approved ones that the reader adds come through the relay; chitanka opens in the browser and the file is added by hand | ARCH §8 |
| E-25 | The Google or Apple account is lost | The backup file is the way back | P12 |
| E-26 | Android stops background sound (seen on Xiaomi's system) | If sound survives only after three system settings, a screen says so in plain words | PROTO §6 point 2 |
| E-27 | The Text sheet does not fit a 320 × 568 phone with larger text | The sheet takes the whole height and scrolls | KO §5 |

### 3.10 Every way in

A book can come to exist in the library in ten ways. All ten give reading or listening, places, notes, statistics and
growth once the file is on the device. The differences:

| ID | Way in | Asks `shell.import`, which alone sends `book.added` (DEF-03) | File on the device | What differs | From |
|---|---|---|---|---|---|
| IN-1 | Picked or dropped file | `library` | yes | Every feature applies. KOReader Sync matches only a file identical to the one on the e-reader (fingerprint) | ARCH §6, KO §2.2 |
| IN-2 | Shared in from another app | `library` | yes | As IN-1 | ARCH §4 `platform.files` |
| IN-3 | Opened with the app | `library` | yes | As IN-1 | ARCH §4 `platform.files` |
| IN-4 | A folder: added once, or watched in the Android app | `library` | yes | As IN-1; a watched folder exists on Android only, and its books are read where they lie, without a copy | ARCH §7, §8 |
| IN-5 | Downloaded from a catalogue | `catalogues` | yes | As IN-1; on the website through the relay or by hand (E-24) | P3, C6, ARCH §8 |
| IN-6 | The first-run book | `onboarding` | yes, bundled | As IN-1; the English set also has free recordings, the Bulgarian set not yet | S6, NOW §3 |
| IN-7 | Converted | none | saved out of the app | The converter saves a file out; no source says the copy joins the shelf. It becomes a book only by IN-1 | ARCH §4 `feature.converter` |
| IN-8 | Made by AI (voice or gamebook) | `aivoice`, `gamemaker` | yes | An ordinary audiobook or gamebook on the shelf; whether it pairs with its source book for Read ⇄ Listen is not stated; no e-reader has the same file | ARCH §6, F2 |
| IN-9 | Restored from a backup | `backup` | by the reader's choice | Restored sessions are old facts, not new growth; without files it behaves as IN-10 | F1, ARCH §5, CODE §5 |
| IN-10 | Arrived by sync or the profile | `profile` | no | Title, place, notes and statistics show; reading waits for the file (E-21) | P12, ARCH §6 |

## 4. Usage modes

- **A website that installs as a PWA** (P2), hosted on Cloudflare from the start (P8). It runs the free version and
  points to Google Play for Pro (F8). Catalogues that refuse browsers come through the relay or open in the browser.
- **An Android app in a Capacitor shell** (A4) with the one-time Pro purchase on Google Play (F8); CODE §11 calls it
  "a paid Android app". It adds native sound, lock screen, voices, purchase, sign-in, widget, volume keys, KOReader
  Sync. The website and the app keep separate data; a reader moves with the free backup file or with sync (ARCH §8).
- **iPhone later**, with Capacitor and native audio, after Android sells (P2).
- **Not offered in the first version:** embed, URL parameters, a public HTTP API, an n8n block, MCP (CODE §11 point 1; MCP is
  planned after the gamebooks, §11). The one Cloudflare
  Worker serves only the app: Pro check, profile, relay for approved catalogues (A3, P12).
- Hosting type: neither forge type; it is not a GitHub Pages app (P8, CODE §11 point 4).

## 5. Data and storage

- **Tiers:** records and small settings in IndexedDB (DEC 2026-12-23, wave 1, answer 1), book files in OPFS; in the
  Android app book files live in the app's private folder (ARCH §5, §8). Storage is a platform port (CODE §11 point 5).
- **Export and import:** yes — the backup file, free (F1); "My data" from the server, free (R8).
- **Rules:** books are stored as the original file (ARCH rule 4) · facts are only added · every record carries its
  version and unknown fields are kept · one file per storage step · the website and the Android app read each other's
  backup and sync files one version back · one permanent internal id names the storage, the backup files and the
  Android package (CODE §5; the id is still to choose, §11).
- **Server:** one Worker with one D1 database created with the EU setting (ARCH §6). Measured size per reader:
  2.9 KB for hedgehog, level, items and room; 50.6 KB with statistics and places; 87.9 KB with notes (ROOM §4).

What is kept where (READY B13: two columns, profile and sync; covers and book files never):

| Record (ARCH §5) | Backup file | Profile on our server, free after sign-in | Sync, Pro |
|---|---|---|---|
| Session, Fact, Growth | yes | yes (P12: statistics and level; facts carry book titles, ARCH §6) | — |
| Item: codes, room layout, the hedgehog's name | yes | yes (P12) | — |
| Book and Edition: title, authors, format, chapter list | yes | no: books stay on the device where they are (DECISIONS 2026-12-27) | — |
| Cover picture | yes | never (READY B13) | never |
| File: the original, with a fingerprint | reader's choice | never (P12) | never |
| Place and Note | yes | no | yes (P12, F1) |
| My words | yes | no | **PROPOSED:** yes (C3: follows the notes rule) |
| Pair: which text and audio belong together | yes | no | **PROPOSED:** yes (it serves places) |
| Settings, with the app's look (Glass, Dusk, Automatic) | yes | no — a setting of the device (CF-1) | — |
| Job | no | no | no |
| AI key; the e-reader server's name and key | never (ARCH §5; the e-reader key **PROPOSED** alike) | never | never |

## 6. UI

- **Level 2**, React (A2); engines stay free of React. Languages: English and Bulgarian (S-001).
- **Looks:** Glass by day, Dusk in the evening (L1, L14); the accent is part of each look (D1, L1); the exact hues
  are still to pick (§11). Lowest text contrast of Dusk: 4.68:1 (L14). The E-ink look comes after release (C7).
- **Fonts:** interface Sofia Sans (D4); reading Source Serif 4 with three more (P9).
- **Design:** the fluid scene "the tide", with no cards and no windows (L9); everything moves except the reading
  page (L11); detail in the order of L12; no borders except in the E-ink look (W8); buttons keep words (GROW §5).
- **Special screens:** first run · home (boat, sea, book) · shelf · reader with four sheets · player · now bar ·
  month, year, total · growth trail · room with turning walls · Notes and My words · Settings · e-reader
  connection · Pro · profile · catalogues · gamebook. Drawn so far: canvas "Reader app screens", page "Fluid".
- **Large screens:** one page or two (S-019); nothing on the hinge (S8).
- **Accessibility:** WCAG 2.2 AA (CODE §9.5); every pull has a button (S4); "less motion" is obeyed (L11).

## 7. Limits and performance

| Limit or budget | Value | From |
|---|---|---|
| Largest file, number of books | an EPUB 300 MB; an audiobook: not set, the prototype of wave 2 measures 1 GB. Number of books: no limit; 500 were measured on a phone | PROTO §2.4; DEC 2026-12-23, W1-02 and W1-03 |
| Unpacked size and entry count of an archive | 100 MB for one file, 1 GB together, 10,000 files. For books 1 MB is 1,048,576 bytes, and 1 GB is 1,024 MB | ARCH §6; DEC 2026-12-23, W1-02 and W1-03 |
| Growth | at most one step a day; 100 levels; level 100 after 1,802 steps | S-051 |
| Room | the bookcase draws 45 books, the jar 8 pieces; 16 places take one gift each; counts in the panel are exact | ROOM §1, W1 |
| Server, free plan | 5 GB and 100,000 written rows a day, about 5,000–10,000 active readers a day | ROOM §4 |
| App, first screen | script ≤ 145 KB gzip; whole critical path ≤ 180 KB; what the first screen does not need loads on first use | ARCH §9, CODE §9.4 |
| App, response to a tap | ≤ 200 ms; work over 50 ms runs in a worker or yields | CODE §9.4 |
| At rest | 0 frames asked for while nothing moves; the loop stops 16–20 s after the last touch | CODE §9.4, GROW §5 |
| Website page | plain HTML and CSS; script ≤ 20 KB (a proposal in CODE); largest content ≤ 2.5 s; layout shift ≤ 0.1 | CODE §9.4 |
| Page turns (proposed pass line) | 100 turns: no frame over 50 ms, at least 60 frames a second on average | PROTO §2.2, §6 |
| Opening (proposed pass line) | first page under 1 s; first page of a new chapter under 300 ms | PROTO §2.2 |
| Hedgehog (proposed pass line) | at most 2 battery points more than a still page in 30 minutes | PROTO §2.3 |
| Android download | size reported on every change; a jump over 10 % needs a reason | CODE §9.4 |
| Store texts | title ≤ 30 characters, short text ≤ 80, full text ≤ 4,000, per language | CODE §9.1 |

## 8. Legal, privacy, AI

This section states only what the decisions and reports state. It gives no legal conclusion.

- **AI features: yes** (wave 7, A5): a cloud voice and the gamebook maker, both with the reader's own key (P4, F2).
  We host no AI (P5). This is the template's variant B (AI features exist). The duties under Article 50 of the EU
  AI Act were not read for this app at intake; DESIGN notes only that the article applies since 2 August 2026.
  They go to the legal review.
- **AI keys** stay on the device; anyone who can unlock the phone can use them, and Settings says so (ARCH §10).
- **Privacy per layer:** device — everything is recorded on the device (A9), and "Delete my reading history"
  exists (ARCH §5) · server — after optional sign-in only (P6); never real name, email, password or book files; the
  reader is known by a scrambled form of the number Google or Apple gives (P12); EU database (ARCH §6); a leak
  could show reading titles, times and, for Pro, notes (ARCH §10) · e-reader server — only the place goes there,
  never through us (C1, KO §2.3) · analytics — counters without an identifier; cohorts only after opt-in (D11).
- **Duties named in the reports:** "Delete my profile" in the app and on a web page, a privacy policy, and a free
  "My data" button (ROOM §5, R8). Reading history is personal data even without a name (ROOM §5).
- **Audience:** declared 13+; no child or family profiles in v1; no pressure; one reminder a day at most, which the reader allows first and can turn off (D10, R6, S-068).
- **Money:** one-time Pro; the currency and items are never sold (P5, D6, D8). **Ads: off**, no ad code (D9).
- **Content:** DRM-free files only, stated in the store description (P1). The Bulgarian first books are by authors
  who died in 1921, 1897 and 1937 (RLF §8). chitanka.info is not listed or bundled (P3).
- **Licences:** `@jofr/capacitor-media-session` is GPL-3 and must not be used (ARCH §8); DjVu is read by our own
  code, because the only library found is GPL-2 (P10); the licence list is checked in CI (CODE §8).
- **Contact email:** to confirm with Moni.

**To a legal or security review before release** (each named in the sources):

1. The sign-in age: settled on 2026-12-26, 16 (`docs/PROFILE.md`).
2. The profile on our server, by `forge:legal-reviewer` and `forge:security-auditor` before launch (ROOM §5).
3. Highlights and notes readable by us or encrypted, with `forge:security-auditor` (DEC "Open before SPEC").
4. The editions of the three English first books to bundle in a paid app, and the status of each work outside the
   United States and the European Union (NOW §3); the copyright status of every bundled text and each free
   library's terms (P7).
5. The e-reader connection: store only the key, accept only `https://`, weak MD5 (KO §2.2), with the auditor.
6. A trademark search in EUIPO/TMview and the Bulgarian Patent Office before any name is used (D2a, A6).
7. Lawyer's points of DESIGN, "Gaps that need a … lawyer": ownership of the hedgehog's art and AI tools in concept
   work (also D13); the earned currency and the proposed EU Digital Fairness Act; age rating answers (IARC, Apple).
8. Lawyer's points of PASS2, "Gaps that need a lawyer": the Bulgarian accessibility law's micro-enterprise article
   before any public accessibility claim; a legal view on chitanka's OPDS in a paid app; a freedom-to-operate
   search on sentence-aware pagination.
9. Storage on the device and consent: DESIGN records a broad reading of ePrivacy Article 5(3) by the EDPB.
10. AI provider terms on age against a 13+ app (PASS2, "Children's data", on Google's generative AI terms).
11. Pro on iPhone under guideline 3.1.3(b) and the second login there, when iOS starts (DEC "Open before SPEC", P6).

## 9. Acceptance criteria (Moni's "it works")

Each is a check with a number or a yes/no outcome. "(PROTO)" marks a pass line that is still a proposal.

| AC | Check |
|---|---|
| AC-01 | The build fails when one text is missing in English or Bulgarian; 0 texts stand outside word files |
| AC-02 | From install to an open book: 3 steps, 0 sign-in prompts, 0 notification requests, 0 paywalls; a language button changes every word at once; Next with an untouched field keeps the suggested name |
| AC-03 | Step 3 lists exactly 3 bundled books in the chosen language, one marked short, and "Add your own book"; the chosen book opens with the network off |
| AC-04 | An EPUB 2, an EPUB 3 and a KEPUB each arrive by pick, drop, share-in and open-with (12 of 12) and stand on the shelf with title and cover; a wrong file extension still opens; the stored file's fingerprint equals the original's |
| AC-05 | With the bars hidden the reading page shows text and one line; 0 frames are asked for; 0 hedgehog elements |
| AC-06 | A tap at 10 % of the width goes back, at 40 % toggles the bars, at 80 % goes forward; the hint shows once for 3 s and not at the second opening. Where the book is scrolled down, a tap anywhere toggles the bars and there is no hint |
| AC-07 | Showing bars or any sheet moves 0 lines of text; the lower bar has 4 buttons, each with a word; before wave 3 only those that act, Contents and Text (DEC 2026-12-23, wave 1, answer 6) |
| AC-08 | The Text sheet offers 4 page colours with the 4 names and 4 fonts; an own font and an own theme can be added without Pro; in the evening look a new reader starts in Graphite |
| AC-09 | On the sample shelf: nested chapters show nested, the current chapter is marked, printed page numbers show for the books that carry them (yes/no per book) |
| AC-10 | Font, size, spacing and publisher's style changed in book A leave book B unchanged and survive a restart |
| AC-11 | Close a book, change font and size, reopen: the first sentence on screen is the same in 10 of 10 places |
| AC-12 | A Bulgarian book has `lang="bg"`, Bulgarian letterforms in all 4 reading fonts and the interface font, and, with the switch "Split words at line ends" on, hyphenation points (yes/no each) |
| AC-13 | Glass and Dusk: every text ≥ 4.5:1 on every screen; swapping the block of values changes 0 screen files |
| AC-14 | 0 frames asked for at rest on every screen within 20 s of the last touch; with "less motion" 0 running animations; sheets 480 ms; short changes ≤ 300 ms |
| AC-15 | Screen matrix (phone, Fold, tablet × looks × text 15 % larger): 0 texts covered or cut; a deliberately covered text fails the check |
| AC-16 | 639 × 800 gives one page; 640 × 560 two equal pages; 640 × 559 one; a hinge that runs down in the middle puts the pages exactly on its halves, and one 200 from the edge gives one page beside it; a hinge that runs across changes nothing; 1700 wide gives two pages of 800 |
| AC-17 | Reader at 960 wide or with a hinge: two text pages; at 640–959 without a hinge: one page from edge to edge, with the margins of the reader; on the hinge, in every posture of reader, player and home: 0 words, buttons or covers |
| AC-18 | Fold, turn and resize with a book open: 0 reloads and the same place; the swap setting exchanges the two pages |
| AC-19 | Website: arrows, space, Page Up/Down turn the page and Escape closes the top layer; Android app: the volume keys and one Bluetooth page turner turn the page; while a book is read aloud, playing or paused, and when the setting is off, the volume keys change the volume. Wave 1 may close with the Android half open (DEC 2026-12-23, wave 1, answer 8) |
| AC-20 | Back closes only the top layer in the order alert, sheet, full screen, library (table test passes) |
| AC-21 | After a 10-minute session a Session record holds every field of ARCH §5; killing the app loses ≤ 30 s; deleting the cache of daily sums gives the same 24 numbers |
| AC-22 | After the first load, with the network off: the app opens, a book opens and its place is saved |
| AC-23 | Settings shows its sections in the order of W5; switching a module off removes its section; help, privacy, licences and "report a problem" are reachable from the menu (4 of 4) |
| AC-24 | The app starts once per switchable module with it off and a book can be read every time; with `engine.epub` off, the only format of wave 1, the shelf stays and says why the book does not open (DEC 2026-12-23, wave 1, answer 7); first screen ≤ 125 KB gzip |
| AC-25 | Each of MP3 file, MP3 folder, MP3 ZIP, M4B, M4A, Opus, Vorbis, FLAC and WAV plays (9 of 9); chapters, cover and tags are read; a folder plays as one timeline |
| AC-26 | The player shows every control of the RLF §3 table; pulling the boat moves the place; 15 s back, 30 s forward, previous, next and the chapter list each work as buttons; the line moves with arrow keys |
| AC-27 | Speed sets from 0.75× to 2×; the timer offers 5, 15, 30, 45 minutes and end of chapter, counts down and stops the sound at 0; skip silence, voice boost and equalizer work without Pro |
| AC-28 | Closing the player while it plays: the sound continues, the home button reads "Pause", a tap on the book opens the player |
| AC-29 | With sound: the bar is on shelf, month, growth, menu and room, and absent on home, reader, player and two pages; minutes show only from 380 px; Pause keeps it; it leaves after home with the sound off; a room card replaces it; 0 elements jump when sound starts; on 320 × 568 it covers 0 menu rows |
| AC-30 | Android app, screen off, on battery: 60 minutes of sound with 0 stops; lock-screen and headphone buttons work; sound returns after a call (PROTO) |
| AC-31 | Chosen words show ≤ 5 actions; a highlight, a note and a bookmark each survive a restart and a change of font |
| AC-32 | Hold a word → Dictionary, offline: the sheet shows the meaning and says the word is saved; My words lists it with its sentence, book and chapter; Notes and Words are two tabs of one page |
| AC-33 | Removing a word: gone at once, the undo line stays until the list closes, undo puts it back in its place, 0 confirmation questions |
| AC-34 | Without Pro, 100 notes and words go out to a file and compare equal (100 of 100) |
| AC-35 | Search finds every occurrence of a test word in a sample book (count equals the known count); the More sheet lists its 5 entries |
| AC-36 | Read-aloud with the phone's voice, screen off, without Pro: 60 minutes with 0 stops (PROTO); the spoken sentence is marked |
| AC-37 | On the sample chapters fewer pages end inside a sentence than with plain fill, and whether a nearly empty page appears is written down; first page of a new chapter < 300 ms (PROTO) |
| AC-38 | Backup, wipe, restore: books, places, notes, words, sessions, growth, items and settings are equal; the file holds 0 AI keys; a website backup restores in the Android app and the reverse, one version back |
| AC-39 | After 30 days without the app the hedgehog rests; level, gifts and finds are unchanged; 0 more notifications are planned; 0 screens sell an item |
| AC-40 | Table test: 20 and 240 active minutes of a day give one step, days of 5, 8 and 7 minutes together one; no level asks for more than the older curve; the ages start at levels 1, 8, 16, 30, 55, 100; levels 2 to 51 each give exactly one gift, and the order of those that were released never changes |
| AC-41 | Joining two devices' lists or deleting the history leaves the stored level, age and gifts unchanged; a level gift arrives with sign-in never done and the network off |
| AC-42 | The currency changes only colours and variants of owned things; the app has 0 ways to buy currency or items |
| AC-43 | Finds: one appears at the interval of DEF-12; two devices with the same count show the same find; it waits until tapped; a tap shows it on a sheet and puts it into the jar, once; 0 notifications; 0 finds over the reading page |
| AC-44 | Home shows, in this order, the book with chapter and per cent, the next gift with its bar, seven dots with today's minutes; the level shows on home and in the menu |
| AC-45 | One tap on the hedgehog opens the room and one tap leaves it; a tap on the level opens the trail; with two pages the calendar, bookcase and ruler each open their screen on the right page |
| AC-46 | Every object of the ROOM §1 table shows the number `core.metrics` gives (bookcase spines = books in the library); the scene holds 0 text; a dragged item snaps to a place of its own kind |
| AC-47 | The wall turn animates only position, slant, size and opacity, with no frame over 50 ms (PROTO); with "less motion" the wall faces at once |
| AC-48 | The room clock equals the phone's time; the window shows day at 10:15 and night at 22:30 in both looks; 0 location requests |
| AC-49 | An unknown item code shows a wrapped gift and "Update the app to open it"; between two releases 0 codes are renamed or reused |
| AC-50 | At the first opening of a day the month shows and folds after about 3 s; a tap keeps it; it does not show again that day |
| AC-51 | Without Pro the 14 free numbers of ARCH §5 show and the 10 Pro numbers and "Statistics as a table" are locked; moving one row in `core.entitlements` changes a tier with 0 changes to the feature |
| AC-52 | Statistics texts read "N of M days"; 0 red or crossed days; the row of days shows only under Total; 0 bonuses for coming back |
| AC-53 | Numbers off: every row of the W6 table holds; it acts with no restart; switching on shows the days recorded while off |
| AC-54 | 0 hedgehog elements on the reading page; a level reached while reading shows only after the book is closed; the player's hedgehog reacts to `chapter.ended` |
| AC-55 | At most 1 reminder a day, at the chosen time, and 0 when the goal is reached or the app is in use; the permission prompt appears once by itself, on the home screen after the first run, and again only when the reader turns the reminder on; after a refusal 0 notifications, and the way to the settings of the phone |
| AC-56 | Fresh install: haptics on, sounds off |
| AC-57 | Android: the widget shows the hedgehog's level (yes/no); the refresh rate Android allows is written down (PROTO) |
| AC-58 | "Delete my reading history" removes the sessions; level, age and gifts stay |
| AC-59 | Sample shelf: all 16 formats of S-073 open without Pro; PDF and comics zoom, fit and show spreads; each excluded format gets E-02 |
| AC-60 | Gutenberg: a search returns results and one book lands on the shelf (app directly; the website leads to the page of the book); a LibriVox recording is found through archive.org; two added OPDS catalogues page their results; "download all on this page" adds every book of the page; chitanka is in 0 bundled lists |
| AC-61 | The relay refuses a host off the list, a method other than `GET`, and a request over the limits (3 of 3) |
| AC-62 | Closing the app during an import of 500 books: the shelf is whole and the job continues; Cancel stops it |
| AC-63 | Buying in the Android app unlocks Pro with sign-in never done and with the network off afterwards; the same Google account has Pro on the website; the website has 0 buy buttons; 0 subscriptions exist |
| AC-64 | Every Free row of §3 works with sign-in never done; the offer to save the hedgehog appears once |
| AC-65 | A test that reads or changes another reader's data fails; the database holds 0 names, emails, passwords, book files, covers and AI keys; a day with more than one step and a day in the future are refused; a special item appears only when the server grants it |
| AC-66 | New phone: after sign-in the name, level, items, room and statistics are back; a book is there after its file is added |
| AC-67 | "My data" gives a file without Pro; "Delete my profile" works in the app and on a web page; afterwards the database holds 0 records of that reader |
| AC-68 | With Pro a place, a highlight and a note made on device A appear on device B; the latest place wins and "Back to where this phone was" returns; without Pro they stay on each device |
| AC-69 | KOReader Sync, Android, without Pro: sign-in and new profile work; the place goes out on closing and comes in on opening; further on → the sheet with two per cents; never back by itself; only fingerprint, progress, percentage and device are sent; only `https://` is accepted; 0 passwords stored; within one page in 10 places of 2 books (PROTO); the web page shows the Android-only text |
| AC-70 | The first paired book switches between text and sound without Pro and the second asks for Pro; the switch lands on the sentence, the chapter or the per cent as ARCH §6 says; Undo is offered every time |
| AC-71 | The converter writes valid, complete files in every format: EPUBCheck finds no error, FB2 fits its schema, no letter is lost, a progressive JPEG or a WebP comes out as a plain JPEG within the box of the screen; a recording that is cut or joined decodes to the same samples, with its chapters; by hand before release they open on the Picco and the Kindle; saving the original out works without Pro |
| AC-72 | With Pro 100 notes go to each target and compare equal against recorded answers |
| AC-73 | The built files hold 0 ad markers; before opt-in 0 cohort events are sent; counters carry 0 identifiers; 0 reading facts go to analytics |
| AC-74 | A key can be added, tested and deleted; it appears in 0 backups, 0 sync records and 0 requests to our server; before a job the app shows text amount, receiver and estimated cost (yes/no) |
| AC-75 | One chapter gets a cloud voice without Pro, the second asks for Pro; closing the app mid-job keeps the finished parts; the result stands on the shelf as an audiobook |
| AC-76 | The bundled sample gamebook plays to an ending without Pro and without a key |
| AC-77 | A gamebook is accepted only when every choice leads somewhere, no dead loop exists and an ending exists; 4 of 5 runs pass without a hand edit (PROTO) |
| AC-78 | Every website page is readable without script; `/en/` and `/bg/` link to each other; Lighthouse SEO 100; `seo-check` and `geo-check` pass; the test build has `noindex` and the public build does not; the rename test passes |
| AC-79 | Store texts are within 30, 80 and 4,000 characters per language; the description says "DRM-free files only"; the app is declared 13+ |
| AC-80 | axe with every WCAG 2.x A and AA tag and a keyboard walk on every screen and sheet: 0 serious findings |
| AC-81 | E-ink look: 0 running animations, black on white, 2 px lines on buttons, cards and sheets, a white reader page with no choice of page colour |

## 10. Risks

From the sources' own "not verified" and prototype sections, each with the mitigation written there.

| Risk | Mitigation |
|---|---|
| The Android WebView has no Media Session and no `speechSynthesis`: sound and voices depend on plugins (the biggest technical risk, ARCH §8) | The Android shell prototype comes first; if no audio plugin survives the one-hour test, a small plugin of our own on Media3; or sound only while the app is open, which Moni decides (PROTO §2.1) |
| Xiaomi's system stops background apps often (PROTO §6) | The 60-minute run is done twice; if sound survives only after three settings, a plain-words screen (E-26) |
| Sentence-aware pages are too slow in a long chapter that is shown whole, as one phone showed; Safari and slow phones are untested (ADR 002) | Long chapters in pieces (DEC 2026-12-23, W1-02 and W1-03); wave 3 measures the rule on pieces, also slowed four times, and decides again if the rule alone is slow |
| `foliate-js` warns that its API may change (ARCH §9) | Copied at a fixed commit, wrapped, covered by our tests with a shelf of sample books; `@readium/navigator` stays the fallback |
| Cost of a living hedgehog in frames and battery is unknown (D5) | The cheapest of three ways that passes wins; dotLottie is the named fallback (PROTO §2.3) |
| 500 books and a 1 GB audiobook; `music-metadata` over 1 GB is unverified (ARCH §13) | If it fails: in the Android app books stay where they are and the app keeps a pointer; limits or warnings on the web (PROTO §2.4) |
| AI may not give a playable gamebook (A5) | If under the pass line, A5 goes back to Moni: gamebooks after launch, or only from prepared books (PROTO §2.5) |
| Neither test device is slow; no iPhone (PROTO §6) | Every smoothness test also runs slowed four times and with battery saver; a cheap phone once; the web stays "tested in Chrome on Android only" until an iPhone is borrowed |
| It is not confirmed that Android's embedded browser reports the hinge (LARGE §5) | `platform.window` asks Android itself; measured on a real Fold in the Android shell prototype |
| Two pages moved worse in the mockup: 95 % of frames within 33–50 ms (LARGE §6) | The app runs one water simulation, not two; a real tablet has to confirm |
| KOReader Sync: the place can be off by about a page; the fingerprint and the browser refusal are unmeasured (C1, KO §5) | Only the per cent is used and the book asks before moving (N10, N11); the prototype measures all three |
| CBR and CB7 rest on our own build of `libarchive`, which has to follow its security releases | A script makes it again from checked sources, and it runs in a worker that reaches nothing |
| Free D1 plan refuses writes over 100,000 rows a day (ROOM §4) | The paid plan is $5 a month in total |
| A level can be faked, since reading happens on the phone (ROOM §5) | The server refuses the impossible; nothing is sold and there is no ranking |
| A database leak or our own mistake (ROOM §5) | No names, emails or passwords; the scrambling key outside the database; restore to any minute of 7 days plus a weekly copy |
| Whether Pro can always be linked when the Play and Google accounts differ (ARCH §13) | None written; to test in wave 6 |
| Azure, ElevenLabs, OpenAI and Readwise from a browser, and archive.org's file servers, are unknown (ARCH §8, §13) | One request to each |
| Project Gutenberg plans to retire its XML OPDS feeds in 2027 (ARCH §8) | The app uses OPDS 2 inside and translates older feeds |
| Sentence spacers with TalkBack and VoiceOver are unverified (ARCH §13); screen readers were never run on the drawings | TalkBack on the Poco per wave (CODE §9.5); axe and a keyboard walk in CI |
| The structure check had not met six layers or door files; the nightly removal test may be slow; a frame test on CI may be unreliable; `seo-check` and `geo-check` have not met language folders (CODE §14) | Answered in T-04: `scripts/structure/` holds six layers and accepts door files (`DECISIONS.md`, 2026-12-22); none written for the rest |
| No source proves that slow levels keep readers (GROW §3) | Finds between levels (L16); tests with 8–12 readers later (PROTO §3) |
| The E-ink look has no real screen to be checked on (PROTO §7) | It stays after the first release and on the open list |
| Who draws and animates the hedgehog is open; purely AI-made art is not copyrightable in the US (D13) | Decided after the prototype and the budget; a stand-in is enough for the test (PROTO §2.3) |
| Background audio in iPhone Home Screen web apps is not dependable (P2) | iPhone gets Capacitor and native audio |

## 11. Deferred decisions

| Decision | Who / when |
|---|---|
| Who draws and animates the companion (D13) | Moni, after the prototype and the budget |
| App name and domain (A6); no public link and no Play upload before | Moni, after the prototypes |
| Final Pro price (F7; research range €8–15, P5) | Moni, before launch |
| The exact hue of each look's accent (D1, L1) | with `design/scripts/color.mjs check`, at PLAN |
| Whether the npm font package keeps the Bulgarian forms; system font for English on Apple devices (D4) | at PLAN |
| Sign-in from 16 (settled 2026-12-26, `docs/PROFILE.md`) | done |
| Highlights and notes on our server: readable by us or encrypted | Moni with `forge:security-auditor` |
| Standard Ebooks: its OPDS feed is for donors (P7); terms of each library; the bundled editions; which short story by Yovkov is the 10-minute book (RLF §8) | `forge:legal-reviewer`; Moni |
| The five prototypes and their pass lines (proposals); which Fold; the Kindle's model; where throwaway code lives; how a prototype reaches the phone | Moni, before the first prototype (PROTO §4) |
| A separate private repository; the permanent internal id before task T-10; allow or refuse AI training bots; the two-language website can still be reversed (CODE §13) | Moni |
| KOReader Sync on the web: one real browser request to the live server; sign-in to a reader's own server (DEF-27) | prototype; then Moni |
| E-ink look on a real 16-grey screen; a line-drawn hedgehog (C7, W7) | after the first release |
| The curve and the gift list can still change (L10); about 75 gifts must be drawn for launch (GROW §3) | before launch |
| The yearly anniversary moment; the compass and telescope functions (proposals in GROW §3, ROOM §1) | Moni |
| A largest size of a recording; Google's crash and freeze limits (CODE §9.3) | PLAN, after the prototype with the 1 GB audiobook |
| The provider of "Translation" for a selected word: none is named, and P5 allows no running cost per reader | PLAN |
| The set of short sounds (D12); the wording of every error sentence (CODE §6) | PLAN |
| Where Pro is shown and bought, and the profile screen: not drawn yet (the menu has no Pro row, CF-4) | to draw before wave 6 |
| What step 2 of the first run shows before the hedgehog is built: settled for internal builds only (CF-5) | — |
| Whether the website opens to the public before the Play launch (A5 speaks only of the launch) | Moni |
| Hoglit for AI agents (MCP): a reader's own assistant makes a gamebook or asks for the statistics. It signs in to our server like the reader does and reaches nothing at Google, so it needs no agent client there (Moni, 2026-12-26) | after the gamebooks of wave 7 |
| Pro on iPhone, the second login, Apple and Google as one profile (DEF-25) | with iOS (P2) |
| Not in the first version: a third column, two books side by side, pen input (LARGE §4); Readium LCP (P1); ads (D9); child profiles (D10); real weather (ROOM §2); book files through the reader's own Drive (ROOM §4) | later |

## 12. Definitions settled here

"Cited" = a source already gives it. **PROPOSED** = no source gives it; a minimal proposal with its reason.

| ID | Item | Definition | Status |
|---|---|---|---|
| DEF-01 | Level numbers in wave 1, the curve in wave 4 (READY B3) | The curve moves to wave 1. **PROPOSED how:** `core.companion` is built in wave 1 as rules only; `feature.companion` stays in wave 4. Reason: it needs only the sessions, which arrive as arguments, so its one need is `core.contracts` (DEC 2026-12-23, W1-31). Narrowed (DEC 2026-12-23, wave 1, answer 16): wave 1 has the curve, the levels, the stars and the ages; gifts, finds and currency wait for wave 4 | Cited + PROPOSED |
| DEF-02 | The look needs the clock module (READY B4) | `shell.daylight` moves to wave 1 and `shell.look` uses it | Cited |
| DEF-03 | One import module below the features (READY B7) | **PROPOSED:** `shell.import` (working name), wave 1. Every way in of §3.10 calls it; it alone recognises the file, keeps the original and the record, and sends `book.added`; `feature.library` hears `book.added`. Reason: four senders today, and restore and sync send none | PROPOSED |
| DEF-04 | Owner of the 30-second checkpoint; after a crash; end of a listening session (READY B8) | **PROPOSED:** `shell.recorder` owns it. Features tell it that a session is open; it writes the open session every 30 s. At the next start it closes an open session at its last checkpoint and sends `session.ended`. A listening or read-aloud session ends when the sound is paused for 5 minutes, the sleep timer ends, the book ends or is removed, or the app closes. Reason: the recorder already writes every fact | PROPOSED |
| DEF-05 | Events for arranging the room, renaming and changing the look (READY B9) | **PROPOSED:** `room.changed` (item code, place), `companion.renamed` (name), `look.changed` (look or Automatic); sent by `companion`, `onboarding` and `settings`; heard by `recorder`, and the first two by `profile` (the app's look stays on the device, CF-1). Reason: three facts, three payloads that can only grow | PROPOSED |
| DEF-06 | What the server holds (READY B13) | The table in §5: two columns; covers and book files never. Cells not given by P12 are marked there | Cited + PROPOSED |
| DEF-07 | No feature uses the PDF and comic engines (READY B16) | **PROPOSED:** `feature.reader` shows them through the `PageRenderer` socket; `engine.fixed` is a second renderer from wave 5. Reason: CODE §4 already has the socket | PROPOSED |
| DEF-08 | Read-aloud never reports a finished book (READY B16) | `feature.readaloud` finishes the book after the last sentence, by `finishBook` of `shell.recorder`, as reader and player do | DECIDED 2026-12-25 |
| DEF-09 | Notion export has no web path (READY B16) | **PROPOSED:** Notion export works in the Android app only and the website says so, as for C1. Reason: Notion refuses browsers (ARCH §8) and the relay serves only catalogues (ARCH §10) | PROPOSED |
| DEF-10 | Owner of the widget and of the usage counters (READY B16) | **PROPOSED:** `feature.companion` feeds the widget, since 2026-12-30 through its slot `app.widget`; `feature.settings` holds the opt-in switch for `platform.analytics`. Reason: they already use these ports | PROPOSED |
| DEF-11 | Active minute (READY C) | 60 active seconds, summed per local day. Audio counts at wall-clock time, so 2× does not double it, and counting stops at the sleep timer (DESIGN, "Anti-gaming rules", a research proposal). **PROPOSED:** text counts while the page is in front and for at most 5 minutes after the last page turn or touch; read-aloud with the screen locked counts as audio; sound with no touch, key or headset button for 180 minutes stops counting, not playing. Reasons: 5 minutes covers a slow page; 180 is where growth already stops | Cited + PROPOSED |
| DEF-12 | Finds: interval, list, where kept (DEC "Open before SPEC") | Interval: one with every step (DEC 2026-12-25, as the pets that work do). Kept: the jar in the room. The list: `FINDS` of `core.companion`, 18 common, 12 rare, 12 treasures, in one fixed order read by the count (DEC 2026-12-25) | Cited |
| DEF-13 | "Day with a book" (READY C) | Any reading counts as a day (GROW §1); the local day is stored, not recalculated (ARCH §5). **PROPOSED:** at least 60 active seconds in any mode; a session that crosses midnight is cut into two records. Reason: the daily curve and the calendar are per day | Cited + PROPOSED |
| DEF-14 | Back-dated clock and unsigned users (READY C) | Signed in: the server refuses days in the future, more than the daily maximum and two sessions at once (ROOM §5). **PROPOSED:** not signed in, the phone trusts its own clock and checks nothing. Reason: "a cheater only cheats themselves" (ROOM §5) | Cited + PROPOSED |
| DEF-15 | Two phones reading at once (READY C) | Lists are joined and nothing is lost (ARCH §5); the level never falls (R1). **PROPOSED:** both sessions stay as facts; overlapping seconds count once, and the daily curve is applied once per local day over all devices; "refuse" (ROOM §5) means "not counted". Reason: facts are only added (CODE §5) | Cited + PROPOSED |
| DEF-16 | Tier of each number (ARCH §5: "confirmed number by number in SPEC") | The split of ARCH §5 stands as written: 14 Free, 10 Pro; `book.timeLeft` shows only the time; `growth.level` is the highest level reached | Cited |
| DEF-17 | The third page colour's name (READY D) | Graphite (S3) | Cited |
| DEF-18 | Two levels in one session (READY C) | **PROPOSED:** each level gives its gift; they show one after another, lowest first, after the book is closed; one `companion.grew` per level. Reason: every level gives exactly one named thing (GROW §3), and day 1 already passes two levels | PROPOSED |
| DEF-19 | The 46th book (READY C; ROOM §1 leaves it open) | The count in the panel is always exact (ROOM §1). The bookcase draws the 45 books added last; the shelf shows all. The year board gave its place to the shelf with gifts (DEC 2026-12-25). Reason: no new drawing | Cited + PROPOSED |
| DEF-20 | Room objects at level 1 (READY C) | **PROPOSED:** the objects of ROOM §1 that are not level gifts: bookcase, wall shelf, wall calendar, clock, window, desk with the open book, ruler, gift box, bed, desk lamp, floor lamp, jar, hedgehog. Gifts come at their level (GROW §3). Reason: derived from the two lists | PROPOSED |
| DEF-21 | Two phones changing the room, the name or a note (READY C) | For a place the latest wins (ARCH §6). **PROPOSED:** the same rule per item place, for the name and per note; the older value stays in the change log and is not shown. Reason: one rule, and facts are only added | Cited + PROPOSED |
| DEF-22 | Deleting the profile (READY C) | It exists in the app and on a web page (ROOM §5); the Pro pass works without sign-in (ARCH §6). **PROPOSED:** the server record and the link to the purchase are deleted; data on the phones stays and the phones are signed out; Pro is restored from Google Play; a phone that was offline is refused and offers to keep its data or sign in as a new profile; the deleted record leaves the restore window (7 days, 30 on the paid plan) and the weekly copies within 30 days. Reason: the phone is the first copy. Goes to legal review (§8 point 2) | Cited + PROPOSED |
| DEF-23 | Limits while offline (READY C) | The app works without a connection and the queue is sent later (ARCH §6); level gifts need no server (R2); the pass works offline (ARCH §6). **PROPOSED:** no limit on reading, growth or the queue; the pass has no end date offline and a refund acts at the next connection. Reason: a one-time purchase | Cited + PROPOSED |
| DEF-24 | Sunrise without a place (READY C) | No location is asked for; sunrise and sunset are approximate, from the month and the time zone (ROOM §2) | Cited |
| DEF-25 | Google on Android and Apple on iPhone: one profile or two (READY C) | **PROPOSED:** two; the backup file moves a reader between them. Reason: the server knows only a scrambled number per provider and no email to join them (P12). Revisited with iOS | PROPOSED |
| DEF-26 | Own switch for the reader's line under the page (W6) | **PROPOSED:** none in the first version; the line stays with numbers off, as W6 says. Reason: C2 is one switch | PROPOSED |
| DEF-27 | Web sign-in to a reader's own KOReader server (KO §2.3) | **PROPOSED:** not in the first version; the web page keeps the Android-only text until the prototype's browser request is made. Reason: the decision of 2026-12-22 | PROPOSED |
| DEF-28 | Brightness in the lower half of a half-open Fold (RLF §6) | **PROPOSED:** not in the first version. Reason: a web page cannot set it and no plugin is chosen | PROPOSED |
| DEF-29 | What the e-reader connection stores (KO §2.2) | Only the key, never the password; only `https://` addresses; the page advises a password used nowhere else | Cited |
| DEF-30 | How the look is chosen (ROOM §2) | "Automatic" is the default: Glass by day, Dusk in the evening, by `shell.daylight`; the reader can fix one (L1; ROOM §2 calls the default "proposed") | Cited |

Not proposed here, because it is a privacy choice for Moni: whether notes are encrypted (§8 point 3, §11).

## 13. Conflicts found, and how each was settled

Five places where two sources disagreed. Settled on 2026-12-22 against the decisions and the drawings; the other
documents are corrected.

- **CF-1 · Is the look kept in the profile?** The room report's table says the profile keeps the hedgehog's "look";
  the architecture's list does not name one. **Settled:** two different things. The hedgehog's own look (the colours
  and variants chosen with the earned currency, R5) travels with its items in the profile. The app's look (Glass,
  Dusk, Automatic) is a setting of the device and stays out of the profile.
- **CF-2 · Four reading fonts or five?** P9 names four; the prototype plan said five. **Settled:** four (P9). The
  prototype plan is corrected.
- **CF-3 · The label of the way back in the first run.** The drawn and accepted screen says "I already have a
  hedgehog"; the architecture said "I already read on the website". **Settled:** the drawn label; one button
  covers both cases. The architecture is corrected.
- **CF-4 · The rows of the menu.** **Settled from the canvas:** eight rows — Reading, Room, Growth, Shelf, Notes,
  Voices, Settings, Help; Reading is hidden with numbers off (W6). The architecture's diagram is corrected. No row
  for Pro is drawn: see §11. **2026-12-24:** a ninth row at the end, About; and with two pages no row leads to the hedgehog, who
  stands on the left one. **2026-12-25:** a row Rewards after Growth.
  **2026-12-27:** a row "Profile and sign-in" right above Settings. **2026-12-30:** a row "Convert a book" after Voices, for recordings too.
  **2027-01-02:** four groups, each on a plate of its own (`MENU_GROUPS`): Add book, Free books, Reading, Notes · Settings, Profile ·
  Room, Growth, Rewards, Voices, Convert · Help, About.
- **CF-5 · The hedgehog in the first run before wave 4.** **PROPOSED:** in the builds of waves 1–3, which no
  reader ever receives (the launch is after wave 7, A5), step 2 shows the name field with one still drawing of the
  hedgehog, kept inside `feature.onboarding`; the name is recorded as a fact from wave 1. From wave 4 the living
  hedgehog stands there.

Also corrected in the other documents, where the decisions already settled it: the architecture said the server
works out level gifts (R2: the phone does) and that the now bar lies over the library (N1); the code plan said the
hosting is decided with the name (P8: Cloudflare from the start).

## 14. Applied to the module list on approval (2026-12-22)

`modules.mjs`, the generated tables and the map now show: `core.companion`
and `shell.daylight` in wave 1, and `shell.look` uses the daylight (DEF-01, DEF-02); `shell.import` added — 82
modules — and it alone sends `book.added`, which `feature.library` hears (DEF-03); three events added — 13
(DEF-05); `feature.readaloud` sends `book.finished` (DEF-08); `engine.fixed` described as a second page renderer
behind the reader's socket (DEF-07). Result of the check: 82 modules, 170 links, 13 events, 0 cycles.
