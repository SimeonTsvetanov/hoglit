# WAVE 1 — "First book": the task list
> **Status: APPROVED by Moni on 2026-12-23**, with the recommended answer to each of the 17 questions in §8 (`DECISIONS.md`, 2026-12-23, wave 1). This file is the home of the tasks of the wave: 58 tasks, W1-01 to W1-59; the number W1-52 fell away, W1-57 came with the three privacy changes of the same day (`DECISIONS.md`, 2026-12-23, wave 1 and privacy), W1-58 on 2026-12-24 from a point that W1-21 had left open, and W1-59 on the same day from a fault of WebKit.
> Short names: **DEC** `DECISIONS.md` · **ARCH** `ARCHITECTURE.md` · forge reports as at the head of `SPEC.md` (PROTO, RLF, LARGE, GROW, NOW, KO). **Study**: tests of the reading engine made for this plan on 2026-12-23, in Chromium on Linux only. It is not in this repository; W1-02 repeats what matters on real devices and writes it down.

## 1. What Moni can do at the end
- Add his own EPUB files by picking, dropping or sharing them, or take one of three free books in the first run. Read them without a connection, in English and Bulgarian, and come back to the same sentence after a break, a new font, another size or an unfolded phone.
- Set the page as he likes it: four colours, four fonts, size, spacing, margins; each book remembers its own. Read on the phone, the tablet and an open Fold: one page or two, nothing on the hinge. A day look and an evening look.
- Everything he reads is recorded from the first live book on, so in wave 4 the hedgehog grows from it. Until then no number about his reading is shown, only minutes, per cent and printed page numbers of the book and the space that books use.

## 2. What comes first, and why
Two drafts were compared. From the one that shows early this plan takes the thin path: small live steps, the evening look early, and no new offline mechanism before the first book. From the one that puts risk first it takes the prototypes, one design for all stored data, the test browsers before the page frame, and an EPUB engine that sleeps (`DORMANT`) until places and sessions are kept, so that nothing Moni reads is lost. `ARCHITECTURE.md` §11 asks for prototypes first. Two of the five decide something in this wave. Both are throwaway pages at a private address, never at `app.hoglit.com`, where they would share its storage. They ran on the Poco on 2026-12-23; what follows from them stands in [002](adr/002-how-a-page-of-a-book-is-shown.md) (W1-02) and [003](adr/003-where-the-files-of-books-lie.md) (W1-03). The others wait for what they decide: Android shell (T-22), 1 GB audiobook (wave 2), hedgehog (wave 4), gamebook (wave 7).

| Prototype | Question | Pass lines (answer 3; PROTO §2, §6) | If it fails |
|---|---|---|---|
| Real books (W1-02) | Is the copied engine safe, exact and smooth on a real phone, also with our sentence rule (A1)? | with and without the rule: hostile book: 0 scripts, 0 outside requests · same first sentence 10 of 10 · 100 turns: no frame over 50 ms, at least 60 a second · book open < 1 s · new chapter < 300 ms (the study expects a miss: 479 ms for 132,000 characters, processor slowed four times) · 50 fast taps, no freeze | next chapter prepared ahead, then long chapters cut; if only the rule is slow, it becomes a setting (PROTO §2.2); if only Safari fails, Moni chooses at Look 1: scripts allowed in the frame there, as the engine does today, with our policy alone against them, or no books in Safari yet (it did fail, and W1-59 found a third way: the frame stays locked, and our page takes the taps); if safety or places fail elsewhere, A1 goes back to him |
| Big shelf, books half (W1-03) | Does the storage plan hold? | 500 imports: no pause over 100 ms · space used ≈ size of the files · closed midway: the shelf is whole | limits for the web version, or another storage plan |

## 3. The tasks
Form: `PLAN.md` §12; also the definition of a finished module there. **For every task**, not repeated below: new modules come from `pnpm new:module`; `pnpm verify` and `pnpm e2e` are green; card, TSDoc and both languages complete; a new screen passes the matrix; first screen ≤ 125 KB; files kept at the first visit ≤ 300 KB; `pnpm test:recipes` and `pnpm test:scaffold` are green, as CI asks. Every task but W1-02 and W1-03 also waits for W1-01, which opens the gate in `AGENTS.md`. A task that stores something also reads the page of W1-04 (`docs/adr/001-what-a-reader-keeps.md`). `DECISIONS.md` has all the answers since W1-01; the first task that names one under "Depends on" writes it into the document it changes. What each task delivers stands in §6. "By hand" marks a check by a person. W1-06 is a task, W1 alone the decision about the jar.
### W1-01 · The plan corrected
- Goal: wave 1 is open, and the answers named below stand in the plan, so that no later task contradicts a check
- Files: `AGENTS.md`, `STATUS.md`, `docs/architecture/modules.mjs`, the manifests whose line changes (`packages/platform/src/storage/module.ts` and others), `scripts/generate/*`, `scripts/docs-check/*`, `docs/*.md`
- Reading list: §8 here; `STACK.md`, "The generator" and "The documentation check"; `SPEC.md` §12
- Acceptance: `AGENTS.md`, still at most 60 lines, names wave 1 as approved and this file as the home of its tasks · `pnpm generate --check` is green with the new lines · a listener marked "from wave 3" does not fail a finished wave 1, an unmarked one does (made-up plan) · `docs:check` knows W1 tasks and their "Files" as it knows those of PLAN §12 · each changed line names its decision · SPEC §5, ARCH §5, the glossary, and the line and manifest of `platform.storage` say where small settings really are (IndexedDB) · PLAN §11 point 11 says what §7 here says of the 300 KB
- Depends on: T-26, answers 1, 2, 6, 7, 8, 16, 17
### W1-02 · Prototype "Real books"
- Goal: prove the reading frame, its safety and its speed on real devices before anything rests on them
- Files: throwaway, outside this repository; the result as a page in `docs/adr/*`
- Reading list: §2 here; PROTO §2.2, §4, §6; ARCH §6 and §10; `PLAN.md` §11 point 7; A1
- Acceptance: by hand on the Poco and the tablet: the pass lines of §2, also with battery saver and slowed four times · opens under our policy plus `img-src blob:` · tap, key, link and selection arrive although scripts are forbidden in the frame · written down for the rule: pages added, pages that still end inside a sentence, nearly empty pages · Bulgarian letters in four fonts and hyphens looked at · by script: ten real books, random turns while resizing, 0 errors; in Playwright's WebKit a tap, a key, a link and a selection arrive from a frame without `allow-scripts` (the engine allows scripts there because of WebKit bug 218086) · by hand, if they can be borrowed: the same page in Safari on an iPhone; two columns on the open Fold held upright · the page names the commit of `foliate-js`, the zip reader with its version, the files used and every change to them · **the tablet fell away:** Moni took it out on 2026-12-23, after the runs on the phone (`DECISIONS.md`, 2026-12-23, W1-02 and W1-03); W1-43 looks at it
- Depends on: answer 3
### W1-03 · Prototype "Big shelf", books half
- Goal: prove the storage plan, and what an installed web app can receive from other apps
- Files: throwaway, outside this repository; the result as a page in `docs/adr/*`
- Reading list: §2 here; PROTO §2.4; ARCH §5; SPEC E-04, E-05, E-18
- Acceptance: by hand on the Poco: the pass lines of §2 · highest memory and the free space the browser reports are written down, and whether it promises to keep the data · an EPUB shared from the file manager arrives, yes or no · the page names the two limits of E-04 and a largest file, each with its reason
- Depends on: answer 3
### W1-04 · What a reader keeps
- Goal: one design for all stored data of the wave, before any module stores it
- Files: `packages/core/src/contracts/*`, a page in `docs/adr/*`
- Reading list: ARCH §5; PLAN §5; SPEC S-014, S-024, DEF-04, DEF-11, DEF-13
- Acceptance: types and checks for `Locator`, Edition and Session, with every field of ARCH §5 · a sample of each kind: book, edition, file, place, open session, session, fact, reading settings, chosen look, hint shown, swapped pages, own font, own page colours · a table says from which fields each of the 24 numbers comes · a place holds chapter, characters before, words around, progress and the version of the counting rule; no page number, no CFI · a session holds no number of the device, and the page says how the first backup or sync adds one to the older sessions · the page says which of these records "Delete my reading history" removes (W1-57) · unknown fields survive (property test)
- Depends on: answers 9, 11
### W1-05 · Three browsers, and two runs side by side
- Goal: finish what T-17 left open, before the page frame is written for one browser only
- Files: `playwright.config.ts`, `.github/workflows/*`, `.github/actions/browser/action.yml`, `tests/e2e/{matrix,pages,support}/*`, `docs/STACK.md`, `docs/COSTS.md`
- Reading list: T-17; `STACK.md`, "Browser tests" and "CI"
- Acceptance: matrix and storage kit run in Firefox and WebKit in CI, every exception with its reason · every window of the matrix is set in all three; today only Chromium's own tool does it (`tests/e2e/support/windows.ts`) · two `pnpm e2e` runs work at once, the ports are a setting · the CI minutes of a run are read on GitHub and stand in COSTS
- Depends on: T-26
### W1-06 · Sockets for engines, and how one is found
- Goal: `Publication`, `BookOpener`, `PageRenderer`; a manifest says which bytes its engine knows; the registry loads only that one
- Files: `packages/core/src/contracts/*`, `app/src/shell/registry/*`
- Reading list: ARCH §6; PLAN §4; `STACK.md`, "The removal test"
- Acceptance: of two made-up engines the right one is chosen by content, the other is never loaded · an engine that is off and unknown bytes give two different reasons · no module names a format engine in its needs
- Depends on: W1-01, W1-04
### W1-07 · The sample shelf
- Goal: real public-domain books for every test, each with licence and source
- Files: `samples/*`, `app/test/*`, `structure.config.json`, `AGENTS.md` (answer 14)
- Reading list: PLAN §2, §8, §11 point 8; SPEC AC-04, AC-09, E-01 to E-04, E-16
- Acceptance: EPUB 2, EPUB 3 and KEPUB; English and Bulgarian; nested contents, printed pages, no chapters, one very long chapter · made by us: hostile, damaged, locked, oversized · for each language one chapter as plain text and one with its sentence ends marked by hand, which the tests of core can read · a book without licence or source fails a test · none is in the built app
- Depends on: answer 14
### W1-08 · A home for the copied engine
- Goal: `foliate-js` at one pinned commit, only the files we use, and the zip reader as a package, each in its host folder
- Files: `packages/engines/src/vendor/*`, `packages/engines/package.json`, `structure.config.json`, `eslint.config.js`, `scripts/{licences,docs-check,structure}/*`, `app/build/licence-texts.ts`, `tests/structure/*`, `docs/LICENCES.md`, `docs/STACK.md`
- Reading list: the page of W1-02; A1; PLAN §4 point 2
- Acceptance: it is the commit that W1-02 tried · the first commit is the untouched copy, our changes are a second one · an import from outside its adapters fails (fixture) · the licence list names it and the zip reader, and `third-party-licenses.txt` holds the licence text of both · the rules on size, TSDoc and dead files skip this folder only (fixture)
- Depends on: W1-02, Look 1
### W1-09 · Book files in the storage
- Goal: keep a file once under its fingerprint, read a part of it, remove it, say how much space is used
- Files: `packages/platform/src/storage/*`, `app/src/start-app.ts`, `tests/e2e/pages/storage/*`
- Reading list: the page of W1-03; ARCH §5; PLAN §9.4; EXTENDING, "A device"
- Acceptance: the kit passes on the browser body and the memory body and fails on a broken one · the same bytes twice take the space once · full disk: `STORAGE_FULL`, nothing half kept, also when a write returns fewer bytes and no error (a made-up device) · the end of a 300 MB file is read without the rest, and a file is written in pieces, never whole in memory · it asks the browser to keep the data and hands on the answer · works in every supported browser, or its absence is said in words
- Depends on: W1-03, W1-04
### W1-10 · `core.library`
- Goal: the kinds book, edition and file; clean titles, authors and series; order of the shelf and search in it; released storage steps are locked
- Files: `packages/core/src/library/*`, `packages/platform/src/storage/steps/*`
- Reading list: the page of W1-04; ARCH §5; PLAN §5, §8; SPEC E-08, E-21
- Acceptance: any metadata gives a title that can be shown (property test) · English and Bulgarian titles sort by a fixed table, the books of a series by their number · any part of a title, author or series finds the book, whatever the capitals · one book can hold two editions · a removed book keeps title and author · the saved copy opens · the steps that the live app writes are recorded, today 001 to 003, and an edited one fails the build
- Depends on: W1-04
### W1-11 · `platform.files`: pick and drop
- Goal: files reach the app by picking and dropping
- Files: `packages/platform/src/files/*`, `app/src/start-app.ts`, `app/src/main.web.ts`, `app/src/main.android.ts`, `tests/e2e/pages/*`
- Reading list: EXTENDING, "A device"; SPEC S-005
- Acceptance: the kit passes on both bodies, also in a browser · one or several files · cancelling is an answer, not a failure · a dropped folder or link is refused with a reason, and a drop never leaves the page · the port has room for files that arrive from outside
- Depends on: —
### W1-12 · `core.text`: sentences
- Goal: sentences, words and character counts of a chapter in both languages
- Files: `packages/core/src/text/*`, `docs/STACK.md` (answer 13)
- Reading list: ARCH §6; `GLOSSARY.md`
- Acceptance: table: "ул.", "Проф.", "10 ч.", "Mr.", "J." end no sentence, dialogue dashes as written there · the parts joined give the text, soft hyphens never change a count (property tests) · errors per 1,000 sentences of two sample texts stand in the card
- Depends on: W1-07, answer 13
### W1-13 · `engine.epub`, first half: is it a book?
- Goal: recognise by content; open the archive within limits; title, author, series, language, cover; the opener kit and the recipe "A book format"
- Files: `packages/engines/src/formats/epub/*`, `packages/engines/src/index.ts` (goes), `scripts/shared/module-folders.ts`, `scripts/scaffold/*`, `docs/EXTENDING.md`
- Reading list: the pages of W1-02 and W1-03; SPEC E-01 to E-04; PLAN §3, §4, §8
- Acceptance: the kit passes on every sound sample and fails on a broken opener · a wrong extension still opens · damaged, locked and too large, by the limits of the page of W1-03, are three failures with their words · an archive over the limit is refused before unpacking, a lying one while unpacking · random bytes never throw (property test) · the engine sleeps in `DORMANT`
- Depends on: W1-06, W1-07, W1-08
### W1-14 · `engine.pages`, first slice: a safe page
- Goal: one chapter in a sandboxed frame without scripts, and the change of the policy it needs; the first promise of the renderer kit; the recipe "A way to lay out pages"
- Files: `packages/engines/src/pages/*`, `packages/engines/src/vendor/*`, `app/build/security-policy.ts`, `app/test/page-plugins.test.ts`, `tests/e2e/pages/*`, `docs/EXTENDING.md`, `docs/PLAN.md` and `docs/ARCHITECTURE.md` (answer 5)
- Reading list: the page of W1-02; ARCH §10; PLAN §11 point 7
- Acceptance: in Chromium, Firefox and WebKit the hostile book gives 0 scripts and 0 outside requests, also when cleaning is skipped, and once more with the policy alone; a tap, a key, a link and a selection arrive, or Moni gets the question of §2 about Safari (answered by W1-59) · a picture of the book is drawn · the policy differs from today's only as answer 5 says (test)
- Depends on: W1-05, W1-06, W1-07, W1-08, answer 5
### W1-15 · `shell.import`: the one way in
- Goal: recognise, keep the original, write its records, send `book.added`
- Files: `app/src/shell/import/*`, `packages/platform/src/storage/steps/*`, `tests/e2e/pages/*`
- Reading list: ARCH §6; SPEC DEF-03, IN-1; the page of W1-03
- Acceptance, with a made-up engine: the stored fingerprint equals the original's · `book.added` is sent once and only after everything is kept · the browser is asked to keep the data after the first import and, if it said no, once more after the first import in the installed app; an import of twenty files asks once · it says whether any engine can open a file, so that nobody offers Add in vain
- Depends on: W1-06, W1-09, W1-10, W1-11
### W1-16 · `core.locator`
- Goal: write, compare and find a place, whatever the font, screen or engine
- Files: `packages/core/src/locator/*`, `packages/platform/src/storage/steps/*`
- Reading list: the page of W1-04; ARCH §2 rule 5; SPEC S-014
- Acceptance: a written place is found again in the sample texts, with soft hyphens and with 1 % of the words changed (property test) · wrong count: the words win; words gone: the progress is used and the answer says how exact it is
- Depends on: W1-04, W1-07
### W1-17 · `core.pagebreak`: plain fill, and "start here"
- Goal: decide where pages begin when one sentence has to stand first
- Files: `packages/core/src/pagebreak/*`
- Reading list: ARCH §6; answer 4; the page of W1-02
- Acceptance: without a wish the pages are plain fill; with one a page starts there and only the page before it is short (table) · no page is empty, no text lost or doubled (property test) · a made-up sentence rule fits the interface, and gives way where it would leave a page less than a third full, so wave 3 changes nothing
- Depends on: W1-02, W1-12, Look 1, answer 4
### W1-18 · `engine.epub`, second half: chapters
- Goal: contents with nesting, printed pages, each chapter as clean text with its length
- Files: `packages/engines/src/formats/epub/*`
- Reading list: ARCH §6, §10; SPEC S-012, AC-09, E-16; the page of W1-02
- Acceptance: contents and printed pages equal a saved list per sample · KEPUB and EPUB of one book give the same text · hostile book: no script, handler or outside address is left · cleaning never changes a count (property test) · a picture keeps the size that the book gives it · counting unpacks no picture · longest sample: no work over 50 ms on the page's thread
- Depends on: W1-12, W1-13
### W1-19 · `engine.pages`, second slice: columns and turns
- Goal: a chapter in columns, one page at a time, forward and back, also into the next chapter; a long chapter in pieces, its pictures only when they are near
- Files: `packages/engines/src/pages/*`, `tests/e2e/pages/*`
- Reading list: the page of W1-02; ARCH §6; PROTO §2.2
- Acceptance: a walk through a sample shows every word once, also where a chapter is cut · 100 turns in the longest sample: no frame over 50 ms, at least 60 a second; 50 fast taps there: no pause over 250 ms · the same turns and taps slowed four times: their numbers stand in the card, without a pass line (002, "Not known") · a new chapter shows its first page in under 300 ms, by a turn and by a jump, also a made-up one with 419 small pictures (all of this in Chromium); only pictures of this page and its neighbours are unpacked · a picture without a size moves no place when it arrives · 100 fast turns, also while resizing: none lost, no freeze, no error · two taps within 20 ms both count · 0 frames asked for at rest
- Depends on: W1-14
### W1-20 · `shell.import`: refusals and interruptions
- Goal: every way an import can go wrong leaves a whole shelf and a clear sentence
- Files: `app/src/shell/import/*`, `app/src/show-app.tsx`, `app/src/shell/layers/*`, `app/test/named-files.test.ts`,
  `packages/core/src/contracts/*`, `packages/platform/src/storage/*`, `scripts/words/*`, `tests/e2e/pages/*`
- Reading list: SPEC §3.9 (E-01 to E-05, E-07, E-18); PLAN §6; the page of W1-03, "Two things the phone did not prove"
- Acceptance: one test per edge, the shelf unchanged in each · E-05 says used and needed space · the same file again leads to the book with its place · killed at any step: the next start finishes every book whose file was kept whole, removes the rest and says which did not arrive; if that fails, the app opens all the same · by script, because the phone did not prove it: the process of the browser is ended in the middle of an import, and a new one with the same profile finds every book whole that was called added · a valid file of a later wave, such as a PDF, gets its own sentence, not "damaged"
- Depends on: W1-15
### W1-21 · `shell.layers`: which book, and the alert
- Goal: a screen can say which book it shows; an alert is the top layer; a double tap opens one screen
- Files: `app/src/shell/layers/*`, `tests/e2e/pages/layers/*`, `tests/e2e/pages/prepared-app/first-run.spec.ts`
- Reading list: ARCH §7; DEC, T-15; SPEC S-023
- Acceptance: AC-20 as a table: alert, sheet, full screen, library, for Back and Escape · a reload keeps the book of the address · an unknown book opens the shelf with one sentence · a double tap on Start leaves the shelf open
- Depends on: —
### W1-22 · `core.sessions`
- Goal: what counts as reading; session and fact as stored kinds; speed and time left; the recipe "A kind of recorded fact"
- Files: `packages/core/src/sessions/*`, `packages/platform/src/storage/steps/*`, `docs/EXTENDING.md`
- Reading list: the page of W1-04; SPEC DEF-04, DEF-11, DEF-13, DEF-14
- Acceptance: counting stops 5 minutes after the last touch · 23:58 to 00:03 gives two records · a clock moved back gives no negative time · a new time zone keeps the stored day · the speed of a new reader is one named value
- Depends on: W1-04
### W1-23 · `engine.pages`, third slice: the same sentence
- Goal: open at a place and keep it through font, size and window
- Files: `packages/engines/src/pages/*`, `packages/core/src/contracts/page-renderer.ts`, `tests/e2e/pages/*`
- Reading list: the pages of W1-02 and W1-04; SPEC AC-11
- Acceptance: kit promise "every place survives": 10 of 10 the same first sentence in four samples, English and Bulgarian · 20 changes of size in a row move no place · the place is reported only after a turn by the reader, and is the beginning of the sentence in which the page begins, or the first letter of the page when that sentence began far before it or fills the page before (page of W1-02) · in a sentence longer than a page a new size takes no turn back · a saved place in the made-up chapter with 419 pictures is open in under 1 s · first page of a new chapter within the line of Look 1
- Depends on: W1-16, W1-17, W1-18, W1-19
### W1-24 · A new version says so
- Goal: a quiet line "A new version is ready" and one button; without it Moni looks at yesterday's app
- Files: `app/service-worker/*`, `app/src/shell/layers/*`, `tests/e2e/shipped/*`
- Reading list: PLAN §11 points 11 and 12; `STACK.md`, "The first screen and the built app"; `DECISIONS.md`, 2026-12-23, W1-05, "Found on the way": a window that stays empty
- Acceptance: with two builds the line appears, one tap gives the new one in every window, files never mix · without the tap nothing reloads · the same screen is open afterwards · never shown over a screen of the layer `full` (a book)
- Depends on: T-26
### W1-25 · `shell.recorder`
- Goal: every session and fact is written, whatever the screens do
- Files: `app/src/shell/recorder/*`, `app/src/show-app.tsx`, `packages/platform/src/storage/*`
- Reading list: ARCH §5; SPEC DEF-04, E-18; `EVENTS.md`
- Acceptance: killed at any second, at most 30 s are lost and the next start sends `session.ended` once; if that fails, the app opens all the same · each event of its line becomes one fact with day and time zone, tried with made-up senders · no timer while the page is hidden · storage refused: reading goes on, the reader is told once · by hand on the Poco, before W1-30 releases the forms: bytes and reading time of ten years of made-up sessions, beside the estimate of the page of W1-04
- Depends on: W1-22
### W1-26 · Dusk and Automatic, with `shell.daylight`
- Goal: the evening look; Automatic by default, from clock, month and time zone; set before the first paint
- Files: `app/src/shell/daylight/*`, `app/src/shell/look/*`, `app/index.html`, `app/test/styles.test.ts`, `docs/EXTENDING.md`
- Reading list: L14; SPEC S-016, DEF-02, DEF-24, DEF-30; EXTENDING, "A look"; `tests/e2e/README.md`, "The screen matrix", on its time
- Acceptance: AC-13, 0 files of a screen changed · the recipe "A look" follows the list of two looks · table of dates, hours and zones, summer time and a place without sunset · 0 location requests, no timer while hidden · a reload never shows the other look first · the CI job `browser` stays inside its limit with twice the screens
- Depends on: W1-05
### W1-27 · The shelf with books
- Goal: Add, covers, the book to continue on top; a clear answer for each file
- Files: `app/src/features/library/*`, `docs/architecture/modules.mjs`
- Reading list: the page of W1-03; SPEC S-006, E-07, E-15; L9, L12; canvas FlDayShelf; DEC, T-16
- Acceptance: engine asleep: the shelf is as today · awake: pick and drop put every sample there with title and cover,
  also after a reload · a book without a cover gets one drawn from its title · several files at once: an answer for each
  · a file whose book is on the shelf already leads to that book with its place, and a line says that it was there
  (E-07) · `position.changed` moves a book to the top, a finished one leaves the place · 500 made-up books, their covers
  read from the real storage, open and scroll with no frame over 50 ms, by hand also under a finger on the Poco, where
  the prototype had one of 83.4 ms
- Depends on: W1-13, W1-20, W1-21, answer 12
### W1-28 · `feature.reader`, first slice: read
- Goal: a tap on a cover opens the book at its place; turn, close, come back (Sofia Sans until W1-37)
- Files: `app/src/features/reader/*`, `app/src/features/library/*`, `tests/e2e/support/*`, `tests/e2e/matrix/*`, `tests/e2e/removed/*`, `tests/e2e/shipped/*`, `app/src/shell/layers/*`, `packages/platform/src/storage/*`
- Reading list: RLF §2; SPEC S-007, S-008, S-014
- Acceptance: taps at 10 and 80 % turn, the turn shows in the next frame · closed, killed, reopened: the same first sentence · a book that does not open says why and offers the way back · the reader stands in the matrix with a prepared book, and a covered line on its page fails · no address opens a screen of the layer `full` (W1-58), so the matrix, `removed/` and `shipped/security-policy` open that book by a press
- Depends on: W1-23, W1-27
### W1-29 · `feature.reader`, second slice: the session
- Goal: tell the recorder that a session is open; send the three events of its line; `session.ended` comes from the recorder
- Files: `app/src/features/reader/*`, `app/src/shell/recorder/*`, `packages/core/src/sessions/*`, `tests/e2e/pages/reader/*`
- Reading list: SPEC S-024, DEF-04, DEF-11, E-16; the page of W1-04
- Acceptance: with a set clock one session holds every field of ARCH §5 · hiding the page stops the count · skipping through ten chapters does not count as reading them, by a written rule · `book.finished` once per book · no `chapter.ended` for a book without chapters
- Depends on: W1-25, W1-28
### W1-30 · The first book, live
- Goal: `engine.epub` wakes up on `app.hoglit.com`; from here on the stored formats of books and reading are released
- Files: `app/src/modules.ts`, `tests/e2e/shipped/*`, `tests/e2e/pages/app/off.spec.ts`, `packages/platform/src/storage/*`, `packages/core/src/contracts/*`
- Reading list: SPEC AC-15, AC-22, AC-24; PLAN §5, §8
- Acceptance: AC-22 in the built app: one visit, network off, pick, read, close, reopen, same sentence · AC-15 with a book open, in both looks · AC-24, for `engine.epub` as answer 7 says · their storage steps are recorded (W1-10) · a sample of every event payload is saved, and a payload that loses or changes a field fails the build (PLAN §8) · if the build is over 300 KB, W1-35 comes first · by hand: the same on the Poco, in Chrome and installed, once with the battery saver on; the lines of §2 for the code of W1-19 and W1-23, also in the calculus book of 002: a new chapter in under 300 ms, a saved place in under 1 s, 100 turns with no frame over 50 ms; a book added in Chrome stands in the installed app, and if not, the reader is told
- Depends on: W1-24, W1-26, W1-29, W1-48, W1-57, W1-58, W1-59, answer 9
### W1-31 · `core.companion`, rules only
- Goal: units, 100 levels, stars and ages from sessions
- Files: `packages/core/src/companion/*`
- Reading list: GROW §3; L10, R1; SPEC DEF-01, S-051, S-052
- Acceptance: 30, 90 and 180 active minutes give 30, 60 and 78 units · `units(n) = round(4 × (n − 1)^2.07)` for all 100 · the order of sessions changes nothing, the level never falls when facts are added (property tests) · gifts, finds and currency wait for wave 4, and the card says so (answer 16)
- Depends on: W1-22
### W1-32 · `core.metrics`: the 24 numbers
- Goal: `defineMetric`, its kit, all 24 numbers, daily sums as a cache; the recipe "A statistic"
- Files: `packages/core/src/metrics/*`, `packages/core/src/companion/*`, `packages/platform/src/storage/steps/*`, `app/src/features/companion/*`, `docs/EXTENDING.md`
- Reading list: ARCH §5, "Statistics"; SPEC DEF-16
- Acceptance: AC-21 through the real reader · the kit passes for all 24: same facts, same number, in any order; it fails on one that depends on order · the same numbers without the cache (property test) · numbers without a source yet (listening, notes) give 0
- Depends on: W1-10, W1-30, W1-31
### W1-33 · The quiet line, and numbers in words
- Goal: minutes to the end of the chapter on the left, per cent on the right; `shell.words` writes numbers, dates and plurals
- Files: `app/src/shell/words/*`, `app/src/features/reader/*`
- Reading list: SPEC S-007, DEF-26, E-16; RLF §2; the card of `shell.words`
- Acceptance: AC-05 · table for 0, 1, 2, 5 and 21 in both languages, a missing plural form fails the build · the minutes follow the measured speed, and in a book without chapters count to its end (E-16)
- Depends on: W1-30
### W1-34 · The bars and the tap hint
- Goal: the middle tap shows the bars over the text; the three bands show once
- Files: `app/src/features/reader/*`, `packages/platform/src/storage/steps/*`
- Reading list: S2; RLF §2; SPEC S-008 to S-010, E-16; canvas RdBars, RdHint
- Acceptance: AC-06 · AC-07, with the buttons of answer 6; the positions of all lines are compared, by a helper that later sheets use · the chapter line has a tick per chapter, none in a book without chapters · the hint does not return after a kill, and a screen reader hears it once · a screen reader on a phone turns the page both ways with buttons that have a name: it cannot tap at an edge
- Depends on: W1-33, answer 6
### W1-35 · Kept when first used
- Goal: large parts, first the reading fonts, are kept offline apart from the app
- Files: `app/build/*`, `app/vite.config.ts`, `app/service-worker/*`, `app/src/shell/layers/*`, `app/src/version-messages.ts`, `packages/engines/src/formats/epub/archive.ts`, `tests/e2e/shipped/*`, `docs/STACK.md`
- Reading list: PLAN §9.4, §11 point 11; `STACK.md`, "The first screen and the built app"
- Acceptance: the 300 KB hold for the first visit, the later group has a limit of its own · a part used once opens offline, also after an update of the app · interrupted: whole or not at all · two versions never mix
- Depends on: W1-24
### W1-36 · The dress of a page
- Goal: four page colours, size, spacing, margins, publisher's style on or off
- Files: `packages/engines/src/pages/*`, `app/src/shell/look/*`
- Reading list: S3; SPEC S-011, S-013; RLF §2
- Acceptance: the engine receives colours and names none · each colour ≥ 4.5:1, also against a book's own colours · every change keeps the first sentence (kit)
- Depends on: W1-23, W1-26
### W1-37 · Four fonts, and Bulgarian pages
- Goal: the four reading fonts, `lang="bg"` on the page, Bulgarian letterforms, hyphens also where the browser has none
- Files: `app/src/shell/look/*`, `packages/engines/src/pages/*`, `packages/core/src/text/*`, `app/package.json`, `structure.config.json`
- Reading list: P9, D4; SPEC S-015, CF-2; ARCH §6, §9
- Acceptance: AC-12, letters by picture comparison of `bg` and `ru` · only the chosen font is fetched, then it is there offline · hyphens move no place, copied text holds none, their patterns load only where needed · by hand: Moni reads one page per font and 100 hyphenated words
- Depends on: W1-35, W1-36
### W1-38 · The Text sheet
- Goal: colour, font, size, spacing, margins and publisher's style; each book remembers its own
- Files: `app/src/features/reader/*`, `packages/core/src/library/*`, `packages/platform/src/storage/steps/*`
- Reading list: canvas RdText; SPEC S-011, S-013, E-27
- Acceptance: AC-10 with a restart · AC-11 through the sheet itself · 320 × 568: whole height, scrolls · the card says which settings belong to the book and which to the reader
- Depends on: W1-34, W1-37
### W1-39 · Contents
- Goal: chapters with minutes, nested, the current one marked, printed page numbers
- Files: `app/src/features/reader/*`
- Reading list: canvas RdToc; SPEC S-012, E-16; C4
- Acceptance: AC-09, yes or no per sample · a book without chapters shows one entry · a tap goes there, Back returns to the old place · 500 chapters open in ≤ 200 ms
- Depends on: W1-34
### W1-40 · `platform.keys` on the web
- Goal: arrows, space, Page Up and Page Down turn pages; the port and kit that Android will use
- Files: `packages/platform/src/keys/*`, `app/src/start-app.ts`, `app/src/main.web.ts`, `app/src/main.android.ts`, `app/src/features/reader/*`
- Reading list: C5; LARGE §4; EXTENDING, "A device"
- Acceptance: the web half of AC-19, also with the focus inside the book · with a sheet open or while typing no page turns · a held key queues no turns
- Depends on: W1-30
### W1-41 · Settings: the section Look, and the order
- Goal: Automatic, Glass or Dusk; sections in the order of W5; one shared look of a section
- Files: `app/src/features/settings/*`, `app/src/shell/look/*`, `packages/core/src/contracts/manifest.ts`, `packages/platform/src/storage/steps/*`
- Reading list: W5; SPEC S-026, DEF-05, DEF-30; the card of `feature.settings`
- Acceptance: the order does not come from `MODULES`, and the screen names no module · a made-up section of a later wave takes its place by itself · a fixed look stays at noon, at night and after a restart · `look.changed` once per change · the live app now writes the look and its first fact: both steps are recorded as released (W1-10)
- Depends on: W1-10, W1-25, W1-26
### W1-42 · Fold, turn, swap
- Goal: one setting swaps the two pages; folding, turning and resizing keep everything
- Files: `app/src/shell/panes/*`, `app/src/features/settings/*`, `packages/platform/src/storage/steps/*`
- Reading list: L15; LARGE §1, §4; SPEC S-019, S-021
- Acceptance: the whole table of AC-16 on real screens · AC-18 with a book open, the swap survives a restart · by hand: the tablet
- Depends on: W1-30, W1-41
### W1-43 · Reading on a large window
- Goal: two text pages or one column of at most 640; Contents and Text beside the text; nothing on the hinge
- Files: `app/src/features/reader/*`, `packages/engines/src/pages/*`
- Reading list: the page of W1-02, "Not known"; S8; LARGE §3; RLF §6; SPEC S-020, E-19; canvas TabBook, FoldBook, TableRead
- Acceptance: AC-17 for the reader and the home of this wave in every test posture (the player follows with S-038 in wave 2) · the section "Reading" forces one or two columns · a window that narrows keeps the book and the sentence · by hand: the tablet, held across: 100 turns of two pages without a jerk, at the beat of its screen, because W1-02 left it out · by hand: the Fold, when borrowed
- Depends on: W1-38, W1-39, W1-42
### W1-44 · Own fonts and own page colours
- Goal: the reader adds a font file and a page of two colours, without Pro
- Files: `app/src/features/reader/*`, `packages/core/src/library/*`, `packages/platform/src/storage/steps/*`
- Reading list: DEC, "Free and Pro" table; SPEC S-011, DEF-17; answer 15
- Acceptance: AC-08, with Graphite for a new reader in the evening · a broken font file is refused with a sentence · colours below 4.5:1 warn first · removing a font in use moves no place
- Depends on: W1-38, W1-41, answer 15
### W1-45 · Taking a book off the shelf
- Goal: remove a book and its file, with Undo for six seconds; what was read stays; the app says how much space books use, and whether the browser has promised to keep them
- Files: `app/src/features/library/*`
- Reading list: the page of W1-03; ARCH §5, "Rules"; N8; PLAN §9.4
- Acceptance: afterwards the space is free, all 24 numbers are the same, `book.removed` was sent once · without the promise the line says so and what helps, and "kept on this device" is never said as a promise · Undo and a kill within the six seconds both leave the book whole · the same file added again finds its old place
- Depends on: W1-32
### W1-46 · Shared in, opened with
- Goal: a book sent from another app lands on the shelf, as far as a browser allows
- Files: `packages/platform/src/files/*`, `app/public/*`, `app/service-worker/*`
- Reading list: the page of W1-03; SPEC S-005, IN-2, IN-3; MDN on `share_target` and `file_handlers`
- Acceptance: AC-04 as a table of 12, each cell with the browser it was checked in · works with the app closed and offline · by hand: sharing on the Poco with the installed app, with the book on the shelf as the proof, because W1-03 could not show an arrival; opening with Hoglit on a computer · a browser that cannot do it shows no promise of it
- Depends on: W1-30
### W1-47 · Movement
- Goal: springs, sheets that rise, the cover that flies into the book, moving water; all of it stops
- Files: `app/src/shell/motion/*`, `app/src/shell/layers/*`, `app/src/shell/look/*`
- Reading list: L11, D3; GROW §5; SPEC S-017; DEC, T-15
- Acceptance: AC-14 on every screen of the matrix · 0 movement on the reading page · Back halfway through a sheet closes it · opening a book is not slower · slowed four times: no frame over 50 ms in the sheets
- Depends on: W1-26, W1-34
### W1-48 · Help
- Goal: help, privacy, licences, "report a problem"; as early as the legal review has answered
- Files: `app/src/features/help/*`, `scripts/licences/*`
- Reading list: SPEC S-027, §8; ARCH §10; the page of W1-04
- Acceptance: four parts, readable offline; the privacy page once it was read with a connection (W1-35), before that the note `PAGE_NOT_KEPT` · until the menu exists, a section in Settings leads there · the licence page shows `third-party-licenses.txt`, with engine and fonts, and later books · the privacy text names everything the app keeps, and the review has answered in writing · a report shows its content before it is sent and holds no book title
- Depends on: W1-04, W1-08, answer 11, legal review
### W1-49 · The menu
- Goal: one place that leads to Shelf, Settings and Help; later screens add their row themselves
- Files: `app/src/shell/layers/*`, `app/src/features/library/*`
- Reading list: SPEC CF-4, S-026, S-027; ARCH §7; canvas FlDayMenu
- Acceptance: AC-23 · only rows with a screen behind them, in the order of CF-4 · a made-up feature adds its row from its manifest alone, and it goes with the feature · the notes in the code that promise the hedgehog's home for wave 1 (`shelf-screen.tsx`, `address.ts`, `lay-out-screens.test.ts`) say wave 4
- Depends on: W1-27, W1-41, W1-48
### W1-50 · The bundled books
- Goal: three books in each language, one of them short, ready without a connection
- Files: `app/public/*`, `app/build/offline.ts`, `scripts/licences/*`, the generated `docs/LICENCES.md`
- Reading list: P3, P7; RLF §8; NOW §3; SPEC §8, §11
- Acceptance: each file has licence, source and the written answer of the review · each passes the opener kit · only the chosen language is fetched, inside a size limit of its own · by hand: each is read once from start to end
- Depends on: W1-18, W1-35, W1-48, answer 10, legal review
### W1-51 · The first run, whole
- Goal: language, name, first book; then the book opens
- Files: `app/src/features/onboarding/*`
- Reading list: S6, N7; RLF §4; NOW §3; SPEC CF-5, IN-6; canvas St1 to St3, En1 to En3
- Acceptance: AC-02 · AC-03 with the network off after step 1 · `companion.renamed` once, also for the untouched name · who has done the first run is not asked again · module removed: the app opens into the shelf · every sentence is true in this wave · "I already have a hedgehog" is not shown (S-049, wave 3)
- Depends on: W1-34, W1-50, answer 12
### W1-52 · `platform.net`: fell away
- Nothing is built. Nobody uses the module before wave 3, so it moved there (answer 2) and its task comes in the list of that wave. The number is not given again.
### W1-53 · Android: files and keys
- Goal: the Android bodies of `platform.files` and `platform.keys`
- Files: `packages/platform/src/files/*`, `packages/platform/src/keys/*`, `app/src/main.android.ts`, `android/*`
- Reading list: the result of the Android shell prototype; T-22; SPEC S-022
- Acceptance: both kits pass · by hand on the Poco: AC-19 with the volume keys and one Bluetooth page turner; a book opened with and shared into the app
- Depends on: T-22 (blocked today), W1-40, W1-46
### W1-54 · Two promised checks: axe, and how much of core is tested
- Goal: the two rows of PLAN §8 that nothing checks yet; taken right after W1-05, before the first new rules and screens
- Files: `package.json`, `vitest.config.ts`, `tests/e2e/matrix/*`, `scripts/licences/policy.ts`, `docs/LICENCES.md`, `docs/STACK.md`
- Reading list: PLAN §8, §9.5; DEC, T-17 point 8; `STACK.md`, "CI"
- Acceptance: axe with every WCAG 2.x A and AA tag finds nothing serious on any screen, and a made-up screen with a serious fault fails · `pnpm test:core` fails when less than 90 % of the lines of `packages/core` are covered, proven with a made-up gap
- Depends on: W1-05, answer 14
### W1-55 · Finding a book on the shelf
- Goal: a search field over titles, authors and series, as the approved lines of `core.library` and `feature.library` say
- Files: `app/src/features/library/*`
- Reading list: `docs/architecture/modules.mjs`; SPEC S-006; the card of `feature.library`
- Acceptance: a book is found by a part of its title, author or series, in both languages · nothing found is said in words · an empty shelf shows no field · 500 made-up books answer within 200 ms (PLAN §9.4) · Back empties the field first
- Depends on: W1-10, W1-30
### W1-56 · The wave closed
- Goal: prove the wave as a whole and lock it
- Files: `docs/architecture/modules.mjs`, `docs/TOUR.md`, `STATUS.md`, every `words/*.json`
- Reading list: SPEC §9; PLAN §7.1, §9.5; `STACK.md`, "The generator"
- Acceptance: `FINISHED_WAVES = 1` is green · a table with the proof of each criterion · AC-01, also on a page with a book open; Moni has read every text · security review of import, frame and policy without an open finding · the tour follows a book from file to page · by hand on the Poco: TalkBack through a book, one hour of reading
- Depends on: every other task but W1-52; W1-53 may still be open, and AC-19 is then named as open (answer 8)
### W1-57 · "Delete my reading history"
- Goal: a reader can delete what the app has recorded about the reading, and keep the books
- Files: `app/src/features/help/*`, `app/src/shell/recorder/*`, `packages/core/src/companion/*`, `packages/platform/src/storage/*`, `docs/architecture/modules.mjs`
- Reading list: SPEC S-072, AC-58; ARCH §5, "Rules"; DEC, 2026-12-23, "T-07 and T-11", the open point about deleting a fact; the page of W1-04
- Acceptance: it asks first and says in plain words what goes (the hours, the days, what was read and when) and what stays (the books on the shelf, each with its place, when it was last read and whether it is finished) · the sessions and the facts that say what was read and when are gone from the storage, not only hidden, and every body passes a kit promise for it; the books on the shelf, their places and the settings stay; a book that was taken off the shelf earlier goes with everything about it · two sums stay, without a book and without a date: the units, so that the level of wave 4 is the same and never falls (AC-58), and the number of days with a book, for the finds (L16) · killed in the middle: either all of it is gone or nothing · an open session does not come back · nothing else in the app can delete a fact
- Depends on: W1-25, W1-31
### W1-58 · The address names no book
- Goal: nobody who sees an address, a history or a shared link learns from it which book was read
- Files: `app/src/shell/layers/*`, `tests/e2e/pages/layers/*`
- Reading list: ARCH §7; DEC, 2026-12-23, "W1-21", its open point; the card of `shell.layers`
- Acceptance: the address has the names of the screens and nothing else, also for a moment, and neither the title nor the console has the id of a book · Back, Forward and a reload show the same book, each entry its own, and a second book takes the place of the first in the same screen · an address by hand, a link or an old one with an id counts as a book that is not there · the address that is there already, loaded once more, leaves the book open · a state that an older version of the app or another page has left never breaks the start · the property test of the history runs with books · `openScreen`, `useBookId` and `app.has-book` keep their form
- Depends on: W1-21
### W1-59 · `engine.pages`: a tap arrives in Safari too
- Goal: a book can be read where the browser calls no listener of ours in a locked frame (WebKit bug 218086), and the frame stays locked in every browser
- Files: `packages/engines/src/pages/*`, `packages/engines/src/vendor/foliate-js/*`, `packages/platform/src/files/web-drop.ts`, `tests/e2e/pages/book-pages/*`, `tests/e2e/support/exceptions.ts`
- Reading list: the page of W1-02; the card of `engine.pages`; DEC, 2026-12-24, "W1-14" and "W1-19"
- Acceptance: whether our listeners are called is asked with an event of ours, not guessed from the name of the browser; only where they are not does an element of our page, the veil, lie over the frame · it cannot be seen, has no role and no focus, and is hidden from a screen reader · a tap on it is told once, with the same place as elsewhere; one on a `<summary>` opens its part and is not told; one on the margin never reaches the text of another page · a key arrives as soon as the book is open, and after a tap · a mouse that is dragged over it is no tap and selects nothing of the app · an element of the book that gets the focus brings its page, whole, and nobody is held there · two fingers zoom, and a file that is dropped on an open book arrives, both with the veil and without it · every one of these tests runs in the frame as the browser has it and in one that is made deaf; by hand in a WebKit that has the bug, but for the zoom of two fingers and a file from the desktop, which nothing here can play there
- Depends on: W1-14, W1-19

## 4. The order, and what runs side by side
The number is the priority: a free builder takes the lowest number whose dependencies are on `main`; W1-54 comes right after W1-05. One of the longest chains to the first book is W1-01, 04, 06, 13, 18, 23, 28, 29, 30. A schedule for four builders, computed as if all tasks were equally long and nobody waited for Moni (so an order, not a time plan), in tasks W1-NN, without W1-53, which waits for T-22, and without W1-58 and W1-59, which came later and are done before 30:
- Rounds 1 to 6: 01 02 03 | 04 05 07 08 | 54 06 09 10 | 11 12 13 14 | 15 16 17 18 | 19 20 21 22
- Rounds 7 to 11: 23 24 25 26 | 27 31 35 36 | 28 37 48 57 | 29 41 50 | **30** 49 · Rounds 12 to 16: 32 33 40 42 | 34 45 46 | 38 39 47 51 | 43 44 55 | 56
- **Nothing waits for Look 1:** on 2026-12-23, after the runs on the phone, Moni approved all following changes in advance.
- **Shared files** (`app/src/modules.ts`, `app/src/start-app.ts`, `app/src/show-app.tsx`, both `main` files, `ERROR_CODES`, `structure.config.json`, each `package.json` and the lock file, the list of storage steps, `docs/EXTENDING.md`, `docs/STACK.md`, generated documents): one merge at a time, after a rebase, `pnpm generate` and `pnpm verify`. The numbers of a storage step and of a page in `docs/adr` are taken at the merge; a step is recorded, and so frozen, by the task with which the live app first writes its kind. At most two builders in `feature.reader`, one in each of `shell.layers`, `shell.look`, `engine.pages` and `feature.library`, and at most two runs of `pnpm e2e` on one machine.

## 5. Where Moni looks
| Look | After | He does | He decides |
|---|---|---|---|
| 1 | W1-02, W1-03 | ran the test pages on the Poco on 2026-12-23; see "What Moni can still change" in [002](adr/002-how-a-page-of-a-book-is-shown.md) and [003](adr/003-where-the-files-of-books-lie.md) | engine: go, or A1 again; the short page at the end of a piece; the largest file. Settled by the numbers of the phone: the saved sentence and the policy (answers 4 and 5), and that the sentence rule is no setting |
| 2 | W1-24, W1-26, W1-41 | the live app in the evening | the colours of Dusk |
| **3** | **W1-30** | **his own book on the live app, offline, for some days** | **go on or repair: the most important stop.** To see a page sooner: from W1-28 on, a build with the engine awake at the private address |
| 4 | W1-38, W1-39, W1-43 | sets his page; then the tablet and the borrowed Fold | bars, Contents, sizes, margins (spacing and margins were never drawn); two pages, half open; the empty left page beside the shelf (§7) |
| 5 | W1-47 to W1-49 | home, menu, movement, Help | texts, privacy page |
| 6 | W1-51 | deletes the app's data and starts anew | the three steps, the books |
| 7 | W1-56 | reads the table of criteria | wave 1 is done; the list of wave 2 |

## 6. What delivers what
| Kind | The task after which its line is fulfilled; a later one may still touch its files. The number stands for W1-NN |
|---|---|
| core | `core.contracts` 06 · `core.locator` 16 · `core.text` 37 · `core.pagebreak` 17 · `core.library` 10 · `core.sessions` 22 · `core.metrics` 32 · `core.companion` 31 · `core.entitlements` 30 |
| platform, engine | `platform.storage` 09 · `platform.files` 46, on Android 53 · `platform.keys` 40, on Android 53 · `platform.window` 42 · `engine.epub` 18 · `engine.pages` 43 |
| shell, feature | `shell.registry` 06 · `shell.events` 25 · `shell.recorder` 25 · `shell.import` 20 · `shell.panes` 42 · `shell.layers` 49 · `shell.look` 41 · `shell.motion` 47 · `shell.daylight` 26 · `shell.words` 33 · `feature.library` 55 · `feature.reader` 44 · `feature.onboarding` 51 · `feature.settings` 42 · `feature.help` 48 |
| stories | S-001 56 · S-002 51 · S-003 51 · S-004 51 · S-005 46 · S-006 27 · S-007 33 · S-008 34 · S-009 34 · S-010 34 · S-011 44 · S-012 39 · S-013 38 · S-014 28 · S-015 37 · S-016 26 · S-017 47 · S-018 30 · S-019 42 · S-020 43 · S-021 42 · S-022 53 · S-023 21 · S-024 32 · S-025 30 · S-026 41 · S-027 48 · S-028 30 · S-072 57 |
| criteria | AC-01 56 · AC-02 51 · AC-03 51 · AC-04 46 · AC-05 33 · AC-06 34 · AC-07 34 · AC-08 44 · AC-09 39 · AC-10 38 · AC-11 38 · AC-12 37 · AC-13 26 · AC-14 47 · AC-15 30 · AC-16 42 · AC-17 43 · AC-18 42 · AC-19 53 · AC-20 21 · AC-21 32 · AC-22 30 · AC-23 49 · AC-24 30 · AC-58 57 |
| edges | E-01 to E-05: 20 · E-07: 27 (its import half 20) · E-18: 25 (its import half 20, see §7) · E-06: 30 · E-15: 27 · E-16: 39 · E-19: 43 · E-27: 38 · E-20 is built |

## 7. What this wave does not contain
- **Later:** listening (wave 2); bookmarks, notes, search in the book, dictionary, read-aloud, pages that end with a sentence (their task measures what W1-02 could not: in a chapter in pieces 100 turns and 50 fast taps, with the rule on and off, also slowed four times, and no page less than a third full because of the rule), backup (wave 3); selecting text, for notes and the dictionary, needs a way of its own in Safari, where an element of our page takes every touch (W1-59): the word is found with `caretRangeFromPoint` of the frame, or with `caretPositionFromPoint`, which Safari has only since 26.2, and marked with `getSelection().setBaseAndExtent`; all three work in a locked frame of WebKit 2.52.6; the living hedgehog, levels, gifts and every screen of numbers (wave 4); PDF, FB2 and other formats, free libraries (wave 5); sign-in, sync, Pro, KOReader (wave 6). No wave is named for adding a folder (IN-4). An import that goes on by itself after the app was closed (E-18, "the job continues") comes with `engine.jobs` (wave 5): a file that was not kept whole has to be picked again (answer 17). Saved page breaks (ARCH §6, step 5) come with the sentence rule in wave 3; with plain fill the browser lays the chapter out (answer 17). `platform.net` comes with its first user in wave 3 (answer 2). E-22 speaks of audiobooks and the room, so it comes with waves 2 and 4.
- **Small choices taken here:** growth lines (ARCH §5) start in wave 4, which can work them out from the recorded sessions · "started" is the first session of a book, so it needs no event · the hedgehog's name is a state, `companionName`; `companion.renamed` says that it changed · a hinge that runs across changes nothing for the shell: one page or two, as the size says (S-019); only the reader keeps text and bars off it (S8) · on two pages the left one stays empty beside the shelf until the hedgehog's home comes in wave 4, as today · the button "I already have a hedgehog" comes with the backup in wave 3 (S-049), not in wave 1 as DEC, T-18 point 1, said (answer 17) · the EPUB engine probably fits into the 300 KB (the six files counted for this plan are 48 KB with gzip at commit `78914ae`; the three files and the zip reader that 002 names are not counted yet; 160 KB are used today, `STACK.md`), so the reading fonts bring "kept when first used", not the engine as PLAN §11 point 11 said · a removed book has Undo like a removed word (N8), no question first.

## 8. Questions for Moni, and his answers
On 2026-12-23 Moni said "Да" to every recommendation, so the column "Answer" holds, and `docs/DECISIONS.md`, 2026-12-23, wave 1, says in one sentence what each changes. Cite one as "wave 1, answer 5". The questions stand as they were asked.

| # | Question | Answer | Price |
|---|---|---|---|
| 1 | Lines of the approved module list that cannot be built as written. May they change? `feature.reader` needs also `core.locator`, `core.library`, `platform.files` (own fonts), `shell.registry`, `shell.recorder`, `shell.look`, `shell.words`; `shell.import` also `shell.registry`; `core.metrics` also `core.companion`; `engine.epub` also `core.text`; `feature.settings` also `shell.panes`; `feature.onboarding` also `platform.files` ("Add your own book"); `feature.help` also `shell.look`; `shell.recorder` sends `session.ended`; listeners whose sender comes later are marked with that wave; the line of `platform.storage` says IndexedDB, not `localStorage`, for settings, as built | yes | none for readers |
| 2 | `platform.net` has no user before wave 3. Move it there? | yes | none; staying costs a task for code nobody runs |
| 3 | The two prototypes: a private page behind a sign-in on his Cloudflare account, code in its own private repository, pass lines of §2? | yes | about an hour of his time; the sign-in (Cloudflare Access) is in the Free plan for up to 50 people, though Cloudflare may ask for a payment card to be on file (Cloudflare's changelog of November 2026, read on 2026-12-23) |
| 4 | "Same sentence" (AC-11): does the page begin exactly with the saved sentence? | yes; in the study ordinary columns kept it only 0 to 2 times in 10 after a new size | the page before it is shorter |
| 5 | A stricter policy than approved (PLAN §11 point 7): inline styles stay forbidden, only pictures of the book are added | yes, if W1-02 confirms it on the phone | more changes in the copied engine that we look after |
| 6 | AC-07 wants four buttons, but Listen, Bookmark and More can do nothing before wave 3. Show only those that work? | yes; four are counted from wave 3 | the bar changes once later |
| 7 | AC-24 wants a book to open with any switchable module off, but `engine.epub` is one and the only format | an exception: the shelf stays and says why the book does not open | one criterion is reworded |
| 8 | May the wave close without Android (W1-53, AC-19)? T-22 waits for its prototype | yes; AC-19 then stays open by name | volume keys and page turners come later |
| 9 | Is the internal id `pagenest` final? | yes | after W1-30 a change would cost readers their books |
| 10 | The bundled books: which story by Yovkov, from which source (chitanka may not be bundled, P3), and may the legal review start now? | „По жицата“, as drawn, after the legal review, which may start now | the review takes unknown time and holds W1-48 to W1-51 and W1-56 |
| 11 | Privacy: the text goes to review now; to which address does "report a problem" go? Each session holds a random device number, needed later to join two phones | reports go to hello@hoglit.com. The number was a yes, and was changed the same day: it is not made before the first backup or sync (`DECISIONS.md`, 2026-12-23, privacy) | the app is public today without a privacy page; W1-48 is the earliest end of that |
| 12 | "Ти" or "вие" everywhere? And may the drawn first-run sentences that promise listening and the room be reworded, with the still hedgehog (CF-5) although the app is now public? | "ти"; only what is true today; the still drawing stays | the built failure texts are rewritten |
| 13 | Oldest Firefox 125 instead of 121? It is the first that can find sentences (study, from MDN) | yes | readers with Firefox 121 to 124 must update |
| 14 | Two licences for tests only, never shipped: axe (MPL-2.0) and a set of small test EPUBs (CC BY 4.0; `AGENTS.md` allows public domain only) | yes to both, for tests only: what ships keeps its list of licences | none in money |
| 15 | Own fonts and themes: AC-08 wants them now, nothing is drawn | the smallest form: one font file, two colours; drawn before W1-44 | none; the other way was later, with AC-08 reworded |
| 16 | Parts of approved wave 1 lines that nobody can use yet. May the lines say "from wave N", as that of `core.pagebreak` does? `core.companion`: gifts, finds, currency (4) · `core.text`: Cyrillic charset detection (5) · `core.locator`: text to audio (6) · `platform.files`: save-out (3) · `core.entitlements`: free trials (6) · `shell.look`: E-ink mode (after the first release, C7) | yes; none has a user in wave 1 | none for readers. For `core.companion` it narrows DEF-01 ("rules only" in wave 1). |
| 17 | Three approved sentences that wave 1 would not keep. May they wait? An interrupted import "continues" (E-18): until `engine.jobs`, wave 5 · page breaks are saved per chapter and text setting (ARCH §6, step 5): until the sentence rule, wave 3 · "I already have a hedgehog" in the first run: DEC, T-18 says wave 1, S-049 says wave 3 with the backup it needs | yes to all three; the shelf is whole after an interruption, and what did not arrive is named | after a kill in the middle of an import some files are picked again |

## 9. Not checked
- Safari, Firefox and the tablet; one phone has run the prototypes (002 and 003, each with its own "Not known"). Everything called "study" was seen in Chromium on Linux only and not repeated here. What a PWA can receive by sharing or "open with": read in browser documentation for the drafts, to be proven by W1-46; W1-03 could not. WebKit bug 218086 still exists in Safari (W1-59); no iPhone has been tried.
- The drawings on the canvas (names from its board list). No drawing was found for Add, search on the shelf, refusals, Help, removing a book, own themes, spacing and margins, choice of a look: expect a second round after Looks 4 and 5.
- How long a task takes; the CI minutes of three browsers and two looks; the size of the bundled books; whether lint, structure and licence checks accept the exceptions of W1-08.
