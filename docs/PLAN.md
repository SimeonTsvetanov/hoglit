# Hoglit: the plan for the code

> Approved by Moni on 2026-12-22 · moved here from the forge repository, `reports/reader-app/CODE-PLAN.md`.

**Date:** 2026-12-22 · **Asked by Moni:** "Дай да пускаме плана за кода вече да е перфектен документация
модулярност всичко да може да се разширява". · **Status:** **approved by Moni on 2026-12-22** ("Да"). No code
existed then; the SPEC was approved the same day and stage 0 is built in this repository (§12).
Reviewed once by an independent reader against `ARCHITECTURE.md`, `modules.mjs` and the forge rules; its 15 findings
are worked in (2026-12-22).

`ARCHITECTURE.md` says **what** the app is made of (82 modules, 13 events, the data, the waves). This document says
**how the code is written, kept, documented, checked and extended**, so that the 82nd module is as easy to add as
the first. Where the two disagree, `ARCHITECTURE.md` and `DECISIONS.md` win and this file is corrected.

The aim in one sentence: **every promise about modularity is a check that fails the build, not a habit.**

## 1. Where this sits in the forge flow

| Step | State on 2026-12-22 |
|---|---|
| Intake | done in conversation; over 100 decisions in `DECISIONS.md` |
| Prototypes | planned (forge report `Reader app prototype plan.md`); they are throwaway and never become this code |
| **SPEC** | **approved by Moni on 2026-12-22** (`SPEC.md`): assembled from the decisions, not invented |
| **PLAN** | this document is its first half (§2–§11). Its task list for stage 0 is §12; the task lists of waves 1–7 are written wave by wave, each approved before it is built |
| Build | starts only after SPEC and the stage 0 list are approved (forge rule: no code before both gates) |

## 2. The repository

One private repository, one pnpm workspace, six layers. The paths are the ones `modules.mjs` already names.

```
packages/core/        pure rules: places, text, sessions, metrics, growth, entitlements   (no screen, storage, network)
packages/platform/    doors to the device and to services: one port, several bodies       (web · Android · later iOS)
packages/engines/     open files, lay out pages, play sound                               (no React, no buttons)
app/src/shell/        holds modules together: registry, events, layers, look, words
app/src/features/     what the reader sees; one folder per feature
app/build/            our Vite plugins (docs/STACK.md lists them) and the headers of the server
app/service-worker/   keeps the app for use without a connection
app/public/           files copied as they are: icons, web manifest
design/               the style values that are the same in every look
edge/                 one Cloudflare Worker with one database
android/              the Capacitor shell; no logic of ours lives here
samples/              the shelf of test books and sounds, each with its licence and source
site/                 the public website: plain pages generated from the facts file (§9)
store/                store texts and pictures per language, generated (§9.3)
docs/                 see §7
scripts/              generators and checks; run, not read
tests/e2e/            flows through the whole app; in tests/e2e/pages one part alone in a real browser
tests/structure/      files that break one rule each, on purpose; the structure check must refuse them
```

**What may import what** (in the needs of every module, planned or built, checked by `pnpm generate`; in the code by
the structure check, `pnpm structure`, and by TypeScript project references, one `tsconfig.json` per package; shell and
feature share the package `app/`, so between those two only the structure check stands):

| Layer | May import | Never |
|---|---|---|
| core | nothing of ours | the browser, storage, network, time and random numbers taken directly |
| platform | core | engines, shell, features |
| engines | core, platform ports | React, shell, features |
| shell | core, platform, engines | features |
| features | core, platform ports, engines, shell | **another feature** |
| edge | core | everything else |

**Ports and bodies.** A platform port is an interface; a body is one way to fulfil it (web, Android). Everything
imports ports. Bodies are named in exactly two files — `app/src/main.web.ts` and `app/src/main.android.ts` — which
choose them and hand them to the shell. The structure check allows a body to be imported from nowhere else, except
in tests.

## 3. A module

A module is one folder with one door. The reader of the code meets the same things in every one of them.

```
app/src/features/notes/
  README.md      the module card (§7.2), at most 40 lines
  index.ts       the door: named exports only, never `export *`
  module.ts      its manifest; the structure check knows a module by this file
  state.ts       its data and actions
  ui/            its components, one per file
  words/         en.json · bg.json
  *.test.ts      beside the file they test
```

- **Every module has a manifest**, in every layer (`defineModule`, as drawn in `ARCHITECTURE.md` §2): id, wave, what
  it does, what it needs, events heard and sent, which switches turn it off and what the reader then notices;
  features add slots, a settings section and their public words, and an engine that opens a book format the files it
  knows (`opens`). For a core rule it is five lines. The fields are defined in
  `packages/core/src/contracts/manifest.ts`. What a feature costs is not in it: that is a row in
  `core.entitlements`. It stands in `module.ts`; its id is the layer and the folder, and `id` and `needs` are plain
  texts, because the structure check reads them without running the file.
- **The door** of every module exports its manifest under its id in camel case: `feature.notes` → `featureNotes`.
  The door of a core, platform or engine module is a named entry in its package's `exports` map, so a deep import does
  not resolve at all. In `packages/platform` an entry `./<module>/<name>` is a body, for the composition roots and for
  tests. In every package the entry `./<module>/kit` is the kits of the module, for tests only.
- **The manifest is data.** The registry, the documents, the mind map and the switch-off tests are produced from
  it; nothing about a module is written twice. `modules.mjs` is the approved list on paper: the
  source for the modules that are not built yet. `pnpm generate` compares each built one with its line, field by field,
  every time it runs. A manifest names only what the code does today: until its wave is finished it may lack needs and
  events of its line, but never have others; only `core.contracts` may be named or left out as one likes. When every
  module is built the file goes, and the manifests are the only source.
- **Size.** Aim: a file under 200 lines, a function under 40 (the reviewer asks why when over). The build fails
  at the forge's own limits: 300 lines a file, 60 a function. A module that needs more than about 15 files is two.
- **Words, not strings.** No text in a component; every text is a key in the module's own word files. A text
  missing in a shipped language fails the build.

## 4. Extending: the catalogue of sockets

Every kind of growth we can foresee has a **socket**: a small interface, a place where new pieces go, and a **kit**
— a ready set of tests that every piece of that kind must pass. Adding a piece is one folder and one line in a
list. Interface names other than `BookOpener` and `PageRenderer` are working names.

| To add… | Socket | Goes in | Proven by |
|---|---|---|---|
| a book format | `BookOpener` | `engines/formats/<format>/` | opener kit + its files on the sample shelf |
| a way to lay out pages | `PageRenderer` | `engines/<name>/`, a module such as `engines/pages/` | renderer kit: nothing of a book runs or asks for anything outside; every word is shown once, there and back, and no turn is lost; every place survives a new font, size and window |
| a sound format | `AudioSource` | `engines/audiofile/` | sound kit: length, chapters, jump to any second |
| a voice | `SpeechProvider` | `engines/speech/<provider>/` | voice kit: speaks, stops, reports the word |
| an AI service | `AiProvider` | `engines/ai/<provider>/` | provider kit against recorded answers |
| a catalogue | `CatalogueSource` | `features/catalogues/sources/` | catalogue kit against saved pages |
| a dictionary format | `DictionarySource` | `engines/dictionary/` | dictionary kit |
| a place to sync with | none yet: `feature.sync` (ours) and `feature.kosync` are separate on purpose; a shared socket is cut when a third appears | — | each has its own two-device test |
| a place to export to | `ExportTarget` | `features/noteexport/targets/` | export kit: 100 notes out and compared, against recorded answers of the service |
| a file for another reader | `Converter` | `core.convert` | converter kit (the file is valid and complete); by hand before a release: opened on the Picco and the Kindle |
| a statistic | `Metric` | `core.metrics/<name>.ts` | metric kit: same facts, same number, any order |
| a kind of recorded fact | a name in `RECORDED_EVENTS` | `core.sessions` | one saved fact of each still fits its event (type check, §5) |
| a hedgehog item or gift | item row (data, not code) | `core.items` | item kit: has art, name in every language, a way to earn it |
| a look (day, evening, E-ink) | token file, a word in `LOOKS`, an `@import` | `shell.look` | same names as every other look, no colour outside a look file; contrast check on every screen |
| a language | its code in `APP_LANGUAGES`; per module `words/<lang>.json` and one line in its `defineWords` | each module | a missing file or text does not compile |
| a place on a screen | named slot | `shell.layers` | slot kit: empty, one, many, feature off |
| a settings section | manifest field | the feature | appears and disappears with the feature |
| a device (iOS later) | a body for each platform port | `platform/<port>/<body>.ts` | the **same** kit the web body passes |
| an event | one row in the event map | `core.contracts` | a sender or listener of an unknown event does not compile |
| Free ⇄ Pro | one row | `core.entitlements` | the feature itself is untouched |
| a server route | one file | `edge/src/routes/` | route kit: limits, wrong owner refused |
| a module | `defineModule` | its own folder, and a line in `MODULES` | the structure check, and `pnpm generate` against the module plan |
| a kind of record | `defineRecord`, and a storage step | the module that owns it; `platform/storage/steps/` | its saved copy still opens (§5) |
| an opening step | slot `app.opening` | the feature | its own test: the answer that opens it, and the one that does not |
| a failure | one row in `ERROR_CODES` | `core.contracts` | a code without a sentence and a next step in every language fails the build |
| a public text | texts for each language | `app.config.ts`, `site/pages/` | a missing language does not compile; `pnpm public:check` |

Three things make this hold:

1. **A kit per socket.** The kit is written once, in a `test/` folder beside the interface. A new piece
   passes it or is not merged.
   Replacing `foliate-js` one day means passing the opener and renderer kits with another engine.
2. **One library, one host folder.** An outside library is imported from one named folder, which wraps it: the
   Capacitor plugins only in the Android bodies. The copied file of `foliate-js`
   that lays out pages lies in `packages/engines/src/vendor/foliate-js/` and has `engine.pages` as its host folder
   (`STACK.md`, "Copied libraries"). An EPUB is opened by code of ours. The list library → folder is
   `libraries` in `structure.config.json`, held by the structure check. Three libraries are part of the language of a
   layer and are listed as such, not hidden: React in `app/`, the schema library wherever records are checked, the state
   library inside features.
   Replacing one of those three is a wide change and this plan does not pretend otherwise.
3. **A command that writes the first draft.** `pnpm new:module <layer.name>` and `pnpm new:piece <socket> <name>`
   create the folder, the card, the door, the manifest, the word files of a feature, the list line, and a smallest
   possible body that already passes its kit, marked `TODO(<name of the draft>)` and counted by a todo test. The build
   stays green; every module starts identical, which is what
   makes the code read like one book.

**Removing is tested as hard as adding.** CI starts the app once with each *switchable* module off (the ones whose
manifest names a switch — `ARCHITECTURE.md` §3). Once a night, when the code has changed, it deletes each of those
modules in turn from a copy of the repository, type-checks and builds the rest, runs its unit tests and opens every screen
(`pnpm test:removal`; what goes with a module: `STACK.md`, "The removal test"). Reading a book must work every time,
except without `engine.epub`, the only format of wave 1 (`DECISIONS.md`, 2026-12-23, wave 1, answer 7). The
reader, the library, settings and help cannot be switched off and are not in either run. A module that another one names
in its `needs` cannot be removed alone; the report says so.

## 5. Data that can grow

- **Every stored record carries its version** and is checked by one schema on the way in and out. The schema
  checks the fields it knows and **keeps the ones it does not**. A new field is optional or has a default; a
  changed meaning is a new version with a written step from the old one. A step runs when a record is read, one
  record at a time: a crash leaves no half-moved storage, and one bad record blocks no library.
- **One file per storage step** (`steps/NNN-<what-it-does>.ts` of `platform.storage`), each with a test that opens a saved
  copy of the previous version. Steps are never edited after release.
- **Facts are only ever added,** and go only when the reader deletes the history. A wrong fact is corrected by a newer
  fact. Numbers are always recalculated from facts (`ARCHITECTURE.md` rule 6), so a new statistic works on reading done
  years earlier.
- **What we do not understand, we keep.** A backup or a synced record with fields from a newer version is stored
  and sent back untouched. An old phone never damages a new phone's data.
- **Places stay `Locator`s** (rule 5), versioned like everything else.
- **One permanent internal id** names the storage, the backup files and the Android package. It is not the brand
  name, so choosing the name later (A6) moves no data. It is `INTERNAL_ID` in `core.contracts`.
- **The website and the Android app read each other's backup and sync files one version back** (`ARCHITECTURE.md`
  §8), because the app is updated through the store and the website at once.
- **Event names and payloads are a contract.** A payload only gains optional fields; anything else is a new event.

## 6. How the code is written

The forge's engineering rules apply in full (strict TypeScript, no `any`, named exports, TSDoc on every export,
typed results with stable codes for expected failures, pure functions in core). On top of them, for this app:

- **Nothing in core reads the clock, makes an id or draws a random number.** They arrive as arguments. Every rule
  about growth, levels and statistics is then a table of inputs and outputs that a test can replay.
- **Every long job can be cancelled** and reports progress through `engine.jobs`; nothing heavy runs on the screen's
  thread (import, layout of a long chapter, conversion run in workers).
- **Every failure a reader can meet has a code, a sentence and a next step.** The code is declared in core by the
  module that can fail (`STORAGE_FULL`); its sentence and next step live in that module's word files, in
  every language; a code without both fails the build. The list is generated into `docs/ERRORS.md` and the help.
  A failure that every piece of a socket shares, such as `READER_FILE_DAMAGED`, belongs to `core.contracts`.
- **One word per thing.** `docs/GLOSSARY.md` fixes the words (book, edition, place, session, fact, metric, shelf,
  look, slot…). Code, word keys, style names and documents use the same one.
- **State lives with its feature.** No store shared by all features; what two features both need is a fact in
  storage or an event.
- **React stays in `app/`.** Engines hand over plain objects and callbacks, so a screen can be rebuilt without
  touching an engine, and an engine tested without a screen.

## 7. Documentation: the code as a textbook

### 7.1 The shelf of documents

| File | Holds | Kept true by |
|---|---|---|
| `AGENTS.md` (≤ 60 lines), `STATUS.md` (≤ 30) | how to work here; where we are | structure check |
| `docs/TOUR.md` | **the app in one hour**: ten files to read, in order. Today from the start of the app to a check that holds a rule; from wave 1 on from opening a book, from wave 4 on to a grown hedgehog | `docs:check`: every link leads to a file; the tour names its files as links |
| `docs/ARCHITECTURE.md` | layers, rules, data, the important flows | its picture and its waves are generated; the tables of modules and events are in the next two rows |
| `docs/MODULES.md`, the mind map | every module, built or planned, what it uses, sends and hears | generated from the manifests and `modules.mjs` |
| `docs/EVENTS.md`, `docs/DATA.md`, `docs/ERRORS.md` | the contracts | generated from the event map, the schemas, the error registry |
| `docs/EXTENDING.md` | one recipe per socket of §4 that exists, and the module that brings each of the others | **each recipe is run by CI**, `pnpm test:recipes`: its steps, its kit or check, and what fails without a step |
| `docs/GLOSSARY.md` | one word per thing | `docs:check`: the ids of built modules and their events have a line |
| `docs/DECISIONS.md`, `docs/adr/NNN-*.md` | every decision with date and reason; long ones as a page | `docs:check`: ids cited in code and documents exist |
| module `README.md` | the module card | `docs:check`: the headings; what the doors export and the events of the manifest are named |
| TSDoc on every export | what it does, limits, errors | `docs:check`: a sentence is there; what it says: the reviewer |
| `CHANGELOG.md`, user help | what changed for the reader; how to use the app | forge release rules |

### 7.2 The module card (the same seven headings everywhere)

The title is the id of the module. Then: `What it is for` · `Its door` (what it exports) · `Hears and sends` ·
`Data it owns` · `Switches` (tier, from its row in `core.entitlements`; which of the four switches, what the reader
notices when it is off) · `How to extend it` (which socket, link to the recipe) · `How to remove it`.

### 7.3 The rule

**A fact lives in one place; every other place is generated from it or links to it.** A change to code and the change
to its documents are one commit. `pnpm verify` holds this with three commands:

| It fails when | Command |
|---|---|
| a generated document or block is stale; a built module is missing from the map or differs from its line in the module plan | `pnpm generate --check`, proved in `scripts/generate/main.test.ts` |
| `AGENTS.md` or `STATUS.md` is missing or too long; a folder with a door has no manifest | `pnpm structure` |
| a module has no card; the card does not begin with the module's id, is longer than 40 lines, lacks one of the seven headings or their order, or says nothing under one | `pnpm docs:check` |
| a card does not name a value that a door of its module exports (`index.ts`, a body, the kit), or an event of its manifest | `pnpm docs:check` |
| a built module or an event of its manifest has no line in the glossary | `pnpm docs:check` |
| an exported name has no sentence of TSDoc where it is declared, in any source file but a fixture | `pnpm docs:check` |
| a document or a comment names a file, or a folder by its path from the root, that is neither there nor under "Files" of a task, here in §12 or in the list of a wave; a Markdown link leads nowhere | `pnpm docs:check` |
| a section cited with its document has no heading: `docs/PLAN.md` §7.3 or `docs/STACK.md`, "The documentation check" | `pnpm docs:check` |
| a cited decision or task does not exist: A6, T-14, W1-05, or an entry as in (`docs/DECISIONS.md`, 2026-12-23) | `pnpm docs:check` |

**What has no command** is for the reviewer: whether a sentence is true and says more than the name, and whether a card
still names what is gone. `DECISIONS.md` and `LEARNINGS.md` are append-only: an entry speaks about its day, so the files
and sections it names are not checked; the decisions it cites are. How to write a name so that it is checked, and the
likely forms that are not, stand in `docs/STACK.md`, "The documentation check".

## 8. The checks (`pnpm verify`, and CI)

`generate → public:check → lint → typecheck → test → docs:check → structure → build`. Never "done" while it fails.
The forge's AGENTS and STATUS limits apply too: `structure.config.json` names both documents with their limits.
"The structure check" is `scripts/structure/` of this repository, which began as the script of the forge.

| Promise | The check that makes it true |
|---|---|
| layers point one way; no cycles | the structure check (0 FAIL) and TypeScript project references |
| one door per module; features never import features; a body only in a composition root; a module imports only what its manifest names | the structure check |
| no dead files, no file over 300 lines, no function over 60 | dead files: the structure check; the two limits: lint |
| core only calculates | lint: the browser, Node's modules, the clock, ids and random numbers |
| one library, one host folder | the structure check, with the list in `structure.config.json` |
| build-off code is not in the app | the marker of a build-off module is its folder: no built file may contain a source file from the folder of a module that `MODULES` does not list |
| a feature can be switched off | the app starts once per feature with it off; reading still works, except with `engine.epub` off (`DECISIONS.md`, 2026-12-23, wave 1, answer 7) |
| a feature can be removed | weekly, `pnpm test:removal`: delete its folder and its lines, then type check, build, unit tests and every screen in a browser |
| a new piece fits its socket | the kit of that socket |
| the recipes work, and no socket is without one | `pnpm test:recipes`, in the CI job `scaffold`: each recipe of `docs/EXTENDING.md` in a copy of the repository, then `pnpm verify` on all of them and on one draft of everything that the scaffold writes |
| old data still opens | a saved copy of every released storage version is opened in a test |
| released storage steps never change | their fingerprints are recorded at release, `pnpm steps:record`; a changed one fails, and so does a new one that nobody has recorded (`docs/STACK.md`, "The lock on storage steps") |
| unknown fields survive | property test: a record with extra fields goes in, out and through sync unchanged |
| facts are only added | the storage port has no way to change or delete a fact; the kit proves it. "Delete my reading history" has a port of its own, which lint refuses to all but one file, and the call of that file to all but the screen that asks first |
| event payloads only grow | samples of every payload saved at each release are read by the next version |
| website and app read each other one version back | the previous release's backup and sync files are opened in a test |
| rules are right | core ≥ 90 % lines; property tests on every reader of outside input (files, backups, catalogue pages) |
| real books work | the sample shelf: every format, both languages, the ugly cases; a sample without licence or source fails a test, and none is in the built app |
| nothing is cut, covered or too pale | screen matrix (phone, Fold, tablet × day, evening, E-ink), overlap and contrast checks — the ones used on the drawings |
| it stays fast | first screen ≤ 145 KB of script; files kept at the first visit ≤ 330 KB, all that are kept when they are first used ≤ 1,200 KB; what the first screen does not need loads on first use; frame lines from the prototypes kept as tests |
| books cannot attack | security policy test on every screen, sheet, language and offline |
| the server keeps readers apart | a test that tries to read and change another reader's data |
| everyone can use it | axe with every WCAG 2.x A and AA tag and a keyboard walk on every screen and sheet; no serious finding |
| what we ship is allowed and safe | dependency audit, licence list against the allowed ones, the forge's security check |
| documents are true | `docs:check`, with `generate --check` and the structure check (§7.3) |

## 9. Found, quoted, installed, fast

Asked by Moni on 2026-12-22: "SEO, ago и всички други оптимизации" — read as search (SEO), answers of AI assistants
(GEO, AEO), the store listing (ASO) and every other kind of tuning. None of it is a campaign added at the end; it is
built in as two more generated outputs and a set of budgets.

### 9.1 One facts file, every public surface generated from it

The forge rule "everything generated from `app.config.ts`" is taken to its end. The name, the one-sentence
description, the price, the limits, and — from each module's manifest — its public sentence and its questions and
answers, are written **once**, per language. From them the build writes:

| Surface | What is generated |
|---|---|
| the website (`site/`) | plain HTML pages with the real text in the first response, no script needed to read them: home, one page per feature, **one page per book format** ("Read FB2 files"), questions, comparisons, help, what's new, legal |
| each page's head | title, description, canonical, language links, social picture, structured data (`SoftwareApplication` with the visible price; questions as data only) |
| crawl files | `robots.txt`, a sitemap whose dates are real change dates, `llms.txt` |
| the store | Play title (≤ 30 characters), short text (≤ 80), full text (≤ 4,000), per language — limits read on Google's help pages on 2026-12-22 and checked by the build |
| inside the app | Help, the questions, "What's new" |
| the repository | README |

So adding a format (§4) also adds its page, its line in `llms.txt`, its help entry and its line in the store text,
with nothing typed twice. **The name is one fact too:** a test changes it in the facts file and then searches every
generated surface for the old one. Choosing the name late (A6) costs one line.

Two more sockets for §4: **a public page** (one file of facts in `site/pages/`, proven by the search and answer
checks below) and **a store language** (one folder, proven by the length checks).

### 9.2 Search and AI answers

- **Readable without script.** Assistants' fetchers do not run JavaScript; an app that draws itself is an empty page
  to them. The website is static HTML; the app lives beside it at its own address with a real text shell.
- **One question per page, answered in the first sentence** with a fact that can be checked (formats, price,
  limits, what stays on the device). No adjectives, no text aimed at assistants, no invented ratings.
- **One entity:** the same name, price and limits in the title, the page, the structured data, `llms.txt` and the
  store — true by construction, because of §9.1.
- **Two languages, each with its own address** (`/en/`, `/bg/`) linked to each other, translated and read by a
  person. This departs from the forge's "one English URL" and is Moni's decision (§11).
- **Bots:** search and answer bots are allowed. Training bots are a policy choice for Moni. The site will sit on
  Cloudflare, which blocks AI bots by default on many plans, so the setting is made on purpose and checked with
  each bot's name.
- **Not indexed before launch, indexed after:** the test site carries `noindex`; a release check fails if the
  public build still has it, and fails if the test build lacks it.
- **Launch day:** both Search Console and Bing Webmaster Tools, the sitemap in each, the first dated snapshot of
  what assistants answer. Reported afterwards as dated counts — never a "position" or a single score.
- **Checks:** the forge's `seo-check` and `geo-check` on every page of the built site in CI; Lighthouse SEO 100.

### 9.3 The store listing

- Texts come from §9.1. **Screenshots are taken from the real app by a script** (phone, 7" and 10" tablet, each
  language, day and evening), the same way the help pictures are made, so the listing never shows a screen that no
  longer exists. Up to 8 per device type; the 1024 × 500 feature graphic is drawn once per language.
- The request for a rating is shown by Google's own in-app review sheet, at a good moment (a finished book), never
  as a gate and never twice in a row.
- Stability is part of ranking in the store: crashes and freezes are kept under Google's published limits (to read
  at Plan) by the checks of §8, and watched in Play Console after launch.
- No listing, directory entry or advertisement goes public without Moni's recorded approval.

### 9.4 Speed, battery, size

| Budget | Line | Checked |
|---|---|---|
| website page | plain HTML and CSS; script ≤ 20 KB (proposal); largest content shown ≤ 2.5 s, nothing jumps (≤ 0.1) | Lighthouse in CI, slow phone profile |
| app, first screen | script ≤ 145 KB gzip, whole critical path ≤ 180 KB | `tests/e2e/shipped/opening.spec.ts` |
| app, response to a tap | ≤ 200 ms; anything over 50 ms of work runs in a worker or yields | lab run with the processor slowed four times |
| loaded on first use | every format, engine and second-level screen: its script runs only then, and works offline | build report: no such part in the first load |
| coming back | the page returns instantly from the browser's back cache | test: no `unload` listeners |
| standing still | **0 frames asked for while nothing moves** (measured on the drawings already) | frame counter test on every screen |
| in the pocket | the screen is kept awake only while a page is open; sound uses the system player; no timers when hidden | Android shell prototype, then a test per rule |
| on disk | a book is stored once; the app says how much space it uses and never stores a file twice | storage kit |
| download | size of the Android file and of each script that is loaded on first use, reported on every change; a jump over 10 % needs a reason | CI comment |
| fonts and pictures | own fonts, Latin and Cyrillic parts only; pictures at shown size with space reserved | `perf-check` |

Field numbers win over lab numbers once there are readers; lab numbers are compared only on the same machine.

### 9.5 Reach for everyone

Accessibility is the same work as being usable by assistants that act: names, roles, nothing clickable hidden.
WCAG 2.2 AA on every screen and sheet, checked by axe and a keyboard walk in CI; TalkBack on the Poco per wave.

## 10. Tools

Versions read with `npm view` on 2026-12-22. The forge's own pinned list (`docs/STACK.md`) decides at build time;
where it is older, the forge list is updated first, never bypassed.

| Tool | Version today | For |
|---|---|---|
| pnpm | 12.30.1 | workspace, supply-chain rules |
| TypeScript | 7.1.2 (forge list: 7.0.2 with the TS 6 alias for lint) | language |
| React | 19.3.1 | screens |
| Vite | 8.4.5 | build |
| Vitest · fast-check | 5.1.2 · 5.0.1 (forge list: 4.10.2) | unit, kits, property tests |
| Playwright | 1.66.1 | flows, screen matrix, accessibility |
| ESLint · typescript-eslint | 10.17.0 · 8.77.0 | the lint promises of §8 |
| Zod | 4.6.7 | one schema per record and input |
| Hono · Wrangler | 5.0.5 · 4.177.0 | the Worker |
| Capacitor | 9.2.0 | the Android shell |

State, forms and icons follow the forge's React chapter and are used by features directly (§4, point 2). There is no
library for the router, the words or the styles (§11, point 10): `shell.layers`, `shell.words` and `shell.look` do these
jobs themselves, and a feature sees only their doors. The first screen of T-16 brought the font Sofia Sans and, for lint,
`eslint-plugin-react-x`; `docs/STACK.md` has their versions.

## 11. Departures from the forge standard, to record as decisions

1. **Six layers instead of four** (`packages/platform`, `packages/engines`, `app/src/shell`, `edge` in place of
   `service`; no `mcp`). Declared in `structure.config.json`.
2. **A door file per module.** The forge forbids barrel files inside an app. Our doors export named things only,
   and core, platform and engine modules use package `exports` instead. Confirmed in T-04: the structure check
   accepts such a door and fails when nothing imports it; lint refuses `export *` everywhere.
3. **A Capacitor shell and a paid Android app** — outside the micro-app standard (recorded already as A4, F1–F9).
4. **Not a GitHub Pages app.** The web version is on Cloudflare from the start (P8); its address comes with the
   name (A6).
5. **Storage is a platform port** (`platform.storage`, with a web and later a native body), not the forge's
   storage module inside the app. Its rules still apply: every key under the app id, OPFS as that chapter says. Three do not:
   records are kept with the browser's own IndexedDB, without Dexie (T-24, `DECISIONS.md`); a record moves to a new
   version when it is read (§5), not when the database is opened; and when the browser refuses storage, nothing is kept in
   memory instead (open, T-16 decides).
6. **A website in two languages with language addresses** (§9.2) instead of one English URL; a `site/` folder
   beside the app. Moni's decision.
7. **A book is shown behind three walls** ([ADR 002](adr/002-how-a-page-of-a-book-is-shown.md); `ARCHITECTURE.md` §10): its
   chapters are cleaned, the frame they stand in may run no script, and inline styles stay forbidden there too, as the
   forge asks. The styles of a book become style sheets made by script. Our policy gains `img-src blob:` for the pictures
   of the book, which the forge allows too. The departure: the chapters are cleaned by our own lists of what may stay, not
   by DOMPurify, which the forge asks for (reason: `DECISIONS.md`, 2026-12-23, W1-14).
8. **Real books as test files.** The forge wants tiny made-up fixtures; a reader must be tested on real
   books: public domain, CC BY 4.0 or our own. Each sits on the sample shelf with its source and licence; no personal
   file ever does.
9. **One more step in `pnpm verify`:** `structure`, which also holds the rules between modules (T-05).
10. **No router, i18n or style library, and no React Compiler** (T-16). The address names the open screens, the texts are
    flat, and a look is a block of CSS values. Each job is small, and the first screen keeps its room under 145 KB.
11. **Our own service worker** instead of `vite-plugin-pwa` (T-16): its `workbox-build` does not pass our supply-chain rule.
    Ours keeps all files at the first visit but the parts of a module that sleeps and those that are kept when they are first
    used, and the build fails above 330 KB. The first engine fits into that; the reading fonts do not and are such parts,
    W1-35 (§9.4; [WAVE-1.md](WAVE-1.md) §7, approved in `DECISIONS.md`, 2026-12-23).
12. **A new version is told in a quiet line with one button** (W1-24), not in the forge's toast, and never over a book.
    Without the tap it waits until every window of the old one is closed. `STACK.md`, "The first screen and the built app".
13. **Core may load its own word files** later (T-16), `import("./words/<language>.json")`, and nothing else in that way.

## 12. Stage 0 — the skeleton (before wave 1)

An empty app in which every promise of §8 is already checked. Wave 1 then only fills sockets. Stage 0 builds the
first thin slice of fourteen wave-1 modules (`core.contracts`, `core.entitlements`, `platform.storage`,
`platform.window`, `shell.registry`, `shell.events`, `shell.panes`, `shell.layers`, `shell.motion`, `shell.look`,
`shell.words`, `feature.library`, `feature.settings`, `feature.onboarding`); their wave in `modules.mjs` stays 1,
where they are finished. The manifest of a slice names only the modules and events the slice uses; `MODULES.md`
shows the rest as still to come.

### T-01 · The repository's first documents
- Goal: `AGENTS.md`, `STATUS.md`, `docs/DECISIONS.md` with every decision id carried over, `docs/GLOSSARY.md`,
  `ARCHITECTURE.md` moved in, the ADR template
- Files: `AGENTS.md`, `STATUS.md`, `docs/*`
- Reading list: engineering → docs-writing
- Acceptance: `AGENTS.md` ≤ 60 lines, `STATUS.md` ≤ 30; every word used for a module or event is in the glossary
- Depends on: —

### T-02 · Workspace and tools
- Goal: pnpm workspace with the supply-chain rules, strict TypeScript with one project per layer, lint, format, unit
  tests
- Files: `pnpm-workspace.yaml`, `tsconfig.base.json`, `*/tsconfig.json`, `eslint.config.js`, `package.json`
- Reading list: engineering → typescript, security §5
- Acceptance: lint, typecheck, test and build green on the empty workspace; `pnpm verify` exists and gains one
  step with each later task; versions match `docs/STACK.md`
- Depends on: T-01

### T-03 · CI from the first day
- Goal: `pnpm verify` on every change; dependency audit and licence list
- Files: `.github/workflows/*.yml`
- Reading list: engineering → security §6–§7
- Acceptance: actions pinned by commit, least rights; a red check blocks merging; later tasks add their jobs here
- Depends on: T-02

### T-04 · Layers
- Goal: declare the six layers; prove each forbidden import between layers fails
- Files: `structure.config.json`, `tests/structure/*.fixture.ts`
- Reading list: engineering → structure
- Acceptance: structure check 0 FAIL; one fixture per row of the table in §2 fails as expected; §11 point 2 answered
- Depends on: T-02

### T-05 · The rules between modules
- Goal: the rules the structure check does not cover: one door, feature → feature, bodies only in composition roots,
  library → folder, imports that a manifest does not name, no clock or random in core, warnings that fail. They joined
  the structure check instead of becoming a second command, `module-check` (`DECISIONS.md`, 2026-12-23)
- Files: `scripts/structure/*`, `structure.config.json`, lint rules, `tests/structure/*.fixture.ts`
- Reading list: this document §2–§4, §8
- Acceptance: for each rule a fixture, or for kits and manifests a made-up repository, fails with a message that names
  the rule and the fix
- Depends on: T-04

### T-06 · Contracts: manifest and events
- Goal: `defineModule` for every layer and the typed event map
- Files: `packages/core/src/contracts/{manifest,events}.ts` + tests
- Reading list: engineering → code-quality §5; `ARCHITECTURE.md` §2, §4
- Acceptance: an unknown event name or manifest field does not compile; the thirteen events of the approved list are
  present (then in `modules.mjs`; since T-13 `EVENTS` is their one home)
- Depends on: T-02

### T-07 · Contracts: results, errors, versioned records
- Goal: the result type, the error-code declaration, a record schema that keeps unknown fields
- Files: `packages/core/src/contracts/{result,errors,record}.ts` + tests
- Reading list: engineering → code-quality §5–§6, testing §3
- Acceptance: property test — any record, with extra fields, round-trips unchanged; a code without a sentence in
  every language fails
- Depends on: T-06

### T-08 · Registry and events
- Goal: the shell loads manifests and carries typed events
- Files: `app/src/shell/registry/*`, `app/src/shell/events/*` + tests
- Reading list: `ARCHITECTURE.md` §2–§4
- Acceptance: two test modules talk only through an event; a module missing from the list is not loaded
- Depends on: T-06

### T-09 · The four switches
- Goal: build, release, Pro and personal switches decided in one place
- Files: `packages/core/src/entitlements/*`, `app/src/shell/registry/switches.ts` + tests
- Reading list: `ARCHITECTURE.md` §3
- Acceptance: with a module off, its slots, settings and listeners are absent (table test, 16 combinations); no
  source file of a build-off module is in the built files (§8)
- Depends on: T-08

### T-10 · The first socket and its kit: storage
- Goal: the pattern of §4 on one real port, with a body in memory, storage steps and a saved copy
- Files: `packages/platform/src/storage/{port,memory}.ts`, `test/kit.ts`, `steps/001-*.ts`
- Reading list: engineering → browser-storage, testing §3
- Acceptance: the kit passes on the memory body and fails on a deliberately broken one; a fact cannot be changed
  or deleted through the port; the saved copy of step 001 opens after step 002; keys carry the internal id
- Depends on: T-07

### T-11 · Composition roots
- Goal: the two files that choose bodies and hand them to the shell
- Files: `app/src/main.web.ts` and `app/src/main.android.ts` (both with the memory body, until T-24 and T-22),
  `app/src/start-app.ts`, `app/src/modules.ts`
- Reading list: this document §2
- Acceptance: a body imported anywhere else fails `pnpm structure`; the web root starts the registry
- Depends on: T-05, T-08, T-10

### T-12 · The scaffold commands
- Goal: `pnpm new:module` and `pnpm new:piece`
- Files: `scripts/new-module.ts`, `scripts/new-piece.ts`, `scripts/templates/*`
- Reading list: this document §3–§4, §7.2
- Acceptance: a test runs both in a copy of the repository and `pnpm verify` is green without a hand edit; `new:module`
  takes only a module that has its line in `modules.mjs` and refuses any other name, because a new module is a decision
  first; its manifest starts without needs and events, and the command ends with `pnpm generate`
- Depends on: T-08, T-10

### T-13 · Generated documents
- Goal: MODULES, EVENTS, DATA, ERRORS and the mind map from the real manifests
- Files: `scripts/generate/*`, `docs/*`
- Reading list: engineering → docs-writing; the map script of the paper version (ported and removed by this task)
- Acceptance: the generated module list equals `modules.mjs` for every module that exists so far; what a slice (§12)
  does not do yet is named, not hidden
- Depends on: T-08

### T-14 · `docs:check`
- Goal: the checks of §7.3 that `pnpm generate --check` and `pnpm structure` do not hold yet
- Files: `scripts/docs-check/*`
- Reading list: this document §7
- Acceptance: each of these fails: a stale generated file, a card without a heading, an export without TSDoc, a
  cited decision id or file that does not exist
- Depends on: T-13

### T-15 · Window, pages, layers
- Goal: the web body of `platform.window` with its kit; `shell.panes`; `shell.layers`; the frame loop of `shell.motion`
- Files: `packages/platform/src/window/*`, `app/src/shell/{panes,layers,motion}/*` + tests
- Reading list: forge report `Reader app large screens.md` (L and W decisions); engineering → react
- Acceptance: one page on a phone, two on a tablet and an open Fold in the test sizes; 0 frames asked for at rest
- Depends on: T-11

### T-16 · Look, words and the first screen
- Goal: `shell.look` with the day look, `shell.words` in English and Bulgarian, one screen: an empty shelf; the service
  worker, the security policy and the start note
- Files: `app/src/shell/{look,words}/*`, `app/src/features/library/*`, `design/tokens.css`, `app/build/*`,
  `app/service-worker/*`, `app/public/*`, `scripts/icons/*`, `tests/e2e/shipped/*`
- Reading list: engineering → react, security §1; design → design-system
- Acceptance: opens offline; security policy test passes; first screen ≤ 125 KB; no text outside word files; when the
  browser refuses storage the reader is told, and whether the app then keeps choices in memory is decided (`DECISIONS.md`,
  T-24, "Open")
- Depends on: T-15

### T-17 · The screen matrix
- Goal: every screen at every test size and look: nothing cut or covered, contrast, axe, keyboard walk
- Files: `tests/e2e/matrix/*` (the overlap and contrast checks used on the drawings, ported)
- Reading list: engineering → testing §4–§5, §7; design → accessibility; `STACK.md`, "Browser tests"
- Acceptance: the empty shelf passes on phone, Fold and tablet sizes; a deliberately covered text fails; new
  screens join from the registry without a line of test code; `pnpm e2e` also runs in Firefox and WebKit in CI
- Depends on: T-16

### T-18 · The example feature
- Goal: the first slice of `feature.onboarding` (choosing the language, N7), built only with what any later
  feature has — the worked example `docs/EXTENDING.md` points to
- Files: `app/src/features/onboarding/*`
- Reading list: this document §3, §7.2; forge report
  `Reader app now bar, half-open Fold home and English first run.md` §3
- Acceptance: created by the scaffold; adds a screen and a settings section; card complete; passes the matrix
- Depends on: T-12, T-17, T-24, T-25

### T-19 · Off and removed
- Goal: the two tests that keep modules removable
- Files: `tests/e2e/pages/app/off.spec.ts` (written by T-17), `scripts/removal-test.ts`, `scripts/removal/*`,
  `tests/e2e/removed/screens.spec.ts`, `.github/workflows/nightly.yml`
- Reading list: `ARCHITECTURE.md` §3
- Acceptance: both pass with `feature.onboarding` off and removed (the app opens straight into the shelf); both
  are generated from the registry, so later modules join by themselves
- Depends on: T-18

### T-20 · The facts file and the public layer
- Goal: one facts file; from it a two-language home page, head tags, structured data, crawl files, `llms.txt`,
  README block and store texts
- Files: `app.config.ts`, `scripts/public/*`, `site/*`, `store/*`
- Reading list: growth → seo-geo §3–§8, sites §4, geo §2–§4; engineering → performance
- Acceptance: `seo-check` and `geo-check` green on the built page; the rename test of §9.1 passes; store text
  over a limit fails the build; the test build has `noindex` and the public build does not; the home page has
  the "Get the app" block generated from the facts file, one entry per platform with its state (added
  later: `DECISIONS.md`, 2026-12-22)
- Depends on: T-14, T-16

### T-21 · The server, empty
- Goal: the Worker with one checked route and its database, to carry the wrong-owner test from the first day
- Files: `edge/src/*`, `edge/test/*`
- Reading list: engineering → server-api, security §3
- Acceptance: a request for another reader's record is refused in a test; limits on size and rate; imports only core
- Depends on: T-07

### T-22 · The Android shell, empty
- Goal: the same empty app inside Capacitor, built by CI as an installable file
- Files: `android/*`, `capacitor.config.ts`, the Android body of the port the prototype names,
  `app/src/main.android.ts`, `app/src/main.test.ts`, `app/index.html`, `app/vite.config.ts`, `app/package.json`
- Reading list: the result of the Android shell prototype; `DECISIONS.md` 2026-12-23, T-11 (how the page chooses its
  root)
- Acceptance: CI produces the file; the platform kit passes against that Android body; **by hand:** it installs
  and opens on the Poco
- Depends on: T-11 and the Android shell prototype

### T-23 · The tour and the recipes
- Goal: `docs/TOUR.md` and `docs/EXTENDING.md`, one recipe per socket that exists so far
- Files: `docs/TOUR.md`, `docs/EXTENDING.md`, `scripts/recipe-test.ts`, `scripts/recipes/*`
- Reading list: this document §4, §7
- Acceptance: CI runs every recipe (scaffold, build, kit); the tour names every file as a link, so that
  `docs:check` proves it exists
- Depends on: T-19

### T-24 · The browser's storage body
- Goal: a body of `platform.storage` over IndexedDB, so that what the reader chose survives a reload. T-18 keeps the
  chosen language, and no other task of stage 0 builds a storage that lasts (added 2026-12-23, `DECISIONS.md`)
- Files: `packages/platform/src/storage/indexed-db*.ts`, `playwright.config.ts`, `tests/e2e/pages/storage/*`;
  `app/src/main.web.ts` takes this body instead of the memory one
- Reading list: engineering → browser-storage §4, §6, testing §4
- Acceptance: the storage kit of T-10 passes on it in a real browser; data survives a reload
- Depends on: T-10, T-11

### T-25 · The first slice of `feature.settings`
- Goal: the Settings screen with the slot in which every module puts its own section (added 2026-12-23, `DECISIONS.md`):
  T-18 needs a place for its choice of language
- Files: `app/src/features/settings/*`, one line in `app/src/modules.ts`
- Reading list: this document §3, §7.2; engineering → react
- Acceptance: a section appears and disappears with its module; no module is named in the code of the screen; card
  complete; passes the matrix
- Depends on: T-15, T-16

### T-26 · The app on its own address
- Goal: `app.hoglit.com` shows what is on `main`, published by one command (added 2026-12-23: Moni wants to follow the
  progress on his phone, `DECISIONS.md`). The website stays unpublished
- Files: `app/build/*` (the headers that a page cannot set by itself), `scripts/publish/*`, `.github/workflows/publish.yml`
- Reading list: `STACK.md`, "The first screen and the built app"; engineering → security; Cloudflare's documentation of
  direct uploads and of headers for static assets
- Acceptance: a commit on `main` with green checks is live without a hand; the live app has every header, opens without a
  connection, and is not listed by search engines before the launch; a failed upload changes nothing for readers
- Depends on: T-16, T-19

**Then wave 1** ("First book": 30 modules, `ARCHITECTURE.md` §11). Its task list was written after stage 0 was
built, because by then every task has the same shape: *scaffold the module, fill the socket, pass the kit, complete
the card.* A module is done when: its kit and tests pass · it starts and stops with its switch · its card and TSDoc
are complete · it is on the map · the screen matrix shows nothing cut or covered · `pnpm verify` is green.
The list, approved on 2026-12-23, is the home of its tasks: [WAVE-1.md](WAVE-1.md). `platform.net`, the 31st module,
moved to wave 3 (`DECISIONS.md`, 2026-12-23, wave 1, answer 2).

## 13. Needed from Moni

1. ~~Approval of this plan~~ — given 2026-12-22.
2. **A separate private repository for the app**: part of the approved plan (§2); it is created when stage 0
   starts, through the form only Moni can confirm.
3. ~~The permanent internal id (§5)~~ — `pagenest`, chosen on 2026-12-23 in the night build (`DECISIONS.md`); Moni can
   change it until the first public build.
4. **Two languages on the website, each with its own address** (§9.2): part of the approved plan; said back to
   Moni the same day so that he can reverse it.
5. **Training bots of AI companies:** allow or refuse. Search and answer bots are allowed either way.
6. ~~SPEC approval · the name and domain (A6)~~ — all three done on 2026-12-22 (`DECISIONS.md`).

## 14. Not verified

Nothing here has been built. The structure check has been tried on module doors in made-up files; the first real ones
come with T-06 and T-08 (§11). The nightly removal test takes about half a minute a module here; how long it takes on
GitHub's machines, and with every module built, is not measured. Whether one frame-time
test can run reliably on CI machines is unknown. `seo-check` and `geo-check` were written for one-page forge apps and
have not met a site with language folders. Google's crash and freeze limits for the store were not read today. The
versions in §10 are today's npm numbers, not tested together.
