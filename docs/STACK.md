# STACK — versions and gotchas

**Verified:** 2026-12-22 with `npm view <pkg> version`, then installed and run together in this repository.
A version here equals the one in the `package.json` that names it and in `pnpm-lock.yaml`; they change in one commit.
A later task adds a row when it installs something.

## Tools

| Package | Version | For | Notes |
|---|---|---|---|
| Node.js | 22.18+, 24 or 26+ | runs every tool | The range that ESLint 10 and Vitest 5 accept, from the first 22 that runs TypeScript files directly (`scripts/`). CI uses 24 LTS, like the forge (`.node-version`). Checked here on 22.23.5 and 24.24.0. |
| pnpm | 12.30.1 | workspace, supply-chain rules | Pinned with its hash in `packageManager`. |
| typescript (as `@typescript/native`) | 7.1.2 | the `tsc` command | Gotcha 1. |
| @typescript/typescript6 (as `typescript`) | 6.0.2 | the compiler API, for lint and for the parser in `scripts/structure/`, `scripts/docs-check/`, `scripts/scaffold/`, `scripts/removal/` and `scripts/shared/` | Gotcha 1. |
| vite | 8.4.5 | builds the web app and the test pages | In `app/` for the app, in the root for `tests/e2e/pages`; both name the same version. |
| vitest · @vitest/coverage-v8 | 5.1.2 | unit tests, and how many lines of core they run | Both name the same version. The count is a run of its own, `pnpm test:core` (7 seconds): over all tests it took more than two minutes. |
| @playwright/test | 1.66.1 | tests in a real browser, `pnpm e2e` | Published 2026-12-17. Each version belongs to one build of each browser. See "Browser tests". |
| axe-core | 4.14.1 | one of the screen checks (`tests/e2e/matrix/browser/axe.ts`) | MPL-2.0, accepted for tests only. Without `@axe-core/playwright`: Vite puts it into the script of the checks. |
| fast-check | 5.0.1 | property tests: makes up inputs and shrinks the one that fails | Gotcha 6. |
| eslint · @eslint/js | 10.17.0 · 10.0.1 | lint | |
| typescript-eslint | 8.77.0 | lint rules that know the types | Its peer range is `typescript >=4.8.4 <6.1.0`. |
| @types/node | 24.19.5 | types of Node's own modules, for `scripts/`, `app/test/` and `edge/test/` only | The major follows `.node-version`. Gotcha 4. |
| globals | 17.15.1 | names that Node and the browser give to every script, for lint: known in `.js` and `.mjs`, refused in core | |
| prettier | 3.10.3 | formatting; `scripts/scaffold/` calls it on what it writes | Not Markdown and not `docs/architecture` (`.prettierignore`). |
| eslint-plugin-react-x | 5.30.9 | lint: the rules of React's hooks and of components | MIT. Not `eslint-plugin-react-hooks`: 7.1.1 brings `caniuse-lite`, whose licence (CC-BY-4.0) is not an allowed one. It is applied to `app/src/**/*.{ts,tsx}`, because a hook often lies in a `.ts` file. |
| @types/react · @types/react-dom | 19.3.4 · 19.3.0 | the types of React, in `app/` | |

All of these are MIT or Apache-2.0 and none ships to the reader. The licences of everything they bring are in
`LICENCES.md`, with the three build tools that Moni accepted by name.

## What ships to the reader

| Package | Version | For | Notes |
|---|---|---|---|
| zod | 4.6.7 | one schema per stored record and per input | MIT. In core, platform, app and edge; in `scripts/generate/`, a dev dependency of the root, it turns a kind into JSON Schema. Import `zod/mini`: a four-field schema, built with Vite and gzipped, is 5.1 KB with it and 22.7 KB with `zod`. |
| react · react-dom | 19.3.1 | the screens | MIT. In `app/` only; `react-dom` in `show-app.tsx` alone. Vite builds JSX by itself, so there is no `@vitejs/plugin-react` and, while developing, a change loads the whole page again. |
| @fontsource-variable/sofia-sans | 5.3.1 | the letters of the app and the website, Latin and Cyrillic | OFL-1.1: it may ship inside the app, and its licence goes with it ("Licences" under "CI"). `fonts.css` names two of its files itself; the style file of the package would bring five. The website copies the same two. The package keeps the Bulgarian letterforms: they are the default of its Cyrillic file, and only `lang="ru"` changes them (its `GSUB` table read, and drawn in Chromium, on 2026-12-23). |
| @fontsource-variable/source-serif-4 · merriweather · lora | 5.3.1 | the letters of a book, with Sofia Sans as the fourth | OFL-1.1. In `feature.reader` only: `reading-fonts.ts` names four files of each, Latin and Cyrillic, upright and italic, with every weight: 174, 304 and 123 KB. Each is a later part. All have Bulgarian letterforms under `lang="bg"` (`GSUB` read with fontTools 4.69.1 and drawn in Chromium, 2026-12-24). |
| hono | 5.0.4 | the server: guards, routes | MIT, no dependencies. In `edge/` only, imported by `create-server.ts` alone; it never reaches a phone. 5.0.5 was 14 hours old on 2026-12-22 and is refused by `minimumReleaseAge`; its one change that reaches us frees the body of a `HEAD` answer. |
| @zip.js/zip.js | 2.28.0 | reads the archive that an EPUB is | BSD-3-Clause, no dependencies. In `engine.books`, and in `engine.audiofile` for a ZIP of sound files; only `@zip.js/zip.js/lib/zip-core-custom.js`: 23 KB gzipped without its two files for passwords (`app/build/zip-passwords.ts`), unpacked by the browser itself (`DecompressionStream`, in every browser we support). `zip-core-native.js` is the same with 13.7 KB of an unpacker in JavaScript, for older browsers and for Deflate64, which the standard of EPUB forbids. The whole package has 61.4 KB and WebAssembly, which our policy forbids. No page may start a worker from memory either, so set `useWebWorkers: false`. |
| marked | 18.4.4 | reads Markdown | MIT, no dependencies. Only in `engine.plain`. It makes HTML and cleans nothing: that HTML goes through `readHtml`, which every book goes through, so no script, no address and no unknown element gets on a page. 14 KB gzipped, fetched with the first text file. |
| pdfjs-dist | 6.5.438 | reads and draws PDF files | Apache-2.0, no dependencies: its optional `@napi-rs/canvas` is left out in `pnpm-workspace.yaml`. In `engine.pdf` only, from `legacy/build`, the one for older browsers (checked 2026-12-26: the other needs `Promise.try`, which Chrome has since 128). 153 KB gzipped, and 620 KB beside it that it loads by itself: the worker, the decoders without WebAssembly and the letters of Foxit (`app/build/pdf-helpers.ts`). Its `LiberationSans` files stand under the GPL and are not shipped. |
| onnxruntime-web | 1.31.1 | runs the networks of our own voices | MIT. In `engine.narrator` only, `onnxruntime-web/wasm` in its worker. Its program, 3.8 MB packed, is not among the scripts: it comes with the voices, see "Our own voices". The script around it is 25 KB gzipped. `protobufjs`, which it brings, may not run its install script: that one only warns about versions. |
| music-metadata | 13.6.3 | reads tags, chapters, cover and length of sound files | MIT, with 9 small packages behind it. In `engine.audiofile` only, in `read-tags.ts` alone; loaded with the first recording. It asks for the bytes that it needs through a `Blob` of ours (`file-as-blob.ts`), so no recording lies in memory. |
| foliate-js | commit 78914ae of 2026-05-01 | lays a chapter out in pages | MIT. No package: copied, see "Copied libraries". Gzipped: `paginator.js` 8.2 KB. |
| libarchive, xz | 3.8.11, 5.8.4 | unpacks RAR and 7z | BSD-2-Clause and 0BSD. No package: compiled by us with Emscripten 3.1.6 to plain JavaScript, 113 KB gzipped, in `packages/engines/src/vendor/libarchive/`; its README says how and why. |

**Hyphens have no library.** The pages say `hyphens: auto`. Chrome divides English words from 55 on and Bulgarian ones from 87 on, also
on Android; Firefox does both, Safari only English (MDN's compatibility data, read on 2026-12-24; tried on no phone, and the test
browser has no patterns). So an iPhone will show a Bulgarian book without hyphens.

**IndexedDB has no library.** `packages/platform/src/storage/indexed-db*.ts` talks to the browser itself. Measured on
2026-12-23, the whole storage module built with Vite and gzipped, without Zod: 2.8 KB so, 32.6 KB with `dexie` 4.4.7 for
the same five operations. The first screen may have 145 KB of script. Like Dexie, our body opens the database again when
the browser says `InvalidStateError`, its word for a closed connection. Unlike Dexie it tries once and not twice, and it
never repeats an opening that failed: that call answers `STORAGE_BLOCKED`, and the next one tries again.

**The fingerprint of a file has no library.** `crypto.subtle.digest` takes all bytes at once and the browsers have no way to
add them piece by piece (their types and MDN's compatibility data 8.1.14, read on 2026-12-23). So
`packages/platform/src/storage/files/sha-256.ts` is our own SHA-256, about 110 MB a second in Node on that day. Its tests hold
it against the published examples, against `crypto.subtle` with bytes cut at random places, and against Node for 300 MB.

**Files are written in a worker,** `packages/platform/src/storage/files/worker/`, with `createSyncAccessHandle`. A file is
written under a random name and then moved to its fingerprint, with `move` of the file handle. That method is in no
standard and in no type of the compiler, but every browser we support has it. Two moves to one name at the same time fail in
Chromium (`NoModificationAllowedError`), so looking and moving happen under one lock for each fingerprint.

## How the workspace is set up

- **The same pnpm everywhere.** On Node 22 and 24 run `corepack enable` once. Node 26 no longer ships corepack:
  install any pnpm from version 10 on. Both ways read `packageManager` and run 12.30.1. To update it:
  `corepack use pnpm@<version>`, which writes the new hash.
- **The same Node range everywhere.** `engines` in `package.json` names it and `engineStrict: true` makes a Node
  outside it stop the install, not only warn. `.node-version` names the one inside that range that CI runs.
- **Exact versions.** `savePrefix: ""` makes `pnpm add` write `1.2.3`. The forge template uses `^` ranges; exact ones
  keep this table true. Our own packages refer to each other with `workspace:^`.
- **Supply chain** (`pnpm-workspace.yaml`): a version must be a day old, its proof of origin may not get weaker,
  dependencies come only from the registry, no install script runs. An exception is one exact version and needs a line
  in `DECISIONS.md`.
- **Packages** are named `@app/<layer>`: private, never published, without the brand name.
- **A package's `exports` points at its TypeScript source**, not at a built `dist/`. Vite, Vitest and lint read the
  source, so they need no build first. `tsc -b` writes only type declarations, into each layer's `.tsbuild/`.
- **One `tsconfig.json` per package**, listing in `references` only the layers it may import. Lint uses the same
  files (`projectService`), so it sees a package exactly as `tsc` does. Four of the six layers are a package each.
  Shell and feature share the package `app/`, so the compiler cannot keep a shell file from importing a feature:
  `pnpm structure` is the only check that keeps that border (see "The structure check").
- **`edge/` is two projects**, `edge/` and `edge/test/`. The shipped one does not list the tests, so the compiler refuses
  a server that imports a test identity.
- **A worker of the browser is a project of its own,** as `app/service-worker/` and the one that copies files: its globals are
  others than those of a page. `packages/platform/tsconfig.json` leaves that folder out, the root one names it.
- **Core has no side effects** (`sideEffects` in `packages/core/package.json`), so whoever imports one constant from a door does
  not ship the rest: the worker that copies files is 2.3 KB so and 9.2 KB, with Zod, without that line (gzip, 2026-12-23).
  A file of core that does something when it is imported would be left out of the app.
- **A failed type-check writes nothing** (`noEmitOnError`): no half-made declaration files are left in the tree.
- **Unit tests** are `*.test.ts` or `*.test.tsx` beside the code, in `edge/test/` or in `scripts/`. A `*.spec.ts`
  file is a browser flow for Playwright and is not run by Vitest.
- **Tests of the built app** lie in `app/test/` and not in `app/src/`. They use Node's modules, so they belong to
  `tsconfig.tools.json`: in `app/tsconfig.json` they would bring the types of Node to the screens.
  `build-off.ts` builds the app in memory and reads which source files each built file is made of: code, workers, style
  files and pictures.
- **Samples for tests** are the package `@app/samples`, among the `devDependencies` of each layer that tests with books
  (`samples/README.md`). It writes its EPUB files itself, because packers differ: with the strategy `Z_HUFFMAN_ONLY` zlib
  looks for no repetitions, so Node 22 and 24 pack the same bytes and one fingerprint in the record stays right. Its door
  gives away no type of Node, which would bring Node into core.
- **The build target is ES2024**, the same as the type-check target, so the checked code is the shipped code.
- **Supported browsers:** Chrome, Edge and Android's WebView from 119, Safari from 17.4, also on the iPhone, Firefox from
  125. `Promise.withResolvers` and `Object.groupBy`, the newest calls of ES2024 that a screen is likely to use, came with
  119, 17.4 and 121. Firefox 125 is a decision (`DECISIONS.md`, 2026-12-23, wave 1, answer 13), taken for
  `Intl.Segmenter`; `core.text` has a rule of its own since W1-12 and does not call it. The styles need less: their size
  containers came with 105, 16 and 110, and Vite writes nested rules out. Read on 2026-12-23 in MDN's compatibility data,
  8.1.14. Tried are the newest Chromium, Firefox and WebKit that Playwright brings, not the oldest ones named here.
  Safari calls no listener of ours in a frame that runs no script (WebKit bug 218086), so `engine.pages` lays a veil over
  the pages there. Playwright's WebKit 27.2 has the repair, no Safari yet (read on 2026-12-24). A test makes the frame of
  any browser as deaf: `makeDeaf` in `tests/e2e/pages/book-pages/frame-input.ts`.
- **`import("./part.ts").then(use, forget)` does not hear a missing style.** Vite moves such a `then` into its own loading,
  behind the styles; when one of those fails, the promise as a whole fails, past `forget`. Found on 2026-12-26 in the built
  files, where a part that is only fetched ahead put a failure on the home screen. Lint refuses the form in the app.
- **Scripts are TypeScript that Node runs directly**, without a build: `node scripts/<name>/main.ts`. Node only removes
  the types, so `tsconfig.tools.json` forbids syntax it would have to translate (`erasableSyntaxOnly`).
- **A script imports our packages through their doors.** The root package has `@app/core` (`workspace:^`) among its
  `devDependencies` and `tsconfig.tools.json` names it in `references`. A script that needs another layer adds both. A door
  may also lead to what lies in no layer, such as `@app/app/server-headers`; there is no module behind it. A test may take a
  file by its path, as the check of the words does with `app/src/modules.ts`; `references` names its layer too.
- **The module plan is type-checked JavaScript.** `docs/architecture/modules.mjs` begins with `@ts-check` and
  `tsconfig.tools.json` allows JavaScript for it, so a layer, a wave or an event that does not exist fails `typecheck`.
- **Size limits in lint** (300 lines a file, 60 a function) do not count blank lines and comments; tests are exempt.

## Browser tests

`pnpm e2e` runs the specs in `tests/e2e/pages`, `matrix` and `shipped` with Playwright; `playwright.config.ts` is its one
settings file. It is not a step of `pnpm verify`, which has to work without a browser; in CI it is the job `browser`.
`tests/e2e/removed` belongs to `pnpm test:removal`, with settings of its own in `scripts/removal/playwright.config.ts`.

**Browsers.** Chromium runs every test, Firefox and WebKit those of `SPECS_FOR_EVERY_BROWSER` in
`tests/e2e/support/run-settings.ts`. `CI` makes the difference: there all three run, elsewhere Chromium alone.
`E2E_BROWSERS="firefox webkit"` names others, `E2E_PORT` gives a run the first of its two ports, so that two can go on at
once; the same file reads both. What a browser cannot do is an exception with its reason in
`tests/e2e/support/exceptions.ts`. How all this works: `tests/e2e/README.md`, "Three browsers".

**Before the first run** on a computer: `pnpm exec playwright install --no-shell chromium`. In a cloud session the
browser is there already, at the path that `playwright.config.ts` names, and nothing may be downloaded. It can be older
than the one that belongs to Playwright (on 2026-12-23 Chromium 158 there and 161 in CI), so CI has the last word.

**A test page** is for a part that needs a real browser and no app around it: a body, a layer. It is one folder in
`tests/e2e/pages/` with `index.html`, its script and its specs beside them, plus one line in `vite.config.ts` there. The
script puts on `window` what a spec may call; a spec opens `/<folder>/`. `storage/` is the example. The pages are built with
Vite, so the tests see the code as it ships.

**A flow through the app** as it ships lies in `tests/e2e/shipped/`; it is the project `shipped`, which builds and serves
the app. `tests/e2e/README.md` describes all three projects.

**A kit in the browser:** the promises are data, so the spec makes one test of each and the page runs it. Playwright gives
each test an empty browser context. One test runs a broken body and expects the failure; without it a runner that runs
nothing would be green.

**What the storage tests do not prove.** They run on Linux only. WebKit there is the engine of Safari and not Safari, so
the "lost connection" on an iPhone is not tried. Nor are a real phone and a power cut (Chromium calls a write kept when
the operating system has it, before it is on the disk). A full disk is a lowered quota. Three failures are played by the
test, because no browser does them on demand: a write that is refused, a transaction that is ended, and a disk that
fills up in the middle of a request.

**What the tests of stored files do not prove.** WebKit gives a private window no private folder, and Playwright opens
private windows. So there each of these tests opens a browser with a profile (`tests/e2e/support/profile.ts`). The WebKit of
Playwright, 27.2, keeps every file there, also one of 300 MB (GitHub, 2026-12-24). The one that Ubuntu ships, 2.52, can read
in that folder but not write: it has no `createSyncAccessHandle`. By the tables of MDN Safari has it since 15.2, but **nobody
has seen Safari itself keep a book,** neither on a Mac nor on an iPhone. The answer to "may we keep this?" is played in every
browser. A disk that is really full and a power cut are not tried.

**`… is already used`:** another run has the port; give this one its own with `E2E_PORT`. When none is running, a run
was killed before it could end its server: end the process that listens there.

## The first screen and the built app

**The styles** are plain CSS. `app/src/app.css` decides the order of the layers once and is linked from the page, so they
wait for no script. A part that opens later imports its own style file; the door of a module never
does, or Node could not load it. `app/test/styles.test.ts` holds what makes a look replaceable: all looks set the same
names, every name that is used exists, every time is 0 for a reader who asks for less motion, and no other style file has
a colour. In a component lint refuses a colour in an attribute, such as `fill`, and the `style` prop; `shell.layers` and
`shell.motion` may use that prop, but not for a colour.

**The first look.** One script of 5 KB (gzip) does run before the first paint: `first-look.ts` of `shell.look`. By the
clock and the time zone it puts `glass` or `dusk` on the page and gives the bar of the phone its colour. The policy allows
no script inside the page, and the app's own script comes too late: a module waits for the whole page, and the browser
paints meanwhile. So it is a file of its own, a script of the old kind behind the style files. The page waits for both.
When it does not come, the page stays in Glass. Most of it is the table of the time zones, `zone-coordinates.json`, from
the tz database (public domain, release 2026e). So that the app does not carry it a second time, this script also stays and
changes the look in the evening and in the morning. What it cannot reach: the screen that a phone shows while an installed app starts has the colour of the web
manifest, which is always that of Glass.

**Plugins of our own** in `app/build/` finish the pages. Each has its tests in `app/test/`, most of them with made-up
builds.

| Plugin | What it does | Fails the build when |
|---|---|---|
| `privacy-pages.ts` | puts the privacy page beside the app in every language; "The privacy page" below tells more | a text is empty or names an unknown fact |
| `first-look.ts` | builds the script of the first look and links it from the app's page; while developing, `/first-look.js` | the script does not build |
| `load-again.ts` | puts `app/src/load-again.ts` before everything else in the page, as a file of its own: "A new version" below | — |
| `start-note.ts` | writes `APP_NOT_STARTED` into `<div id="app">` of the app's page in every language, from the word files | the page has no such place, or a text is missing |
| `security-policy.ts` | puts the policy before everything else in the page: only our own files, and pictures from memory for the books; no inline script or style | — |
| `licence-texts.ts` | writes `third-party-licenses.txt`: each outside package in the app with version, licence and full text ("CI", **Licence texts**) | a package in the app names no licence or brings no text of it |
| `not-kept-note.ts` | adds the not-kept note, the page that stands in for one which is not on the device yet: `PAGE_NOT_KEPT` in every language, a link that tries again and one to the app | a text is missing |
| `later-parts.ts` | `keepLater` names files that are kept only when they are first used: "Kept when first used" below | — |
| `offline.ts` | builds the service worker with the lists of the files it keeps and their SHA-256; what only a sleeping module loads (`sleeping-parts.ts`) is not among them | the files of the first visit weigh more than 375 KB (gzip), all later parts more than 1,200, or those for everybody more than 100; a later part has the name of another, fits no file or shares one, or a script or page outside of it cannot do without it |

**The service worker** (`app/service-worker/`) keeps the app at the first visit, screens never opened and both languages
too, but not the parts of a module that sleeps and not the later parts. It stands behind three rules. A version is kept
whole or not at all: the browser compares each file with its hash, so a release in the middle of the download leaves
nothing. Two versions never mix: each has its own cache, named after what is in it, and a new one waits until every window
of the old one is closed or the reader asks for it. An address we do not have goes to the network; without one, a page
address opens the app, unless a page is kept there. The pictures in `app/public/icons` are not kept: only the phone asks for
them, when it installs the app.

**A module that sleeps** (`app/src/dormant.ts`) is built and published, so that it can wake with one line less. No device
fetches more of it than its manifest: `app/build/sleeping-parts.ts` leaves out of the list what only such a module would
load. Measured with `engine.epub` on 2026-12-23: the kept files grew by 2 KB, and not by the 41 KB of its opener.

**Kept when first used.** A **later part** is a group of files that is large or that few readers need, such as one reading
font. One entry in `app/build/feature-parts.ts`, or a line among the plugins in `app/vite.config.ts`, makes one, `keepLater({ name, files })`; its place in the list does
not matter. The first request for one of its files fetches them all, and the answer waits for that; so a part is what
somebody uses at one time. The rules:

- **Whole or not at all.** The browser puts all files into the store of the part or none, each compared with its hash, and
  the worker asks for every one before it believes the store. When something fails, the reader gets the file from the
  network, and the next use tries again. A download is ended after 30 seconds, because every later use would wait for one
  that stalls; so a part that needs longer is never kept. A device without room is no error, but it costs: after each load
  of the page the first use fetches the whole part in vain, past the browser's own cache, and then the one file.
- **Its store is named after its content,** `…:part:<name>:<hash>`. Two versions with the same part share the store, so it
  is not fetched again, and a version with another part never looks into it.
- **An update brings along what was used.** While a new version is being kept, it also fetches the parts whose name has a
  store on this device and whose content is another one now. When one fails, or stalls until its 30 seconds are over, the
  update goes on without it, and its next use fetches it. Once the new version serves the app, it deletes every part that
  it does not name, or leaves that to a still newer version when one stands behind it already.
- **Used before the worker was there.** On a first visit the page loads its files past the worker. When the worker begins to
  answer, the page tells it which files it had asked for before, each as soon as it is here, and the worker keeps the parts
  among them.
- **Nobody stands before an empty place.** A page of a part gives way to the not-kept note, `PAGE_NOT_KEPT`, at its own
  address. A text shows in the next font of its list. A part of a screen says `PART_NOT_SHOWN`.

What is one: the privacy page, both languages together; "recordings", all that only a listener needs (117 KB), and one for the
opener of each format after EPUB; `app/build/name-chunks.ts` names their files. What is not, although a reader could wait for it (gzip, 2026-12-24):
the two fonts of the app, 66 KB, because nobody writes Bulgarian without the Latin one, which has the digits and the full
stop, and the first run shows every reader a Cyrillic word; the words of the other language, 4 to 6 KB, because the language
can be changed without a connection; the licence texts, 3 KB ("Licence texts" under "CI").

**Known and left so.** Whoever opens the privacy page on a first visit before the worker is there has to open it once more:
that page has no script to tell of it. A reader who has never read the privacy page and has no connection sees the note. So
does one who read it in a release that still kept it at the first visit: what moves into a later part has to be used once
more after that update.

**A new version.** `app/src/shell/layers/app-versions.ts` asks for one at every start, and when the app comes to the front an
hour or more after it last asked; it has no timer, so an app that stays in front does not ask. Once all files of the new
version are here, `shell.layers` shows "A new version is ready" above the pages, never while a book is open. The button tells
the waiting worker to begin. It takes over every window, has each load its page again and deletes the old store. The address
names the screens, so they are open again. The words that window and worker say to each other stand in
`app/src/version-messages.ts` and never change, because they are spoken between two releases.

- **The change takes about a second** in Chromium: it waits that long before it lets a new worker act. When another window
  opens at the moment of the tap, it can take half a minute, because the old worker then counts as busy until it has had
  nothing to do for 30 s (seen after 31 s, also without Playwright). So the button says "Opening…" until the page is gone.
  A window that is opened or loaded again in that time may stay empty until the change is over (seen for a second).
- **A window loaded past the worker** (Shift and reload) has none until its next load, and the browser does not count it: a
  new version begins without waiting for it and has it loaded again without a tap.
- **A window that opens in the very moment of the change** can get its page from the old worker and then belong to none. It asks
  the network for scripts of the old version, gets 404 and would stay empty: that was the finding of W1-05
  (`DECISIONS.md`, 2026-12-23). `load-again.ts` hears of the missing file and loads the page once more, if a worker is
  there to give all files of one version. A browser that still has the old files in its own cache shows the old version in
  that window until the next start.
- **A test cannot hit that moment**, so `tests/e2e/shipped/new-version.spec.ts` plays it: an old page whose files are gone.

**What only a header can say** stands in `app/build/server-headers.ts`: the policy of the page once more with
`frame-ancestors`, the other security headers, and how long a browser may keep each file. The server sends them with every
file of the live app; `vite preview` and the tests in a browser run without them. "Publishing the app" below tells how they
get there.

Not in place: Trusted Types are not switched on. `serviceWorker.register` asks for a trusted address, and that is a policy
of its own.

**Sizes** in the built app on 2026-12-24, gzip, for a new reader's first screen: script 122 KB, styles 6 KB, page 1 KB,
fonts 66 KB. Everybody keeps 283 KB at the first visit, 3 of them the licence texts, and the privacy page when it is first
read. The limit was 300 KB until 2026-12-24 and is 360 KB since the room of the hedgehog (`DECISIONS.md`). While `engine.epub` slept it was 219 KB.
`tests/e2e/shipped/opening.spec.ts` fails above 145 KB of script and above 180 KB for script, styles and page together
(PLAN §9.4). The two fonts are not in the second number: the text is readable without them. English readers load the
Cyrillic one too, 26 KB, because the hidden start note is also in Bulgarian; `font-family: system-ui` on `.start-note`
would spare them that.

**The icon** is drawn once, in `app/public/icon.svg`: the baby hedgehog of the app, line for line, and a test says when one of the
two was changed alone. `pnpm icons:write` makes the PNG files from it with the browser of the tests, also that of the Android app;
run it after a change to the drawing, and count `DRAWING` on in `scripts/icons/icons.ts` and in the manifest: Chrome takes a
new icon for an installed app only from a new address (developer.chrome.com, read on 2026-12-26). The two signs in one colour (`sign.xml`, `ic_launcher_monochrome.xml` in `android/`) are the
outline of its head, drawn by hand from the same lines.

**Tests of the built app in a browser** lie in `tests/e2e/shipped/`, one file per subject. The worker answers before
Playwright's `page.route` does: a test that changes or blocks an answer needs `test.use({ serviceWorkers: "block" })`.

## The English dictionary

`app/public/dictionaries/english.zip` (9.6 MB, 146,906 entries, StarDict) explains English words in English. It is written out of
WordNet 3.1 by `pnpm dictionary:write <folder>`, once for each version of WordNet:

```sh
npm pack wordnet-db@3.1.14 && tar -xzf wordnet-db-3.1.14.tgz # checked 2026-12-25; the folder is package/dict
pnpm dictionary:write package/dict
```

- **Licence.** WordNet may be used, changed and sold for a fee, as long as its notice comes along, and the name of its university is
  not used in advertising. The notice is `english.licence.txt`, and the build puts it among the licences of the app.
- **Ours in it.** WordNet has only nouns, verbs, adjectives and adverbs. The small words, such as "the" and "although", are written by us
  (`samples/src/english/small-words.ts`), and so is the list of irregular forms.
- **Where it lies.** In a browser it is fetched when the reader asks for it, and never with the app (`NEVER_KEPT` in
  `app/build/offline.ts`). In the Android app it is in the file of the app, which it makes 9 MB larger.
- **English–Bulgarian.** We found none with a licence that fits a paid app (2026-12-25). The reader can add one from a file.

## Our own voices

Six Bulgarian voices read aloud beside those of the device: bgmtts3-fast 0.2.0 (https://huggingface.co/monydochev/bgmtts3-fast, read and
tried on 2026-12-31). `engine.narrator` writes a text in sounds and lets three networks speak it, all on the device.

```sh
pnpm voices:bring   # puts the files that the app names into app/public/voices, before a publication and before `build:android`
pnpm voices:write   # makes them anew from scripts/voices/sources.ts and names them in packages/engines/src/narrator/pack.ts
```

- **The files.** Five, 45.2 MB packed: the program that runs networks, the lists of words, and the networks for the stress, the length and
  the sound. Git leaves them out. `pnpm voices:bring` takes them from the live app, and only new ones from their makers; each has to have
  the SHA-256 that `pack.ts` names. After a new version of `onnxruntime-web` run `pnpm voices:write`; a test says so.
- **On the device.** They are a part of the Android app, which weighs about 45 MB more for them (`app-files.ts`); its build fails without
  them. In a browser they are fetched when a reader presses the button, and lie in a Cache Storage of their own (`kept-files.ts`). No
  button deletes them.
- **Licence.** The networks for length and sound are CC BY 4.0, the rest of it MIT. The authors and what we changed stand in
  `app/public/voices/voices.licence.txt`, and the notices of the program in `runtime-notices.txt`; the build puts both among the licences.
  The browser demo of the same author uses espeak-ng, which is GPL. Nothing of it is here, so an English word is read only when the list
  of the package has it.
- **Speed.** Seconds of sound for one second of work, measured by their author on one thread: 1.3 on a Galaxy M32, 2.3 on a Galaxy "S20", 3.6 on
  an "S24", 4.8 on an iPhone 13. `guess-pace.ts` guesses it, and the sheet warns below 2.
- **The policy.** WebAssembly needs `'wasm-unsafe-eval'`. Only the header carries it, which workers go by; the page keeps the stricter one.
- **Checked.** 2,759 texts were written in sounds by the original and by ours on 2026-12-31: 15 differ, by a blank, a scrap of a divided
  word or a rare stress, and one on purpose ("-5 °C" has its minus).

## The privacy page

`/privacy/` in English and `/privacy/bg/` in Bulgarian, beside the app and on its address. The addresses are permanent,
because listings in stores will name them; `privacyPath` in `core.contracts` decides them. The first run and Settings
lead there. Beside it stand the terms of the profile, `/terms/`, and how to delete it without the app, `/delete-profile/`, in every
language too: only headings and paragraphs from `site/pages/`, made by `scripts/public/text-pages.ts`, at `textPagePath`. What
follows holds for all three.

**It needs no script.** It has to open also where the app does not start. `scripts/public/privacy-page.ts` makes it from
the texts in `site/pages/privacy/` and the facts, and `app/build/privacy-pages.ts` hands it to Vite as one more entry.
So the policy, the fonts and the headers are those of the app, with no way of its own for any of them. It is
kept when it is first read ("Kept when first used" above).
Its styles, `privacy-page.css`, take their values from the two looks. Without a script the page cannot ask the clock, so it
shows Dusk where the device is set to dark: `<body>` has that look, and its file counts for such a device only.

**It says only what is true today.** Whoever makes the app keep, send or show to somebody something new changes the
texts in the same commit, in every language, and runs `pnpm public:write`, which gives the page its new date.

| What changes | Who notices |
|---|---|
| a new kind of record | `app/test/stored-kinds.test.ts`: each kind that the app can write has its words under `keptRecords`. Not yet asked of a kind whose storage step waits for the first book ("The lock on storage steps") |
| a kind that the page names and the storage never had | the same test |
| a kind that nobody writes any more | nobody: take its words out of `keptRecords`. A test would also fail where a module is only tried without |
| something kept that is no record, such as a book file or a font | nobody: give it words beside `keptFiles`, as `keptBookFiles` has, in the commit that first keeps one |
| the first module with a personal switch | the same test, which then asks for `personalSwitch`; today nothing can write one |
| an event that becomes a `fact`, now that a feature sends it | nobody: the kind has its words already, and they speak of a change such as a new look. Whoever sends the first `book.…` event adds the books to them |
| a new address the app talks to | nobody. The policy refuses the address until it stands at `connect-src` in `security-policy.ts`, and the comment there names the page |
| Cloudflare switches its network error reports on again (the headers `NEL` and `Report-To`) | `pnpm publish:check`, also at the end of each publication. "Only this" is true only without them |
| what a kind of record holds, a new company, a longer time | nobody: read the page |

**An open fact** is written in square brackets in `app.config.ts`, as `[NAME]`, and our pages use such brackets for nothing
else. `pnpm verify` stays green with one, so
that work goes on. `pnpm publish:app` builds, finds it in a page and stops before it asks Cloudflare for anything
(`scripts/publish/open-facts.ts`). `--dry-run` and `pnpm publish:check` publish nothing and do not ask.

**Known and left so.** Somebody who opens only this page and never the app has no copy for later: a page without a
script cannot start the service worker.

## Publishing the app

The app stands at the address of the platform `web` in `app.config.ts`. Cloudflare hands out its files from a Worker without
any code, `hoglit-app`. After each push to `main` the workflow `.github/workflows/publish.yml` publishes that commit ("CI", the short way).

| Command | What it does |
|---|---|
| `pnpm publish:app` | builds the app, uploads what is new, publishes it, compares every live file with the build, and puts the old version back when one differs |
| `pnpm publish:app --dry-run` | builds the app and prints what would be sent: each file with hash, size and type, and the headers. Asks nobody |
| `pnpm publish:check` | builds the app and only looks: is this commit live, and are two settings at Cloudflare right? Needs no token |

**How it goes** (`scripts/publish/`). The command always builds first, so it never publishes a folder somebody left behind.
It tells Cloudflare the hash of every file and uploads those that are missing there. It remembers which version is live.
Then one request makes the new version and shows it to everybody.

**The files of the versions before** stay for 14 days (`earlier-files.ts`). An app that is open fetches a part when it is first used, and
a release gives about 250 of the 660 files another name. The command takes them from the live address and lists them in
a file beside the app, `"earlier-files.json"`, which the next release reads. They are not proved: one that is missing never holds a release back.

**What it proves.** "Published" is Cloudflare's word. So every file is fetched from the live address: status 200, the same
bytes, the right type, every header, and no `noindex` that the build no longer sends. No answer, whichever it is, may carry
a header that makes the browser report somewhere (`NEL`, `Report-To`, `Reporting-Endpoints`). The page is asked for twice,
as a browser asks and plainly, because on 2026-12-23 the edge wrote an analytics script into it only for browsers. An
address that does not exist has to answer 404, and the address with `http` has to lead to the one with `https`. The edge
gets four minutes to show the new version, the slow answers counted. A charset that is missing in the type is no difference;
`isSameType` says why. Only the first problem is told, one that a setting causes before all others, and the rest are
counted.

**When something fails,** readers get back what they had. Until the upload is complete nothing has changed for them. After
that they can have the new version for up to four minutes or so, before it is found wrong; then the one from before is shown
again. The command looks whether every address answers as it did, also the scripts and styles that only the old version
has, and the page as a browser asks for it. It ends as failed, with the first file that differed and what it answered. When
the way back fails too, it says which button to press. When Cloudflare gave no clear answer and still shows the old
version, the new one may come later: `pnpm publish:app --check` tells.

**A second try is a new upload.** The token that completes an upload is good for one version, so `pnpm publish:app` starts
from the beginning each time. Files that are there already are not sent again.

**A new kind of file** in the build stops the command until it has a type in `scripts/publish/content-types.ts`. **A new
header** is one line in `server-headers.ts`; the live check demands it from then on. **At the launch** take out
`UNTIL_THE_LAUNCH` there and the test that names it: until then the app asks search engines not to list it.

### Without GitHub

When GitHub starts no run, the same command publishes from another computer, with the same checks after it. The full tests
have to be green there first, because no CI has seen the commit. First done on 2026-12-25 from a cloud session of Claude Code.

There a proxy keeps the token and writes it into every request to Cloudflare. That is good for every step but one: a group of
files is sent with a token of its own, the proxy overwrites it, and Cloudflare answers 401. The way round, all with the
hashes and types of `built-files.ts`: put the missing files into a temporary KV namespace, let the Cloudflare connector open
the upload and send the groups, delete the namespace, and run `pnpm publish:app`. It finds every file there, sends none,
publishes and compares. A computer without such a proxy needs only the command and the two settings.

### The two settings

| Name | What | Where on GitHub |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | a token of Cloudflare with one permission, "Workers Scripts: Edit", for this account only | Settings → Secrets and variables → Actions → Secrets |
| `CLOUDFLARE_ACCOUNT_ID` | the 32 signs that name the account | the same page → Variables |

They come from the environment and stand nowhere in the repository. The command, with every option, takes them out of its
environment before it builds, and removes them from every message. That keeps them from being printed by accident. It is no
wall: on Linux a hostile build package could still read the environment with which the command was started. While one is
missing on GitHub, the workflow ends green with a notice. The account's number is no secret: GitHub shows a variable in the
log of the run, to whoever may read the repository.

That one permission reaches every Worker of the account. Since 2026-09-15 a token can be bound to a single Worker, but by
the API description such a token may neither open an upload of files nor ask where an address leads. By the
same description, read on 2026-12-23, attaching an address that leads nowhere yet also needs "Workers Routes: Edit" for the
zone; but on 2027-01-01 the token in use attached `hoglit.com` and `www.hoglit.com` without a complaint. The token in use belongs to the account and
never ends; it published for the first time on 2026-12-23 and is replaced or deleted at Cloudflare under "Account API
tokens".

### What Cloudflare holds that the repository does not

- The address: `app.hoglit.com` leads to the Worker. The command reads this, attaches the address when it leads nowhere, and
  never takes it from another Worker. A new address may need some minutes for its certificate: then run the command again.
- The address of the Worker at `workers.dev` is switched off.
- The mail records of the domain, which this command never touches.
- A configuration rule of the zone, `disable_rum`, for every request: Cloudflare's analytics script stays out of the page.
  `no-transform` in our header forbids it as well.
- The setting `nel` of the zone, "Network Error Logging": off since 2026-12-23, 14:26 UTC. Until then every answer told the
  browser to report failed connections to `a.nel.cloudflare.com` for the next 7 days. A browser that visited before that
  keeps the order, so its last reports can come until 2026-12-30. Dashboard: Network.
- The setting `always_use_https` of the zone: on since the same moment, so `http://app.hoglit.com/` answers 301 and leads to
  `https`. Our header `Strict-Transport-Security` does that only from the second visit on. Dashboard: SSL/TLS, Edge
  Certificates.

The last two belong to `hoglit.com` as a whole, and no publication sets them. The live check asks for what they do. While
one is wrong, `pnpm publish:app` puts the old version back although no file is at fault: correct the setting first.

### Good to know

- **In a cloud session** `fetch` needs the proxy: `NODE_USE_ENV_PROXY=1 pnpm publish:check`. Only the check works here. A
  credential saved for Cloudflare makes that proxy replace the `Authorization` header of every request to Cloudflare,
  also the upload's own token, which is then refused. So the app is published from GitHub.
- **Two commits at nearly the same time:** when the CI of the older one ends last, the older one is published last. The next
  commit repairs that, or run the workflow by hand: it takes the newest commit of `main`.
- **"Re-run" on an old CI run of `main`** publishes that old commit when it ends green, because a repeated run also
  reports `completed` (so GitHub's page reads; not tried). Run the workflow by hand afterwards.
- **An address in `/assets/` that is not there** gets the same header as one that is, "keep for a year", because the rules
  of Cloudflare do not know the status. In the seconds in which the edge changes versions a browser could keep such a 404.
  The service worker asks past the browser's cache; a first visitor in those seconds may have to empty it.
- **Not Wrangler:** its licence, see "The server" below. Nothing here needs a package.

Read on 2026-12-23 in the sources of Cloudflare's documentation, "Direct Uploads", "Headers", "HTML handling",
"Rollbacks" and "Origin Cache Control", and in its API description; in github/docs, "Events that trigger workflows"
and concurrency.

## Publishing the website

`hoglit.com` is the website of `site/`, made by `scripts/public/`. It goes the way of the app, with the same code in
`scripts/publish/`: upload, publish, compare every live file, put the old version back when one differs. What is its own
stands in `scripts/publish/site/`. The same workflow publishes it after the app.

| Command | What it does |
|---|---|
| `pnpm publish:site` | builds the website so that search engines may list it, publishes it at `hoglit.com` under the Worker `hoglit-site`, proves it, and sees to it that `www.hoglit.com` leads there |
| `pnpm publish:site --dry-run` | builds it and prints what would be sent. Asks nobody |
| `pnpm publish:site --check` | builds it and compares it with what is live. Needs no token |

- **`www`** is a Worker of ten lines, `hoglit-www` (`www.ts`): it answers 301 with the same path at the address without `www`. It
  is sent only when the live address does not do that yet.
- **The headers** are in `site-headers.ts`. The pages have no `no-transform`, because Cloudflare compresses nothing that carries
  it. Two things keep its edge from writing into them: the rule `disable_rum` of the zone, and a comment around the page,
  `email_off`, without which it may hide each mail address behind a script. The live check would see either of them.
- **Not** at `workers.dev`: each publication closes that second address, so that search engines find the website once.
- **The two addresses** were attached by the first publication, on 2027-01-01, with the token that GitHub has. The command never
  takes an address from another Worker.
- **The mail** of the domain hangs on other records. No command here touches them.

## The server

`edge/` is one Cloudflare Worker with one D1 database. `edge/wrangler.jsonc` says how it is set, and belongs to no account.

| Command | What it does |
|---|---|
| `pnpm publish:server` | packs the server into one file, publishes it, asks it as a stranger would, and puts the old version back when an answer is wrong. It refuses when the database lacks a migration |
| `pnpm publish:server --set-up` | by hand, the first time and after each new migration: creates the database in the European Union when there is none, applies the new migrations, uploads, attaches the address, closes `workers.dev`, sets the hour of the nightly cleaning. What is there stays |
| `pnpm publish:server --dry-run` | prints the settings and the migrations. Asks nobody |
| `pnpm publish:server --check` | only asks the live server. Needs no token |

**The two settings** are those of the app (above). `--set-up` needs a token that also has "D1: Edit" and, the first time, "Workers
Routes: Edit" for the zone; it is used by hand and lies nowhere on GitHub. Every other publication keeps the database that is
bound already (`inherit`), so the token on GitHub reaches no data of a reader. How many migrations the database has stands
beside it as `DATABASE_STEPS`; that is how a publication without that permission knows whether the code fits.

**`ACCOUNT_KEY`** is a secret of the Worker: at least 43 random signs, made once by the owner in Cloudflare's dashboard (Workers &
Pages, `hoglit-server`, Settings, Variables and Secrets) and kept where the owner keeps passwords. No command makes, reads or prints it, and
a publication leaves it as it is. With another key every reader would be somebody else and find an empty profile. Until it is there
nobody can sign in, and `pnpm publish:server` says so.

**`INVITE_CODE`** is the second secret, at least 12 letters and numbers, made at the same place. Whoever has no profile yet has to write it while
`MOST_READERS` is a number; whoever has one is never asked. Without it nobody new comes in, and everybody else does. Another code there closes
the door behind those who had the old one. With `MOST_READERS` "all" nobody is asked.

**A new column or table** goes live before the code that needs it: `--set-up` with the migration first, then `main`. So a migration only adds.

**When the database is set back** (Time Travel of D1), profiles come back that were deleted since. So in this order, with the Worker stopped:
1. Before it: `SELECT account, at FROM deleted_reader` and keep the answer. The older database does not have the newest lines.
2. Set the database back to the moment T, in milliseconds.
3. For each kept line whose `at` is later than T: delete the account from `profile_record`, `profile_sent`, `session` and `reader`. One whose
   `at` is earlier had deleted an older profile and may have come back since: that one stays.
4. Put the kept lines into `deleted_reader` again, and `DELETE FROM session`: a phone may have been signed out after T. Everybody signs in once more.

**Its tests** run inside `pnpm test`, without a network and without a new package: the SQLite inside Node stands behind
our own interface of D1 (`edge/test/support/sqlite-database.ts`), with the real migrations run on it. Node calls that
module experimental and prints a warning. They prove our SQL, the guards and the routes. They do not prove Cloudflare's
runtime, its bindings, its own limits, or how exactly it counts requests: that is tried by hand, as below.

**Wrangler is not installed here.** 4.177.0 was 9 hours old on 2026-12-22, and 4.176.2 brings
`@img/sharp-libvips-*` (LGPL-3.0-or-later) and calls its own licence `MIT OR Apache-2.0`; `pnpm licences:check` refuses
both. The same packages stand behind `miniflare` and `@cloudflare/vitest-pool-workers` (whose 0.23.0 also asks for
Vitest 4). `@cloudflare/workers-types` has the second licence, so the few types we need are written in
`edge/src/database.ts` and `environment.ts`. It is published without them, through Cloudflare's API
(`scripts/publish/server/`).

**To run it on this computer,** in `edge/`: copy `.dev.vars.example` to `.dev.vars`, then
`pnpm dlx wrangler@4.176.2 d1 migrations apply DATABASE --local` and `pnpm dlx wrangler@4.176.2 dev`. Both stay on this
computer and need no account. Done once on 2026-12-22 with 4.176.2 in a copy of the repository: the migration ran, the
shipped Worker answered 401, a copy with a test sign-in gave the own record and hid the other one, 65,537 bytes were
refused with 413, and the 121st request within a minute with 429. Again on 2026-12-23: a body that never ended got 504
after 10 seconds.

## Copied libraries

`libarchive` is compiled and not copied, so it has no `original/` and no `CHANGES.md`: its files are used as they are, and the ids in its
`source.json` hold them. What follows is about a library whose code we change.

`foliate-js` has no releases, so one file of one commit lies in `packages/engines/src/vendor/foliate-js/`. Its `README.md`
says what each file there is, who may import it, how to change something and how to take a newer commit.

- **What is kept is the original and our changes**, not a file in which nobody can tell the two apart: `original/` holds the
  files of the author, `CHANGES.md` each change with its reason and its lines as a `diff`. `pnpm copied:write`
  (`scripts/copied-libraries/`) makes the files that the app uses from both.
- **Two proofs, in `pnpm test`.** Each original has the id that Git gives to the author's file (`source.json`), so everybody
  can compare it with his repository. Each used file is its original with these changes and nothing else.
- **Why no patch files:** they find their place by line numbers and neighbours, and `git apply` may put one a few lines off
  without a word. Here the lines have to stand in the file exactly once, and the reason stands above each place.
- **Free from our rules** on lint, format, size, TSDoc, cited files and dead files is every `.js` file in the folder of a
  copied library, and nothing else. What we write there is TypeScript or Markdown, and a `.js` file that is not the author's
  fails the tests.
- **The types are ours,** `paginator.d.ts`, and hold only what we call. `declared-names.test.ts` asks the copied code
  whether it has each name, and does not compile while a declared name is missing in its lists; whether a type is right,
  only reading tells. `packages/engines/tsconfig.json` sets `skipLibCheck` to `false`: the base setting passes over every
  declaration file, ours too, and a misspelt type in one would then behave like `any`.
- **Another library to copy** gets a folder of the same form beside it, and a line under `libraries` for each file that is
  imported ("The structure check"); `scripts/structure/copied-library-imports.test.ts` lists what is open. The proofs,
  licence list and licence texts find it by themselves.

## How `pnpm verify` grows (order: PLAN §8)

`generate → public:check → lint → typecheck → test → docs:check → structure → build`

| Step | Added by |
|---|---|
| generate | T-13, in place: `pnpm generate --check` |
| public:check | T-20, in place; the website itself is built by the build step |
| lint, typecheck, test, build | T-02, in place |
| structure | T-04, in place; T-05 added the rules between modules |
| docs:check | T-14, in place |

Formatting is part of the lint step (`eslint` and then `prettier --check`), so a badly formatted file fails
`verify`. PLAN §8 names no step for it; lint is where a reader expects it. `pnpm format` repairs the files.

## The generator

`pnpm generate` (`scripts/generate/`) writes `docs/MODULES.md`, `EVENTS.md`, `DATA.md`, `ERRORS.md`, the data of
`docs/architecture/mind-map.html` and the two marked blocks of `docs/ARCHITECTURE.md`. `pnpm generate --check` writes
nothing and fails when one of them is stale.

- **A module joins by itself:** every `module.ts` in the folder of a layer is one. Its door, the `index.ts` beside it,
  must export the manifest under its id in camel case (`feature.notes` → `featureNotes`); a kind of record is any export
  with `keeps`.
- **It runs the code.** Node loads each door as it is, so nothing a door imports at its top may be a style file, or a JSON
  file without `with { type: "json" }`. A `.tsx` may be: the script calls `loadTsxFiles()` of
  `scripts/shared/load-app-code.ts` first, because Node cannot read JSX.
- **Planned and built make one list.** A built module is shown from its manifest and `core.entitlements`, a planned one
  from its line in the module plan, `modules.mjs`. Where both exist they are compared field by field; `slot` is not,
  because the plan says in words what the manifest says in names.
- **A slice is no contradiction.** A manifest may lack needs and events that its line names, and `MODULES.md` shows
  them as "Still to come". One that the line does not name fails. When a wave ends, raise `FINISHED_WAVES` in
  `modules.mjs`: from then on a module of that wave that still lacks something, or is not built at all, fails too.
  `core.contracts` is not compared: every module uses it for its manifest, so `needs` may name it or not.
- **The rules of the plan:** every need exists, points down and is not built later, no circle, every event has a sender
  and a listener, every core and platform module is used, except the two that `module-rules.ts` names with the reason.
  A manifest has no need or event beyond its line, so they hold for the code too.
- **A listener can wait for its sender.** `shell.recorder` is finished in wave 1 and hears `note.changed`, which nobody
  sends before wave 3. Its line says so in the words the plan uses for everything that comes later:
  `'note.changed from wave 3'`. A finished wave does not miss a listener with such a **wave mark**, and misses one
  without it. The mark has to name the wave of the first sender. A missing mark fails at once, long before the wave
  ends, and one that stays fails as soon as its wave is finished: remove it, and the listener is due. The manifest may
  have the listener earlier; it never has a mark. `needs` and `emits` have no marks: what a module uses is never built
  later, and what it sends it can send when it is finished.
- **What an event carries is not in `EVENTS.md`,** which links to `events.ts`: a payload is a type and is gone when the
  code runs.
- **A failure without words** says "not written yet" in `ERRORS.md`. That is no failure of this command.

A new document is one line in `DOCUMENTS` (`documents.ts`) and the function that writes it. A page with a generated
block that is not Markdown, like the mind map, is also read in `main.ts`.

## The lock on storage steps

A device can hold records of any version, so a storage step that has run on one must do the same for ever. For each released
step `packages/platform/src/storage/released-steps.json` holds the SHA-256 of its code and of its saved copy.
`scripts/released-steps/release-record.test.ts`, a part of `pnpm test`, compares them. It asks neither Git nor the network.

- **Who records, and when:** whoever writes the step, as the last thing before it goes to `main`, with `pnpm
  steps:record`. Forgetting is red: a step that is not in the record fails. Only a draft of `pnpm new:piece` does not, as
  long as it has its TODO and its saved copy is still `{}`. The command refuses a step with a TODO left in it or without a
  saved copy.
- **Every step is seen:** the lock knows a step by the name of its file, `NNN-<what-it-does>.ts`. The test
  compares these numbers with `STORAGE_STEPS`, the list that the app runs.
- **The one exception** is the list `waitForFirstBook`: steps whose kinds nobody can write before the app opens a book,
  such as `004-books`. They reach `main` and may still change. When a format engine leaves `DORMANT` (W1-30), the test is
  red until the list is empty and they are recorded; then the privacy page has to name their kinds too. That was on
  2026-12-24, and the list stays empty. A kind that is
  written without a book does not belong there. `fact` is one: it also holds `look.changed` (W1-41). So it has a step of
  its own, `005-facts`, apart from `006-sessions`, and was recorded at once, before anybody writes one. The privacy page
  names it since `shell.recorder` is there.
- **A changed step** is red with the way out: put it back and write a new step. The command records no line
  anew. A step that was never on `main` may change: remove its two lines and run the command again.
- **A step brings no code of another file,** because a change there would change the step unseen. Types are fine.
- **What it cannot see:** somebody who changes a step and its line in the record together. The record is a file
  of its own so that a review sees a changed line in it; only new lines are right.

## The documentation check

`pnpm docs:check` (`scripts/docs-check/`) compares what people wrote with what is there. PLAN §7.3 lists what it holds
and what other commands hold. It shares the reading of files, the form of a rule and the report with the structure check:
each finding is one line, and every finding stops `verify`.

**Where it looks for a cited file, section or decision:** Markdown without its blocks of code, and the comments of source
files, YAML, SQL and JSONC. Texts in code, such as a failure message or the name of a test, are not read. Nor are HTML,
style files and other settings. The rules about cards, exports and the glossary also read the manifests, the doors and
every exported name.

| To name… | Write | Not judged |
|---|---|---|
| a file or folder | its path from the root, or its end if that says enough: `storage/port.ts`; with `./` or `../` it starts at the folder of the text. In backticks a line (`:12`), an anchor or a § may follow, and the path may be part of a command | the forms below the table |
| a file still to come | the same, when the "Files:" line of its task has it (PLAN §12, or the list of its wave, WAVE-1 §3), with its full name: of `ui/*` only the folder may be named. A link has to lead somewhere today | a file that such a line names and its task never wrote |
| a file of another repository | the same, with a line in `ELSEWHERE` (`path-rule.ts`) | |
| a section | the document (its name, a link to it, or either in bold), then § and the number, or a comma and the title in quotes. More numbers may follow, each with its own § | § without a document before it; the 9 of "§7–9"; a title in brackets, or a second title; what follows `#` in a link; any other form |
| a decision or a task | its id; or `DECISIONS.md`, named or linked as above, then a comma and the date or the task its entry begins with | a name in quotes that only looks like an id, such as "S24"; an id that touches a `/` or a hyphen, as the second of "A1/A9" and both of "A1-A9"; the ids of `SPEC.md`: S-072, AC-76, DEF-12; any other form |

**A path is not judged** when it begins after a quote, has an open part such as `<name>`, `*` or `NNN`, or is written by a
build. Nor is a text that looks the same as something else:

- a folder whose path does not begin at the root: `platform/storage` looks like the package entry `zod/mini`;
- the end of a path that has another ending than a source file, a document, a style file or settings: a picture, or `.js`,
  because Node.js is no file;
- in a command, a name without a `/`: `node main.ts`; and a path that touches a sign of the command, such as a bracket.
  A comma, a semicolon or a line behind it does no harm.

**To keep in mind:**

- **A short name can hide a loss.** `index.ts` is found as long as any folder has one. Write the longer path where it
  matters.
- **The task list of the next wave** is `docs/WAVE-<n>.md`, with a heading `### W<n>-01 · …` for each task: its tasks
  and their files are known by the name of the document alone.
- **A new document that is never rewritten** joins `HISTORY` in `documentation.ts`: its files and sections are then free.
- **A new rule** is one constant of the type `DocsRule` and one line in `rules.ts`, with a test beside it. The headings of
  a card stand in `CARD_HEADINGS` (`card-rules.ts`); a test compares them with PLAN §7.2.

## The public layer

One command, `scripts/public/`, writes everything that people outside read about the app from the facts file,
`app.config.ts`, and the texts of the pages in `site/pages/`.

| Command | What it does |
|---|---|
| `pnpm public:write` | writes the kept files: the head of `README.md`, `store/<language>/`, `site/change-dates.json`; removes a `.txt` file in `store/` that nothing makes any more |
| `pnpm public:check` | writes nothing, and fails when a kept file is out of date or not needed any more, or a store text is over its limit |
| `pnpm site:build` | the check, and then the website into `site/dist`, hidden from search engines; `pnpm build` runs it |
| `pnpm site:build --public` | the same website, open to search engines; only for a release that Moni has approved |

- **A platform changes in one line.** Set its `state` in `app.config.ts` to `available` and give it an `address`: the
  link appears, the sentence "nothing can be installed yet" and its question leave, and the structured data get their
  offer for this platform. Then `pnpm public:write`. No test depends on today's states. The other texts say "will" and
  are written again for the launch.
- **A new page** is its texts in `site/pages/`, a function in `scripts/public/` that returns it, as `home-page.ts` does,
  and one line in `PAGES` (`surfaces.ts`). The files, the days of the last change and the sitemap follow from that list.
  The page gives its head a title, a description and structured data of its own. `llms.txt` tells what the home page
  says and does not follow the list.
- **A text names a fact in braces**, such as `{name}` or `{books}`. A fact typed out in `site/pages/` fails a test; a
  brace without its partner, an unknown name or an empty text stops the command.
- **Movement hangs on one value,** `--motion` (`site/styles/alive.css`): `on`, or `off` for whoever asked the computer for less. A style that
  moves something stands in `@container style(--motion: on)`. The button of the calm page sets the value again.
- **The home page has the one script,** `site/motion/steps.ts`: a light push of the wheel, the touchpad, a finger or a key leads to the next
  picture, and the page stops there. The stops are the elements `.stop` (`site/styles/stops.css`). `scroll-snap-type` cannot do it: it leads
  one notch of a wheel back to the nearest stop, and Chrome 158 snaps again after every layout, so that moving waves pull a swipe back.
  Vite packs the script (`scripts/public/bundle-script.ts`), and only a page that has one may run one (`script-src 'self'`).
- **What Pro gives is not on the website** while nothing is sold: it says only what a reader can do today.
- **The day of the last change is real.** `change-dates.json` keeps a fingerprint of the words of each page. The page
  and the sitemap get a new day when a word changes, also in the text of a picture, and not when only the markup or the
  data for machines does.
- **The website has no look of its own:** colours, corners, spaces and letter sizes come from `design/tokens.css` and the
  day look `glass.css`, or stand in `site/styles/values.css`. A test refuses any in another file, and an unknown name.
- **`llms.txt` has one heading above a list,** the list of links: its format allows no other, and `seo-check` holds that.
  The headings of the page are lines in bold there.
- **The pictures** in `site/pictures/` come from the approved drawing of the hedgehog and are kept as files.
  `share-<language>.png` (1200 × 630), the picture of a shared link, shows the name and the two lines of the home page:
  whoever changes those draws it anew. `scan.svg` is the address of the web app as a code for the camera; it is drawn anew
  when that address changes.
- **The forge's checks run by hand** until the site has an address, on `pnpm site:build --public`. `seo-check` needs
  `--site`: its strict mode is for apps in English only. Both read `https://hoglit.com`, so while the site is local a
  preload has to send their `fetch` to a local server.

## The structure check

`pnpm structure` (`scripts/structure/`) reads every import with the TypeScript parser and holds the table of PLAN §2 and
the rules between modules (§3, §4). Each finding is one line: the rule, the file and line, the import, and what to do.
Every finding stops `verify`; there are no warnings. Tests in a layer obey that layer; a test outside them (`tests/`)
may import anything.

**A module** is a folder with a `module.ts`. The check reads the `id` and the `needs` there without running the file, so
both are written as plain texts. In `app/src/shell` and `app/src/features` every file is in a module. In the other layers
a folder that modules share, such as `edge/src/routes`, is none and has no `index.ts`.

| Rule between modules | What it holds | Tests |
|---|---|---|
| a manifest for every module | no file of shell or feature, no `index.ts` and no named door into a layer outside a module; the id is `<layer>.<folder>`, and no other module has it; no module lies inside another | obey |
| module doors | inside one package, another module is entered by its `index.ts`; between packages, "package doors" holds | obey |
| separate features | nothing in one feature's folder imports from another's | obey |
| needs | a module imports only modules named in its `needs`. `core.contracts` may be missing when another need stands there | free |
| bodies | a door `./<module>/<name>` of `packages/platform` is imported only by `app/src/main.*.ts` | free |
| kits | a door named `kit` leads into a folder `test/`; "test code" then keeps it out of what ships. The kit of a shell module gets its door in `app/package.json`: `"./shell/layers/kit"` | — |
| host folders | what ships imports an outside library only where `libraries` allows it | free |

**Settings:** `structure.config.json`. An unknown key or layer name is refused.

| Key | Holds | Change it when |
|---|---|---|
| `layers` | name, folder and allowed layers of each layer | a decision changes PLAN §2; `layers.test.ts` holds the same table and has to follow |
| `noLayer` | files and folders in no layer: they may import every layer; no layer may import them, but the tests of a layer may import `samples/` by its door | something new builds, checks or starts the app |
| `entries` | files that a page or a command starts, so no import leads to them | a new command in `scripts/` |
| `documents` | the most lines `AGENTS.md` and `STATUS.md` may have | — |
| `libraries` | each outside library that ships → the only places that may import it; one folder, except for the three of PLAN §4 and the zip reader, which has two. With a longer name, `@zip.js/zip.js/lib/zip-core-custom.js`, only this part of the package is open. A copied library stands there by the paths of its files | a package is added to what ships, or a library copied |
| `awaited` | a finding about a whole file, never about an import, with what settles it, a task or a drafted module: it is printed as `WAIT` and fails nothing | a file is written before what uses it; `pnpm new:module` writes the line for a server module, which no route imports yet. When the finding is gone the line itself fails until it is removed |

**A new rule** is one constant of the type `Rule` and one line in `scripts/structure/rules.ts`, with a test beside it.

**Test code** is a file named `*.test.*`, `*.spec.*` or `*.fixture.*`, and everything in a folder `test/`, `tests/` or
`e2e/`, data too. Code that ships may not import it; the settings of a tool, `*.config.*`, may, because they do not
ship. A file that only tests import is dead. So whatever only tests use, a kit for example, lies in such a folder. The
package `samples/` is test code as a whole. It lies in no layer, and yet the tests of a layer may import it, by its door
only.

**Left to lint,** which knows what a name stands for and shows the finding in the editor: `export *`, the browser, Node's
modules, the clock and random numbers in core, and `/// <reference … />` in every file. Core uses no `Date` at all, not
even `new Date(value)` or a `Date` as an argument: its day and hour depend on the time zone of the device. Core also uses
no `declare` and no later `import("…")` but that of its own word files: both would hide such a name from lint. Types for
a whole package are named in its `tsconfig.json`, under `lib` and `types`. `scripts/lint.test.ts` holds these rules.

**Broken on purpose:** `tests/structure/*.fixture.ts` break one rule each, and `fixtures.test.ts` expects the exact
line. They are in no `tsconfig.json` and in the `ignores` of lint, and nothing imports them, so type-check, lint and
build never see them; Prettier does.

**What differs from the forge's `structure-check.mjs`** (read 2026-12-22, commit `5d22acb`, 2026-11-18):

| The forge's script | Here |
|---|---|
| finds imports by text search | the TypeScript parser, so also Vite's `import.meta.glob`; an import type is known as a type and closes no circle |
| `@app/platform/storage` and an import of `edge` pass unseen | a package is known by its name, whatever follows it |
| does not know `exports` | an import by name has to use a door; a door is one named file, without a pattern |
| ignores a name it cannot resolve; follows `paths` of a tsconfig | such a name fails: a short name would hide the layer |
| skips imports inside one layer | the modules in it are kept apart |
| prints warnings | everything fails; what has to wait is named with its task |
| ignores a file between two layers | it fails: through `app/src/<helper>.ts` the shell could reach a feature |
| asks a feature to import the shell by package name | a path is right inside one package |
| takes every `index`, `main` and script as an entry | only the doors in a package's `exports`, tests, tool settings and `entries`; the `index.ts` of a module in `app/` that nobody imports is a dead file |
| takes a file for alive when only its own test imports it | such a file is dead |
| finds `export *`, `document` and `window` by text search | left to lint |
| counts every line of a source file | left to lint (`max-lines`), which does not count comments |
| looks for `app.config.ts`, `CHANGELOG.md` and other files of a forge app | not taken over: several of them come with later tasks, some never |

**What it does not see:** which files a pattern of `import.meta.glob` matches. Only the folder of the pattern is
judged: a file loaded only that way is called dead, and a circle or a test behind it is missed, so write a list of
imports instead. Also `@import` in style files, `vi.mock("…")` in tests, an import inside a text that is run later; a need
that no import uses; what comes through the door "." of a package (`@app/core`, `@app/platform`, `@app/edge`), which
belongs to no module; a folder in `packages/` or `edge/` with neither `module.ts` nor a door, which counts as shared; and
a body without a door of its own that an `index.ts` gives away, so every body gets its door.

## The scaffold commands

`pnpm new:module <layer.name>` and `pnpm new:piece <socket> <name>` (`scripts/new-module.ts`, `new-piece.ts`) write a
first draft: the files, and each line that has to stand elsewhere. A draft passes `pnpm verify` and is not finished. It
says so twice: with a `TODO(<its name>)` wherever the author has to think, and with a todo test that every `pnpm test`
counts. Nothing is overwritten, and a refused command leaves the repository as it was, also when the disk refuses a file
halfway.

**A module** needs its line in the module plan, `docs/architecture/modules.mjs`, first; a new one is a decision. From that
line come what it does, its wave and what the reader notices without it. Its needs, events and slots stand as TODOs beside
their fields, because a manifest says only what the code does, and a draft uses nothing but `core.contracts`.

**A book format** lies one folder deeper than other engines, has words for its readers, and is asked for its opener. The
command knows it by its name in `BOOK_FORMATS` (`scripts/shared/module-folders.ts`); the recipe "A book format" leads
through the rest.

**`MODULES`** in `app/src/modules.ts` is in the order platform, engine, shell, feature, and by the alphabet within a
layer. The command puts a new line after the last one that belongs before it and moves no other. It reads the file with
the TypeScript parser, so comments and line breaks are free, but the list has to be written out: `const MODULES = […]`.

**A new socket** is one file in `scripts/scaffold/sockets/`, like the ones there, its templates in
`scripts/templates/<socket>/` and its line in `sockets.ts`. The command then lists it, and both tests below draft a piece
of it called `made-up`. What the kit of the socket runs on is named in `commands.test.ts` when it is a list, like the
routes.

**A new layer** is a row in `scripts/scaffold/module-layers.ts` and one in `scripts/shared/module-folders.ts`; the compiler
asks for both. **A new field of a manifest** is a `FieldGroup` in `module-layers.ts` and its writer in
`module-manifest.ts`.

**Templates** lie in `scripts/templates/`, as `.txt`: each imports what lies beside the finished file, so no tool could
follow it where it is. `{{name}}` is filled in, a name without a value stops the command, and Prettier formats the
result.

**The proof** is a copy of the repository with a draft of a module in every layer and of a piece for every socket.
`scripts/scaffold/commands.test.ts` runs lint and the tests on what was written, and the type-check, the structure
check, the documentation check and the build on everything: about 20 seconds, inside `pnpm test`. `pnpm test:scaffold`
runs the whole of `pnpm verify` there; on CI `pnpm test:recipes` does the same at its end, without the pieces that a
recipe has drafted already. In the copy `commands.test.ts` is empty; it would otherwise copy itself without end.

**One card needs a free line.** A drafted body adds a line to the card of `platform.storage`, so that card may have 39
lines and not 40. With 40 the documentation check passes here and fails in the copy, so `commands.test.ts` turns red.

## The removal test

`pnpm test:removal` takes each module that can be switched off out of a copy of the repository, one at a time, and runs
four checks there: type check, build, unit tests, and in a real browser the start of the app and every screen that is
left (`tests/e2e/removed/screens.spec.ts`). The id of a module is a plain text to the compiler, so when code asks for
one by its id, only the running app shows that it is missed. `pnpm test:removal <module id>` takes one,
`--tonight` the three whose turn it is: each takes four minutes at GitHub, and all of them half an hour. The nightly run does that. The modules come
from `MODULES`, so a new one joins by itself. The report says for each module what was removed; at the first check that
fails it prints what the check said and what to do, and goes on with the next module.

**A removed module is a planned one again.** So everything goes that came when it was built, and nothing else:

| Goes (`scripts/removal/plan-removal.ts`) | Stays, and why |
|---|---|
| its folder | its line in the module plan and its rows in the generated documents: they say "planned" again after `pnpm generate` |
| its import and its line in `MODULES` | its row in the Free/Pro table: eight modules have one before they are built, and the website has a sentence for each row |
| the doors of its package that lead to it | its events: a contract, and the plan names them |
| its rows in `ERROR_CODES`, because their words lie in its folder | every storage step: what a reader has stored outlives the module |
| browser tests with its name: `tests/e2e/pages/<name>/`, `<name>.spec.ts`; those with its whole id, `<module id>.spec.ts`, always | its line in `DORMANT`: the registry ignores a module that is not there |

**A name in two layers**, such as `engine.player` and `feature.player`, says of no browser test whose it is. Then only the
tests with the whole id go, so give a test of such a module its whole id.

**To remove a module for good**, take out by hand also its line in the module plan, its row in the Free/Pro table with its
sentences on the website, and the events only it sends. `pnpm generate` and `pnpm public:write` name most of what is left
over. The storage steps stay for ever.

**A module that others need** is not tried: without it the registry refuses to start them. The report says `SKIP` and
names them. When one of them can never be off, it says `FAIL`: then the module it needs could never be off either.

**Not covered yet:** what breaks only after a tap on a screen and has no unit test. The body of a platform module, which a
composition root imports and `AppBodies` names: the plan has two such modules with a switch, `platform.analytics` and
`platform.ads`, and neither is built. The first will be red at the type check, and its task adds those lines to
`plan-removal.ts`. Modules of the server are not in `MODULES`.

**Time.** 26 seconds a module on a computer with four cores that were busy, 20 of them for the unit tests. When the
nights become long, look at `COSTS.md`, then raise `timeout-minutes` in `nightly.yml` or let each night take a part of
the modules.

## The recipes

`pnpm test:recipes` (`scripts/recipe-test.ts`, `scripts/recipes/`) follows every recipe of `EXTENDING.md` in one copy of
this repository. It reads the document itself; how a recipe is written stands at its top. For each recipe it does the
steps, runs the proof, and then goes back and leaves out each step that a claim under "Forgotten" names: the command has
to fail with those words. A recipe stays in the copy for the next one, unless it has a part "By hand". At the end one
draft of everything that the scaffold commands write is added, and `pnpm verify` runs on it all. `pnpm test:recipes A
look` tries one recipe, only follows those before it, and leaves out `pnpm verify`.

**Time.** About a minute for the recipes and 40 seconds for `pnpm verify`, on a computer with four cores; twice that when it
is busy.

**A red recipe** names itself, the step and what was wrong there. Most often a line that a block shows as "there already"
has changed: bring it up to date in the document. A claim is red when the check behind it became weaker, or says it in
other words.

**Nothing is skipped.** A block in another form or outside the recipes, a claim that is not read, a part or a name that is
there twice: each is an error, because a reader would follow what nobody has tried.

**No socket is forgotten.** Before the copy, the command compares PLAN §4 with the recipes. Each row has a recipe of the
same name, or a line under "What comes later" with the module that brings it. When that module has its folder, the line
is an error and the recipe is due. A recipe without a row is an error too: nobody would miss it later. Each socket of
`pnpm new:piece` has to be used by a recipe. This comparison is not in `pnpm verify`, because the first draft of such a
module could then not pass it, which `pnpm new:module` promises.

**A new recipe** needs no line of code: a heading of the third level and the same parts as its neighbours.

## CI

`.github/workflows/ci.yml` runs on every push to every branch. It needs no secret and may only read the code. It does
not run on `pull_request` as well: a pull request shows the checks of its newest commit, which the push already ran,
and each run costs minutes (`COSTS.md`). A fork has no push here, so `pull_request` is added when forks come.

| Check | Runs | Red means |
|---|---|---|
| `verify` | `pnpm verify`, then `pnpm licences:check` and `pnpm audit` | the step tells: the code is not right; or a package may not be used, or has a known weakness |
| `browser`, in six parts | `pnpm e2e` in Chromium, without the tests marked `@at-night` or `@real-library` | something does not work in a real browser, or works only sometimes: there is no second try; or an exception is no longer needed |

**A commit is checked once.** It is checked on its branch, and `main` then moves to the same commit. So on `main` the
job `passed-before` first asks GitHub's API: did CI pass on this commit, in a run that a push to this repository
started? After a yes the other jobs are left out, the run is green after a minute, and `Publish` starts as always. After
a no, or no answer, everything runs. A branch leaves the question out: it would cost each new commit a minute.

**So `main` is moved forward to the commit of the branch:** `git push origin <branch>:main`. The merge button of GitHub
makes a new commit, whichever of its three ways is chosen, and that one is checked in full (github/docs, "Pull
request merges", read on 2026-12-23).

- **Why not a mark in the cache,** as at night: a run reads the caches of its own branch and of `main`, so `main` never
  sees one that a branch wrote (github/docs, "Dependency caching", read on 2026-12-23).
- **Nobody can plant a yes from outside.** A pull request from a fork starts runs of the event `pull_request`, or of
  `push` in the fork's own repository; both are refused, by the question and by the check of the answer. Who may push
  here could change `ci.yml` on a branch, but then `main` would get that same file: the question is about one commit,
  with all in it.
- **To check a commit of `main` again** in full, use "Re-run all jobs" on the run of its branch. The run of `main` would
  only find that one. `pnpm audit` asks the registry of the day: on `main` its answer is as old as the run of the
  branch.

**On Friday nights** `.github/workflows/nightly.yml` checks on `main` what nobody waits for by day (2026-12-24: publishing took more than
half an hour, and a fault that only Safari has held back every reader). A red night is repaired the day after.
Whole, it takes about 2.5 hours; 33 hours a month are free for the whole repository, so it runs once a week and not every night. What
it does in Chromium also runs here: `pnpm e2e --grep @at-night`, `pnpm test:removal`, `pnpm test:recipes`.

| Check | Runs | Red means |
|---|---|---|
| `removal` | `pnpm test:removal` | something uses a module which can be switched off, so it cannot be removed any more |
| `screens` | `pnpm e2e --grep @at-night` | a screen fails in a look, a language or a window that a push does not see, or pages turn less smoothly |
| `library` | `pnpm e2e --project shipped --grep @real-library` | a free recording no longer comes from the real library into a browser, or the library rests: look at it in the morning |
| `browsers` | `pnpm e2e` in Firefox and WebKit, each by itself | readers of these two may meet the fault already |
| `scaffold` | `pnpm test:recipes`, which also does what `pnpm test:scaffold` does | what `pnpm new:module` or `pnpm new:piece` writes does not pass `pnpm verify`; or a recipe of `EXTENDING.md` does not work, or is missing |

A commit that passed all of it is remembered under its hash in GitHub's cache and is not tested again; a red one is tried again
the week after, or by hand from the Actions tab. It blocks nothing, so it is not in the
rule on `main`. GitHub writes about a red night to the person who last changed the `cron` line, when that account has
notifications on; it runs only what is on `main`, may start late, and drops a run when it is very busy. Read on
2026-12-23 in github/docs, "Events that trigger workflows" and "Notifications for workflow runs", and in `action.yml` of
actions/cache v6.1.0.

**The way of a change to the readers: the short way, while the app is being built up** (decided by the owner on 2026-12-27; before
the app is opened to readers the long way comes back, in which `main` gets only what CI has passed on a branch).

1. On the own computer only what is quick: the types, the rules of the structure and of the documents, and the tests of what was
   changed.
2. Push to `main`. `publish.yml` builds and publishes at once, and `android.yml` puts the file for the phone under "Releases": both
   within a few minutes. A change of the look is shown to the owner as a picture before that, and waits for the yes.
3. `ci.yml`, `recipes.yml` and the emulators of `android.yml` run beside it on the same commit and block nothing. What they find is
   repaired with the next change, and nothing new is begun while one of them is red for a known reason.

What the short way never leaves out: a released step of the storage is not changed, no book of a reader is lost knowingly, nothing
is sent without a sign-in, the page on privacy is true, and no secret is in the repository.

A repair of a weakness is still not pushed before it may go out, because everybody can read a branch.

**After each push to `main`** `.github/workflows/publish.yml` publishes that commit ("Publishing the app"). Red means that readers
still have the version from before, unless the log says otherwise.

**The browsers of CI** belong to the installed Playwright. Chromium is the whole one (`--no-shell`). Its small one, the
headless shell, has no back/forward cache, so a test of Back fails there (seen in CI on 2026-12-23). The browsers are
kept in GitHub's cache under Playwright's version and their names: add a browser to both the key and the
`install` step of `.github/actions/browser`, our own action for every job that opens the app, by day and at night.
System libraries are installed at every run; that step may take 5 minutes.

**Few jobs, because each is paid up to a full minute** (`COSTS.md`), and each begins with the same 10 to 20 seconds of
set-up. So licences and audit are steps of the job `verify`, and the drafts of the scaffold are checked by the `pnpm verify` that ends
the recipes. Chromium is in six parts since 2026-12-27: the
repository is public, so minutes cost nothing, and the answer comes after about five minutes instead of twelve.

**Every processor runs a test on GitHub.** Its computers for a public repository have four, and by itself Playwright uses half
of them. The tests wait more than they compute.

**Why licences and audit are not in the command `pnpm verify`.** PLAN §8 fixes its steps and names neither. `pnpm audit`
asks the registry, so its answer changes while the code does not; `verify` has to work offline and give the same answer
twice. The licences change only together with the installed packages, so they are checked beside the audit.

**The audit** covers build tools too and fails on a finding of any severity; the forge template looks only at shipped
packages and only from "high" up. Nearly every outside package here is a build tool, so that would check very little.

**Licences.** After adding, updating or removing a package run `pnpm licences:write` and commit `docs/LICENCES.md`; a
stale file fails the check. A Dependabot pull request for npm is therefore red until someone does this on its branch.
Allowed licences and the exceptions accepted by name: `scripts/licences/policy.ts`. The exceptions are for building
only: the check also reads the list of what ships (`dependencies`) and refuses them there. Binaries for other systems
than the one the check runs on are not installed there, so their licence is not read.

**Licence texts.** The list says what may be used; the texts have to go with what is given away. MIT, Apache-2.0 and
OFL-1.1 all ask for it. So each build writes `third-party-licenses.txt` (`app/build/licence-texts.ts`). It takes the
packages from the files that are really in the app: scripts, workers, style files, fonts and pictures. Nobody keeps a list.
`pnpm publish:app` serves it as plain text beside the page.

- **It is kept for use without a connection,** and at the first visit: the app on the device is the copy that the licences
  speak of. It costs 3 KB of the 330. To keep it only when it is first used would be a question of law, so it was not done.
- **The licence page inside the app** (task W1-48) fetches this same file, so it needs no list of its own. `vite` alone,
  while developing, does not write it; `pnpm build` does.
- **Vite's own option,** `build.license`, was read first (types and code of 8.4.5). It leaves out every
  file that is only copied, so the font too, and a package without a text passes without a word.
- **A copied library** ("Copied libraries") counts as a package: its `source.json` says name, commit and licence, and its
  `LICENSE` lies beside it. `docs/LICENCES.md` lists it too, and its licence has to be an allowed one.
- **Not seen:** a package of which only a constant is used: the build writes the value in its place. A class
  that a style file of ours takes over from a package with `composes … from`. The few lines that Vite and Rolldown write
  into every app; Vite's option leaves them out as well.
- **Seen although it is not in the app:** a worker that Vite leaves out at the end, because the code that starts it was
  dropped. If the build stops at a package that only such a worker needs, remove the worker or the code that names it.

### Actions

Read on 2026-12-22 with `git ls-remote https://github.com/<owner>/<repo> "refs/tags/vX" "refs/tags/vX^{}"`; where the
second line exists, it is the commit. Dependabot moves the commit and the version comment together.

| Action | Tag | Commit |
|---|---|---|
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| actions/cache | v6.1.0 | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` (read 2026-12-23) |

pnpm comes from corepack, not from `pnpm/action-setup` as in the forge template: one outside action less, and the same
command as on a developer's computer. Node 26 has no corepack, so moving `.node-version` to 26 needs that action.

### The Android app

Read on 2026-12-24 in the npm packages of Capacitor 9.2.0 and in its guide "Updating to 9.0": Gradle 9.8.2, the Android build tools
9.4.1, Java 21, `compileSdk` and `targetSdk` 37, `minSdk` 26. The build tools and the two `androidx` versions of
`android/app/build.gradle.kts` are the ones Capacitor names: move them together with it. Dependabot does not look there. What the
job does and where the file lies: `android/README.md`. It is not part of the rule on `main`, because it does not run for every push.

**What Android shows at the start** (read on developer.android.com on 2026-12-26: [launch screens](https://developer.android.com/develop/ui/views/launch/splash-screen),
[SplashScreen](https://developer.android.com/reference/android/window/SplashScreen)). From Android 12 on it cannot be switched off, only given
another picture: an `AnimatedVectorDrawable` on a sheet of 288 dp, seen in a circle of 192 dp, on one colour. Android takes it away when the
window has drawn something, which a web view does long before its page. `setOnExitAnimationListener` hands it over instead (`StartPlugin.kt`).
`setSplashScreenTheme` chooses the colour of the next start, by the name of a style, so `Start.Glass` and `Start.Dusk` keep their names.
Before Android 12 there is only the colour. An installed web app has the screen of Chrome, made of the manifest; nobody can change that.

### The rule on `main`

A red check blocks merging only with this rule, which is a setting on GitHub and not a file. **Not set yet.**
Settings → Rules → Rulesets → New branch ruleset:

| Field | Value |
|---|---|
| Name · enforcement | `main` · Active |
| Target branches | Include default branch (`main`) |
| Bypass list | Repository admin (Moni) |
| Restrict deletions · Block force pushes | on |
| Require a pull request before merging | off: it would refuse the push that moves `main` forward ("A commit is checked once"). The checks below hold for a push too |
| Require status checks to pass | `verify`, `browser` and `scaffold`, source GitHub Actions; require branches to be up to date. A job that was left out counts as passed |

The push run is enough for this rule: GitHub accepts required checks from `push`, and without a check on the test merge
the newest commit of the branch is what must pass. That commit is tested without what `main` gained since, so "require
branches to be up to date" has to stay on. Read on 2026-12-22 in github/docs, "Troubleshooting required status checks".

GitHub enforces rulesets in a private repository only on a paid plan (Pro or Team); on the free plan the checks run
and show red, but do not block.

### Adding a job

Add it at the end of `ci.yml`, with `timeout-minutes` and pinned actions, then add its name to the rule on `main`. After
its checkout it begins with `uses: ./.github/actions/setup`, our own action that installs Node, pnpm and the packages for
every job. A job that opens the app goes on with `uses: ./.github/actions/browser`. `dependabot.yml` names both folders,
because Dependabot looks only where it is told.

### Dependabot

`.github/dependabot.yml` proposes npm updates weekly and action updates monthly, minor and patch versions in one pull
request. Its cooldown of 1 day equals `minimumReleaseAge` (1440 minutes); without it GitHub waits 3 days. Security
updates skip the cooldown, so such a pull request can stay red until the version is a day old. Every key was checked on
2026-12-22 against GitHub's options reference and the public JSON schema; pnpm 12 is on the supported list.

## Gotchas

1. **Two TypeScripts.** typescript-eslint does not accept TypeScript 7 yet (checked again with 7.1.2). So the name
   `typescript` holds version 6 for lint, and `@typescript/native` holds version 7. `tsc` is 7, `tsc6` is 6.
2. **`fsevents` has an install script** (Vite's helper on macOS). pnpm 12 stops on a script nobody decided about, so
   `allowBuilds` says `false`; the package ships a ready-made binary.
3. **`defineConfig` from `eslint/config`** replaces `tseslint.config`, which typescript-eslint marks as deprecated.
4. **`@types/node` 22 does not install.** It needs `undici-types@6.21.0`, which `trustPolicy: no-downgrade` refuses:
   the version has less proof of origin than earlier ones. The types for Node 24 pass, so no exception was made. They
   also know calls that Node 22 lacks; a script has to stay with what the lowest version in `engines` offers.
5. **`pnpm licences` is not our script.** pnpm 12 reads it as another spelling of its own `licenses` command. Ours are
   `pnpm licences:write` and `pnpm licences:check`.
6. **fast-check 5 has to be awaited.** `fc.assert` returns a promise since 5.0, also for a property without waiting in
   it: `await fc.assert(fc.property(…))`. Without `await` a broken promise is noticed too late to fail its own test;
   lint refuses it (`no-floating-promises`). Examples for version 4, the forge's testing chapter among them, lack it.
   Read on 2026-12-23 in the types of 5.0.1.
7. **`page.waitForFunction` does not repeat an async function.** It takes the promise for a yes and goes on at once, so
   the test passes without having waited. Ask with `await expect.poll(() => page.evaluate(…)).toBe(true)`. Seen on
   2026-12-23 with Playwright 1.66.1.
8. **`innerWidth` lies on a phone.** When the window of a mobile page becomes narrower, as a closing Fold makes it, it can
   keep the old value. `platform.window` reads `documentElement.clientWidth`. Seen on 2026-12-23 in Chromium under
   Playwright 1.66, with the window changed by CDP.
9. **Playwright turns off the back/forward cache.** A test of what happens after Back has to start a browser of its own
   without `--disable-back-forward-cache`: `tests/e2e/pages/window/web.spec.ts`.
10. **`Suspense` waits 300 ms.** Once React 19 has drawn a stand-in, it holds back what comes next. Screens load without
   it: `app/src/shell/layers/use-part-component.ts`.
11. **`accept` hides books.** The value of an `<input type="file">` is no harmless hint. **Android, Chrome:** without it
   the browser asks for the camera, and where the phone has a recorder for the microphone, before the first file,
   because a picture could be taken too; so also with `*/*`. Firefox asks as well, and opens nothing when all is
   refused. With `.epub` alone Chrome shows only what the phone itself calls `application/epub+zip`; a file whose type
   the phone does not know is `application/octet-stream` there. Every type of a sound, not only `audio/*`, brings the
   question about the microphone. But with `application/octet-stream` in the list Chrome drops the list and offers all
   files, and asks for nothing. So the app says `application/octet-stream,application/*,text/*,font/*`. Firefox keeps to
   the list: there an audiobook can be chosen only as a ZIP.
   **Android, our app:** the web view gives the list to the phone as it stands (`showFilePicker` in Capacitor's
   `BridgeWebChromeClient.java`), so every recording was grey until 2026-12-26. It asks for no camera, so the app says
   nothing there. Only the real file window shows this: `setFiles` of Playwright goes past it.
   **iPhone:** a type hides all others, so a book with a wrong ending cannot be chosen; an unknown ending is passed
   over. Without a value the reader gets a menu with "Photo Library", "Take Photo or Video" and "Choose Files".
   **Computer:** a value hides the rest behind "All files". So the app says nothing on both. Read on 2026-12-23 in the main branches: Chromium,
   `SelectFileDialog.java` (also in 119, the oldest we support; its way with `application/octet-stream` only in the main branch, on 2026-12-24) and `file_select_helper.cc`; Firefox, `FilePicker.kt`
   and `MimeType.kt`; WebKit, `WKFileUploadPanel.mm`. Not tried on a phone yet.
