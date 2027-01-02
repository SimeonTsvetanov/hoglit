# Decisions

Every decision for Hoglit, one bullet each: **date · id · decision · reason**. Append-only, newest last: a changed
decision gets a new bullet, and the old one says what replaced it. Cite the id in code, documents and commits.

- **Where this came from:** carried over on 2026-12-22 from the forge repository `simeonts-microapp-forge`,
  `reports/Reader app decisions.md`. The app was called "reader app" there until it had a name.
- **Where the evidence lives:** in the same repository, under `reports/`. "Forge report" below names a file there. The
  three long ones are `Book reader formats and features.md`, `Book reader research second pass.md` and
  `Reader app design and mascot.md`. Nothing of them is copied here.
- **Documents of this repository:** `SPEC.md`, `PLAN.md`, `ARCHITECTURE.md`. Where they disagree with this file, this
  file wins.

## Product, companion and design (2026-12-21)

- 2026-12-21 · The interface languages are English and Bulgarian from the first version. · Moni's choice. Consequence:
  Bulgarian letterforms, hyphenation and voices are first-class requirements, not later additions.
- 2026-12-21 · The companion never dies; absence shows as resting or waiting with a book. A welcome-back bonus was
  part of this and is dropped by R6. · Moni's own notes and the research on guilt in habit apps (Duolingo, Forest,
  Habitica).
- 2026-12-21 · **D1** Accent colour: a warm amber/coral family, not the forge blue and not mint. Narrowed by L1: the
  accents are part of each look. · Moni's choice from three options. Open: the exact hue, picked with
  `design/scripts/color.mjs check` so that filled buttons and focus rings pass WCAG 2.2 AA in every reading theme
  (amber on a light background needs a darker text or focus colour).
- 2026-12-21 · **D2** The companion is an animal, an original character, not an invented sprite or a plant. · Moni's
  choice. The species was left open and is settled by D2a.
- 2026-12-21 · **D2a** The species is a hedgehog. · Moni's choice from a ranked shortlist (forge repository,
  `research_notes/Reader app design and mascot/mascot_species_shortlist.md`): the wise animal of Bulgarian tales, the
  clearest round silhouette at 48 px, it curls up and hibernates so absence reads as rest, and no reading app uses
  one. Keep it clearly distinct from existing hedgehogs (Sonic, PostHog's mascot, the Bulgarian publisher „Таралеж“).
  Name candidates were Bodli/Бодли, Tiho/Тихо, Kesten/Кестен, Topcho/Топчо, Listo/Листо, or a name given by each
  reader (settled by A7); avoid Ежко and Сънчо. A trademark search in EUIPO/TMview and the Bulgarian Patent Office
  comes before any name is used.
- 2026-12-21 · **D3** Bottom sheets keep the forge template timing of 480 ms with the iOS-style ease. The rule of at
  most 300 ms applies to short change animations (cards, numbers, rows), not to sheets. · Moni's choice: like iOS.
- 2026-12-21 · **D4** The interface font is Sofia Sans, with Bulgarian letterforms by default. The forge rule "system
  font on Apple, Inter elsewhere" does not apply. · Inter and Roboto have no Bulgarian `locl` forms (verified in their
  repositories). Open: whether the npm font package keeps the Bulgarian forms, and whether Apple devices still use the
  system font for English.
- 2026-12-21 · **D5** The companion is animated with Rive, on condition that a prototype on a mid-range Android phone
  shows acceptable frame time and battery use; dotLottie is the fallback. · Rive has state machines and accessory
  swapping on one rig; its runtime is MIT. No device benchmark exists yet.
- 2026-12-21 · **D6** Unlocking is mixed: growth stages unlock whole categories, and an earned-only currency picks the
  individual items. The currency is never sold. Narrowed by R5: levels give the gifts, the currency only changes
  colours and variants. · Moni's choice. Keeps the app outside loot-box rules and the paid-currency articles of the
  proposed EU Digital Fairness Act.
- 2026-12-21 · **D7** The Android home-screen widget is decided after a prototype that checks whether a Trusted Web
  Activity (TWA) can pass companion data to a native widget. The shell question is closed by A4: Capacitor. · Moni's
  choice. The outcome was to decide a TWA alone against a Capacitor build.
- 2026-12-21 · **D8** Pro unlocks reader and player features only. The companion, all its characters, rooms and
  accessories are free for everyone; no cosmetic sales. · Moni's choice, against the recommended "features, characters
  and rooms". Consequence: the companion is the free hook, and Pro is justified by reading and listening alone.
- 2026-12-21 · **D9** No ads in v1. The architecture keeps a dormant ads module, off by default, so that ads can be
  added later without a rewrite. · Moni's choice; matches his original note about being prepared.
- 2026-12-21 · **D10** The app is declared 13+. No child or family profiles in v1. The sign-in age is reviewed again
  by R9. · Moni first chose family profiles, then returned to 13+ after seeing the legal load (COPPA rule mandatory
  since 2026-04-22, parental consent under 14 in Bulgaria, Google Play Families policy). The design still follows
  minors' standards: no pressure, streaks and notifications opt-in.
- 2026-12-21 · **D11** Analytics: Umami (MIT, cookieless) for in-app events and Cloudflare Web Analytics for the
  website; statistics on the device by default, cohort analytics only after opt-in. · Moni's choice of the recommended
  option.
- 2026-12-21 · **D12** Haptics on by default, sounds off by default; a small set of short sounds can be switched on in
  Settings. · Moni's choice of the recommended option.
- 2026-12-21 · **D13** Deferred by Moni: who draws and animates the companion (designer and Rive animator, one studio,
  or in-house with AI for concepts) is decided after the prototype and the budget are clear. · Keep in mind: purely
  AI-generated art is not copyrightable in the US (Thaler v. Perlmutter, cert. denied 2026-03-02).

## Platform and formats (2026-12-21)

- 2026-12-21 · **P1** DRM-free files only in v1, stated plainly in the store description. The format layer keeps a
  slot for Readium LCP in a later native build. · LCP is not available to web apps; its fee for a reading app is still
  unconfirmed.
- 2026-12-21 · **P2** Platform order: PWA, then Google Play as a Trusted Web Activity, then iOS with Capacitor and
  native audio. The Android shell is changed by A4: Capacitor, not a TWA. · Background audio in iOS Home Screen web
  apps is not dependable. The widget prototype (D7) could still have replaced the TWA.
- 2026-12-21 · **P3** A generic "Add OPDS catalog" button; chitanka.info is not listed or bundled. Changed by A4:
  chitanka works inside the Android shell. · The site itself says most of its texts are all rights reserved.
- 2026-12-21 · **P4** Read-aloud uses the phone's system voice, plus a cloud voice with the user's own key (BYOAI). ·
  No running cost for us. The Android System WebView has no `speechSynthesis`, the TWA does (closed by A4).
- 2026-12-21 · **P5** One-time Pro only: no subscription and no yearly plan. · Moni's choice over "one-time and yearly
  plan". Consequence: nothing in the app may create a running cost per user, so no hosted AI and no hosted book
  storage. The price (research range €8–15) is set before launch.
- 2026-12-21 · **P6** Sign-in is always optional and the app works fully without it, on Android and iOS alike. Google
  sign-in is used for sync. · Moni first chose mandatory Google sign-in, then optional after seeing App Review
  Guidelines 5.1.1(v) and 4.8 (read 2026-12-21). iOS also needs a second, privacy-preserving login next to Google.
- 2026-12-21 · **P7** The first run has a few bundled public-domain books (English and Bulgarian) and search in free
  libraries (Project Gutenberg, Standard Ebooks, LibriVox). · An empty library loses new users. Open: each library's
  terms and the copyright status of every bundled text.
- 2026-12-21 · **P8** An own private repository; the site is hosted on Cloudflare from the start, not on GitHub Pages.
  · GitHub Pages from a private repository needs a paid plan and cannot set custom headers, and changing the address
  later would lose data stored in the browser. Replaces the first idea of starting on GitHub Pages.
- 2026-12-21 · **P9** Default reading font: Source Serif 4, with Merriweather, Lora and Sofia Sans as choices.
  Bulgarian text is tagged `lang="bg"`. · Verified Bulgarian letterforms.
- 2026-12-21 · **P10** v1 opens every format that is feasible, not only the must tier. Text: EPUB 2/3, KEPUB, PDF,
  FB2, TXT, HTML, Markdown, MOBI/AZW3 without DRM, DOCX, ODT, RTF, SFB, CBZ, CBR, CB7/CBT. Audio: MP3 (file, folder,
  ZIP), M4B/M4A, Opus, Vorbis, FLAC, WAV. Excluded: DjVu (the only library found is GPL-2), KFX, LIT, CHM, PDB,
  Audible files, WMA, AMR. Each format is its own module behind one interface, built in tier order. · Moni's choice.
- 2026-12-21 · **P11** Sync stores books, positions, notes and the hedgehog in the app's hidden folder in the user's
  own Google Drive (`drive.appdata`). **Replaced by P12.** · No storage cost and no user files on our servers.
  Accepted limit: sync needs a Google account, also on iPhone.

## Free and Pro (2026-12-21, updated 2026-12-22)

| Area | Free | Pro (one-time) |
|---|---|---|
| Library | every supported format, no limit on books, bundled books, free catalogues, OPDS | — |
| Reading | four themes, all bundled fonts, sizes and spacing, own fonts and own themes, bookmarks, highlights, notes | — |
| Listening | speed, chapters, sleep timer, bookmarks, skip silence, voice boost, equalizer | — |
| Read-aloud | phone voice, also with the screen locked | cloud voice with the user's own key; one chapter free as a trial |
| Read ⇄ Listen | first book free | unlimited |
| Devices | manual backup and restore as a file; after sign-in the hedgehog, level, items, room and statistics are saved on our server | automatic sync of places, highlights and notes |
| Files | export of the original file | conversion and preparation for Kindle/Kobo |
| Gamebooks | playing finished gamebooks, one sample included | turning a book into a gamebook with the user's own AI |
| Notes | export to a file | automatic export to Obsidian, Notion or Readwise |
| Statistics | today, month calendar, year and total | speed, per book, comparisons, export |
| Companion | everything | — |

- 2026-12-21 · **F1** Sync is Pro; manual backup is free. One exception since 2026-12-22: C1, KOReader Sync through
  the reader's own server, is free. · Strongest reason to pay, and nobody loses their books or hedgehog without
  paying.
- 2026-12-21 · **F2** BYOAI creation is Pro with a free trial (one chapter, one sample gamebook). · People do not pay
  for what they have not seen.
- 2026-12-21 · **F3** Read-aloud with the phone voice is fully free, including in the background. · ReadEra charges
  for background playback; it is also an accessibility feature.
- 2026-12-21 · **F4** Read ⇄ Listen is Pro with the first book free. · The most distinctive feature.
- 2026-12-21 · **F5** Opening every format is free, conversion is Pro. · Avoids "it will not open my book" reviews.
- 2026-12-21 · **F6** Detailed statistics and automatic note export are Pro. Own themes and fonts and the extended
  audio player stay free. Changed by F9: the calendar moves to Free. · Moni's choice from four proposed Pro extras.
- 2026-12-21 · **F7** Working price €9.99, final before launch. · Below ReadEra Premium ($14.99), near Moon+ Pro
  (sources give $10.99 and $11.99).
- 2026-12-21 · **F8** Pro is sold only on Google Play at first. The website runs the free version and points to Play;
  a buyer who signs in with Google also gets Pro on the website. · Least work; Google handles payment.

## Architecture (2026-12-21)

- 2026-12-21 · **A1** Book engine: `foliate-js`, copied at one pinned commit behind our own interfaces, with our
  sentence rule on top. · Opens EPUB, MOBI, AZW3, FB2 and CBZ already; MIT; replaceable.
- 2026-12-21 · **A2** Screens are built with React (forge Level 2). Engines stay free of React. · Many live screens
  and sheets.
- 2026-12-21 · **A3** One small Cloudflare Worker with three jobs: Pro check, Google renewal, relay for approved
  catalogues. It stores no books, notes or keys. **Changed by P12:** the profile takes the place of Google renewal,
  and the server now stores data. · Corrects F8, which counted only the first job.
- 2026-12-21 · **A4** Android is built with Capacitor, not as a Trusted Web Activity. Replaces the TWA in P2 and
  settles D7: a home-screen widget is possible. · Moni's choice, so that catalogues which refuse web apps (chitanka,
  checked 2026-12-21) can work inside the app. Consequences: sound, lock screen, voices, purchase and sign-in need
  native plugins; the website and the app keep separate data; app updates go through Google Play. On the website
  chitanka opens in the browser.
- 2026-12-21 · **A5** Gamebooks and AI voice are both in the launch version. · Moni's choice over "first big update".
  The launch waits for all seven waves.
- 2026-12-21 · **A6** App name and domain are chosen after the prototypes. The timing is replaced on 2026-12-22: the
  name Hoglit and its domain were chosen before them. · Moni's choice. Limits: no public link and no Google Play
  upload before the choice, because the Play application id cannot change and moving the website address loses
  readers' data. Prototypes use a throwaway id.
- 2026-12-21 · **A7** Each user names their own hedgehog; the app suggests a name at hatching. · Stronger attachment,
  and no brand name to protect.
- 2026-12-21 · **A8** The look is replaceable. One look is one block of values (colours, fonts, corners, surfaces,
  shadows, motion) plus a few layout overrides; screens name no colour, font or radius themselves. The hedgehog's
  drawing and outfits are a separate pack. Reading themes (paper, sepia, dusk, night; renamed by S3) stay separate
  from the look. · Moni: whichever design is chosen must be very easy to change. Tried in the mockups: four looks ran
  on the same three screens.

## Look, growth and statistics (2026-12-22)

- 2026-12-22 · **A9** Everything is recorded in the background from the first version: per day, month, year and in
  total, independent of what the screens show. Each number is its own small part that any screen can call; the same
  level of modularity holds for everything else. · Moni: anything can then be added to the design later by calling it.
  Design: `ARCHITECTURE.md` §5.
- 2026-12-22 · **L1** Look: Glass by day, Cosmos in the evening (the evening look became Dusk the same day, L14).
  Hedgehog: Knit. · Moni's choice from the four looks and three outfits. Narrows D1: the accents are part of each
  look.
- 2026-12-22 · **L2** A picture never covers text. Text blocks are measured first and the picture gets only the space
  that is left; an automatic check runs on every screen at several sizes and with larger text. · Moni saw covered text
  in two rounds of mockups.
- 2026-12-22 · **L3** The hedgehog has levels, many of them, visible on the home screen and in the menu. · Moni's
  wish; the number and speed are in L10.
- 2026-12-22 · **L4** Statistics are a main reason to come back and must be seen without searching: they open with the
  app in some form and then fold away. · Moni's wish, after e-reader firmware with monthly calendars; the exact form
  was a proposal (`SPEC.md` S-062).
- 2026-12-22 · **L5** A tap on the hedgehog opens its room. The room holds the statistics and the things the reader
  has earned, and the reader arranges them. · Moni's idea.
- 2026-12-22 · **L6** Every extra has one permanent code, the same for everyone, and is attached to the reader's
  profile once given. Level and extras are never lost. · Moni's idea; special items such as the clock frame come
  later.
- 2026-12-22 · **L7** The room looks 3D, like the reference Moni sent, and stays clear. Details are small; a tap shows
  them closer. They have a real function, for example as many books on the shelf as the reader really has. The room
  fills almost the whole screen. · Moni's idea. The drawings are our own.
- 2026-12-22 · **L8** The room follows the real world: the clock shows the phone's real time with hands only; by day
  there is sun and daylight, at night a dark window and lamp light. This does not depend on the chosen theme. · Moni's
  idea.
- 2026-12-22 · **L9** The app continues with the fluid design ("the tide"): one living scene without cards and
  windows. · Moni accepted the recommendation. Replaces the card layout of the first mockups.
- 2026-12-22 · **L10** At least 100 levels, still six ages, and growth that takes many years. Built as 100 named
  gifts, ages from level 1, 10, 25, 45, 70 and 100, level 100 after 4.9 years at 30 minutes every day, and stars
  without an end after it. · Moni's wish: people should stay as long as possible. The curve and the gift list are ours
  (forge report `Reader app growth and statistics.md` §3) and can still change before launch.
- 2026-12-22 · **L11** The design becomes even more fluid: everything moves, like an app from the future, on clean
  code. All movement lives in one module (`shell.motion`). The reading page stays still, movement stops by itself and
  obeys the phone's "less motion" setting. · Moni's wish.
- 2026-12-22 · **L12** More detail and beauty, ultra modern and logical, built around what a person looks for most;
  the bar is "app design of the year". Home order: continue the book, the next gift and how close it is, the week,
  then the rest one tap away. Gifts appear in the scene itself. L2 still wins over any detail. · Moni's wish.
- 2026-12-22 · **L13** In the room, a tap on a wall turns that wall to face the reader, smoothly, and shows what hangs
  on it; the calendar carries today's date in small digits and the clock the real time, and the things on the wall
  stay tappable. Built with position, slant, size and opacity only (forge report
  `Reader app room, items and profile.md` §1). · Moni's wish.
- 2026-12-22 · **L14** The evening look is Dusk (plum and ember) instead of Cosmos. Changes L1. Forest and Cocoa stay
  as unused value blocks. Lowest text contrast of Dusk: 4.68:1. · Moni: the dark blue looked ordinary; Dusk was our
  recommendation because it continues the coral of the day look.
- 2026-12-22 · **L15** Tablets, foldables and every other window are foreseen before any code: every screen is drawn
  for one page, the shell shows one page or two; the hedgehog's places go left, everything else right; a book takes
  both pages. Two new modules: `platform.window`, `shell.panes`. Nothing of it is Pro. · Moni's wish: many people read
  on tablets and Fold phones, and one side can show one thing while the other shows another. Rules, reasons and
  checks: forge report `Reader app large screens.md`.
- 2026-12-22 · **L16** Between levels the sea brings small finds to the boat every few days with a book (a shell, a
  colour, a little earned currency). Counted in days with a book, not days in a row; which find comes is fixed by the
  count, not by chance; never sold, never announced, never lost, never over the reading page. · Moni accepted it: the
  later levels take weeks, and something small should happen in between. Rules: forge report
  `Reader app growth and statistics.md` §3.
- 2026-12-22 · **F9** Month calendar, year and totals are free. Speed, per-book detail, comparisons and export stay
  Pro. Changes F6. · Moni accepted the recommendation. The room and L4 need these numbers for everyone, and they are a
  reason to come back.
- 2026-12-22 · **P12** The profile is kept on our own server, not in the user's Google Drive: hedgehog name, level,
  item codes, room and statistics for everyone who signs in; places, highlights and notes for Pro. **Never stored:**
  real name, email, password, book files. The reader is known only by a scrambled form of the number Google or Apple
  gives. Replaces P11, changes A3. P5 still holds (no hosted books, no hosted AI) and so does P6 (sign-in stays
  optional). · Moni accepted the recommendation, after first thinking of storing name and email. Measured: 2.9 MB for
  1,000 readers, 87.9 MB with a year of statistics and notes. Accepted limits: we cannot write to readers; on a new
  phone book files are added again; losing the Google or Apple account needs the backup file.

## Reading, listening and first run (2026-12-22)

S1–S8 were drawn and accepted the same day, with: the page colour name Graphite, the boat as the place in the chapter,
the three first Bulgarian books, the suggested name, and a jar in the room for the finds. Details and measurements:
forge report `Reader app reading, listening and first run.md`.

- 2026-12-22 · **Working rule:** small design and feature choices are taken without asking, when they are logical and
  beautiful; they are written here with the reason and reported afterwards. Money, privacy, legal matters and anything
  that changes an earlier decision of Moni's are still asked first. · Moni's answer when asked to accept S1–S8.
- 2026-12-22 · **S1** The reading page stays still: text and one quiet line. The left quarter of the page goes back,
  the middle shows the bars, the right part goes forward. · Follows R4 and the design research.
- 2026-12-22 · **S2** Bars and sheets lie over the text and never move it. Four buttons with words: Contents, Text,
  Listen, More. · A reflow on every tap loses the reader's place. **Before wave 3 only the buttons that act are shown:
  wave 1, answer 6, below.**
- 2026-12-22 · **S3** The four page colours are Paper, Sepia, Graphite and Night. · A8's "dusk" page colour would
  clash with the Dusk look (L14). Readiness item 17.
- 2026-12-22 · **S4** In the player the water line is the chapter and the hedgehog's boat is the handle on it. Every
  pull also has a button. · One idea that needs no extra space, and it ties listening to the companion without a
  popup.
- 2026-12-22 · **S5** Closing the player keeps the sound; the book on the home screen opens it again. · On the home
  screen the book row is the now bar.
- 2026-12-22 · **S6** The first run has three steps: language, name the hedgehog, first book (three bundled, one
  short). No sign-in, no notification request, no paywall. (The request comes after it since 2027-01-02.) · P6, P7, A7, forge `guided-start`.
- 2026-12-22 · **S7** A find (L16) floats beside the boat until tapped; the line under the level says what it was. ·
  Never over the reading page, never a notification; it waits as long as needed.
- 2026-12-22 · **S8** On large screens nothing lies on the hinge; contents, notes or the player open beside the text;
  a half-open Fold shows the page or the scene above and the controls below. · Completes L15.

## From the CrossPoint research (2026-12-22)

Moni asked what readers love and miss in CrossPoint. Most of it was already in the plan; these are the seven
additions. Tiers follow F5; C1 is free by his decision. Reasons: forge report `Reader app CrossPoint research.md`.

- 2026-12-22 · **C1** KOReader Sync: the place of a book goes to and from a sync server the reader names, so a pocket
  e-ink reader and our app continue each other. **Free**, an exception to F1: our own sync (places, highlights and
  notes on our server) stays Pro. Module `feature.kosync`. · Moni's decision; it uses the reader's server, costs us
  nothing and carries only the place. The place may be off by about a page between engines; to measure in a prototype.
- 2026-12-22 · **C1, decided further by Moni:** KOReader Sync works in the Android app only, straight to the server
  the reader names; no relay on our server. The web version says that it works in the Android app (drawn). · Fewer
  problems and dependencies: KOReader's server sets no headers that let a web page call it, and a relay would carry
  every reader's name and password key through us.
- 2026-12-22 · **C2** Quiet numbers: one switch hides minutes, days and the calendar; the hedgehog still grows and
  recording continues. · For the reader who feels watched by statistics; switching back loses nothing.
- 2026-12-22 · **C3** My words: every looked-up word is kept with its sentence; export follows the notes rule (F6). ·
  A list of looked-up words is one of the loud wishes of CrossPoint readers.
- 2026-12-22 · **C4** A book remembers its own font, size, spacing and publisher's style; nested contents; printed
  page numbers. · Settings per book, nested contents and real page numbers are missing in CrossPoint and asked for.
- 2026-12-22 · **C5** Volume keys and Bluetooth page turners turn pages in the Android app; keyboard keys on the
  website. Module `platform.keys`. · For a reader on a stand or hands that hurt. A web page cannot read the volume
  keys.
- 2026-12-22 · **C6** Several OPDS catalogues, results page by page, download a whole page of books. · CrossPoint
  readers ask for more catalogues at once, pages of results and downloading many books.
- 2026-12-22 · **C7** An E-ink look (no motion, black and white) for Android e-ink tablets, after the first release. ·
  It is one block of values (A8); pure black and white suits an E-ink screen.

## Jar, My words, quiet numbers and E-ink (2026-12-22)

Small choices taken while drawing, under the working rule. The full reasons are in the forge report
`Reader app jar, words, quiet numbers and E-ink.md`.

- 2026-12-22 · **W1** The jar of finds stands on the desk, left of the open book, not on a shelf. · It is in the
  room's normal view and on neither turning wall.
- 2026-12-22 · **W2** A tap on the jar looks closer; the card counts and names the finds; no button. · In the first
  version there is nothing to open.
- 2026-12-22 · **W3** Notes and My words are one page with two tabs, opened from Menu → Notes. · Both are things the
  reader took out of a book: one place to look, one export rule (F6).
- 2026-12-22 · **W4** Looking a word up saves it by itself; the dictionary sheet says so. Removing is done in the
  list, with undo. · One step less, and the list fills while the reader reads.
- 2026-12-22 · **W5** Settings, in order: Look · Numbers · Reading (page-turn keys) · E-ink reader (KOReader,
  CrossPoint) · Language. · Each module adds its own section; these are the sections decided so far.
- 2026-12-22 · **W6** Numbers off hides: the week row and today's minutes, minutes and days in "next gift" lines, the
  "Reading" statistics in the menu, the dots on the wall calendar and the counts in the room's cards. It keeps: level
  and its bar, gifts, ages, finds and their count, covers of finished books, the clock, the reader's own line under
  the page and the player's times. Recording never stops. · Spells out C2. What stays is earned, tells the time of
  day, or is a tool for reading and listening, not a measure of the reader.
- 2026-12-22 · **W7** The E-ink look is chosen by hand in Settings and replaces Glass and Dusk: black on white,
  nothing moves, no shadows or gradients, greys only for the drawings, one white page in the reader. · Spells out C7.
  By hand, because an Android e-ink tablet cannot be told apart from an ordinary one reliably.
- 2026-12-22 · **W8** In the E-ink look a 2 px black line replaces tint; the other looks keep "no borders". · On E-ink
  a tinted surface cannot be told from the page.

## Now bar, half-open Fold home, English first run (2026-12-22)

Under the working rule. The full reasons and checks are in the forge report
`Reader app now bar, half-open Fold home and English first run.md`.

- 2026-12-22 · **N1** The small now bar shows what is playing, and only then: on the shelf, month, growth, menu and in
  the room; not on the home screen, not on two pages. · On the home screen the book row is the bar.
- 2026-12-22 · **N2** One bottom row: the bar is a pill, the round back button moves to its right; cover, title,
  chapter, minutes left, Pause/Play, a line for the place; a tap on the pill opens the player. · The pill is a
  separate button with its own name for screen readers, a lesson from a fault in Audible with VoiceOver.
- 2026-12-22 · **N3** Pausing in the bar keeps it; it leaves on the home screen with the sound off. · Play stays under
  the same finger.
- 2026-12-22 · **N4** In the room it gives way to a card or the arranging tray. · The bar returns after them.
- 2026-12-22 · **N5** The bottom row is always kept free: shelf covers shrink to fit, menu rows close up on phones
  shorter than 600 px. · So nothing jumps.
- 2026-12-22 · **N6** On a Fold half open on a table the hinge is the horizon of the home screen: the hedgehog above,
  the book and the buttons below. · Nothing lies on the hinge; completes L15 and S8.
- 2026-12-22 · **N7** The language buttons of the first run act at once. · Every word of the three steps and the
  language told to screen readers change at once; the phone's language is chosen first.
- 2026-12-22 · The suggested English name is "Quill", and the English first books are Pride and Prejudice, Alice's
  Adventures in Wonderland and The Gift of the Magi. · Accepted by Moni; text and a free recording exist for all three
  (checked 2026-12-22). The editions to bundle go to `forge:legal-reviewer`.

## Removing a word, e-ink reader connection, English reader (2026-12-22)

Under the working rule. Reasons, KOReader's protocol facts and checks: forge report
`Reader app removing a word, e-ink reader connection and English reader.md`.

- 2026-12-22 · **N8** A word is removed from My words at once, with an undo button ("Върни") for six seconds; no
  confirmation question. · It is one small thing and it can be undone (forge rule for removing a single item).
- 2026-12-22 · **N9** Connecting an e-ink reader is one page from Settings: server (KOReader's or another address),
  name, password, sign in ("Влез") or new profile ("Нов профил"); it says what is sent (only the place) and advises a
  password used nowhere else. · The protocol protects the password weakly (its key is an MD5).
- 2026-12-22 · **N10** KOReader's own rules are mirrored: send on closing the book, fetch on opening, ask before going
  forward (one switch), never go back by itself. · These are KOReader's own defaults, so both devices behave the same.
- 2026-12-22 · **N11** When the e-reader is further on, the book asks, in per cent, with two answers. · The per cent
  is the only thing two different reading engines share.
- 2026-12-22 · **N12** The English reader is the same screen with the words from one table. · No screen is written
  twice.

## Readiness check (2026-12-22)

Moni accepted all nine recommendations of the forge report `Reader app readiness check.md`. The number in brackets is
the item in that report.

- 2026-12-22 · **R1** (1) The highest level ever reached is stored as its own fact and never falls. Joining the lists
  of two phones or deleting reading history can lower the count of units, never the level, the age or a gift. · Keeps
  L10 and "level and extras are never lost" (L6) true in every case.
- 2026-12-22 · **R2** (2) The phone works out level gifts by itself, without sign-in and without the server. Only
  special items with a code are granted by the server. · Sign-in is optional (P6) and the hedgehog comes before the
  server.
- 2026-12-22 · **R3** (5) A tap on the hedgehog opens its room; the growth trail opens from the level. · Confirms L5;
  the two older places are corrected.
- 2026-12-22 · **R4** (6) The reading page stays completely still. Gifts that act around reading show on the home
  screen, in the room and in the player, never over the text. A new event, `chapter.ended`, lets the hedgehog react to
  a chapter. · Protects reading from distraction (L11) and keeps the three gifts.
- 2026-12-22 · **R5** (10) Levels give their gifts directly. The earned currency only changes colours and variants of
  things already owned; it is still never sold. `core.companion` alone owns "level → gift"; `core.items` is only the
  catalogue. · Narrows D6.
- 2026-12-22 · **R6** (11) No welcome-back bonus. The row of days is a quiet fact under Total and never a goal, a
  reminder or a thing that can be lost. · The daily curve already rewards coming back; no pressure (D10).
- 2026-12-22 · **R7** (12) Every number has a tier. Everything the home screen and the room show is free; the split of
  the first 24 numbers is in `ARCHITECTURE.md` §5. · Follows F9.
- 2026-12-22 · **R8** (14) Two different things, two names: "My data" (everything we hold about the reader, as a file,
  free, required by law) and "Statistics as a table" (Pro). · Clears the clash between F9 and the free profile.
- 2026-12-22 · **R9** (15) Before the server stores anything, `forge:legal-reviewer` and a lawyer review the sign-in
  age. If the review says so, sign-in is from 14; the app itself stays usable without sign-in. · D10 was taken before
  the profile moved to our server (P12); Bulgaria asks parental consent under 14.

## Open before the SPEC (2026-12-22)

The list the SPEC was written from, kept because the SPEC cites it. What is still open is kept in `SPEC.md` §11.

- P7, checked 2026-12-21: Standard Ebooks' OPDS feed is for its donors; Project Gutenberg's catalogue is open but its
  book files need the relay on the website; LibriVox audio is searchable through archive.org.
- Pro on iPhone: Apple's guideline 3.1.3(b), read 2026-12-21, allows Pro bought on Android to work there if the iPhone
  app also sells the same Pro.
- Moving from the website to the Android app for free: the backup file (F1) covers it.
- The nineteen gaps of the readiness check: nine product choices are decided (R1–R9), the rest are defined in
  `SPEC.md` §12.
- L16: the days between two finds (proposal: three), the list of finds and where shells are kept: `SPEC.md` DEF-12.
- Highlights and notes on our server: readable by us, or encrypted so that only the reader can open them (then a lost
  key means lost notes). Still open; to decide with `forge:security-auditor`.
- C1, in the prototype: one real browser request to the live server (if it answers, the web version can have the
  feature too), the file fingerprint against a real reader, and how far the place drifts between engines. Web sign-in
  to a reader's own server: `SPEC.md` DEF-27.
- E-ink look: the drawings on a real 16-grey screen, and whether the hedgehog needs a line-drawn version (C7, W7).
- W6: whether the reader's line under the page gets its own switch: `SPEC.md` DEF-26.
- English first books: `forge:legal-reviewer` on the editions to bundle.
- Drawings: nothing on the "not drawn" list is left. In English only the first run and the reader are drawn; the rest
  uses the same table of words.
- The five prototypes on real devices: order, measurements and proposed pass lines are in the forge report
  `Reader app prototype plan.md`. Devices: Poco X7 Pro, OnePlus Pad 4, the newest Samsung Fold (exact model still
  needed), a Boox Picco arriving soon and an old Kindle; no iPhone, no slow phone, no Android e-ink tablet. Still
  needed from Moni: where the throwaway code lives and how a prototype reaches the phone.

## Plan, SPEC, name and domain (2026-12-22)

- 2026-12-22 · **The plan for the code is approved by Moni** (`PLAN.md`): repository and layers, the module card, a
  catalogue of sockets each with a test kit, data that can grow, documents and the checks that keep them true, search,
  AI answers, the store listing and speed as generated outputs and budgets, and the 23 tasks of stage 0. · He asked
  for a plan with perfect documentation and modularity, in which everything can be extended. Reviewed once by an
  independent reader; its 15 findings are worked in. Approved with it, nine departures from the forge standard
  (`PLAN.md` §11):
  1. six layers instead of four;
  2. a door file per module;
  3. a Capacitor shell and a paid Android app;
  4. not a GitHub Pages app;
  5. storage as a platform port;
  6. a two-language website with language addresses and a `site/` folder;
  7. inline styles on the reading page, inside a sandboxed frame;
  8. real public-domain books as test files;
  9. `structure` and `module-check` added to `pnpm verify`.
- 2026-12-22 · **The SPEC is approved by Moni** (`SPEC.md`): 100 features in seven waves, 81 acceptance checks, 27
  edges of flows, 10 ways a book comes in, 30 definitions. Applied the same day to the module list: 82 modules, 170
  links, 13 events, 0 cycles. · Assembled from the decisions and the reports; five conflicts between documents are
  settled in its §13. Approved with it, five proposals that touch money or privacy:
  1. a refund locks Pro and deletes nothing on the device;
  2. book titles are kept in the profile, without covers and without files;
  3. Notion export works in the Android app only;
  4. deleting a profile removes the server record and the link to the purchase, leaves the phone's data, and copies
     are gone within 30 days (still goes to legal review);
  5. no limits while offline, and the Pro pass does not expire offline.
- 2026-12-22 · **The app's name is Hoglit** (hoglet, a young hedgehog, and lit). Replaces the timing of A6. · Moni's
  choice, before the prototypes on his own wish. 350 names were checked for a free domain; Booklit, his first
  favourite, was dropped because an app with that name is already on Google Play. Hoglit was checked at the source
  (registrar, both app stores, TMview, USPTO, each with a control name): nothing with this name; a near mark HOGLET
  for other goods; TikTok `@hoglit` is taken. Evidence: forge report `Reader app name candidates.md`.
- 2026-12-22 · **The domain `hoglit.com` is registered** for three years at Cloudflare Registrar, bought by Moni:
  33.51 USD (11.17 a year). Registered 2026-12-22, **expires 2029-12-22**; automatic renewal on, WHOIS data hidden,
  transfer lock on; the zone is active on Cloudflare's free plan. · Moni asked for at least two years. Reminders are
  set for 2029-11-15 (before the renewal) and 2029-12-22 (expiry).
- 2026-12-22 · Still open, no decision yet: the permanent internal id, a separate neutral word (before T-10); allow or
  refuse the training bots of AI companies; the Instagram, X and Facebook handles; the tagline and the store title.
- 2026-12-22 · The repository is `SimeonTsvetanov/hoglit`, private, default branch `main`. The first commit (task
  T-01, documents only) goes straight to `main`; every later task is built on a branch and reaches `main` when
  its checks pass. · Moni's answer ("Да, в main") to the question where the first commit of an empty repository
  goes; a branch per task follows the forge build rules.
- 2026-12-22 · The module list lives in `docs/architecture/` (`modules.mjs`, `build-maps.mjs`, the map) until the
  manifests replace it (PLAN §3). · The plan named no place in this repository; the copy here is the working one,
  the forge's copy is history. Corrected in the moved texts the same day: wave 1 has 31 modules, not 28; only
  `shell.import` sends `book.added` (SPEC §3.10 said otherwise before DEF-03 was applied).
- 2026-12-22 · T-02, the workspace. (1) Every version is exact, without `^`. (2) Node `^22.13 || ^24 || >=26`,
  enforced at install (the 22 part replaced by T-03 below). (3) Formatting is checked inside the lint step of
  `pnpm verify`. (4) The versions are the ones read from npm on 2026-12-22 (PLAN §10); `docs/STACK.md` of this
  repository is the pinned list. · (1) keeps the table in `STACK.md` true and every install repeatable; the forge
  template uses ranges. (2) the build machines run Node 22; the forge template asks for 24. (3) a rule that is only a
  habit gets broken. (4) PLAN §10 says the forge's list is updated first: that update is a forge change and waits for
  Moni's `/learn`.
- 2026-12-22 · Mail of `hoglit.com`: `hello@`, `support@` and `privacy@` and every other address are forwarded to
  Moni's own mailbox by Cloudflare Email Routing, the same set-up as `quizmage.com`. · Asked by Moni. Receiving
  only: nothing is sent from the domain, so no sending service and no cost. Read back the same day: routing
  enabled and ready, three MX records, SPF and DKIM in place. Not tested with a real letter yet.
- 2026-12-22 · The website tells a visitor what the app is and how to get it. The home page has a "Get the app"
  block with one entry per platform, each a fact with a state in the facts file: **web app** — available, the
  link opens the PWA and the page shows how to install it, on iPhone too (Safari, Add to Home Screen);
  **Android** — "later" now, a Google Play link when the app is listed; **iPhone** — an entry that says
  "Coming soon". Changing a state is one line in the facts file. Built in T-20. · Asked by Moni ("сайта самият …
  да е информативен и да води … как да си свалиш апликацията … Apple да има иконка, но да пише Coming Soon").
  Open until T-20: the store badges are trade marks with their owners' rules of use, so the wording and the
  picture of the Android and iPhone entries are checked against Google's and Apple's current badge rules before
  the page is public; until then a neutral device icon is drawn, not a store badge.
- 2026-12-22 · Addresses: the website is `hoglit.com`, the web app is `app.hoglit.com`. · PLAN §9.2 already says
  the app lives beside the website at its own address. An own origin keeps the reader's books, notes and AI keys
  out of reach of anything on the website, and the service worker of the app can never serve a website page. The
  address of an app cannot change later without readers losing what is stored on the device, so it is fixed now,
  before the first build is public. Nothing is public yet; Moni can still change it.
- 2026-12-22 · T-03, CI. (1) Node 22 starts at 22.18 instead of 22.13. (2) The licence check and the audit are a CI
  job of their own, not steps of `pnpm verify`. (3) The audit covers build tools and fails at any severity. (4) pnpm
  comes from corepack, not from an outside action. · (1) 22.18 is the first 22 that runs TypeScript files directly, so
  the scripts of PLAN §12 need no build. (2) PLAN §8 fixes the steps of `verify`, and an audit changes its answer
  while the code does not. (3) every outside package is a build tool today, so the forge template's "shipped packages
  only" would check nothing. (4) one outside action less, and the same command on every computer. The details:
  `docs/STACK.md`, "CI".
- 2026-12-22 · Licences: `lightningcss` (MPL-2.0), `minimatch` and `@isaacs/nonrecursive-glob-match`
  (BlueOak-1.0.0) are accepted as build tools. Hoglit is a paid app and is not bound by the forge's rules for free
  apps: paid services, functions and packages may be used where the work needs them. · Moni: "Да, разрешавам,
  тъй като това ще е платена апликация, а Forge плагина … е направен за безплатни". Unchanged, and because the
  app is sold: GPL, AGPL and non-commercial licences stay refused, since they would force the code open or forbid
  selling; anything that costs money is asked first, and purchases are made by Moni. The acceptance names the
  three packages; another package with such a licence gets its own row in `scripts/licences/policy.ts`.
- 2026-12-22 · Money: what is paid, what is ahead and what each figure rests on is kept in `docs/COSTS.md`. · Asked
  by Moni ("Какво трябва да плащам? Колко струва?"). A cost is told before the work that causes it, not after.
- 2026-12-22 · Night build: Moni asked that stage 0 goes on through the night without him. Choices that are his are
  taken with the reason written here and stay open to change until the first public build; each wave's task list
  still waits for his approval before that wave is built.
- 2026-12-22 · T-03, after the review. (1) CI runs on `push` only, no longer on `pull_request` too. (2) A newer push
  stops the running check on a branch, never on `main`. (3) `pnpm licences:check` refuses the exceptions accepted for
  building in what ships to the reader. (4) A tool's binaries are accepted with it only when its row names their
  prefix. · (1) branches here often have no pull request, there are no forks, and both events would pay for every job
  twice. (2) a stopped run would leave a commit of `main` unchecked. (3) "build only" was a promise nothing checked.
  (4) a stranger's package with a similar name passed.
- 2026-12-22 · T-04, layers. (1) PLAN §11 point 2 is answered: a module keeps its door file, `index.ts` with named
  exports, inside `app/`; core, platform and engine modules open a door by a named entry in `exports`. (2) The
  structure check lives in this repository, `scripts/structure/`, rewritten from the forge's script. (3) It fails, not
  only warns, on a file in no layer, on an import nobody can follow, on `export *`, and on a too long `AGENTS.md` or
  `STATUS.md`. (4) File size stays with lint alone. · (1) The forge's script never objected to such a door: it only
  looks for `export *` in it. Its chapters do forbid an `index.ts` inside an app, so this stays a departure: here the
  door is what makes a module replaceable, and `export *`, the real danger, is refused everywhere. (2) The forge is
  not on GitHub's runner, and its script let `@app/platform/storage`, everything in `edge` and the inside of a package
  through. (3) Each of these would be a way around the layers, or is a hard rule of `AGENTS.md`. (4) Lint does not
  count comments; a second counter that does would punish documentation. Open for the forge: the gaps of its script,
  listed in `docs/STACK.md`, "The structure check".
- 2026-12-22 · T-04, after the review. (1) `export *` and the browser in core are refused by lint, no longer by the
  structure check; lint also refuses Node's modules in core and every `/// <reference … />`, and in core `declare` and
  a later `import("…")`. (2) A file that only tests import is dead. (3) A kit is test code and lies in a `test/`
  folder: `storage/test/kit.ts`. (4) A worker started by its address closes no circle; a later `import("…")` does. (5)
  The setting `outside` is called `noLayer`. · (1) Lint knows which name is a variable of our own; our search did not,
  and was longer. A comment such as `/// <reference lib="dom" />` gave core the whole browser behind the back of its
  `tsconfig.json`; `declare const fetch: …` gave it one name, and lint does not look for Node in a later import. (2)
  Every file here has a test beside it, so the rule missed the usual dead file. (3) Follows from (2), and keeps kits
  out of the app. (4) A worker is a program of its own. (5) "Outside" already means other people's packages.
- 2026-12-23 · T-06, contracts. (1) A manifest also carries `wave`, `what` and `publicWords` (keys of word files, never
  text); the layer is read from the id and not written twice. (2) `switchedOff.by` is a list, because the hedgehog can
  be held back by us and hidden by the reader. (3) Core and edge modules have no `emits` or `hears`: the event bus does
  not reach them. (4) An event carries the id of what changed and how, never a copy of the record. (5) What a feature
  costs is only its row in `core.entitlements`; the manifest has no `tier` and does not name the Pro switch. · (1) the
  generated documents need the first two, and a language must change no manifest. (4) a copy grows old; the record is the
  one home. (5) PLAN §4 promises that moving a feature between Free and Pro is one row and leaves the feature untouched;
  §3 and ARCHITECTURE §2 said otherwise and were corrected. Open: the payload samples of PLAN §8 are saved at the first
  release; until then only the thirteen payloads of today are locked by a test.
- 2026-12-23 · **The permanent internal id is `pagenest`** (`INTERNAL_ID` in `core.contracts`). · A neutral word that says
  page and nest, does not depend on the brand and is never shown to readers. `com.pagenest.app` answered 404 on Google
  Play on 2026-12-22, while an id known to exist answered 200, so nothing is published there. Chosen during the night
  build under Moni's mandate of 2026-12-22, not by Moni himself: he can change it until the first public build. After
  that a change would cut readers off from what is stored on their devices. **Final by his word: wave 1, answer 9,
  below.**
- 2026-12-23 · The borders between T-07 and T-11 were settled and written as code before those tasks, so that they can be
  built side by side. (1) A failure the reader can meet is a returned `Result` with a code; a bug is thrown. (2) A kind
  checks a stored record and returns the same object, never the schema's copy; no schema converts or fills in, and a
  new field is optional. (3) A record moves to a new version when it is read, not in Dexie's `.upgrade()`. (4) A
  module gets a context from the registry and can only send, use and pass on what its manifest names; listeners get it
  too. (5) A storage write is one call, `change`, that is given the stored record. The port cannot change or delete a
  fact. (6) A kit is a list of promises as data. (7) The marker of a build-off module is its folder. (8) A manifest is
  exported under its id in camel case (`coreContracts`, `platformStorage`). (9) In `packages/platform` an entry
  `./<module>/<name>` is a body, and `kit` is for tests. (10) `shell.registry` needs `shell.events`. (11) Schemas are
  written with `zod/mini`. · (1) callers cannot forget a failure they see in the type. (2) the schema's copy drops the
  fields of a newer version. (3) a crash leaves no half-moved storage, facts are never rewritten, one bad record blocks
  no library, and a record from an older backup takes the same path. (4) the manifest stays true, because the code
  cannot do more than it says. (5) two flows that read and then write would lose a change. (6) a test can then show that
  a broken body fails it. (7) a text in a manifest can be dropped from the build while the code beside it stays.
  (8) `import` cannot be a name, and `player` is the name of two modules. (9) T-05 can then check it from the path.
  (10) it connects the listeners. (11) about 5 KB of the first screen instead of about 23. Open, before wave 4: the
  reader may delete the reading history (SPEC S-072), and the port has no way to delete a fact.
- 2026-12-23 · New task T-24, a storage body over IndexedDB (PLAN §12), before T-18. · T-18 keeps the chosen language, and
  no task of stage 0 built a storage that survives a reload. Added during the night build; Moni has not seen it yet.
- 2026-12-23 · T-13, generated documents. (1) The tables of modules and events left `ARCHITECTURE.md` for `MODULES.md`
  and `EVENTS.md`; the picture and the waves stay there as generated blocks. (2) `docs/architecture/modules.mjs` stays
  until every module is built, not only until the end of stage 0: a planned module is shown from its line, a built one
  from its manifest, and `pnpm generate` fails when the two contradict each other in a field. (3) A built module that
  has no line there fails too. (4) The events left `modules.mjs`; `EVENTS` in `core.contracts` is their one home. (5)
  The generator loads the door of every module instead of reading its text. (6) What an event carries is not repeated
  in `EVENTS.md`. (7) A built module may lack needs and events that its line names, until its wave is finished
  (`FINISHED_WAVES` in `modules.mjs`); `MODULES.md` shows them as still to come. It may never have one that the line
  does not name. A finished wave has no module that is not built. `core.contracts` is not compared, so a manifest may
  name it or not. (8) The scaffold of T-12 builds only modules that already have a line in the plan, and starts them
  without needs and events. · (1) two copies of eighty rows would both have to be read to know that they agree. (2)
  most modules come in waves 1 to 7, and until then the plan is all there is; comparing each time finds a change on
  the day it is made. (3) the compiler does not know the names of modules, so this is what catches `feature.nots`, and
  a new module is a decision. (4) the map in the code was complete and a test had held the two equal; a second copy
  could only grow wrong. (5) the kinds and the error codes are values, and only running the code gives them. (6) it is
  a type, which is gone when the code runs. (7) stage 0 builds slices of twelve modules: `feature.onboarding` comes
  without `shell.import`. If its manifest had to equal the finished line, it would name what it does not use, and the
  registry would refuse to start without it. A wave that is called finished must not hide what is missing; and every
  module uses `core.contracts` for its manifest, so naming it says nothing. (8) a new module is a decision, and a core
  or platform module that nobody in the plan needs is refused.
- 2026-12-23 · T-05, the rules between modules. (1) They joined the structure check: one command, one report, and the
  step `module-check` of `pnpm verify` is not made. This changes departure 9 of the plan approved on 2026-12-22. (2) A
  module is a folder with a `module.ts`, and its id is its layer and its folder. None lies inside another, and an
  `index.ts` stands only in a module or as the door "." of a package. (3) A module imports only modules that its `needs`
  name, and the check reads them from `module.ts` as plain texts. (4) There are no warnings any more: every finding
  fails. What has to wait for a task is named with it under `awaited`, and that line fails once it is settled. (5) The
  list library → folder is data in `structure.config.json`, not a lint rule, and an unlisted library may not ship. (6)
  Core uses no `Date` at all, not even `new Date(value)` or a `Date` as an argument, and no `Intl.DateTimeFormat`. (7) A
  feature's tests import no other feature either; tests may use bodies and modules that `needs` do not name. · (1) Both
  would read the same imports. (2) The folder of a module has no fixed depth (`engines/formats/epub`), and shared
  folders such as `edge/src/routes` are no modules. A copied id or a module inside another would pass for that one, and
  a door without a manifest would escape every rule. (3) The registry, the documents and the removal test trust `needs`,
  and a missing one stays invisible until a module is off. (4) A warning that nobody has to act on is soon a list that
  nobody reads. (5) One place to look, and the message can say where to add it. (6) The day and the hour of a `Date`
  depend on the time zone of the device, so the same facts would give other numbers on another phone; one rule without
  an exception is also easier to remember. (7) A test of notes that needs the statistics breaks when the statistics are
  deleted. Not checked: a need that no import uses, because a module may use another only through a port or an event.
- 2026-12-23 · T-10, storage. (1) A storage body writes only a `StorageDevice` (get, get all, replace in one step,
  remove); `createStorage` makes the port from it. (2) A device keeps records as objects under their full key; the
  memory body turns them into JSON text by itself. (3) The name of a kind may not hold a colon. (4) A field the kind
  does not know keeps its stored value, whatever `next` returns. (5) Every promise of the kit has a deliberately broken
  body that breaks it, and each such body names all the promises it breaks. (6) The test that the version of every kind
  is the number of its last step waits for T-13. (7) New fields are checked twice, as they were given and as JSON brings
  them back. (8) A device calls the function that decides what to store exactly once. · (1) steps, checks, unknown
  fields and refusals are then the same on every device, and T-24 and the Android body cannot get them wrong. (2) a
  database can add an index on a field later. (3) the records of a kind `a:b` would lie among those of a kind `a`. (4)
  the caller cannot know what the field means. (5) a promise that nothing breaks proves nothing. (6) T-13 reads the
  kinds from the doors of all modules; until then a call with such a kind rejects, so a wrong version cannot store
  anything. (7) JSON turns `NaN` into `null`, which would be stored without a word where a field allows it. (8) it runs
  code of the caller, which may count or collect.
- 2026-12-23 · T-21, the server. (1) The first route is `GET /v1/profile/records/:kind/:id` of `edge.profile`: one
  record of the reader who asks. (2) The account is part of the key of the table and of every query, so another reader's
  record gets the answer of one that does not exist, 404 and never 403. (3) Who asks comes from one port, `SignInCheck`;
  the shipped Worker has a body that recognises nobody. The sign-in will travel in the `Authorization` header, never in
  a cookie. (4) A route gives back the stored JSON text itself. (5) A module of the server is a folder in `edge/src`,
  and the HTTP side of a route is one file in `edge/src/routes`. (6) Every guard stands before every address, not in the
  routes; only the browser's question before a request (OPTIONS) is answered by the origin guard and not counted. (7)
  Tests use the SQLite inside Node; Wrangler is not installed. (8) 64 KB a body, 10 seconds an answer, 120 requests a
  minute from one IPv4 address or one first half of an IPv6 address, counted by Cloudflare. (9) The server's codes live
  in `edge` and have no words for the reader. (10) The route kit is `edge/test/support/route-kit.ts` and not beside its
  interface, as PLAN §4 says of kits. (11) A module of the server keeps its tests in `edge/test/<name>`; the tests of
  the shared parts use a route of their own. · (1) the smallest thing an approved job of the server does; it only reads,
  because SPEC §8 asks for a legal review before the server stores anything. (2) a second answer would tell a stranger
  that the record exists; two phones give the same book the same id. (3) closed until someone opens it on purpose; other
  sites cannot borrow a header as they can a cookie. (4) a copy made by the server would lose what it does not know. (5)
  PLAN §4 names the folder for routes, §3 asks for one folder per module. (6) a new route cannot forget them; the
  question reaches no route and no database. (7) Wrangler and all that is built on it bring LGPL-3.0 code and an
  unlisted licence name (`docs/STACK.md`, "The server"); that is Moni's to accept. (8) all records of one reader
  measured 88 KB; the two others are first guesses, to be set again when real phones ask; one connection owns a whole
  half of IPv6 addresses and could take a new one for every request. (9) `ERROR_CODES` refuses a server module; the
  module of the app that receives a code owns its words. (10) it needs Vitest and a test sign-in, and the compiler keeps
  both out of `edge/src`. (11) deleting the module then deletes its tests and breaks no other. Open: the first route
  that writes has to prove that another reader's record stays unchanged (PLAN §8).
- 2026-12-23 · T-07, words of failures and property tests. (1) The check of the failure words is a test,
  `scripts/words/`, and it calls every other key of a word file unused. (2) Scripts import our packages through their
  doors: `@app/core` is a dev dependency of the root package. (3) Property tests use `fast-check`. (4) The property test
  starts from the JSON text, not from the made-up object. (5) The check does not look for an English text left in
  `bg.json`. (6) The next step for a damaged record is to remove it and add it again. · (1) failures are the only texts
  so far, and a key nobody uses is mostly a misspelt one; the task that adds the next user of words adds its keys there
  (T-12 for the public words of a manifest, T-16 for the screens). (2) a path into the folder of a module would go around
  its door. (3) the forge's testing chapter names it; it is MIT and does not ship. (4) the text is what a storage holds;
  `JSON.stringify` writes `-0` as `0`, so a made-up object with one would differ before our code sees it. (5) it would
  find an exact copy only; whether a text is good Bulgarian is for the reviewer. (6) the storage port writes nothing over
  a damaged record, and `remove` is its only way out. A fact cannot be removed: the screen that shows a damaged one may
  need other words.
- 2026-12-23 · T-08, registry and events: choices the settled borders left open. (1) The door of `shell.events` offers
  `createEventBus`, and only `shell.registry` may call it. (2) The bus asks the manifest for a listener at every event
  and keeps none. (3) A switch moved to where it already stands is saved again, but no subscriber is called. (4) A
  subscriber that throws is reported with `console.error`; the others are called and the choice is saved. (5) Personal
  switches are saved one at a time, and each save stores where the switch stands when it begins. · (1) a module
  is reached only through its door, also from inside the shell. (2) `import()` remembers what it has loaded, and a
  listener that did not load is tried again. (3) the first save may have failed, and the reader tries again. (4) a
  broken screen part must not cost the reader a choice. (5) of two quick moves the first save could finish last, and the
  next start would show the opposite of the reader's last choice.
- 2026-12-23 · T-12, the scaffold commands. (1) `new:module` drafts only a module that has its line in `modules.mjs`;
  for any other the refusal holds the line to fill in, and there are no flags. (2) The manifest of a draft needs only
  `core.contracts`; the needs, the events and the slots of the line stand beside their fields as TODOs. (3) A draft
  passes `pnpm verify` and has a todo test (`it.todo`) besides its TODOs. The TODO carries the name of the draft,
  `TODO(feature.notes)`, not an issue; PLAN §4 is corrected. (4) The sockets are data: storage body, storage step,
  server route. A failure code is not among them. (5) The draft of a storage body keeps its records in memory, the one
  of a route reads the table of `edge.profile`, the one of a storage step touches no kind. (6) `MODULES` is in the order
  platform, engine, shell, feature, and by the alphabet within a layer. (7) Templates are plain texts; lint and the
  compiler check the finished files in a copy of the repository. (8) The public words of a manifest belong to the check
  of the word files; a draft holds one sentence, marked `TODO:`, in both languages. (9) The table of module folders
  moved to `scripts/shared/module-folders.ts`. (10) CI has a job of its own for it, `scaffold`. · (1) a new module is a
  decision, and what it does would otherwise be written in two places. (2) a manifest says only what the code does, and
  a draft uses nothing else. A need that is built is not enough: the registry also wants it in `MODULES`, and a port
  with a body, or the app does not start. An event that nobody sends would be wrong in every document made from the
  manifest. (3) PLAN asks for a green draft; the count of todo tests keeps a green one from looking finished, and when a
  draft is written there is no issue yet. (4) a code has an owner and words in two languages, so it is no piece with one
  name; the compiler and `pnpm test` already name all that is missing. (5) each is the smallest that keeps the real
  promises of its kit. (6) the order of the layers in every document; it keeps two branches from always meeting on the
  last line. (7) a template imports what lies beside the finished file, so no tool can follow it where it is. (8) T-07
  left them to this task. (9) the scaffold and the check of the words must agree. (10) all of `verify` on the copy takes
  about 40 seconds, too long for `pnpm test`; `docs/STACK.md` asked for the action with the third job. Open: nothing yet
  keeps a sentence marked `TODO:` out of a public page (T-20), and the module of a book format is moved to
  `engines/formats/` by hand until its socket is cut. Added at the merge: (11) the door of a drafted server module joins
  `awaited` in `structure.config.json`, settled by the module itself, because no route imports it yet; the author
  removes the line with the first route. (12) `new:module` ends with `pnpm generate`: the documents list every module.
- 2026-12-23 · T-24, the browser's storage. (1) Records are kept with the browser's own IndexedDB, without Dexie, which
  PLAN §4, §10 and §11 and ARCHITECTURE named; those places are corrected. (2) One database, `pagenest`, with one store,
  `records`: full key → record, as an object. Its version stays 1 while no index is needed. (3) An opening may take 5
  seconds; after that every call answers `STORAGE_BLOCKED` at once, until the browser gives the database after all. A
  transaction has no limit. (4) A lost connection is opened again, once, before anything of the call has run; a
  transaction that the browser ended is not repeated. (5) A tab lets go of the database as soon as another one wants to
  change or delete it. (6) How safely Chromium writes stays at its default. (7) Browser tests are `pnpm e2e` and a CI
  job, `browser`, not a step of `verify`; a part without an app gets a test page in `tests/e2e/pages`. (8) They run in
  Chromium only, for now, and without a `trace`, which the forge's testing chapter asks for. (9) The set-up steps of CI
  are one action of our own. (10) The kit also lists an id that begins with U+FFFF, and lists while another open body
  removes a record. · (1) five small operations: the storage module is 2.8 KB with it and 32.6 KB with Dexie, a quarter
  of the first screen's 125 KB; what Dexie adds, indexes, upgrades and live lists, nobody uses. Wave 1 may ask again
  when a list needs an index. (2) records move to a new form when they are read, so the database has nothing to move.
  (3) an opening can wait behind another tab without any event, and the first screen waits with it, once and not again
  at each of its calls; a write that is given up and then kept would tell the reader something wrong. (4) `next` runs
  code of the caller, and only then is it sure to run once. (5) otherwise an old tab would hold up the new version of
  the app. (6) a stricter write waits for the disk at every fact and costs battery; a power cut can lose the last
  moments. (7) `verify` has to work on a computer without a browser. (8) the others cannot be run on the building
  machine, so a red check could not be examined there; each adds a download to every push. They join with the screens
  (T-17). A trace is a file, and CI keeps none. (9) as `docs/STACK.md` asked for with the third job. (10) the usual
  upper bound, prefix + U+FFFF, misses the first; a body that reads keys and records one after the other mixes them up
  in the second. Open: in a private window that refuses storage nothing is kept, not even until the window closes; the
  forge's chapter would go on in memory. T-16, the first screen, decides that and tells the reader.
- 2026-12-23 · T-11, composition roots. (1) The page chooses its root by the mode of the build. Until T-22 it names
  `main.web.ts` and nothing builds `main.android.ts`, although it is type-checked and tested. T-22 then writes
  `/src/main.%MODE%.ts` in `app/index.html` and in its test, `app/src/main.test.ts`; sets `mode: "web"` and the output
  folder `dist/web` in `app/vite.config.ts`, and lets the same test check that mode in the text of the file, imported as
  `../vite.config.ts?raw`; and adds the script `vite build --mode android --outDir dist/android`. (2) The root entries
  of core and platform, from before they had modules, are gone, and so is `clamp`, which nothing used. The one of
  engines stays until its first module. (3) The tests of the roots and of `startApp` lie beside them in `app/src` and
  are named under `noLayer`. (4) Both roots hand over the memory body for now, the web root until T-24 and the Android
  root until T-22. · (1) Vite fills in `%MODE%` by itself, so there is one page, no plugin and an `index.html` in both
  folders; a second page would come out under another name. Vite empties its output folder first, so neither build may
  lie in the folder of the other, and whatever leaves out `dist` leaves out both. Tried with Vite 8.4.5 in a copy: each
  build held its own root only and left the other one in place, and `vite` still served the web root. The test reads
  text because a plain import of the settings does not compile: the file belongs to `tsconfig.tools.json`, not to the
  project of `app/`. `import.meta.env.MODE` then names the device, so code asks `PROD` or `DEV` for the kind of build.
  (2) two ways into a package are one too many, and code without a module has no card and no owner; git keeps it. (3)
  both files stand outside the layers, and so do their tests. (4) no body for a device exists yet, and a root without
  one does not compile.
- 2026-12-23 · T-09, the four switches: choices the settled borders left open. (1) The door of `core.entitlements`
  offers the Free/Pro table itself, `TIERS`, beside `tierOf`. (2) `feature.gamemaker` is `pro` without a free part. (3)
  The build-off check is a test in `app/test/`, a new folder without a layer. (4) It also reads what a worker is built
  from, the files a style sheet is joined from, and copied files such as pictures; it does not see what the build
  writes in place without naming its file, such as a small constant. (5) Tests of the switches use a made-up table,
  `registry/test/made-up-tiers.ts`.
  · (1) `tierOf` answers "free" for a misspelt id, so only the table shows a row too many; `feature.pro` will list from
  it what Pro gives. (2) SPEC S-095 and the module list say so. The free sample gamebook of F2 is one to play (S-094,
  AC-76) and belongs to `feature.gameplay`; a free try at making one would be one row, `mixed`. (3) Vite is installed in
  `app/` only, and the types of Node must not reach the screens. (4) A worker is a build of its own, and the engines
  will run in workers; `chunk.moduleIds` names neither a joined style file nor a copied file, and all of them reach the
  reader. To see the constant, the check would have to build differently from the app, and would then blame code that a
  constant switches off and the app leaves out. (5) Moving a row changes a price, not how the switches work, so it may
  not break their tests.
- 2026-12-23 · T-14, the documentation check. (1) `pnpm docs:check` holds only what no other command holds; a stale
  generated document stays with `pnpm generate --check`, the length of `AGENTS.md` and `STATUS.md` with
  `pnpm structure`. PLAN §7.3 names the command for each promise. (2) It asks for a sentence of TSDoc at every exported
  name of every source file, not only behind the doors. (3) A card names every value that a door of its module exports,
  and every event of its manifest; types are free, and nothing judges a name too many. (4) A path may be shortened to
  its end. A file still to come may be named when the "Files:" line of its task has it; a link may not lead to one, so
  `docs/TOUR.md` names its files as links. (5) What an entry of `DECISIONS.md` or `LEARNINGS.md` says about files and
  sections is not checked; the decisions and tasks it cites are. (6) A made-up path stands in quotes or has an open part
  such as `<name>`; a name in quotes is no id either: "S24". (7) Cited tasks are checked like decisions, and the
  glossary must have every built module and its events. · (1) two commands that hold one promise give two messages for
  one mistake. (2) every name behind a door is an export of the file that declares it, so this is the shorter check and
  holds more: `AGENTS.md` asks for TSDoc on every export. (3) the compiler asks for a dozen types in the door of
  `core.contracts`, which no card of 40 lines should list; a card may name a method, or an event of another module, and
  a script cannot tell those from a name that is gone. (4) `storage/port.ts` is how people write; the plan is approved,
  so what it announces is no mistake. (5) an entry speaks about its day and is never rewritten, but no decision is ever
  removed from the list. (6) without a sign for it, an example looks like a file that was lost. (7) both cost a few
  lines; PLAN §7.1 and the glossary itself promise the second. Not checked: a "Files:" line whose task is done without
  the file, a section cited without its document, the ids of `SPEC.md`, and a folder by the end of its path, which looks
  like the entry of a package. `STACK.md`, "The documentation check", lists the forms that are recognised, and the likely
  ones that are not.
- 2026-12-23 · T-20, the facts file and the public layer. (1) **Every public text is a draft for Moni**: the store
  title, the two sentences about the app and the whole home page, in both languages. (2) The texts say what the app
  will do, and that nothing can be installed yet; that sentence leaves by itself when the first platform is available.
  (3) The web app stands as "soon", not "available" as on 2026-12-22. (4) The platforms have icons of our own and words,
  no store badge. (5) No price is shown. (6) What Pro gives is listed from `TIERS`. (7) The Bulgarian page says "ти".
  (8) The public layer is a command of its own, `scripts/public/`, beside `pnpm generate`. (9) `/` sends the visitor to
  `/en/` from the page itself. (10) The sitemap gets its days from fingerprints of the words. (11) `robots.txt` lets
  every bot in and says nothing about training bots. (12) The hedgehog on the page is the approved drawing. (13) The
  page does not say in which order the apps come: the answer about installing says only that the app starts on the web.
  · (2) a page may not promise what is not built. (3) there is no web app at the address yet; one line changes it. (4)
  Apple's page, read on 2026-12-23, gives its badge to apps that are in the App Store or can be ordered there, and
  forbids a translated one of our own. Google's page could not be opened from the build machine, so its rules are still
  to be read before a Google Play link is shown. (5) F7 leaves the final price for the launch. (6) a page that calls
  free what the app sells, or the other way round, would be a false promise. (7) the approved drawings speak to the
  reader so; the failure words in the word files say "вие", and Moni chooses one for both. (8) its source is the facts
  file, not the modules, and it also builds a website in two modes. (9) it works with any host; the task that puts the
  site online may replace it with a real redirect. (10) PLAN §9.1 asks for real change dates, and a rebuild is no
  change. (11) that is a policy choice for Moni (PLAN §9.2). (12) D13 leaves the final artist open. (13) with the states
  of 2026-12-22 the iPhone ("soon") looks nearer than Android ("later"), while SPEC S-100 builds it after Android; a
  sentence with the order would contradict the block beside it. Also found: the npm package of Sofia Sans has the
  Bulgarian letterforms by default, which answers that question of D4. Open for Moni: whether Android should say "soon"
  too, one word in `app.config.ts`. Open: how iOS names "Add to Home Screen" in Bulgarian (Apple's help could not be
  opened from the build machine, so the page describes the step and quotes no name); the pages for privacy and terms,
  which have to exist before the site is public; the page for a wrong address, the response headers and the choice of AI
  bots at Cloudflare, with the task that puts the site online; the checks of PLAN §9.2 in CI.
- 2026-12-23 · T-16, look, words, the first screen and offline. What PLAN §11, points 10 to 13, says is not repeated
  here. (1) `eslint-plugin-react-x` checks the hooks, not `eslint-plugin-react-hooks`. (2) The icon is a **placeholder**
  of our own: a hedgehog behind an open book on the water. (3) The look has more names than the settled sheet: the
  values of the water, `--look-bar`, `--look-empty-cover` and `--look-shadow-…`. Not in the approved drawings, and so
  for Moni to see: the colour `--look-bar`, the empty cover, how large the three lights of the ground are and where they
  stand, and where one colour of the water goes over into the next. (4) `Water` belongs to `shell.look`, not to the
  shelf. (5) `saveChoice` in `platform.storage` is the one way to keep a choice of the reader. (6) The worker gives the
  browser the SHA-256 of each file it keeps. (7) An address that does not exist gets the server's answer; only without a
  connection it opens the app. (8) The files for the icon of the phone are not kept offline. (9) A choice of language
  that a later one overtakes is no failure. (10) Only the first language of the device that the app has counts, so `de`
  alone gives English. (11) A new small task, T-25, the first slice of `feature.settings`. (12) All texts of the first
  screens are drafts until Moni has read them. (13) The oldest browsers we support are named in `STACK.md`.
  · (1) the usual plugin brings `caniuse-lite` under CC-BY-4.0, which is not an allowed licence. (2) an installable app
  needs one, and the real one is drawn with the hedgehog. (3) the approved drawings have the water on every screen, and
  the bar of the phone needs one flat colour out of the ground of the page; the drawings have no such bar and no empty
  shelf, and their lights move. (4) the first run and Settings stand on the same water. (5) the personal switches had
  the rule for a damaged record already, and the language and the first run need the same. (6) a release in the middle
  of the first visit would otherwise mix two versions. (7) a wrong address that answers as if it were right hides the
  mistake from the reader and from search engines. (8) 87 KB that the app itself never shows. (9) the reader got what
  they asked for last. (10) English is what most of the others can read. (11) T-18 has a section for Settings and no
  Settings to put it into; it still needs Moni's word, like T-24, because his approval names T-01 to T-23. (12) they
  were written by the builder. (13) they are the first that know what a screen is likely to use of ES2024, the target of
  the build.
- 2026-12-23 · T-15, window, pages, layers and motion. (1) No router: the address names the open screens, and the
  browser's history has one entry for each. (2) Where a hinge leaves less than 320 on one side, the window has one
  page, on the larger side; pages beside a hinge are at most 800 wide too. Narrows L15; S-019 and AC-16 changed. (3) Of
  a device that folds twice only the first hinge counts. (4) A hinge that runs across divides nothing; S-019 and AC-16
  changed. (5) A part is loaded with an effect and not with React's `Suspense`. (6) A screen that loads or did not open
  has the frame of a screen, with a heading and Close; a loading one is shown after a second. (7) Close stands below
  the scrolling content. (8) When a module goes off, its open screens close. (9) An address that names the lowest thing
  the reader sees, the home screen, opens nothing. (10) An address written over open screens begins a history of its
  own. (11) Escape closes one screen for one press, and none while the key is held or a word is being chosen on an
  Asian keyboard. (12) The name of a screen has only letters without accents, digits and hyphens after its layer. (13)
  The window, the open screens and the registry keep their subscribers with `createSubscribers` of `core.contracts`.
  (14) A movement that already runs when the reader turns on "less motion" comes to its own end. (15) The layers are
  `companion`, `main`, `full` and `sheet`; ARCHITECTURE §7 changed. (16) An address whose screens are all off or gone
  counts as none, so a module may still say what opens first. (17) What stands in for a book, while it loads or when it
  did not open, keeps to one page.
  · (1) a library would bring addresses for pages, and ours are layers; Back has to close one screen, wherever it was
  opened. (2) screens are drawn for 320 to 800, and nothing may be read across a hinge. (3) two pages is the most the
  app has, and a second gap inside a page would need a third. (4) decided with L15: other screens use the whole window;
  the reader, the player and the home screen get their own drawing for it (S8, N6). (5) React holds back what follows a
  `Suspense` stand-in for 300 ms: a first opening took 310 ms, measured, and takes 30 this way. (6) an installed app on
  an iPhone has no Back button, so the reader could not leave; what flashes by for a moment looks like a mistake. (7)
  it is always within reach of the thumb and covers no text. (8) Back would meet an entry with nothing to close. (9)
  the same. (10) the entries below know nothing of its screens, so counting them would close the wrong ones. (11) a
  held key would close everything. (12) a "/" would divide the address, a ":" is kept for the book of a reader in wave
  1. (13) each had written the same list; core has no console, so each reports in its own words. (14) asking at every
  frame would make the browser compute the styles each time; the water of wave 1, which never ends by itself, will have
  to ask. (15) the room and the shelf have to lie side by side; nothing uses an alert yet. (16) a new reader with an
  old link would miss the first run. (17) a book divides both pages itself, a stand-in does not.
- 2026-12-23 · T-17, the screen matrix. (1) The checks run inside the page, as modules that Vite builds beside the test
  pages; a test gives them a camera and a keyboard. (2) A screen check takes the element of a screen, not its name. (3)
  Every fault is drawn, close to its limit, on a bad screen of its own, which its check has to blame and no other
  may unless the proof names it, and one sound screen holds what would alarm a careless check.
  (4) Contrast is measured on pictures, with and
  without the letters. (5) A main action is a `Button` of `kind="main"` and has to be 44x44 px; everything else 24x24.
  (6) One test for each screen, language, look and window; text at 100 and 115 % in each, at 200 % in the smallest window
  only; `rest`, `focusRing`, `textSize` and `keyboard` at 100 % only. (7) Browser tests are never tried a second time.
  (8) axe is not installed. · (1) they share code in small typed files, and a function handed over by Playwright could
  not import any. (2) what stands outside the screens, such as the note of a failed start, passes the same checks. (3) a
  check that was never red proves nothing, and one that cries wolf is soon ignored. (4) gradients, glass and pictures
  are in no style of an element. (5) WCAG 2.5.8 asks for 24; 44 is our own bar for what most readers press. (6) opening
  a page costs more than checking it at one more text size (about 0.5 s against 0.2 s), larger text moves things but
  changes neither the order of the keys nor what moves, and the smallest window has the least room. (7) a test that
  passes only sometimes hides a fault in itself or in the app. (8) it is under MPL-2.0, which Moni has to accept by
  name.
- 2026-12-23 · T-18 and T-25, the first run and Settings. (1) The first run is one screen: "Welcome", the language,
  Start. The drawn title ("Read and listen. The hedgehog grows with you."), "Step 1 of 3" and "I already have a
  hedgehog" wait for wave 1 (**the button for wave 3: wave 1, answer 17, below**). (2) What is kept about the first run
  counts as done when it cannot be read. (3) Start closes the first run before anything is saved, and a save that fails
  is written to the console only. (4) The chosen language has a tick, not only another colour. (5) Settings stands on
  the ground of the look, without the water. This corrects the reasons (3) and (4) of the T-16 entry above, which say
  that every screen has the water. (6) A section brings its own heading; its form is described in the card of
  `feature.settings` and is no shared component yet. (7) Settings without any section says that there is nothing to set.
  (8) The browser tests of both open the app over a storage that a spec prepares, `tests/e2e/pages/prepared-app`. (9)
  The button is "Старт" in Bulgarian, not "Започнете". (10) All these texts are drafts until Moni has read them.
  · (1) nothing on the screen may promise what the app does not have yet. (2) a blocked storage would otherwise greet
  the same reader at every start, and a damaged record shows that someone has been here before. (3) nobody waits for a
  disk or is held by one that is full. As long as the storage can be read but not written, the first run comes again at
  every start: nothing can remember it. A language that was not kept is told beside the buttons while these are on the
  screen; after Start nobody is told. (4) WCAG 1.4.1; the drawing has only the colour. (5) the drawing of Settings has
  no water. (6) there is one section so far; the second one shows what they share, and that piece then belongs to
  `shell.look`. (7) a heading over nothing looks broken; it happens only with `feature.onboarding` off. (8) the app as
  it ships cannot be asked to refuse a write or to start with a damaged record. (9) at 320 px and text twice as large
  the longer word is wider than its button.
- 2026-12-23 · T-19, the removal test. (1) `pnpm test:removal` removes a module as if it had never been built: its
  folder, its lines in `modules.ts`, the doors of its package, its failure codes and the browser tests with its name.
  Its row in the Free/Pro table, its events, its line in the module plan and every storage step stay. (2) It stops at
  the first check that fails. (3) A module that others name in `needs` is reported and not tried; when one of them can
  never be switched off, that is a failure. (4) It runs at night, only on a commit that has not passed yet, and blocks
  nothing. (5) The browser starts the built app and opens every screen that is left; the whole of `pnpm e2e` does not
  run there. (6) The copy of the repository moved to `scripts/shared/repository-copy.ts`, and reading lists with the
  parser to `code-lists.ts` beside it. · (1) eight modules have their row before they are built, and `site:build`
  refuses a sentence without its row, so taking the row out would be red for every Pro module although nothing uses it;
  the words of a failure code lie in the folder, and a code without words fails the tests; stored data outlives a
  module. (2) the checks after it trip over the same line. (3) the registry refuses to start a module without its need,
  so the answer is known; a module that can never be off would make what it needs impossible to switch off too. The plan
  has no such pair today. (4) each module costs a whole build and every unit test, about half a minute here, and that
  grows with every module; the same commit gives the same answer. (5) an id is a plain text to the compiler, so only the
  running app shows that a module is missed; the other browser tests may speak about the module that is gone, by its
  screens and its words. (6) two commands use them now. Open: removing a module together with those that need it; the
  bodies of a platform module with a switch; the time on GitHub's machines.
- 2026-12-23 · T-23, the tour and the recipes. (1) The steps of a recipe are blocks of `sh` and `diff` in
  `docs/EXTENDING.md`, and `pnpm test:recipes` reads them from there. (2) All recipes run in one copy, one after the other,
  and tell one story about a made-up feature, `feature.tea`; at the end `pnpm verify` runs on all of them. (3) What a recipe
  says about a forgotten step is tried as well. (4) That every socket of PLAN §4 has a recipe is checked by the same
  command and not by `pnpm verify`. (5) A recipe may keep a part for a person, "By hand", and is then taken back after its
  proof; only the language has one. (6) A device body and a storage body are one recipe, a statistic and a recorded fact
  wait for their modules. (7) The CI job `scaffold` runs the recipes, no job of their own. (8) The tour follows what
  exists: from the start of the app to a check that holds a rule. PLAN §7.1 promised the way from a book to the grown
  hedgehog; it comes with waves 1 and 4. (9) The copy of the repository moved to `scripts/shared/`, together with T-19.
  · (1) GitHub shows both forms well, every programmer reads them, and a second list for the test could contradict the
  document. (2) one copy costs one installation, each recipe shows how it meets the others, and a made-up feature is never
  built for real. (3) what turns red is the sentence most easily believed and least often true: six of the first ones were
  wrong. (4) a draft of `core.sessions` would otherwise be red from its first minute, which `pnpm new:module` promises not
  to be. (5) about fifteen tests hold made-up modules with texts in English and Bulgarian, each written in its own way, so
  a new language stays red until a person adds a line to each. One helper that gives a text in every language would end
  that. (6) PLAN §4 has one row for them, and the socket is the same: a port and its kit. (7) GitHub rounds every job up
  to a full minute. (9) the structure check lets only tests import a folder `test/`. After the review: (10) the reader of
  the document refuses what it does not understand and skips nothing. (11) A module, a kind of record, an opening step, a
  failure and a public text got their rows in PLAN §4, and a recipe without a row is an error. (12) Where we know that no
  check notices a forgotten step, the recipe says so in a sentence. (13) The test of the start asks the Free/Pro table
  what runs without Pro. · (10) a claim with a missing comma was not tried and stayed in the document. (11) four recipes
  could have been deleted unnoticed. (12) a reader would count on a check that is not there. (13) the first module that is
  wholly Pro would have broken three tests that are not about it. Not checked: that a recipe names every step a reader
  could forget, and the screens in a browser, because this job has none; `pnpm e2e` does that.
- 2026-12-23 · The app may be public at `app.hoglit.com` from now on, before it is finished, and T-26 publishes it. ·
  Moni: "качвай го и да не е само за мен за момента никой не го знае сайта така или иначе", because he wants to see the
  progress. Search engines are asked not to list it until the launch, so nobody finds a half-built app by its name. The
  website `hoglit.com` stays unpublished: its texts promise what is not built yet, and it has no privacy page.
- 2026-12-23 · T-26, the app on its own address. (1) `pnpm publish:app` talks to Cloudflare's API itself, with
  what Node brings; no Wrangler. (2) It publishes, then proves, then puts the old version back when the proof fails:
  every file is fetched from the live address and compared byte by byte, with its type and headers. (3) The page is
  asked for as a browser asks, and plainly as well. (4) The headers are written in one place,
  `app/build/server-headers.ts`, take the policy of the page from its own source, and are not a file of the build. (5)
  Search engines are asked not to list the app until the launch, by one constant. (6) Cloudflare's analytics script
  stays out of the page. (7) The token lives only in GitHub's secrets, and GitHub publishes each commit whose CI on
  `main` is green; started by hand, the newest one of `main`. (8) Without the settings the workflow ends green, with a
  notice. (9) The hash of a file is made of its type and its content. (10) A missing charset is no difference, another
  one is. (11) Files whose names never change keep Cloudflare's own rule for caching, and the check demands it. (12) A
  door of a package may lead to a file in no layer, and `pnpm structure` asks no module of it. · (1) Wrangler brings
  LGPL-3.0, which Moni has not accepted; seven kinds of request replace it. (2) on 2026-12-23 one hash, typed by hand,
  was cut to 16 characters: Cloudflare took it, reported a success and answered for that style file with HTTP 500; the
  first run showed the note that something is missing, and a look at a few addresses had not found it. (3) the edge
  had written a script into the page, but only for a request that looks like a browser's. (4) the service worker keeps
  every built file, and one that the server does not hand out would make every installation fail. (5) the entry above.
  (6) the app promises to send nothing. Moni was asked on 2026-12-23: it stays off until he decides otherwise,
  together with a privacy page. (7) nobody has to keep a key on a computer, and what readers get by itself is always a
  commit that passed. (8) `main` would be red for something no commit can repair. (9) Cloudflare does not ask again
  for a file it has, so a corrected type would otherwise never arrive. (10) each of our texts is read as UTF-8 without
  it, and the files uploaded by hand before this task have none. (11) it says what we want: ask before every use. (12)
  what builds the app is no module, and `scripts/publish/` needs its headers; no layer may import such a file.
  Not checked: a real publication, which first happens on GitHub after Moni has added the token; the way back against
  the real service, tried only against a made-up one; the workflow on GitHub, whose form alone was checked (actionlint
  1.7.12, by hand); whether the one permission of the token is enough, which the API description says; any browser but
  the requests that imitate one; and the 20 minutes the job may take, worked out and not measured. Known and left so:
  the build does not inherit the token, but a hostile build package could read it, because both run in one step; a step
  without the token for the build would break the rule that the command publishes only what it built itself.
- 2026-12-23 · W1-01, wave 1 is approved: the tasks of `docs/WAVE-1.md`, with the recommended answer to each of the 17
  questions in its §8. Asked in one sentence whether he approves both, Moni answered "Да". The numbers below are those
  of the questions; one is cited as "wave 1, answer 5". (1) The lines of the module plan change as the question lists
  them, and small settings are said to be where they are, in IndexedDB. (2) `platform.net` moves to wave 3, so W1-52
  falls away. (3) The two prototypes are a private page behind a sign-in on his Cloudflare account, their code lies in a
  private repository of its own, and the pass lines of `docs/WAVE-1.md` §2 hold. (4) After a new font or size the page
  begins exactly with the saved sentence, and the page before it may be shorter. (5) Inline styles stay forbidden on the
  reading page and only pictures of the book are added to the policy, if W1-02 confirms it on the phone; then this
  replaces point 7 of PLAN §11. (6) The lower bar shows only the buttons that act, so AC-07 counts four from wave 3 on.
  (7) AC-24 gets one exception: with `engine.epub` off the shelf stays and says why the book does not open. (8) The wave
  may close without its Android task, W1-53, and AC-19 then stays open by name. (9) The internal id `pagenest` is final.
  (10) The bundled story by Yovkov is „По жицата“, after a legal review, which may start now. (11) The privacy text goes
  to review now, reports of a problem go to hello@hoglit.com, and each session holds a random number of the device,
  which that text names and which is kept only on the device (**changed the same day: privacy, below**). (12) The app
  says "ти", the drawn sentences of the first run promise only what is true today, and the still drawing of the hedgehog
  stays. (13) The oldest Firefox is 125 instead of 121. (14) MPL-2.0 for axe and CC BY 4.0 for a set of small test EPUBs
  are accepted for tests only; the list of licences for what ships stays as it is. (15) Own fonts and themes come in the
  smallest form, one font file and two colours, drawn before W1-44. (16) A line of wave 1 may say "from wave N" of a
  part that nobody can use yet; for `core.companion` this narrows DEF-01 of the SPEC. (17) Three approved sentences
  wait: an interrupted import goes on by itself from wave 5, page breaks are saved from wave 3, and "I already have a
  hedgehog" is shown from wave 3.
  · What each answer costs stands beside its question. The first task that names an answer under "Depends on" writes it
  into the documents it changes; W1-01 did so with 1, 2, 6, 7, 8, 16 and 17.
  Not done: the legal reviews of (10) and (11).
- 2026-12-23 · Privacy, three changes to wave 1 after its legal check. Asked whether he accepts them, Moni answered "Да,
  приемам трите промени". (1) No number of the device is made or stored in wave 1; this replaces that part of wave 1,
  answer 11. The first backup or sync makes it and adds it to the older sessions. (2) "Delete my reading history" (S-072)
  comes in wave 1 as W1-57, and W1-30, which starts the recording in the live app, waits for it and for the privacy text
  (W1-48). (3) A short privacy page goes up now, because the app is public already; its entry follows with the page.
  · (1) Its only use is to join two devices, and all sessions of one storage come from one device, so nothing is lost by
  waiting. (2) Whoever is recorded must be able to delete it, and until then only everything could be deleted, books
  included. (3) The addresses of visitors reach Cloudflare, which works for us.
  The legal check itself (forge report `Reader app legal check of wave 1.md`) was made by an agent and is no legal advice.
  It could open no text of a law. Its section 6 lists what a lawyer has to confirm. For the bundled books it says: three
  English ones from Standard Ebooks; „Под игото“ from the scan of 1894 and „По жицата“ from that of 1943, whole and with
  the old spelling alone changed; for „Бай Ганьо“ no clean source is known yet.
- 2026-12-23 · Two repairs in the app that is live, both found by the legal review of the same day: every answer told the
  browser to report failed connections to Cloudflare, and no built file carried the licence texts of React and of the
  font. (1) Network Error Logging is switched off for the zone, and Always Use HTTPS is switched on. (2) The live check
  fails when any answer carries `NEL`, `Report-To` or `Reporting-Endpoints`, or when the address with `http` does not lead
  to `https`; a publication is then taken back. (3) Each build writes `third-party-licenses.txt`, with version, licence
  and full text of every outside package that is in it; a package without a text fails the build. (4) A plugin of our own
  does it, not `build.license` of Vite. (5) The file is kept for use without a connection. (6) The lines that Vite and
  Rolldown write into every app are not listed. · (1) the app promises to send nothing, and a first visit should not begin
  without encryption. (2) both are settings of the zone, which no commit sets and Cloudflare can change; the answers are
  fetched anyway, and one header in any of them is enough for the browser. (3) MIT and OFL-1.1 ask that notice and text go
  with every copy, and a list kept by hand would miss the next package. (4) Vite lists scripts only, so the font would be
  missing, and it passes over a missing text. (5) the app on the device is the copy; it costs 2.5 KB, and the licence page
  has to be readable offline. (6) they come from no file of a package, Vite's own list leaves them out, and its licence
  file is 110 KB, nearly all about tools that are not in the app. Seen after the publication: Cloudflare names no charset
  for the new file. All its text is ASCII today; a text with other letters would need one. For a lawyer to confirm: Vite's
  lines in (6).
- 2026-12-23 · Moni gave GitHub the two settings of "Publishing the app" (`STACK.md`), so each commit on `main` with green
  checks is published by itself. The token has the one permission and no end date, as Moni chose. · The first publication,
  15:50 UTC, uploaded 43 files and compared all of them with the live address; this proves the permission, which T-26 left
  open. The broad credential for Cloudflare that cloud sessions had is deleted.
- 2026-12-23 · W1-04, one design for all stored data of wave 1: [adr/001](adr/001-what-a-reader-keeps.md), with every
  field and the alternatives. (1) A book has the id of the edition it began with, and an edition the fingerprint of its
  file. (2) An open session and its fact share one id. (3) One kind, `fact`, holds every event but the sessions: the
  name of the event and what it carried. (4) A new kind, `arrival`, remembers a file until it is on the shelf. (5) The
  units that stay after "Delete my reading history" are one state, `earlierGrowth`, in tenths. That button also removes
  each fact that is not on a short list of those that stay. (6) Settings of the reading page are one kind: a field
  missing in the record of a book is taken from the reader's own. (7) The number of the device is written only into the
  copies that leave it; in the storage a missing number means this device, and so does its own number in a copy that
  comes back; of two forms of one sum of earlier growth the larger stays. (8) A removed book keeps its outline and loses
  its cover. (9) Only place, edition and session are schemas now; a test holds the samples of the other kinds to their
  tables on the page. (10) The door of `core.contracts` also offers the small checks for fields. (11) A window holds a
  lock of the browser for its open session and for each arrival; a start closes or finishes only a record whose lock is
  free, and reads it again under the lock. A session is saved and closed in one step of the database, and only if its
  open form is still there. (12) `feature.library` stores that a book is finished, when it hears the event. (13) A
  character is one UTF-16 unit. (14) `readingSettings` belongs to `core.library`. (15) "Started" is the first session of a
  book and no fact; it left the list of facts in ARCHITECTURE §5.
  · (1) and (2) after a second import or a crash every number is the same. (3) a new event needs no storage step, and an
  older app keeps it. (4) without it nobody could name what did not arrive (W1-20). (5) whole tenths add up exactly, and
  what nobody thought of is deleted, not kept. (6) a default can improve for everyone who never chose. (7) no stored
  fact has to be rewritten, and a sum that comes back is not counted twice. (8) all 24 numbers stay the same, and the
  space is free. (9) the other kinds belong to modules of later tasks. (10) those modules describe fields too, and a
  refusal names each. (11) without it a second window would close the session of the first one, and the rest of the
  reading would be lost. (12) features hear an event after the recorder has added its fact, so a crash cannot leave a
  finished book without one. (13) the offsets of a browser count so. (14) the button of W1-57 may have to remove such a
  record and cannot reach into a feature. (15) one thing has one home.
  Nothing is frozen before W1-10 and W1-30, and W1-02 may still correct details of a place. Asked, not decided: the three
  questions about privacy at the end of the page.
- 2026-12-23 · A short privacy page goes up now, in English and Bulgarian. Moni, asked whether he accepts three changes
  about privacy, of which this is the third: "Да, приемам трите промени". The app at `app.hoglit.com` is public, and the
  internet addresses of its visitors reach Cloudflare. (1) The page says only what is true today; a kind of record that it
  does not name fails a test. (2) It is plain HTML beside the app, at `/privacy/` and `/privacy/bg/`, and no screen of it.
  (3) Its texts lie in `site/pages/` with those of the website, and the build of the app adds it. (4) The name of the
  owner and the company that keeps the mail are facts in `app.config.ts`, as Moni confirmed them the same day. A fact that
  is still open stands there in square brackets, and `pnpm publish:app` refuses a page that shows one. (5) The way there
  is a quiet link in the first run and a section in Settings, the first piece of `feature.help`, which now needs
  `shell.look` for it. (6) It does not mention a personal switch. (7) It has an evening look before the app has one. · (1)
  a page that promises more or tells less is worse than none. (2) it has to open where the app does not start, and a store
  asks for an address. (3) policy, fonts, headers and the offline copy are then those of the app. (4) a red check would
  stop all other work until the last fact is there. (5) the plan gives privacy to that module, and its card says how
  little is there so far. (6) no module can be switched off by a reader yet, so nothing writes one; the test asks for it
  with the first that can. (7) it follows the device, as a page without a script can, with three values of the approved
  Dusk. Not checked: the safeguards under which data leaves the European Union, so the page says only that they may; the
  address of the Bulgarian authority on its own site; whether the law wants a postal address of the owner; that letters
  are really deleted after a month, which a person has to do; any browser but Chromium.
- 2026-12-23 · The two prototypes stand behind a password and not behind the sign-in of Cloudflare; this replaces that
  part of wave 1, answer 3. Moni: "Добре, така го правим с обикновена парола". A small Worker of our own asks for it, and
  the password is a secret of that Worker, in no repository. · The free plan of the sign-in wants a bank card and the
  right to charge it (`LEARNINGS.md`, L-2026-12-23-01), and Moni accepts no such risk. The pages hold no data of anybody
  and are deleted after the test, so a password is enough.
- 2026-12-23 · What "Delete my reading history" leaves (W1-57). Asked the three questions of
  [adr/001](adr/001-what-a-reader-keeps.md), Moni answered "И трите да". (1) A book that was taken off the shelf earlier
  goes with its place and its settings. (2) Books on the shelf keep their place, when it last moved and whether they are
  finished, and the question of the button says so. (3) The number of days with a book stays as a bare number, `days` in
  `earlierGrowth`. Taking a book off the shelf deletes no history; he asked that again, and it holds. · (1) a title is a
  trace of what was read, and nothing shows it. (2) without the place a book on the shelf would open at its first page.
  (3) the finds of the sea are counted in these days (L16), and a number without dates says nothing about when. With it
  `shell.recorder` will need `core.companion`, `core.library` and `core.locator` (W1-57), and `feature.library`
  `core.locator` for the order of the shelf (W1-27); each task changes its line of the module plan.
- 2026-12-23 · W1-06, the sockets for engines, in `core.contracts`, and `openerOf` in the context of a module. (1) A
  manifest says with a function, `opens.knows`, which files are its own, and is shown the first 4 KB of the file, read
  once. (2) Two engines that know one file are a mistake of ours. The kit catches it, because each engine has to say
  no to the sample books of all others; for a file that no test had, `openerOf` throws, also when one of them is off.
  (3) A module that needs a format engine by name stops the start. (4) A chapter is given as HTML text, a picture as
  bytes with a name instead of an address. (5) The one who opens closes; chapters and pictures belong to whoever asked
  for them. (6) A key pressed inside a page goes on to the element around it, a tap is told to the reading screen. (7)
  A third code, `ENGINE_NOT_LOADED`, beside `FORMAT_UNKNOWN` and `FORMAT_OFF`. (8) What a kit is written with
  (`valueOf`, `assertRejects` …) moved from `platform.storage` into the door of the kits of core.
  · (1) marks at fixed offsets cannot describe plain text or what is in a ZIP. In 95 EPUB files at hand, real ones and
  ones made for tests, the mark ends at byte 58, and the first file after it is named before byte 1,300. An EPUB
  packed by hand with a large picture first would be unknown; then the number is raised, or a second argument gives
  the end of the file, and no manifest changes. (2) whether two functions overlap cannot be computed at the start, and
  the order of a list would hide it. (3) otherwise it could be neither switched off nor removed. (4) core knows no
  browser, `core.convert` needs the text without one, and a worker can send it; reading it a second time costs about
  15 ms for 130,000 characters, slowed four times. (5) with two owners a book is closed too early or never. (6) Escape
  is heard by `shell.layers`, which knows no renderer. (7) without a connection the part may be missing, and that is
  neither reason. (8) both kits need it, later ones will, and only core can be imported by all layers.
  Not decided: what a tap on a link in a book does, which no task of wave 1 names. Until then a chapter holds no
  address, so a link is plain text. What PDF and comics add to a `Publication` is a new optional field in wave 5.
- 2026-12-23 · W1-07, the sample shelf. (1) `samples/` is a package, `@app/samples`, with its code in `samples/src`, not in
  `scripts/samples` as planned; a test asks by name, and nobody writes a path. It lies in no layer, and only tests may
  import it. (2) The Bulgarian book is our own text, written for this repository, and so are the hostile book and
  `museum-letter`. (3) No sample is CC BY 4.0 yet, though the record knows that licence. (4) Two books are files made by
  Project Gutenberg, without its name, header and licence; three are packed by us from free texts and our own. (5) Every
  sample has a record on the shelf; only the fingerprint of the packed book or the text decides whether it has changed.
  (6) The KEPUB, the locked and the damaged books are made from the Bulgarian one when a test asks, and their fingerprints
  stand in their test. (7) Too large books are functions with a size, not names.
  · (1) core may not read files, and a package gives it the bytes without bringing Node along. (2) the scanned pages of the
  old book we found could not be opened from here, so no reading could be proved against them; the marked English story
  has no ellipsis, and "Walden" has it only between sentences, written as points. (3) the W3C's test books are under its
  own licence, others under CC BY-SA, MIT or none: another licence is Moni's to allow. (4) an opener that only meets our
  own files is tested against our own habits. (5) it holds for a packed book and for a folder alike, also for an attack
  that got lost. (6) each is then wrong in one way only, and nothing has to be kept twice. (7) the limits belong to the
  task that opens books (W1-13).
- 2026-12-23 · W1-10, `core.library` and the lock on storage steps. (1) A title is made fit to be shown: one line, at
  most 500 characters, without control characters, characters that change the direction of writing, and HTML signs and
  tags left in. Without one the book is called as its file, without the ending of its format, and as a last resort "?".
  (2) "Tolstoy, Leo" stays as the file writes it. (3) The order of titles is that of the letters in Unicode after
  capitals, accents and punctuation are taken away, not that of `Intl.Collator`: numbers by their size, Latin, then
  Cyrillic; "ѝ" is "и", "ё" is "е", "й" is a letter of its own, "ø" is "o" and "æ" is "ae". "The", "A" and "An" as a
  word in front do not count. (4) A series stands where its name belongs, its books by their number, those without one
  last. (5) The search wants each typed word as a part of the title, an author or the series, in any order, compared in
  the same form. (6) Order and search leave out what was taken off the shelf. (7) `book`, `edition` and `file` begin
  with one storage step, 004. (8) A released step has its fingerprint in `released-steps.json`, by `pnpm steps:record`;
  a step that is not there and no empty draft fails the tests. Steps that only a book makes anyone write, today 004,
  stand there in a list of their own and may change until a format engine wakes up; then the tests are red until they
  are recorded, and the privacy page has to name their kinds. (9) `app/test/stored-kinds.test.ts` looked for the saved
  copies under keys that the storage does not use, so it opened none of them. It is repaired and now counts what it
  opens.
  · (1) core has no words, and the name of the file is the only one the reader knows. (2) "Peter Smith, John Doe" are
  two people, "Martin Luther King, Jr." is one: no rule about the comma holds. (3) a collator differs between browsers,
  versions and languages, so the shelf would change by itself; no language is asked for the articles, because many files
  name a wrong one. (4) otherwise a series would lie all over the shelf. (5) nobody types accents and curly quotation
  marks on a phone. (6) a removed book keeps its record, and one forgotten filter would show it. (7) an import writes
  all three. (8) WAVE-1 §4 says that a step is frozen by the task with which the live app first writes its kind; until
  then W1-02 may correct it.
  Not checked: the speed on a real phone; the search in scripts other than Latin, Cyrillic and Greek beyond made-up
  texts.
- 2026-12-23 · W1-05, three browsers and fewer minutes. (1) Firefox and WebKit run the matrix with its proofs, the
  storage kit, the window kit and the proof that a test hears a page which complains; on CI by themselves, elsewhere
  only when asked. (2) They get the size of a window from Playwright, and a script in the page plays the answers of a
  foldable about hinge and posture. (3) What a browser cannot do stands in one list with its reason; the test still runs
  and has to fail. (4) Ports are the setting `E2E_PORT`, and each run builds into folders of its own, past Vite's lock,
  which allows one build of a project at a time. (5) `main` asks GitHub whether CI has passed on the same commit, and
  then checks nothing again. (6) The CI job `dependencies` (T-03) becomes two steps of `verify`, all browsers share one
  job, and the drafts of the scaffold are checked at the end of the recipes. (7) Two browser tests run at a time on
  GitHub. (8) The settings of a tool may import test code. (9) `main` is moved forward with a push, so the rule on
  `main` asks for green checks and for no pull request.
  · (1) a cloud session may install no browser. (2) neither has the two APIs, by MDN's data 8.1.14; in Chromium a test
  compares the played answers with the real ones. (3) a skipped test never says that the browser has learned it. (4)
  then also two runs in one copy do not meet. (5) a mark in the cache of a branch cannot be read from `main`; the list
  of runs can, and no fork can write into it. (6) GitHub rounds each job up to a minute: `docs/COSTS.md`. (7) its
  computers have two processors, and Playwright would use one. (8) they read the ports, and nothing of them ships. (9)
  the merge button makes a new commit, which would be checked a second time.
  Left: `scaffold` only when what it needs has changed. It needs nearly everything, so little is won.
  Found on the way: a window that opens in the very moment in which Chromium ends the old service worker can stay empty,
  because its page is cut off half-way. Seen in 3 of about 90 tries on one busy processor, always within half a second
  after the last old window closed. It made a test hang, which now asks the worker and opens no window; the app is
  unchanged. W1-24, which changes the version in every open window, has to look at this.
- 2026-12-23 · W1-22, `core.sessions`. (1) The count keeps how much longer time counts, not the moment of the last touch.
  (2) A session is cut at midnight and its day never goes back; a flight into the next day cuts it where it was last
  counted, and the days between, on which a book only lay open, make no session. (3) Time while the page is hidden is
  idle. (4) The words of a turned page count when it was open long enough to read them at 1,000 words a minute; a jump and
  the way back count none. A page that was left for another before its words counted goes on when the reader comes
  straight back to it. (5) A new reader reads 238 words a minute, which weigh like ten minutes; each session of 40 to
  1,000 words a minute then counts by its length. (6) "To the end of the chapter" ends at the next entry of the contents,
  whatever its depth. (7) No session is too short to be kept. (8) `RECORDED_EVENTS` names the events that become facts,
  and a saved fact of each has to fit its event for ever, by its type. (9) `fact` begins with step 005, recorded now; the
  sessions with 006, which waits for the first book. The privacy page names `fact` when `shell.recorder` is there (W1-25);
  a test then asks for it. (10) Reading only: listening comes with wave 2, and the line of the module says so. (11) A
  session has one more field than the page of W1-04 had, `wordSeconds`: the active time on the pages whose words were
  counted. The speed is `words` through this.
  · (1) a clock set back would otherwise let an hour without a touch count. (2) a later journey moves no reading, and a
  clock set wrong by years would make thousands of records. The price: a clock that is days ahead for a moment leaves the
  rest of that session on the later day. (3) `Session` in `core.contracts` calls idle all time in which nothing counts.
  (4) nobody reads four times as fast as the average, and a look at a footnote is no reason to lose a page. Only the last
  page left is remembered: who looks two pages back loses the words of one. (5) the average of adults with English
  non-fiction in Brysbaert 2019, as the forge's research gives it. Fiction is 260; for Bulgarian the same research derives
  230 and 215 from the length of the words. So for an average reader 238 is wrong by about a tenth, and in Bulgarian the
  first time left is too short. No threshold is needed at which the app begins to know. (6) one file often holds several
  chapters and one chapter several files; without contents it is the end of the book (E-16). (7) what was not recorded can
  never be recovered. (8) one kind holds them all, so its locked step cannot tell which facts exist. (9) `docs/STACK.md`
  asked for the step, and the page says only what is true today. (10) nothing can play sound before wave 2; the line is
  one more case of answer 16. (11) the page that is open at the end is never turned and has no words. With its minutes a
  reader of 238 words a minute who reads for ten and leaves the book open was learned as 156, and more sessions did not
  correct it. Step 006 may still change, and what was not recorded cannot be recovered. Not checked: the study itself,
  which could not be opened from here; any measured speed in Bulgarian.
- 2026-12-23 · W1-12, `core.text`. (1) Sentences are found by a rule of our own and not by `Intl.Segmenter`. (2) It gets
  one heading or paragraph at a time; a line break is a space. (3) The abbreviations are a table by language, in two
  lists: never the last word, and no end only before a number. A text gets the rows of its language and those of every
  other alphabet, and an unknown language gets all; with English and Bulgarian every text gets all rows. (4) A capital
  letter before a point is an initial, but "I" is not. (5) Counting rule 1 is what adr/001 says, and nothing more: only
  soft hyphens do not count, and nothing is joined or tidied. (6) A word ends at a gap, a dash or an ellipsis and holds
  a letter or a digit. (7) The oldest Firefox is written down as 125 (wave 1, answer 13), although its reason has gone
  with (1).
  · (1) on the 259 sentences of the three marked texts, Node 22.23.5 and 24.24.0 (ICU 78.3), `Intl.Segmenter` alone
  misses 8 ends and makes 42 false ones, with the corrections of the prototype 9 and 5, our rule 1 and 2. And its answer
  may change with a browser or its version: a page would then begin elsewhere, and a recording lose its sentence. What
  is a letter or a stop our rule asks the browser too, but for English and Bulgarian that is settled. (2) the text of an
  HTML body does not say where a paragraph ends, and an empty line in the source means nothing there. (3) "No." and
  "тел." are words too; many files name a wrong language, and rows in other letters do no harm. (4) "So do I." is more
  frequent than Newton. (5) every other change would make a place more than a difference of two offsets. (6) old books
  write no space around a long dash. (7) an answer of Moni is not taken back here; going back to 121 is his to decide.
  Not checked: Safari and Firefox; a real phone; more than samples of texts that nobody marked. Chinese, Japanese and
  Thai have too few words, because they write no gaps.
- 2026-12-23 · W1-02 and W1-03, the two prototypes on a real phone; the pages are
  [002](adr/002-how-a-page-of-a-book-is-shown.md) and [003](adr/003-where-the-files-of-books-lie.md). (1) The tablet
  falls away as a test device of both; this was decided by Moni after the runs on the phone. (2) We go on with
  `foliate-js`. A book stands behind three walls: it is cleaned, its frame runs no script, and the strict policy of
  answer 5 holds. (3) A chapter of more than about 15,000 characters is shown in pieces cut between paragraphs, the next
  piece is read ahead, text comes before pictures, and only pictures near the page are unpacked. (4) The sentence rule
  (A1) is no setting, on the evidence of this phone; wave 3 measures it on pieces, also slowed four times. (5) A place
  points at the beginning of the sentence, or at the first letter of the page when that sentence began far before it or
  fills the page before. (6) Files of books lie in the private folder (OPFS), written in a worker, the file first and
  its record last. (7) Limits of an EPUB: 300 MB, 10,000 files in it, 100 MB for one of them and 1 GB for all, unpacked.
  (8) The app asks the browser to keep the data after the first import and, if the answer was no, once more after the
  first import in the installed app. (9) W1-20 ends the process of the browser by script; W1-46 proves sharing by hand.
  (10) W1-19 writes down its turns and taps on a slowed processor, without a pass line.
  · (1) he expects it to do well; two pages side by side on a large screen are first seen in W1-43. (2) 0 scripts and 0
  requests, the same sentence 10 of 10. (3) long chapters shown whole took up to 508.7 ms, the line is 300; in pieces at
  most 237.1; a chapter with 419 pictures took 1,552.7, cutting it did not help, and a saved place cannot be read ahead.
  (4) PROTO §2.2 makes it a setting if only the rule is slow, but slow is the layout of the whole chapter: in pieces no
  frame of the phone was over 50 ms. On a slowed processor pieces were not enough: 6 such frames in 60 turns; with the
  rule off nobody measured that, so the cause is open. (5) a page can begin exactly with it; a new layout would take
  back a turn inside a sentence longer than a page. (6) both places held every line, and two runs of one phone differ as
  much as the two; the folder frees the space of a removed book at once and takes a large file in parts. (7) ten real
  books stay far below, and 300 MB is the largest that was tried. (8) after installing alone the answer was still no;
  Firefox shows the reader a question, so nobody is asked with each book. (9) the answers on the phone and its record
  did not agree. (10) the prototype missed the lines for turns there: in pieces with the
  sentence rule, in a whole chapter also without it.
  Not checked: text before pictures, which the prototype did not have; Safari, Firefox, WebKit, the Fold, the battery
  saver; fast taps with the sentence rule in pieces; covers in the private folder; whether the tab and the installed app
  share one storage.
- 2026-12-23 · Moni approved all following changes of this project in advance and asked not to be asked. Taken so: whoever
  builds decides, writes the reason here, and what he should know stands in the next report. Not covered, because he has
  excluded or never mentioned it: anything that costs money, letters to other people, the Play store, settings of his
  accounts, and a statement that a lawyer has to make. Books that we ship keep waiting for the legal check (W1-50).
  · his words: "направо одобрявам всички следващи промени и без да ме питаш".
- 2026-12-23 · W1-17, `core.pagebreak`. (1) Two small functions and not one: "start here" is answered before the layout and
  needs no measuring, a rule is asked after it, about one full page at a time. (2) The module does not fill pages itself, so
  it cannot say all breaks of a chapter at once. (3) A rule gives way where the page that it ends would be
  less than a third full. The lines it moves on can still leave a later page nearly empty; the engine takes such a break
  back, in wave 3. (4) `core.text` leaves the line of `core.pagebreak` in the module plan and comes back with the sentence
  rule of wave 3.
  · (1) a layout only for measuring would cost each opened book the time of a second one. (2) that is the work of the
  browser, and a break inside a line wraps the rest of the paragraph anew: what was measured behind it is wrong. (3) a third
  is what the prototype of W1-02 counted as nearly empty; what comes later only a new layout shows, and that is the work of
  the browser too. (4) nothing in wave 1 uses it, and `pnpm generate` refuses a finished wave whose plan names more than
  the code.
  Not checked: a real browser, which comes with W1-19 and W1-23.
- 2026-12-23 · W1-16, `core.locator`. (1) It also needs `core.text`, and its line of the module plan says so. (2) Writing
  and finding take the whole chapter with or without soft hyphens, and an offset is one in the text that was given. (3) A
  found place says what became of its words: `same`, `moved`, `changed` or `gone`. (4) Changed words are found by their
  edit distance, at the count and where a snippet of 20 characters still stands; up to 30 % of the letters may differ, and
  whole words elsewhere win over changed ones at the count. (5) Two places are compared by chapter and count, also when
  their counting rules differ. (6) The kind `place` begins with a storage step of its own, which waits for the first book.
  (7) Any letter can be a place.
  · (1) the counting rule has one home. (2) nobody can then mix up two kinds of offsets. (3) a reader who is shown a guess
  can be told so. (4) with 1 % of the words changed the words around every sixth place are no longer whole; the spots
  where a snippet stands keep the search to a few milliseconds. At 40 % a similar sentence was taken for one that was
  gone. The other order was tried with a song of twelve verses that are much alike: behind 150 new letters it always gave
  the wrong verse. The price: when one copy of a refrain has changed, the reader lands in another copy. (5) an order that
  asks for the text would need the book open; only places that lie close together can change sides. (6) step 004 is
  written by an import, this by a turn. (7) which one is kept is for the engine that knows the page (W1-23), with the
  exception for a very long sentence. Not checked: a real phone; other browsers; a whole book whose text really changed,
  only sample texts changed by the test.
- 2026-12-23 · W1-31, `core.companion`. (1) A star costs as much as the last level, 1,125 units. (2) Growth counts the whole
  active minutes of a day, after all its sessions are added up. (3) The growth from before a deletion must be given each
  time, and has no default. (4) The age follows the level that is shown, not the units. (5) `core.companion` needs only
  `core.contracts`; its line in the module plan and DEF-01 of the SPEC changed. (6) That line promises the highest level
  reached "from wave 4".
  · (1) the growth report says "about every 38 days at 30 minutes a day", and this is 37.5; a curve that went on would make
  each star dearer. It can still change before launch, like the curve (L10). (2) so each minute earns whole tenths, and a
  day earns something exactly when it is a day with a book. (3) whoever forgot it would let the level fall. (4) from wave 4
  on the highest level ever reached is stored, and the age may not fall behind it (R1). (5) the sessions arrive as
  arguments, with their day, and their type is in `core.contracts`. (6) wave 1 works a level out and keeps none, which is
  one more case of answer 16.
- 2026-12-23 · W1-08, a home for the copied engine. (1) The folder of `foliate-js` keeps the untouched files, `original/`,
  and our fifteen changes in one document, `CHANGES.md`: each with a name, its reason and its lines as a `diff`. `pnpm
  copied:write` makes the files that the app uses from both, and they are in the repository too. (2) `source.json` holds
  the id that Git gives to each file of the author. (3) Each copied file has its own host folder: `paginator.js` in
  `engine.pages`, `epub.js` and `epubcfi.js` in `engine.epub`. An adapter in the folder of the copy, as PLAN §4 had it, is
  dropped. (4) Of the zip package only the part without WebAssembly is open, by its full name under `libraries`. (5) Every
  `.js` file in the folder of a copied library is free of our rules, nothing else there is, and one that is not the
  author's fails a test. (6) The types of what we call are written by us beside the copy. (7) The engine keeps the
  attribute `frame-scripts` of the prototype. (8) A list of files, `import.meta.glob`, that could reach the copy from a
  folder above it is refused.
  · (1) one document shows a student what was changed and why, and a check can still tell original and change apart when the
  history of Git is not at hand. Patch files say the same with line numbers that nobody can write by hand. The price is a
  second copy of 101 KB that never ships. (2) with it everybody can compare with the author's repository. (3) one adapter
  would load the paginator for whoever only wants to open a book; the two engines are the adapters. (4) our policy forbids
  WebAssembly, and it is 41 KB in place of 61. (5) else our own code could hide there. (6) without them an import does not
  compile. (7) W1-14 has to try the policy alone, without the wall of the frame, and has to see that nothing that ships sets
  it. (8) no rule could tell which file such a list loads, and the untouched paginator lets a book run scripts.
- 2026-12-23 · W1-25, `shell.recorder`. (1) The storage has two more calls, `turnInto` and `claim`: a record becomes
  facts or its next form in one step, and one window at a time works on it. (2) The recorder sends `session.ended`
  itself, once the fact is stored; it no longer hears it. The event is out of the lines of `feature.reader`,
  `feature.player`, `feature.readaloud` and `feature.gameplay` in the module plan, and out of the block of W1-29; they
  need `shell.recorder` instead. (3) A reading screen tells the recorder when the page is hidden and shown. (4) A
  refusal joins the failures of the start, in the note above all screens, once for each code until the app starts
  again. A session is tried again with the next save; a refused fact is lost. (5) `appVersion` is the address of the
  script that runs, such as `/assets/index-….js`. (6) An open session that is damaged is removed and told once, with a
  code of its own, `SESSION_DAMAGED`; one of a newer app stays. (7) Who still reads when the history is deleted in
  another window goes on with a new session, a new id and nothing counted. (8) The privacy page names `fact` with the
  example that is true first, a new look; the task that first sends a `book.…` event adds the books.
  · (1) two steps would leave room for a deletion or a second window between them. (2) sent by a screen, the event could
  come before its fact, or never after a kill, or twice. (3) the screen knows better than the page whether its book is
  in front. (4) nobody waits for an answer, and a storage that refuses does so every 30 seconds; `STORAGE_FULL` says
  that the last change was not saved. (5) the packages have no version of their own, and a commit number would change
  the app with every document. (6) nothing can read it, and it would be told at every start; `RECORD_DAMAGED` says
  "remove it and add it again", which nobody can do with a session. (7) nothing that was deleted may come back. (8)
  today no module sends any of these events, so the page is a little ahead of the app.
  Not checked: a real phone, both for a killed app and for the bytes of ten years, which must happen before W1-30.
- 2026-12-23 · W1-26, Dusk and Automatic. (1) The time zone gives a city, the city roughly the height of the sun; no table
  of months. (2) Three parts of the day: the sunset begins with the sun 3° high, about 20 minutes before it is gone, the
  night 6° below the horizon, and the day at sunrise. Dusk is the look of the last two. (3) The clock is read once a
  minute, and only while the page is in view. (4) A small script of its own chooses the look before the first paint; the
  policy stays as strict as it was. (5) Dusk has the values of the approved drawings. Ours, for Moni to look at: the
  colour of the phone's bar, the empty cover, and how large the lights are and where they stand. (6) New in every look:
  `--look-on-water` and `--look-soft-on-water`, the two inks that the drawings have for the water. (7) The privacy page
  follows the setting of the device, with the whole file of Dusk. (8) Firefox and WebKit see the second look in three of
  the eight windows. (9) No stored setting yet: the default is in `look-choice.ts`, the record comes with W1-41.
  · (1) a table for Sofia would be wrong by hours in Sydney. It is right to about half an hour, against times computed
  outside the repository with NOAA's equations, up to about 60° of latitude; nearer to the poles, and in a wide zone such
  as China's, it can be two hours off. Where the sun does not set it is Glass all night, and in the polar winter Dusk all
  day. (4) an app script waits for the whole page, and the browser paints meanwhile. (6) the ink of the ground would have
  only 4.3:1 on a button on the water of Dusk, and AC-13 asks for 4.5; the white of the drawings has the 4.68 of L14. The
  soft one is for the bare water: on a button it has 4.0. (8) `docs/COSTS.md`: 15 minutes instead of 18, of 20. (9) ADR
  001 gives the kind `look` to W1-41. **Open for W1-41:** a fixed choice has to be known before the first paint, and
  IndexedDB answers too late. The place that answers at once is `localStorage`, which the plan does not use; without a
  small copy there, a reader with a fixed look would see the other one flash by. Not checked: any phone; Dusk with the
  eyes of Moni; the minutes on GitHub. The splash of an installed app stays Glass, because the web manifest has one
  colour.
- 2026-12-23 · W1-21, `shell.layers`: which book, and the alert. (1) A screen names its book in the address by the id of
  its record, `#full.reader:<id>`; anything but 1 to 128 letters, digits and hyphens is refused by `openScreen`, and in an
  address it counts as a book that is not there. (2) A screen is open once: with another book it is drawn anew and shows
  that one. (3) A feature answers in the slot `app.has-book` whether a book is on the shelf. It is asked only for an
  address, not by `openScreen`. An answer that fails counts as yes. (4) A screen whose book is missing takes along what
  lies over it. At a start the answer is awaited; later the screen opens and closes again. (5) The sentence about it is no
  failure: no code, `status` and not `alert`. A new reader gets the first run and not the sentence. (6) An alert is a
  screen of the layer `alert`, with an entry in the history, and no `<dialog>`. It stands on the right page and covers
  both. Its first button changes nothing and has the focus; a press beside it does nothing. (7) No red for a deletion. The
  shade under an alert has a value of its own in every look, `--look-shade`: the ink would do in Glass, but that of Dusk
  is light and would brighten what lies below. Its value in Dusk is ours. (8) A second tap within 500 ms and 44 px of the
  first presses nothing when another screen, another book or another note lies there now, and does not move the focus.
  **For W1-28:** the frame of a book is a document of its own, so the reader leaves out the taps of the first 500 ms
  itself.
  · (1) whoever sees the address must not learn a title. (2) Back would else lead through books, and one book would inherit what
  was typed beside another. (3) the shell may not read the library; whoever calls `openScreen` has the book in hand. "Not on
  your shelf" would be untrue of a storage that refuses. (4) a list of contents without its book is no use. To wait would hold
  up every Forward. (5) nothing was lost, and a new reader has no shelf yet. (6) a browser closes a `<dialog>` by itself, and
  its history entry would stay behind. The forge closes an alert at a press beside it; on two pages that is the page on which the
  reader was busy. (7) no look has such colours; W1-45 may ask for a red one. (8) both numbers are ours.
  Open, for Moni, before W1-30: by the page of W1-04 the id of a book is the fingerprint of its file, not a random number. It is
  never sent to us, but it stays in the history of the browser. Whoever sees that and has the same file can tell which book was
  read. The layer takes any id, so another one would change only its callers. Not checked: whether a browser that shares its
  history between devices sends this part of the address along; a double tap in a real Safari or Firefox.
- 2026-12-23 · W1-11, `platform.files`, one port for files that are picked, dropped or, later, handed over by another app.
  (1) Picking is a plain `<input type="file">` and answers with a list; an empty one means that nothing was chosen. While the
  file window is open, a second call answers with an empty list. (2) `accept` is empty but on Android, where it is
  `application/*,text/*,font/*` (`STACK.md`, "Gotchas", 11). (3) A drop is taken from the browser on the whole window, from
  the start of the app on, whether or not anybody receives; only the newest receiver gets it. A text or a link stays with
  the field that it is dropped on, but not with one for a date or a time. (4) What is refused has a failure like any other,
  with a code of this module and words in both languages: `FOLDER_NOT_TAKEN`, `NO_FILE_DROPPED`; a file that has gone is
  `FILE_NOT_READ`. (5) What comes at once is a *delivery*, because `arrival` is already a stored record; its `way` has names
  for sharing and opening with. (6) The web body is the Android body until W1-53.
  · (1) no choice is no failure, and two windows would follow each other after a double tap, the first choice lost. (2) without
  it Chrome on Android asks for the camera before a book can be chosen, and the type of a book hides books. (3) a browser
  opens what nobody takes, also a link on a field for a date, and with two receivers a book would be added twice. The app
  only ever offers to copy: after a move the source could delete its own. So a link that may not be copied ends without a
  word, but opens nothing. (4) PLAN §6 asks it of every failure that a reader can meet, and `FailureNote` then shows it
  without code of its own. (5) one word per thing. (6) it is a web view.
  Not tried: a real phone; Firefox and WebKit run the kit and a drag by mouse on CI only. Left for whoever puts a frame on a
  screen (W1-14): only the frame hears a drag over it, so a file dropped there is lost and a link opens (seen in Chromium).
  It has to pass those events on.
- 2026-12-23 · W1-13, is it a book? (1) `engine.epub` reads `container.xml` and the package document with a small reader of
  ours, and the copied `epub.js` with `epubcfi.js` goes; its commit stays in Git. (2) `READER_FILE_DAMAGED`, `_LOCKED` and
  `_TOO_LARGE` belong to `core.contracts`. (3) An archive that lies about its size is damaged, not too large. (4) An
  EPUB is known by its first files, `mimetype` or `META-INF/container.xml`, and never by its name. (5) A book is locked
  when `encryption.xml` names a way that is not one of the two for fonts, or a file asks for a password; the file with the
  rights is not asked. (6) A chapter that is missing is left out, and a book without any is damaged. (7) Checksums are not
  compared. (8) What only a sleeping module would load is not kept on the device, and `DORMANT` has a file of its own.
  (9) The scaffold knows the book formats by a list of their names. (10) The kit has one more promise: a large book opens
  without most of it being read. (11) Until W1-18 a chapter is its bare text. (12) Three limits more than ADR 003 had: the
  list of the files, each file that says how the book is made, and the path of the package document.
  · (1) `epub.js` needs the `DOMParser` of a page: a worker and our tests have none, it gives up at one wrong sign, and a
  book can make it follow entities. Ours has about 320 lines of code, half of them for XML. (2) every format fails in
  these three ways, and an engine that is off still has its words. (3) the zip reader stops as soon as more comes out than
  the list says, and cannot tell how much it would have been; the reader has to get another file either way. (4) names are
  often wrong; books packed by hand have `mimetype` anywhere. (5) shops name that file differently, and an open book can
  still carry one. (6) one lost page is no reason to refuse a book. (7) a wrong byte in a picture is better than no book.
  (8) else everybody would download 41 KB for an engine that opens nothing yet. The build runs in Node, which cannot load
  the screens in `modules.ts`. (9) the folder of a module follows from its id alone, before the module exists. (10)
  `BookFile` asks for it, and only a kit holds the next format to it. (12) without them a small book, far within the
  other limits, ended the program for lack of memory or kept it busy for minutes. Different from the brief: DRM is told
  by the way of encryption alone, not by a file with rights beside it. Not checked: a real book from a shop with DRM; the
  engine on a phone; Firefox and WebKit, where GitHub runs the kit.
- 2026-12-23 · W1-09, files in the storage. (1) A second port in `platform.storage`, `storedFilesPort`, and no new module: a
  body is now found by its port and no longer by the id of its module. (2) A fingerprint of our own instead of a package. (3)
  A file is written under a random name and moved to its fingerprint when it is whole. (4) The same bytes again leave the
  first file alone; looking and moving happen under one lock of the browser for each fingerprint. (5) The space used is the
  sum of the files, unfinished ones too, and nobody is told how much is free. (6) Unfinished files are removed only while no
  window copies one. (7) `isPersistent` and `askToPersist` answer yes or no and never fail. (8) A browser without a private
  folder answers `STORAGE_BLOCKED`; it has words already.
  · (1) files and records are lost together and share their failures, but a cover needs nothing that a record needs. (2) the
  whole standard is one short file and guards no secret. (3) so a name is the proof, and no start has to read a file again.
  The price is `move`, which no standard has; every browser we support does. (4) somebody may be reading it, and Chromium
  refuses the second of two moves to one name. (5) the browsers name the same free space whatever is free (the page of
  W1-03), and their number for the used one holds more than ours. (6) a leftover and a copy under way look the same. (7) a
  browser that cannot be asked has promised nothing. Not checked: a real iPhone, and the speed on a phone of our own SHA-256
  against that of the prototype.
- 2026-12-24 · W1-16, corrected: a place that began a word is looked for at the beginning of a word. When the words on both
  sides of it are new, it was found up to seven letters too early, so a sentence could be taken for the one before it.
  · A test with random changes found it, once in some thousand runs. Of two new words side by side nobody can tell which one
  took the place of which: then the answer can still be one word off, and the test says so now.
- 2026-12-24 · What WebKit cannot show on Linux stands in `support/exceptions.ts`. (1) It cannot keep a file: the tests that
  do have to fail there. (2) An exception may say `hangs`; such a test is left out, because it would use up its whole time.
  Dragging a picture is one. (3) The test of a closed and reopened browser may save more than once until the database of a new
  profile is there. · (1) and the first WebKit run of (2) and (3) came from a WebKit of our own on Linux, 2.52, and from
  GitHub. In (3) the database came later than our limit of five seconds, once; in our own WebKit it came within 0.1 seconds in
  200 new profiles, so the cause is not found. A reader would see the sentence about a blocked storage, and the next save goes
  through. Not known: whether Safari, on a Mac or an iPhone, keeps a book. **To be tried on a real one before we say that the
  app works there.**
- 2026-12-23 · W1-15, `shell.import`. (1) A file is recognised and read before its bytes are copied. (2) The kind
  `arrival` is built here and not in W1-20, and a sixteenth kind joins it, `persistenceRequest`; step 8 begins both and
  waits for the first book. (3) The browser is asked for its promise only after a book was added, and nobody waits for the
  answer; the request is stored before the question. (4) A failed step takes back the records before it, and the bytes
  that no record names. When that fails too, the bytes and the arrival stay, and the next start finishes the book. (5) The
  same bytes are "already there" only while the book is on the shelf; one that was taken off comes back as added, with
  what is known of it. One that stands there keeps its edition as it is, the cover too. (6) A cover that is damaged, empty
  or of no known type is left out. It is kept as the file gives it, not made smaller. (7) A second import waits for the first
  one.
  · (1) a film dropped by mistake would fill the disk first. (2) the arrival is a part of the order of writing, and
  without the other a reader of Firefox would be asked after each import. (3) in Firefox the question can stay open for
  long; asked twice is worse than not at all. (4) the reader was told no, so nothing of it should turn up later; but a
  book that turns up is better than one on the shelf that cannot be opened. (5) page 001 says so of a book that comes
  back. (6) the shelf draws one from the title; how small it has to be, W1-27 measures on the shelf. (7) one of two that
  fail could take the bytes of the other away.
  Open then: no task counted the outline. The import does since 2026-12-24.
- 2026-12-23 · W1-20, refusals and interruptions of `shell.import`. (1) One import at a time in all windows together:
  one claim of the storage for the whole import, and not one for each arrival as page 001 had it. The start takes the
  same one, and leaves everything alone when it is taken. (2) All files that are handed over together get their arrival
  at the beginning, and an arrival also holds the size of its file, its place in the import, and whether it was refused.
  (3) A failure can carry values, `{format}` in its words; the compiler asks for them. (4) A file that no engine knows
  is compared with a list of formats in `shell.import`: `FORMAT_LATER` for those of a later wave, `FORMAT_NOT_TAKEN` for
  those that P10 excludes, each with its name and no date. Plain text stays unknown until its engine is there. (5) A
  full disk is told with what the file needs and what the app uses, never with what is free. (6) What did not arrive is
  told once, by the names of the files, in the note of the start, before its arrivals are removed. A book that waits for
  its engine or for space stays on its way. (7) A book that stands on the shelf without its file after a crash is taken
  off it, not deleted.
  · (1) with a claim for each file, one window that fails takes back records and bytes that the other has just written.
  (2) else a crash hides the names of those that waited; size and place find bytes that were kept in the moment before
  their fingerprint was noted; and the answers come at the end, so of a file refused before a crash nobody would hear.
  (3) SPEC E-02 and E-05 ask for a name and for numbers. (4) an engine that knows a file is asked first, so the list
  cannot stand in the way of a new one. (5) no browser says what is free. (6) told after it, a second crash would hide
  it for ever. (7) its records can be older than the import.
  Open: the answer to a file that is there already names its book; showing that book with its place, and the line that
  says so (E-07), are in W1-27.
  Not checked: a phone that freezes a window in the middle of an import. If its browser keeps the claim, other windows
  wait until that window goes on or is closed; the reader can stop the waiting.
- 2026-12-24 · Every Bulgarian text of the app says "ти", as T-20 decided for its public page. Eight sentences that said
  "вие" are changed. · Both stood side by side, at times in one failure and its next step.
  Not checked: a reader has not read the texts.
- 2026-12-24 · W1-24, a new version says so. (1) The line stands above the pages, where the other shell notes are, and has
  no Close. It is away while a screen of the layer `full` is open, also under a sheet. (2) The button says "Update",
  "Обнови", and after the tap "Opening…", until another version takes the place of the tapped one. (3) The app asks for a
  new version at each start, and when it comes to the front an hour or more after it last asked. (4) The new worker itself
  tells every window to load its page again; a window never decides that by its own guess. The two words between them
  never change. (5) The worker finds older stores by their order, not by asking whether a newer build is under way. (6) A
  small script at the head of the page, `load-again.js`, loads the page once more when a script or style is missing before
  the app is drawn and a worker is there. (7) The code lies in `shell.layers` and is no port of `platform`.
  · (1) nothing is covered, and closing the app brings the new version too. (2) the browser needs a second, at times half
  a minute. (3) whoever comes back to an app that stayed open for days hears of a version then, and going to and fro costs
  no request. (4) a window cannot tell its first worker from a new one in every case; a wrong guess would load a page
  nobody asked for. A word is spoken by one release and heard by another. (5) the browser lists stores in the order in
  which they were made, so a newer one cannot be hit. (6) this is the empty window that W1-05 found: not a page cut off
  half-way, but one that has lost its worker and asks for files that are gone. (7) the task names that folder, and an app
  from a store has no such thing.
  Not checked: Firefox, Safari, a real phone, a real screen reader. Left, all accepted: an app that is never left does not
  ask, because that would need a timer. A window that opens within the same instant as the tap can show the old version
  until its next start, when the browser's own cache still has all its files. One that is loaded again while the change
  goes on may stay empty until it is over. One that was reloaded past the worker (Shift and reload) gets the new version
  without a tap, because the browser does not count it and its files are gone. When a release is put back, the store of
  the withdrawn one, at most 300 KB, stays until the next version comes.
- 2026-12-24 · Corrected: WebKit does keep files on Linux. The entry of this day about `support/exceptions.ts` was wrong in
  (1). The 17 lines for the tests of stored files are gone, and with them the field `group`.
  · It rested on the WebKit that Ubuntu ships, 2.52, which cannot write them. The one of Playwright, 27.2, is newer and built
  in another way: on GitHub 15 of the tests passed, and each turned red with "Expected to fail, but passed", as the list
  promises. The other two were left out as hanging and run there next. **An exception is written from what the browser of
  the tests did, not from a relative of it.** Safari itself is still not tried.
  Open, for W1-20: two windows that import the same file while one of them clears up (its lock); an arrival that stays
  after a refusal, because the storage could not even remove: alone it names the file a second time, with whole bytes it
  brings a refused book to the shelf.
- 2026-12-23 · W1-14, a chapter behind three walls. (1) The cleaning lives in `engine.pages`, takes whatever an opener
  gives, and works by our own lists, not by DOMPurify, which the forge asks for. (2) An element that is not on the list
  goes and its text stays; `name` goes from every element. (3) The browser reads the styles of a book, and what it
  understood is judged and written anew: only rules for elements, `@media` and `@supports` stay, and no value with an
  unknown function. Styles with more than 10 brackets in each other are left out unread, because depth can kill the
  browser or hold it for minutes, and so are those that hide the name of an address (`u\72l(`). A rule inside a rule for
  elements goes too: a book that writes its styles in that way loses them. (4) A link has no address and leads nowhere; a
  tap on it is an ordinary tap. The click that selects, and a tap, Enter or Space on a `<summary>`, are not told. (5)
  `open` gives only `close` until W1-19 and W1-23 build the rest (`PagesSoFar`). (6) The walls are an argument of
  `openChapter` for tests, and a test forbids `frame-scripts` in everything that ships. (7) The kit of renderers has four
  promises, not one. (8) The policy alone gives 0 scripts and 0 requests, and yet Chromium opens a connection to the
  server of a link, an `<iframe>` or a `refresh` before it refuses it, so the server can see that somebody came. Only the
  cleaning stops that, and no book is shown without it.
  · (1) one place can be tested as a whole, and a careless opener harms nobody; no new dependency, the styles have to be
  judged by us anyway, and two more walls stand behind it. (2) places are counted in the letters of the text; an element
  named `body` hides the real one from a script. (3) a text of our own would miss a way of writing an address, such as
  `u\72l(`. Of 512 style sheets of web apps none goes deeper than 9. Rules inside each other multiply their names: 400
  letters in nine levels held Chromium for more than 20 seconds. (4) what a link does is not decided yet, and an address
  that is not there cannot be opened by mistake. (5) a half-built method would lie. (6) only so can each wall be tried
  alone. (7) three of them cost nothing now, and every later renderer needs them. (8) found by a proxy that the tests put
  in the way of the browser; no word of the policy helps, `frame-src` is refused already.
  Not checked: Firefox and WebKit, which run on GitHub. Should a tap not arrive in WebKit (its bug 218086), Moni gets the
  question about Safari of `docs/WAVE-1.md` §2.
- 2026-12-24 · The text of a book is counted when it is added, by `shell.import`, while the file is open to read its
  title. A book whose text cannot be counted is added all the same, and gets its count when the same file is added
  again.
  · Everything that is told of reading needs the count: per cent, minutes, words. The words of a page are written into the
  session when it is turned, so a book that is read before it was counted would lose them for good. Here on the computer
  the slowest of our samples, 145,000 letters in 13 chapters, takes 0.06 to 0.1 seconds. Not measured: a phone, and a
  really long book.
- 2026-12-24 · W1-18, the chapters of an EPUB. (1) `engine.epub` translates a chapter, `engine.pages` cleans it, for every
  format. (2) What no reader sees is left out and not counted: programs, `hidden` parts, the title of a drawing, the gaps
  at both ends of a chapter. All other text stays, also that of an element that is renamed. (3) The style of an element
  becomes a class and a rule, in one sheet for the chapter; what it leaves open is closed. (4) A link has a name,
  `data-link`, and `Publication.findLink`, which a format may lack, finds its letter. (5) An entry of the contents leads
  to the first letter in or behind its element, also a hidden one; without the element, to the beginning of the chapter. A
  printed page without its mark is left out. (6) A damaged chapter counts 0; without a reading order the order of the list
  is taken; a file is also found in other capitals. (7) No worker. (8) Fonts and background pictures of a book are not
  shown.
  · (1) six formats will need the same wall, and engines cannot share code; only this one knows where an address leads and
  which text is counted. Its table of attributes is an allow-list all the same, so nothing that runs or fetches gets
  through. (2) a count has to be that of the text on the page; Chromium finds the same text in all samples and in 1,000
  chapters of random markup. The gaps are those that a KEPUB adds. (3) our policy forbids styles in elements, and many
  pictures have their size only there. One sheet, because 3,000 of them take Chromium 230 ms and one with 3,000 rules 30.
  When the reader switches the styles of the book off, that size goes with them. (4) an address would break the promise of
  a chapter, and reading the goal of each link before a tap would read half the book. What a tap does is still open. (5)
  so a heading and the page mark above it are at one point. At the beginning a lost mark would give its number to every
  entry before the next one. (6) one lost chapter is no reason to refuse a book. (7) 5 to 28 ms at a time for the longest
  sample; slowed four times 18 to 34, once 96. A chapter ten times as long may need one. (8) a chapter may hold no
  address, and no way to ask for a font exists; it can be added like that of a picture. Not checked: Firefox and WebKit; a
  phone; a real KEPUB from the shop.
- 2026-12-24 · W1-57, "Delete my reading history". (1) The button stands in the section Privacy of `feature.help`, not in
  `feature.settings`. (2) Facts are deleted through a second port of the storage, `eraserPort`; `StoragePort` keeps its
  seven calls. Lint refuses it to all but one file, and the deletion to all but the feature that asks first, also as a
  later `import()`. (3) The deletion holds the shelf like an import. While an import does, nothing is deleted, and the reader
  hears it at once.
  (4) When there is growth to add, a damaged sum is written over, and a sum of a newer app stops the deletion. A session of a
  newer app goes uncounted. (5) Nothing is written when nothing was earned, so step 9 waits for the first book. (6) An
  edition or a place that belongs to no book goes too. (7) The alert also names the number of days that stays. (8) When
  Settings was closed meanwhile, only a failure is told later.
  · (1) the section is there, and `feature.settings` knows no other module; `WAVE-1.md` now names the folder. (2) so the
  type still says that nobody else can delete a fact. (3) an import may bring back the book whose records go. (4) its
  growth is lost already, and a reader's wish to delete weighs more; nobody can count what a newer app has written. (5) a
  record of zeros would only show that somebody deleted. (6) no later deletion would find it. (7) it would otherwise say that
  the days go, and hide that their number stays. (8) "is deleted" would be wrong for who has read on.
  Known: a window learns of a deletion in another one by the record that is gone. A session whose first save was refused has
  none: when the history is deleted in another window before a save succeeds, it is stored with the time from before. That
  needs a full device, two windows and a book opened in the first; to tell all windows would need a channel between them,
  open as long as the app.
- 2026-12-24 · W1-58, `shell.layers`: the address names no book. This answers the open point of W1-21 about the fingerprint
  in the history of the browser. (1) The address has only the names of the screens, `#full.reader`. The state of the
  history entry says which book each shows. (2) A screen of the layer `full` needs a book. When the state says nothing, as
  after an address by hand or a link, its book counts as one that is not there; no module is asked. (3) The
  same holds for any screen that an old address gives an id, `#alert.ask:<id>`; the id is not read. (4) A state without
  books, from an older version, still counts for Back; one whose books are no ids, or with a count below zero, counts as
  none. (5) The address that is there already, loaded once more, keeps its books. (6) W1-30 waits for this task.
  · (1) Chromium sends the address and the title of a page to the other devices of a reader, and no state (its public
  `tab_navigation.proto` and `history_specifics.proto`, read today). The id is the fingerprint of the file, so whoever has
  the same file knows the book. A random id would need a second name for every book, and would still say that it was the
  same one. (2) the layer is there for books and nothing else, so its name is enough and no manifest needs a new field.
  (3) a link that opens a book would say which one. (4) the counts keep a Back from leading out of the app; no book has yet
  been opened in the live app. (5) the reader has not moved. Chromium gives the page no state then, whether the address
  bar adds an entry or a link takes the place of the old one (tried in 158). (6) from then on the live app has books.
  The price: a link or a bookmark to a book opens the shelf, and says that the book is not there, also when it is. The
  browser keeps the state on the device, with the tab. Open: a sentence of its own for a link that names no book.
  Not checked: a tab that a browser restores after it was closed; the history of Safari and Firefox on other devices.
- 2026-12-24 · Pages without an end, `engine.pages`. Found while W1-23 was built: a table whose padding or border is as
  high as the page makes Chromium add pages until the memory is full. `<table border="2000">` is enough, and nothing can
  stop it from outside, because the page, its frame and all our code wait for that one layout. (1) The cleaning limits
  every element: its padding to 40 % of the shorter side of the page, its borders and the gaps of a table to 10 %. (2)
  Columns of the book's own, `zoom`, `aspect-ratio`, `flex`, `grid` and a `display` that makes a part of a table out of
  something else are left out. (3) `thead`, `tbody` and `tfoot` are always as high as their rows, by our styles of W1-19. (4) An old `border` or
  `cellspacing` has at most two digits.
  · (1) a rule does not say for which element it is, and any element can be made a table. No ordinary book reaches these
  limits; one with a larger space inside a box loses a part of the space, not a letter. (2) no text needs them. What stands in a flexible box or a
  grid is read from its first word to its last without it too, only below each other and not side by side: the price. (3) a part that
  holds more than the height it is given never ends.
  How they were found: about 700,000 random tables in random styles, laid out in columns as our pages are, and each that
  never ended made as small as it could be. A first form of (2) kept `flex` and `grid` and limited how far a margin pulls.
  Tables that stand directly in such a box then broke it once in 150, and no limit helped; without the two, 96,000 random
  tables came to an end, 43,000 of them with any margin at all, so the limit on margins went. That is no proof: a book made with bad will can perhaps still fill the memory. Then the tab dies and nothing else; W1-28 must not open
  that book by itself again.
  Not checked: Firefox and WebKit, where the same tests run on GitHub; Firefox lists the gaps of a table under another name,
  so there they have no limit. A phone.
- 2026-12-24 · W1-19, columns and turns. (1) A chapter over 15,000 characters is cut near even shares, only between two blocks,
  not after a heading; a table never, a list only when it alone is longer, a chapter whose styles count something
  (`counter-increment`) never. (2) The copied engine sees one piece at a time, in one frame that is used again (change
  `one-frame`), and never loads or changes a chapter itself. (3) A finger or a mouse that is dragged turns nothing, also not
  when it selects text beyond the page (change `no-swipe`). (4) Turns wait for each other in a queue of ours; a chapter that
  cannot be read comes back as the failure of the turn, and the old page stays. (5) A picture gets its room before the layout,
  is read when its page is near, and stays until its piece closes. One without a size on the page before is left out. (6) The
  styles of a book are fitted to one page: lengths by the window, page breaks, boxes that scroll. A table or a formula
  that is still too wide is made smaller with `zoom` (change `fit-before-count`). The book may keep a picture smaller than
  the page, never larger (change `height-of-a-picture`). (7) `turn` gives only `isEnd` until W1-23;
  `openPages` stands in the place of `openChapter`, and the kit of renderers has four promises about turning. (8) The lines of
  speed are tests: one is missed when three tries in a row miss it.
  · (1) even pieces leave no page of three lines, half a table cannot be read, and each piece would count from 1 again.
  (2) a browser needs about 40 ms for an empty frame, the window was blank meanwhile, and a tap on it could be lost. (3) W1-14
  already tells the app of each tap, and one movement must not count twice; W1-47 decides about swipes. (4) no tap is lost, and
  the reader hears of it. (5) it would push the text that he reads. (6) the frame is as wide as all pages together, and a
  browser divides no box that scrolls between two pages; the width of a table is known only once it is laid out. (7) half a
  place would lie. (8) other work of the computer makes one try slow, our own fault makes each one slow.
  Not checked: a phone (W1-30). Firefox and WebKit have their own entry below, of the same day. Known limits: `@media` sees
  the frame, not one page; a chapter of line breaks alone, or one that counts, stays whole and is slow when it is long;
  what a book places with `position: absolute`, a space inside a box that is wider than the page, and a wide table in a
  text from top to bottom can leave their page, and so can the margin of a box whose `max-width` is a length near the width
  of the page or larger; a `max-height` in % counts as the height of the page; text behind a box of a fixed height that
  scrolls in the book can lie on its end; a picture whose file has another size than its attributes moves the text when the
  styles of the book take no notice of them (`width: auto`). Only in Firefox: no page begins where a style of the book asks
  for one (its bug 1675322). In a table that is higher than a page the space between two rows is lost, a cell that reaches
  over several rows makes the first of them as high as itself, and cells that stand in no row stand below each other. A turn
  at the very moment at which text in a table grows can pass over some of it; turning back shows it. In Firefox 125, which
  has no `zoom`, a table that is too wide reaches over the next page, and at the end of a chapter its right side is not seen.
  In Firefox and Chromium a picture for which the book sets no `max-width` disappears when its margins together are wider
  than the page.
- 2026-12-24 · W1-27, the shelf with books. (1) Covers stay as the file gives them; the import makes no small ones. (2) The
  shelf is built 24 books at a time, and a cover is opened when it is less than a window away. No `content-visibility`.
  (3) Below a cover stands only how far it is read, as drawn: "New", per cent, "Finished", and "Started" while nobody has
  counted the text. (4) A picture cover shows no title beside it; a drawn one that has to cut the title has "Whole title"
  below. (5) Drawn covers have six colours of the look, chosen by the id of the book. (6) Answers leave by themselves after
  six seconds only when every file became a new book; "Show" takes them away too. (7) A drop on another screen brings the
  shelf to the top. (8) The shelf hears "finished" and writes it into the record of the book. (9) "Add" stays at the lower
  edge in every window. With large letters in a low one the wave of the water is lower, so that it has room there, and on a
  narrow page "Settings" waits below the edge until the end of the shelf.
  · (1) 500 books, 400 with covers of 600×900 to 1600×2400 from the private folder, 58 MB, in Chromium on a computer: in
  four runs the longest work of the page took 15 ms of the processor while the shelf opened and 20 while it scrolled;
  the browser decodes the pictures beside the page. On a quiet computer no frame took more than 50 ms by the clock, in
  three runs before (2) had its second half. With covers of 1600×2400 alone, 90 MB, one of three runs had four frames of
  67 to 83 ms by the clock; if the Poco shows the same, the import makes a small cover. The test counts the time of the
  processor, because by the clock a frame is long whenever other tests run. (2) all at once took 1,316 ms on the phone
  (ADR 003). Opening all covers at the start took four times the work of the scripts, 2.2 s against 0.55 with the
  processor slowed four times; `content-visibility` gave the browser more to lay out, not less. (3) a guess would be
  untrue. (6) a refusal has to be read, and what went well needs no tap; "Show" stands below every refusal, and on a
  small phone the answers would lie over the book. (8) page 001 gives it to `feature.library`. (9) with letters twice as
  large "Add" stood 29 windows down.
  Not checked: a phone, so the Poco has to be looked at by hand, also with covers of 1600×2400.
- 2026-12-24 · The browser tests on GitHub, after their run was stopped by its limit of 30 minutes. (1) Two jobs, Chromium in
  one, Firefox with WebKit in the other. (2) These two see each screen in Bulgarian in all windows, and in English on the
  smallest phone only. (3) A run on CI writes down what went wrong in a test as soon as it is over.
  · (1) a stopped run says nothing, and half the time is half the waiting; it costs about two minutes of set-up. (2) more than
  half the time of WebKit was the screen matrix, and Bulgarian words are the longest. The price: a fault that only a short
  word shows, and only outside of Chromium, is not found. (3) the list of Playwright tells it at the very end, which a
  stopped run never reaches. The numbers: `docs/COSTS.md`, "The minutes of GitHub".
- 2026-12-24 · The first screen had grown to 128.6 KB of script, 3.6 over its limit, with the shelf of W1-27, and only GitHub
  noticed: before a push all browser tests run here too, and this commit had only its own. Now it is 120.1. (1) The app follows
  evening and morning in the small script of the first look, not a second time in the big one. (2) What reads a book and puts
  it on the shelf is loaded with the first book. A start looks for books that were left on the way, and loads the rest only
  when it finds one. (3) `pages/shelf` counts which books are drawn again when a page is turned and no longer measures it.
  · (1) both scripts carried the table of 437 time zones, 5.5 KB each. (2) 4 KB that nobody needs before the first book. When
  the part does not load, each file is refused with a sentence that says so, and nothing is written. (3) the time was 42 ms on
  the computer of GitHub and 15 to 29 here, against 68 to 82 with all 500 drawn again: no limit fits both computers.
- 2026-12-24 · `engine.pages` in Firefox and WebKit, a repair of W1-19 after GitHub ran its tests there. What was lost
  there is repaired for every browser, by what a browser can do and never by its name. (1) A table that reaches below its
  page gets its rows as boxes of their own, as wide as they were. It need not be a `<table>`: a row or a cell that stands in
  none counts too. (2) Each turn looks whether the text has grown since its pages were counted. (3) The cleaning asks a page
  for its parts, and takes a form away, by a way that no name in the book can take. (4) No style of a book changes slowly
  (`transition`). (5) An error of the console can be called harmless, for one browser and one test page, with its reason
  (`tests/e2e/support/exceptions.ts`); one is.
  · (1) Firefox 162 divides no table: the reader saw its first page and nothing of the rest. `table { display: block }` and
  `tr { display: block }`, usual for narrow screens, leave rows and cells without a table. (2) Firefox does not tell a page
  in a frame that its text has grown (its bug 1832939), so the last pages were lost once a picture came late. (3)
  `<img name="body">` hides the body of the page there, and `<input name="before">` in a form broke the cleaning in
  Chromium too. (4) The pages are counted at once: with `* { transition: all 9s allow-discrete }` Chromium lost most of a
  chapter. (5) WebKit complains of each `style` in a chapter that is only read.
  Still lost in Firefox, seen only in tables made by chance: text that is longer than the height the book gives to its
  paragraph in a short table, and a wide table inside a table whose rows run from right to left when it does not itself.
  How it was found out: Firefox 162 and 125 themselves, and WebKitGTK 2.52 in the place of Safari 26. Not checked: Safari
  17.4 itself, a phone. Taps in WebKit are a task of their own. Open, for the owner: Firefox 126 as the oldest one, for it
  was the first with `zoom`.
- 2026-12-24 · W1-23, the same sentence. (1) The page begins with the place by a break of ours in front of it, set anew
  before each layout and taken out again; the page before is shorter. (2) The place moves only with a turn or a jump. It
  is the beginning of the sentence in which the page begins, or the first letter of the page when the sentence began
  over 700 characters before or fills the page before. (3) Of two pages side by side the first one begins with it, which
  is the left one, or the right one of a text from right to left; for that one column can stay empty. (4) A layout that
  does not reach this is tried anew twice at most, and then the page only holds the place. (5) A `<br>` ends no
  sentence, but is a gap in it. What stands inside a line is told by the names of the elements. (6) When the words of a
  place have changed, the page begins with the sentence near it, or with a word of one that began over 700 characters
  before. A letter that the book hides opens a page near it, and is never told as a place: that is the first letter of
  the sentence that is drawn. (7) A page with only a picture has as its place the first letter behind the picture. A new
  layout keeps the picture on the screen, a new opening begins with that letter. (8) The dress gives font name, size,
  line spacing and columns, and yields to the book; font files, margins, colours and the rest come with W1-36 and W1-37.
  (9) A letter that the book has moved out of its lines, such as a number in the margin or a hanging first word, is
  looked for where the next letter stands that is not moved.
  · (1) answer 4. (2) twenty new sizes would else add up to a way back. (3) he reads from the left. (4) a browser that
  never comes to rest would hang. (5) verse has no full stops at its line ends, and a chapter outside the page has no
  styles to ask. (6) no page should begin in the middle of a word. (7) a place is a letter (page 001). (8) half a
  setting is better than none in the kit. (9) all numbers of a printed edition can lie at the end of the chapter, and
  took the reader along.
  Known limits: a row of a table moves only as a whole, and in Firefox no cell can be broken, so there the page only
  holds the place. The break costs two pages at most in running text, and
  in a table it can cost more. A place that a style of the book hides only in a new window is not found there. A place
  that is asked for while the app hides the pages is found once they are drawn, but when they are hidden and shown again
  between two frames the engine hears of neither, and the page stays empty until the next new size. In 8,162 random
  tables in random styles the break made none endless, nor, after the review had it stand before its column and not
  behind the last one, in 2,100 others. A float that stands in no paragraph is not known as moved, so one that hangs
  over into the next page still leads there. A chapter that begins with more than 700 characters which the book has
  placed itself opens where they lie. Who turns back into a chapter whose last page holds only such numbers has its
  beginning as the place until the next turn.
  Not checked: a phone (W1-30).
- 2026-12-24 · W1-59, taps in Safari. The question of WAVE-1 §2 and of W1-14 is answered without the owner, because neither of its two
  ways is needed: the frame stays locked in every browser, and books open in Safari. (1) Where a frame calls no listener of
  ours, a transparent element of our page, the veil, lies over it and takes the taps. (2) Whether it does is asked with an event
  of ours, not read from the name of the browser. (3) The frame itself is not made `pointer-events: none`. (4) The four
  events of a drag are passed on from the frame, and `platform.files` hovers on `dragover` too. (5) In a deaf frame the page
  follows the focus, once each time that it is given. (6) A locked frame that hears nothing is played in every browser of the tests.
  · (1) scripts in the frame would leave the policy alone against those of a book. (2) it ends by itself: the source of WebKit has
  the repair on `main` and in 2.55.1, not in 2.54.1 or the branch of Safari 7626 (read on 2026-12-24). (3) the source of WebKit
  looks into a frame for touches and drags all the same. (4) a file that is dropped on an open book would be lost. (5) Tab left the
  pages between two of them, and following it more often holds whoever moves the pages without a turn. (6) else only GitHub would see it.
  Tried by hand in WebKitGTK 2.52.6, which has the bug: before, nothing was heard; now taps, links, `<summary>` and keys are.
  Playwright's WebKit 27.2 has the repair: on GitHub it heard keys, the mouse and a selection in the locked frame, and no
  finger. There a finger becomes a click only over an element that listens for one, and ours listened on the document; now it
  is the root element. That this helps is read in the source of both and not seen yet.
  Not checked: an iPhone, VoiceOver when a finger explores the page (it may find the veil and not the text; swiping reads the
  text), a real drag of a file and a real pinch in Safari. Known limits stand in ADR 002, "Safari".
- 2026-12-24 · W1-35, kept when first used. (1) A later part is one line, `keepLater`, and is fetched and kept as a whole at
  the first request for one of its files. (2) Its store is named after its content, so it outlives an update that does not
  change it, and an update brings the changed form of a part that was used. (3) All later parts together may weigh 700 KB;
  the 300 of the first visit stay. (4) The zip package comes in without its own unpacker: `zip-core-custom.js`, in place of
  the `zip-core-native.js` of ADR 002. (5) The privacy page is the first later part, both languages together. In its place,
  without a connection and never read, stands a note with a link that tries again, `PAGE_NOT_KEPT`. What an earlier release
  kept for everybody and this one names as a later part is gone from a device after the update, until it is used again. (6)
  The fonts of the app, the words of the other language and the licence texts stay in the first visit. (7) The download of
  a part is ended after 30 seconds, also while an update brings it along: the update then goes on without it, and the next
  use fetches it anew.
  · (1) half a font is worse than none, and with one download for all nothing is asked for twice. (2) nobody has to compare
  versions, and nothing is copied. (3) the four reading fonts of P9 have 668 KB with their slanted letters. (4) every
  browser we support unpacks by itself: 13.7 KB less for everybody, and nothing is lost but Deflate64, which the standard of
  EPUB forbids. (5) 4 KB less, and who needs that page has nearly always come for the first time with a connection. To bring
  a moved part along for everybody would save nobody anything. (6) `STACK.md`, "Kept when first used", has the numbers; the
  licence texts would be a question of law. (7) a font that hangs may hold back neither a version that is whole nor its own
  next use. The price: below 45 kbit/s a font of 170 KB is never kept. With the engine awake and the reader and the session
  as they stood on this day the first visit has 284 KB; without (4) and (5) it would have had 302.
  For W1-37: a reader who goes offline after one visit has no reading font yet, also not the default one, and sees the next
  font of the list. For W1-48: its privacy page is there offline once it was read, and its acceptance now says so. Not
  checked: Firefox and Safari with later parts, a phone, a browser that is ended in the middle of a download, which the unit
  test plays, and the wording of the standard about Deflate64, whose site could not be reached.
  Open: no task counts the outline; W1-28 has the book open and can.
- 2026-12-24 · W1-28, the reading screen. (1) Each opening of a book is marked by a record of its own, `unshownBook`, with a
  claim (Web Locks) for as long as its window lives. A start that finds a mark without a claim opens the shelf, says so
  once in a shell note with the title and "Try again", and takes the mark away; the shell asks through the slot
  `app.held-back`. When the mark cannot be written, the book opens all the same. (2) The place is written at once after every
  turn. One that was refused is tried again when the page is hidden or comes back, at the next turn and at closing, but not at
  `pagehide`; nothing is written until a page was turned. (3) A place that is out of
  reach keeps the book closed, with the reason; a damaged one does not, and the next turn replaces it. (4) A page is light
  paper in Dusk too, one column in every window, in the serif of the device. (5) On top of the shelf stands "Continue", and
  "Add" is then the quieter button. A cover is a button only while a book can be opened. (6) The reading screen draws its own
  frame: a heading that is only heard, and "Close" as one quiet word below the page. (7) Until W1-34 a screen reader on a
  phone cannot turn a page. The acceptance of W1-34 now asks for buttons with a name that turn it both ways.
  · (1) without the claim a second window would take a book that opens in the first for one that ended it. A mark that stayed
  would keep a sound book closed for ever, and a full disk must keep nobody from reading. It says no more than the records of
  the shelf, so the privacy page stays as it is. (2) an app can be killed without a word, and whoever only looks in has not begun
  to read. A page that is being left can still remove a record, but `change` reads first, and no answer comes any more: tried
  in Chromium with the real database, five times of five nothing was kept. (3) the next turn would write over a place that is only locked for a moment; nothing can be lost of a damaged one.
  (4) the pages take the colours of the letters with W1-36, the fonts with W1-37 and two columns with W1-43. Until then a text
  can lie across a hinge, and a book that paints its own ground, as `alice` does, stays white. (5) S-056 asks for it as the
  largest button; the drawing `FlDayShelf` was not at hand. (6) the frame of the other screens has a title and a panel, and
  here is only the page. (7) a turn is a tap at an edge, and a screen reader has none; such buttons belong to the bars.
  Beside the task: a command in a copy of the repository no longer inherits `NODE_ENV` from Vitest. The build that
  `scripts/scaffold/commands.test.ts` weighs had React for developers in it, 54 KB more, and went over the 300 KB.
  Not checked: Firefox and WebKit, a phone, and a tab that really dies of a book: the test leaves the mark behind itself.
- 2026-12-24 · W1-29, the session of the reading screen. (1) `book.finished` and `chapter.ended` are sent when somebody came to
  the end by reading. The line between reading and skipping is the one of W1-22, 1,000 words a minute, now `canBeReadIn` in
  `core.sessions`; the recorder tells the active time on the page (`msOnPage`). The last 50 words or more that were turned
  decide. A jump counts as skipping until a page from there on was read. Who looks back comes again to a page that keeps its
  time. (2) When a book opens on its last page, or after one page that was turned at once, that last page has to be open long
  enough to be read, and for 3 seconds at least. A chapter that ended at such a page is told with the next page that is read.
  (3) A chapter is what the contents name, so a cover before the first entry is none, and a book with one entry has none. One
  turn sends at most one `chapter.ended`, also when the last chapter ends with the book on that turn. (4) `book.finished` is
  sent only while the record of the book does not say that it is finished. It is read at that moment, so a second window or a
  second reading sends nothing. When it cannot be read, the event is sent. (5) In a book whose text could not be counted, or
  has fewer than 50 words, to turn on to the last page is enough, also after a jump, but not to open there or to jump there.
  · (1) one rule for the words, the chapters and the end; a second clock in the screen would know nothing of a hidden page.
  The last page of a chapter can hold one line, and that alone would make a chapter read that was skipped. A fact is never
  taken back, so a book that was skipped must not become one. (2) who closes the book at the end of a page turns it at once
  the next day, and the end of a chapter is where people stop. (3) `measureLeft` ends a chapter there too (E-16), and two events
  at one moment say no more than one. (4) a second fact changes no number, a lost one never comes back. (5) nobody can tell,
  and a book that was read must not stay unfinished for ever.
  Known: who jumps or skips to the last page, closes the book, opens it again and reads that page has finished it, because
  nothing stored says how a place was reached; and so has who jumps close to the end and reads on from there, if only one page.
  For the same reason a chapter counts as read when the book was opened on its last page and the next page is read. When a
  day begins on the last page of a chapter and ends before a second page is turned, that end is never told.
  Who closes the window or loads it again in the middle of a book loses the time since the last save, up to 30 seconds (S-024):
  a page that is being left can read no record any more, so nothing it writes then arrives.
  After a jump into a part with fewer than 50 words left, as past the foreword of a comic, the book is not finished in that
  opening. It is when it is opened again on its last page and that stays open for 3 seconds. Who turns a page too fast just
  after the end of a chapter, goes back over that end and reads on is told it a second time: only the hedgehog hears that
  event, and nothing keeps it.
  Open, for Moni: a book is read to the end of its story, but the file goes on with notes or advertising. Who leaves it there,
  or skips the rest, has not finished it, and there is no button that says so.
  Not checked: a phone, Firefox and WebKit; a page that is really hidden, because every page of the test browser is in front.
- 2026-12-24 · Speed before completeness, asked for by Moni in the evening ("more than 24 hours on one spot … at least 20 times
  faster … checks and repairs afterwards"). From now on: (1) one builder takes several tasks that belong together, writes the tests of
  what a reader does, and hands over; no three reviewers, no second and third look. (2) `pnpm verify` and Chromium decide whether a
  commit is published; Firefox, WebKit, the removal test and the recipes answer at night, and a red night is repaired the day after.
  (3) What is finished is published the same hour, also when a later part is missing, as long as nothing in it is untrue or loses
  what a reader has. (4) One review of the whole at the end of the wave.
  · Measured from 2026-12-23, 15:00 UTC, on: about 29 hours of agents went into building and 55 into reviews, repairs and second
  looks; for each line of the app there are nearly three of tests, documents and scripts; 18 finished commits waited 9 hours for
  Firefox and Safari. Price: more faults reach readers first. What stays as it was: a released storage step is never changed, a
  book of a reader is never lost knowingly, the app sends nothing, the privacy page is true, no secret lies in the repository.
- 2026-12-24 · The same sentence in Firefox and WebKit, a repair of W1-23 after GitHub ran its tests there. (1) A turn in the
  same moment as a new size is made in the old pages, which the reader still sees; only then the text is laid out anew.
  (2) In Firefox the margin that stands for a break is above it and not below, and as long as a page in the direction of the
  lines. (3) The frame is drawn while its first chapter is put in (change `drawn-while-it-is-filled`). (4) WebKit's
  "ResizeObserver loop completed with undelivered notifications" is a harmless complaint on the test page of the books.
  · (1) in every browser such a turn could lead back by some words, or skip some when the window grew. (2) the lines before the
  break were left alone on a page, and a text from top to bottom did not begin with its place. (3) Firefox tells no style
  of a frame that is not drawn, so a book with its paragraphs in one line opened on the wrong page. (4) a table settles
  its height one frame later, and rests then, as WebKitGTK 2.52.6 showed.
  Not checked: a phone, and WebKit 27.2 itself, which only GitHub has.
- 2026-12-24 · W1-30, the first book, live. (1) `engine.epub` is awake, and the storage steps 004 and 006 to 010 are recorded.
  (2) What an event carried at its release is saved twice, in `saved-payloads.ts` and `released-payloads.json`. (3) The privacy
  page names all that the app now stores, without a review by a lawyer; W1-48 stays open. (4) The page warns that a single book
  cannot be deleted yet. (5) Handed over before these were done: measuring slowed four times, ten years of sessions, the phone.
  · (1) the reading screen, the place and the session are there. (2) One file alone could change together with its event, unseen.
  (3) the owner published the page without one, and a page that is silent about the books would be untrue. (4) removing a book is
  W1-45. (5) the owner wants a book on his phone today, and the checks afterwards.
- 2026-12-24 · W1-45, a book leaves the shelf. (1) The whole line below a cover, "New ⋮", leads to "More", an alert with the title and
  one action. (2) The six seconds run on the shelf alone; a second removal or an import ends them. The note waits while a pointer or
  the keyboard is on it. (3) A removal that was cut off is finished by the next one. (4) A button in Settings asks the browser again.
  (5) "There is nothing to set here yet" is gone: the shelf always has a section. · (1) three covers stand beside each other, and an
  alert has a frame already; sheets have none yet. (2) the same file may be among those that are added. (4) installing alone brings
  no promise (ADR 003), and Chrome answers at once. Known: another window that shows the shelf learns of a removal at its next start.
- 2026-12-24 · W1-33, W1-34, W1-39, bars, line and contents. (1) The quiet line is a button too: it shows the bars. (2) A page
  turned at the edge hides the bars. (3) A sheet takes the place of the bars. (4) After a jump from the contents Back returns to
  the page before; it is an entry of the browser of its own (`addBackStep`), and after a reload Back closes the book. (5) A begun
  minute counts, and one speed holds for all languages. · (1) keys and a screen reader have no middle to tap. (2) who does it
  reads on. (4) the phone's Back is what a reader presses. (5) "0 minutes" would be untrue on a last page.
  Not checked: Firefox and WebKit, a phone, a real screen reader. Bars can lie across a hinge until W1-43.
- 2026-12-24 · The dress of the pages and the sheet "Text" (W1-36, W1-38, without the fonts). (1) A book remembers size, line
  spacing and whether its own style counts; page colour and margins are the reader's, for every book. (2) A ground that a book
  brings always goes, and an ink of it under 4.5:1 on the chosen paper becomes ours. (3) Ours: the values of Sepia, Graphite and
  Night, and the steps. · (1) the eyes and the light go with the reader, the letters with the book. (2) white boxes on Night.
  Known: a black drawing without a ground is hard to see on Night. Not checked: a phone, Firefox, WebKit.
- 2026-12-24 · The files of the first visit may weigh 330 KB instead of 300. · The look of the page came to 300.9 KB, and speed
  of building goes first now. The script of
  the first screen may weigh 135 KB instead of 125: removing a book brought it to 127. To win it back: the zip
  reader brings code for passwords that we never use.
- 2026-12-24 · W1-32 and the hedgehog's screen, begun before wave 4. (1) The name is a state, `companionName`. (2) No daily sums. (3)
  Ours: 250 words a page, abandoned after 90 days, a session from 60 seconds, a row of days stands until the end of the next day.
  (4) 0, repetitions and ended rows are not shown. (5) The boat rocks once, on opening. (6) The drawings are a later part. ·
  (1) a deletion of the history keeps one record more easily than one fact among many. (2) no measurement asks for them. (4) an
  ended row must not read as blame. (5) nothing in the app moves for ever. (6) the first visit had 6 KB left. Open: the numbers of Pro.
- 2026-12-24 · The reading fonts (W1-37). (1) The rule: `fit-families.ts`: "serif", "Times" and a name that the device lacks
  lead to the reader's font. (2) A book waits 300 ms for its font, then opens in that of the device. (3) A Bulgarian page is
  told by its letters, `language.ts`. (4) No soft hyphens from patterns. (5) All later parts may weigh 750 KB, not 700. · (1)
  such a word is no choice of the book. (2) text goes before beauty. (4) Chrome on Android divides Bulgarian and English itself
  (`STACK.md`). (5) with the hedgehog they have 693. Not checked: a phone; Firefox, WebKit.
- 2026-12-24 · W1-41, W1-55, W1-49, W1-48. (1) One word is in `localStorage`, a copy of the chosen look; the record is the truth. (2) A
  manifest names the place of its section and of its row in the menu, and the two orders stand in `places.ts`. (3) "Menu" takes the
  place of "Settings" on the shelf. (4) The field to find a book comes with eight books. (5) The letter about a problem opens the
  reader's own mail program. · (1) the first paint cannot wait for IndexedDB, and the other look would flash by. (2) the order of
  `MODULES` was a hidden rule. (3) two buttons keep the shelf calm. (4) fewer are seen at a glance. (5) the app sends nothing.
- 2026-12-24 · Two pages of text, keys, movement (W1-40, W1-42, W1-43, W1-47). (1) The engine turns at once; the slide only plays
  afterwards, so the next turn never waits. (2) A swipe turns the page. (3) The two halves of a text are equally wide: beside an uneven
  hinge the wider one gives way. (4) The sides are swapped in Settings, "Reading", and in the sheet "Text" of a wide window. (5) The water
  sways 6 seconds after opening or a touch; the matrix leads it to its end. · (5) no movement for ever. Known: into another part of a
  chapter only the new page slides in. Not checked: a phone, a tablet, a real Fold, a screen reader, Firefox, WebKit.
- **2026-12-24 · Code for ZIP passwords stays out of the build** · `app/build/zip-passwords.ts` puts a refusal in the place of two files
  of zip.js. · The first visit was 0.4 KB over its limit, and `engine.epub` refuses a book with a password before it reads a file of it:
  4 KB less, and the limit stays 330 KB. · Raising the limit; another library.
- 2026-12-24 · The first audiobook. (1) Several files of a book become one stored file, and the record says which bytes are which. (2)
  One `<audio>`, no sound graph. (3) Up to 2 GB. (4) Closing the player stops the sound. (5) Storage step 16; 14 and 15 were taken. (6)
  The file window of Android offers every file. (7) `engine.audiofile` may use the zip reader too. · (1) one book, one fingerprint.
  (2) only it is sure to go on with the screen off. (3) 1.2 GB went in on a computer, a phone is untried. (4) there is no small player yet
  (`feature.nowbar`). (6) naming a sound type brings the question for the microphone. (7) a ZIP of sounds is a book.
- 2026-12-24 · What lies over a screen (sheet, menu, alert) shades and blurs what is behind it, closes by an X at the upper right, by a tap
  beside it, by Back and by a pull downwards. Every screen has the same X instead of the word Close at the lower edge. The menu has rows with
  drawings and shows the look and the language too (`isInMenu`). · The owner's words of the same evening, and the rules of the forge
  (design, "Dialogs" and "Sheets and menus"). · Only the sheet "Text" shades nothing: each press is seen on the page above it.
- 2026-12-24 · The hedgehog is the accent of the app: large in its boat on the water of the shelf, and on top of the menu, where it looks
  out over the edge of the panel, each time with its name, its level and its health. It is no button among others, and it has no row in the
  menu any more. · The owner: it is what the app is for, and what keeps readers. · The health is worked out from the days that were read
  and stored nowhere (`healthOf`). It never gets to 0, and nothing is lost with it: "the companion never dies" (2026-12-21) holds.
- 2026-12-24 · Every cover has the same shape, 2 to 3. A picture with quite another one, such as the square of an audiobook, stands whole in
  the middle, and itself, large and blurred, fills the rest. · The owner's words: standard size, neither stretched nor cut. · This takes the
  place of "a picture keeps its own shape and stands on the line".
- 2026-12-24 · With the first audiobook the first screen may have 145 KB of script instead of 135, the first visit 340 KB instead of 330,
  all later parts 950 KB instead of 750, because the room and the numbers over time come next. · Movement, keys and the ports of the sound brought the script to 139.8 KB, and every file of it
  is used; the player itself is a later part of 51 KB. · To win it back: the screens' answers to rare failures, zod in the first screen.
- 2026-12-24 · The Android app is what everything is built towards, and its shell (T-22) comes right after the pieces of this evening. There
  a reader can choose a folder of the phone for his books, and the app remembers it: what lies in it stands on the shelf, and is read from
  there without a second copy. Without a chosen folder the app's own folder holds the books, as on the web. · The owner: books belong in a
  folder on the device, not in the storage of a browser. · The web stays as it is (ADR 003), because Safari and Firefox have no such
  folder. · A book whose file was moved or removed says so and keeps its place, its notes and its hours.
- 2026-12-24 · The room of the hedgehog is `companion.room`, its screen `companion.home` (was `main.companion`): with two pages both stand on
  the left. `menu` of a manifest may be a list. The room has colours of its own (`room/room-colours.ts`, `room/pictures/`), for it follows
  the sun, not the look; its words stand on panels of the look. As the one later part it carries the table of time zones again (4.5 KB).
  · S-071, and one drawing for both looks. · Left out: "Arrange" (S-058) and things without a number behind them (gull, compass, telescope, jar). They come
  with the gifts, when something is there to arrange.
- 2026-12-24 · The first visit may weigh 360 KB instead of 340; the first screen keeps its limits (145 KB of script, critical path 180 KB). ·
  What is kept at the first visit is loaded after the first screen and is needed to read without a connection; five more pieces join.
- 2026-12-24 · The numbers over time. (1) One screen, three parts, in the menu as "Your reading"; a tap on the level leads to the
  growth trail. (2) A day names its books without their time: that is Pro. (3) S-062, the month that opens by itself, waits. (4) A
  level in the future says "about so many days with a book", of half an hour each, and promises no gift. (5) The hedgehog's screens
  and the months are one later part, and the word lists of all modules one file. · (3) three seconds before the shelf would delay
  opening a book. Not checked: a phone, a screen reader, Firefox, WebKit.
- 2026-12-24 · Now bar, sharing, first run (S-034, W1-46, W1-51). (1) The bar stands on two pages too, below the right one. (2) A text that
  is opened pauses the sound. (3) A shared file waits in a store of the browser until it is on the shelf, at most three starts. (4)
  `companion.renamed` is sent by `feature.companion`, which draws the step of the name; `feature.onboarding` only leads. (5) Storage step 17:
  the step at which a first run was left. · (1) S-034 leaves it out there for the home screen's own row, which comes in wave 4. (2) nobody
  follows two books. (3) a file that ends the app must not do so for ever. (4) one owner of the name. Not checked: a phone (an installed app
  offers sharing only after Chrome has renewed it), `file_handlers` on a real computer, a screen reader, Firefox, WebKit.
- 2026-12-24 · Own fonts and own page colours (W1-44). (1) One pair of colours is kept; a changed one takes its place. (2) The files of one
  family are one font. (3) Hard colours are allowed: the app warns below 4.5 : 1 and offers the nearest. (4) A WOFF2 is judged by its file
  name where the browser cannot unpack Brotli. (5) Storage step 20: steps may leave numbers out, never repeat one. (6) All that the
  app loads at once is one script instead of thirty (`FIRST_SCREEN` in app/vite.config.ts). · (1) nobody keeps a wardrobe of papers. (4) a decoder would weigh more than the rest;
  the name is right for the files that shops and libraries of fonts give. (5) four pieces are built at once. (6) 11 KB less at the first
  visit, and 5 KB less script on the first screen. Not checked: a phone, a screen reader, a WOFF2 in Safari or Firefox.
- 2026-12-24 · The shelf of piece M. (1) The dots of a book open a sheet, `sheet.book`; only removing asks, in an alert of its own. (2)
  "From the start" moves the place, and the farthest `to` of the sessions leads back: no new record. (3) A new book has no mark for the eye.
  (4) When all went well an import says one short sentence. (5) A book marked as not finished leaves the number of finished books. (6) The
  sheet and the question before the history is deleted are later parts. · (1) five things do not fit a question. (2) after "Delete my
  reading history" there is no way back, and the row says so. (3) on a shelf of new books it would stand on every cover. (6) the first visit
  had 2.6 KB too much.
- 2026-12-24 · T-22, the Android shell. (1) Capacitor without its command line tool: MainActivity holds the settings, and a step of
  Gradle packs the pages. (2) Its pages are built into `android/dist`; the web app stays in `app/dist`, not in a folder `web` as planned on
  2026-12-23. (3) Records and books lie in the web view of the app, with the same bodies as on the web, until W1-53 brings a folder that
  the reader chooses. (4) The app has no permission for the internet and asks the reader for none. (5) Android may copy nothing to a server
  (`allowBackup`). (6) The id is `com.hoglit.app`; the trial and the debug build have an ending of their own. (7) The trial is signed with a
  key that is worth nothing and lies in GitHub's cache. (8) `.github/workflows/android.yml` runs only when the shell changes, or by
  hand. · (1) the tool brings about a hundred packages for copying one folder and writing one file. (2) five scripts and tests name
  `app/dist`. (4) "sends nothing to anyone" is then a fact that Android itself enforces; catalogues will need the permission. (6) can change
  until the first upload to the store, and never after. (7) no secret in the repository; when it is lost, only a trial is installed anew.
  · Not checked: a real phone.
- 2026-12-24 · Sound with the screen off on Android: a small service of our own, on what Android itself brings, no plugin and no Media3. The
  page still plays the sound. · The web view has no Media Session (`docs/ARCHITECTURE.md` §8); all that is missing is to tell Android
  that something plays, and `platform.media` already says it. The two plugins tested on paper bring a player of their own, and then the
  place, the speed and the sleep timer would live twice. · The service stays while the sound pauses, or Play on the lock screen would
  start nothing. · Not checked: a real phone over an hour, a headset, a watch, a car.
- 2026-12-24 · A window of two pages shows the hedgehog on the left one whenever nothing else stands there; without a hinge a sheet and an
  alert stand in the middle, but a sheet of a book beside the text. · The owner's words: nothing empty, all in its place. · The app offers
  to be installed once, after ten minutes of reading; the steps stay in the menu, in Settings and in About. · Whoever has just come does not
  know yet whether they want it. · "Updated" is said once, never to a new reader. The text of `versions.ts` is the only list of versions.
- 2026-12-24 · W1-53, Android: books from other apps and the volume keys, each a small plugin of our own. (1) Kotlin gives the page only the
  name and the address of a file, and the page reads it. · A long recording would else go through the bridge as text. (2) The volume keys
  turn pages only while the page of a book is in front, and change the volume while a book is being listened to. · The reader has no
  other way to change it then. · Not checked: a Bluetooth page turner, and files of cloud apps.
- 2026-12-24 · One X at a time. Only what the reader opened last shows its X (`CloseButton` of `shell.layers`): that of a screen behind or beside
  it rests, and so does that of a sheet that sinks. · The owner saw two of them: while a sheet went down, its X and the one of the screen
  below were both in sight. · On two pages the left screen therefore closes after the right one. · A sheet over the player stands in the
  middle of a wide window; only a text that is read keeps its place beside a sheet.
- 2026-12-24 · Where the app is not a page in a browser (`useInstallWay` answers `none`), Help and Settings speak of the app and never of
  a browser. · Not known yet: whether the web view of Android ever deletes the books by itself when space runs out. Until it is, neither
  text says anything about it. Seen on 2026-12-25: asked to promise it (`persist()`), the web view of Android 16
  says no, so it may (`android/README.md`, "Not there yet").
- 2026-12-24 · **T-22, the folder for books** In the Android app the reader chooses a folder in Settings, once. (1) A book in
  it is not copied: `linked-files.ts` keeps its fingerprint and its place in `localStorage`, and reads parts of it through the
  address that Capacitor gives to a file. The cover and the place of the reader lie in the app as before. (2) New files come onto
  the shelf at each start and at "Look for new books"; one that was taken off the shelf does not come back until the folder is
  chosen again. (3) The app asks for reading only: it never writes, renames or deletes there. (4) A file that was moved or
  changed answers `FILE_NOT_READ`, and is found again as a new one. (5) A recording of several files is still copied, because
  the player wants one file. (6) A browser has no such folder: the port has none there, and the section does not show. ·
  Moni asked for it on 2026-12-24: books should not fill the memory of the app twice. (1) the kit of the stored files holds for
  this body too, so nothing above it had to change; (6) no browser on a phone lets a page read a folder for good.
- 2026-12-24 · **The bars of the phone go with the open page.** `theme-color` takes the paper of a book while it is open, and that
  of the look otherwise; on Android `BarsPlugin.kt` paints the window behind them. · A light stripe stood over a dark page, and
  on a web view before version 140 a stripe stood above and below every screen.
- 2026-12-25 · **W1-54, axe and the lines of core** (1) `axe` is one more screen check, once in every window at the usual text
  size, and it reports whatever it calls a violation, not only a serious one. (2) Two of its rules are off, contrast and the
  size of targets: `contrast` and `targets` ask the same and more. (3) `axe-core` itself, not `@axe-core/playwright`: it runs
  with our other checks inside the page. (4) `pnpm test` fails below 90 % of the lines of core, counted by a second run of the
  tests of core alone; the first count was 98.8 %. (5) The first finding: the hedgehog on the shelf and in the menu had
  another name for a screen reader than it shows, so its name is now what stands there, and its health is the description. ·
  (2) two checks for one fault would name it twice; (4) a count over all tests makes them more than twice as slow; (5) who
  speaks to the phone says what they read (WCAG 2.5.3).
- 2026-12-25 · **Recordings in the folder for books.** Files without an album are one book when they lie in one folder of the
  phone; before, all of them in the whole tree were one. Those that name an album stay one book also out of several folders, such
  as one for each disc. · In a file window "chosen together" says enough; in a folder everything is chosen together.
- 2026-12-25 · **The review at the end of wave 1: what may come in.** (1) A cover is JPEG, PNG, GIF or WebP by its bytes and has at
  most 25 million points; a picture in a chapter at most 50 million; a chapter, a style sheet and the contents at most 16 MB
  unpacked (ADR 003). (2) What comes by `/share` is asked about before it is added. (3) A file on which an engine makes a mistake
  is refused as damaged, and the next one goes on. (4) The folder for books settles each book as it comes; a file at which the app
  ended five times in a row is refused. (5) `engine.player` counts as built in wave 1, because the shelf closes an open recording
  before "From the start". · A book of 1 KB took 2 GB at every start and locked the reader out of the library, and any page on the
  web could put it there without a tap: proved in the review. The limits are larger than anything in the ten real books of W1-13.
- 2026-12-25 · **Open after that review, on purpose.** A drawing (SVG) in a chapter is not weighed: it can keep that one book from
  opening, and the mark of the book that ended the app keeps the shelf free. On Android what another app opens with ours is not asked
  about: such an app is installed by the reader. The downloads of Gradle have no recorded sums: its host cannot be reached from where
  this is written.
- 2026-12-25 · **The night at GitHub is one in the week.** `nightly.yml` runs on Fridays, with Firefox and WebKit as two jobs, and takes
  out three modules at a time. What it checks in Chromium is run by hand here before a release. · The first whole night after wave 1
  took 80 minutes and was cut off by its limits half-way; every night would need more than the 2,000 minutes a month that are free, and
  Moni pays for none. In December no minutes are left for it; the next run is on 1 January 2027.
- 2026-12-25 · The first visit may weigh 375 KB instead of 360; the first screen keeps its limits. · It weighs 359.9 KB with the question
  before shared files, so the next word would not fit, and what is left there is needed to read without a connection. It is loaded
  after the first screen, once.
- 2026-12-25 · `pnpm test` runs the unit tests and nothing else; `pnpm verify` runs `pnpm test:core` after it. · With both in one
  command a folder behind it reached only the second: `pnpm test app/src/features/tea` ran every test there is, and a recipe that
  counts on "No test files found" was red.
- 2026-12-25 · **The home screen has no bar of buttons any more** (Moni). (1) The menu is three dots at the end of the title, as in most
  apps. (2) A book is added with an empty book with a plus, the first of the shelf, and with "Add book" in the menu, right below "Shelf".
  It stands first and not last, or a reader with many books would have to look for it; a search hides it. (3) Notes and answers lie at the
  lower edge over the books, with no fade below them. (4) After a note the focus goes to the empty book without scrolling to it. · The
  bar took 7 rem of every phone and was the loudest thing on the screen. The price: far down in a long shelf the menu is a scroll away.
- 2026-12-25 · **One page of text fills an open Fold** (seen on a Samsung Fold). (1) Without a hinge that the browser tells of, a book
  opens with one page from edge to edge, up to 960 wide instead of 640; two are chosen under "Text", and come by themselves from 960 on or
  with a hinge. (2) Above and below the text 24 px stay free instead of 48. (3) Every page of the window is a layer of its own: on a phone
  the scroll bar of the hedgehog's page showed through the open book as a grey line in the middle. (4) What a finger scrolls draws no
  bar. · Samsung's browser tells of no hinge while the Fold lies flat, so the narrow column left a third of the screen empty. The tests
  hid scroll bars, as every headless browser does: `scroll-bars.spec.ts` starts one that does not.
- 2026-12-25 · **One home screen in every window** (Moni, on a Samsung Fold: "it does not match, better one screen"). (1) Only a hinge that
  has a width still divides the app into the hedgehog's page and the shelf; a crease, a tablet and a monitor show each screen whole,
  one over the other, as a phone does. This replaces the two sides of L15 for them. (2) The water and the ground reach both edges; the
  lines stay at most 40 rem long, the shelf 64 rem. (3) A text still gives its right half to its contents and settings; they fill it from top to bottom, so no piece of the shelf looks out above them. (4) The
  hedgehog stands beside the title and no longer over what ends that line. · Two halves with other colours, heights and headings looked
  like two apps; what was won, the large hedgehog, is one press away.
- 2026-12-25 · **The hedgehog's name is the title of the home screen** (Moni: "as if the app were called Shelf"). (1) Its name stands large
  at the top with an arrow behind it, and the whole head leads into its room; the heading "Home" is only for a screen reader, and seen
  where the module of the hedgehog is missing. In the menu the row is "Home" too. (2) Below its health stands how long was read today,
  also "0 min": the only number of the app that is shown at 0, or the line would come and go. (3) "Add book" is a cover like the others,
  with a sun that rises out of an open book and carries the plus. (4) Covers have no per cent on them, only the line; the card to continue
  has it. (5) What moves when the screen opens ends by itself within six seconds. · The first screen has to say at one glance whose it is,
  that the hedgehog can be tapped, and nothing twice.
- 2026-12-25 · **The room fills the page** (Moni). (1) The floor and the walls go on to every edge; only above the walls is the sky. This
  replaces the open book on the sea of ROOM §1. (2) Whatever can be tapped has a small light, whose ring goes out twice, one thing
  after the other; then the lights only shine, and with less motion from the start. They are gone while something is near. The hedgehog has
  none: it breathes. · The pointed floor with water below it looked cut off on a phone, and nothing told that the clock or the gift answers.
- 2026-12-25 · **The heart is the reading of today** (Moni: "the idea of the health is exactly the daily reading"). (1) The bar beside the
  hedgehog begins empty every morning and is full with the reader's own goal: 30 minutes, or 5 to 180 as chosen in Settings, kept as
  `dailyGoal` (storage step 21). (2) How the hedgehog feels is seen on its face and said in words, never as a number: proud with the goal,
  lively, hungry for a story from the third day after the last book, asleep from the seventh (`moodOf`). (3) A day without a book
  takes nothing away. This replaces the health of 2026-12-24 (`healthOf`, 15 of 100 for every empty day). · Whoever reads often saw 100 for
  ever, and the minutes of today stood beside it: two numbers that said one thing.
- 2026-12-25 · **100 rewards for a whole life of reading** (Moni, 0.8). (1) `core.rewards` holds the list, `feature.rewards` the cabinet. A
  code is permanent, a name is not. (2) Only honest time counts: a text as a whole when at least half of its time passed on pages that were
  really turned, else only the time of the words read; sound while it plays. Five hours on one day earn a medal, and nothing asks
  for more on a day. (3) Nothing asks for days in a row except a whole week, weekend or month, and those need not follow one another;
  nothing is shown as missed, and nothing is taken away (R6). (4) What is earned is a record `reward` without a day (storage step 22);
  the day is the fact `reward.earned`, which goes when the history is deleted. (5) The list ends some day, so every year brings a seal:
  bronze from 50 days with a book, silver from 150, gold from 250. (6) A new reward is told by one note on the shelf, never over a page.
  (7) The names have word files of their own (`useLaterWords`): with them the first visit would have weighed 381 KB of the 375 it may.
  · Nobody should stop reading because the levels have run out.
- 2026-12-25 · **The repository is public** (Moni opened it himself). GitHub checks public repositories without counting minutes; those of
  December were used up, and the Android file is built only there. · Before the first run the whole history was searched for keys, tokens, private
  keys and private mail addresses: none. · Without a licence file all rights stay reserved: anybody may read, nobody may use. Closing
  it later takes back nothing that was copied meanwhile. No workflow may run on `pull_request_target`, and none gives a secret to a fork.
  · This replaces "private" in P8; the hosting of P8 stays.
- 2026-12-25 · **The companion, built anew: a day is a step** (Moni: growth by minutes is not logical, it should come from each day with
  more than 20 minutes). (1) A day with 20 active minutes is one step; more on that day earns no second one, shorter days are added up.
  Hours have the rewards. This replaces L10's units for a reader. (2) The levels keep their pace, level 100 after 1,802 steps, and begin
  with whole steps from level 4 on; levels 2, 3 and 4 come within the first twenty minutes. None asks for more than before, and days up
  to 2026-12-25 keep what the older rule gave them: no level falls, and no stored record changes its meaning. (3) The step is a footprint
  on the bar of the day, apart from the goal, which stays the reader's own. (4) In the room a lighthouse stands in place of the aloe: one
  floor for each step of the month, alight once today's step is made, begun anew on the first. (5) What follows, one release each: a gift
  for the room with every level, which the reader hangs up or puts on a shelf, and rewards that can hang there too; finds from the sea
  after every third step (L16, now counted in steps); clothes and visitors. · What others show, read on 2026-12-25: Finch grows by days with
  an outing and takes nothing for a missed one; Duolingo kept more learners once a small lesson and not the whole goal counted for the
  day; Focus Friend is loved for a room that fills with what was earned; Habitica loses people who are punished. No source has hard
  numbers for pets alone, and two reading apps, Litpet and epup, have pets already: ours has to be the better one.
- 2026-12-25 · **The bars of the reader lie over the page** and cover its first line for as long as they are shown. · Since the page leaves 24 px
  free above the text and not 48 (one page fills an open Fold), a bar that a finger can hit no longer fits there. The words would have
  to move, which is worse: a tap brings the bars and a tap takes them away. The old test was green only while the bar was still sliding in.
- 2026-12-25 · **The rules of the companion follow pets that work** (Moni: imitate something proven and change it into our style, not
  something of our own that has to be redone). The model is Finch, the largest pet of this kind; each rule with where it comes from:
  | Rule of Hoglit | Taken from |
  |---|---|
  | It grows by days: twenty minutes with a book are one step, once a day | Finch: a bird grows by days with an adventure (finch.fandom.com/wiki/Stages_of_Growth) |
  | Six ages, from levels 1, 8, 16, 30, 55 and 100: the first change after about a week, the second after about five | Finch changes on days 7, 15, 20, 25 and 67. Ours go on for years, as Moni wants a hundred slow levels |
  | It never dies and never falls back; a missed day costs nothing | Finch; dying has nearly gone from digital pets (wellcomecollection.org/stories/digital-pets), and the makers of Petz advised against it |
  | It is hungry after two empty days, asleep after a week, and awake with the next book | Tamagotchi sleeps and calls; without its punishment |
  | There is no new beginning: nothing can go wrong that would need one | follows from the two rows above |
  | Every level gives one thing for the room, the next is always named, and the reader arranges the room | Focus Friend and the house of Finch; what readers of Focus Friend miss is to know what comes next |
  | With every step the boat brings a find | Finch comes back from each adventure with something. This replaces "every third step" |
  | New things with the seasons and visitors | the monthly events of Finch, the visitors of Neko Atsume: so that the room never runs out |
  · Not taken: shops, a currency for things and paid chests (R5, L10); streaks that can be lost; insistent notifications. What is known of
  numbers is thin: estimates by third parties for Finch, a wager of Duolingo (+14 % on day 7); nobody has published an experiment for pets alone.
- 2026-12-25 · **The room is the reader's to arrange** (0.10). (1) 50 gifts for levels 2 to 51 (`GIFTS`); codes and order are locked in
  `released-gifts.json`. The list grows at its end, before anybody gets there: level 51 takes about a year and a half of daily reading.
  (2) What a level gives is worked out; stored is only what was unwrapped and where it is (`roomThing`, storage step 23). It stays when the
  history is deleted. (3) A tap takes a thing and a tap puts it down, in place of S-058's dragging: it works with a keyboard and a
  screen reader too, and a finger does not cover what it moves. Two things change places. (4) 16 places, each for what stands, hangs
  or goes along the ceiling. (5) The year board gave way to a wall shelf: no reader asked for it, and the calendar leads to the year. The
  plant, the mug, the boat picture and the lights that hung there for everybody are gifts now. (6) The texts of the room load with it:
  the first visit would else have weighed 375.6 of its 375 KB.
- 2026-12-25 · **All later parts together may weigh 1,100 KB instead of 950.** · With the gifts and the finds they weigh 956, and the build that
  a test makes of a second version 962. 602 of them are the four reading fonts. Only a reader who uses every part pays it, once, and the
  first visit stays at 375. · To win it back: the reading fonts one file less each.
- 2026-12-25 · **With every step the boat brings a find from the sea** (0.11). (1) 42 finds in three lists: 18 from the beach, 12 rare ones with
  every seventh step, 12 treasures with every thirtieth. Which one comes is fixed by the number of the step: no luck, no paid chest, and two
  devices agree without asking anybody (R5, L10). The first 20 finds are all different; the collection is full after 360 steps. (2) The lists are locked
  whole in `released-finds.json`: a longer list would change what readers have already found, so new finds come as a list of their own. (3) The
  treasures are out of books that are free of rights, each with a line that says which: the companion leads back to reading. (4) Finds wait, and nothing
  is lost when nobody looks. Stored is one number, of how many steps the finds were taken out (`openedFinds`, storage step 24); it stays
  when the history is deleted. (5) The screen says when the next rare one comes: readers of Focus Friend miss exactly that. (6) The jar in the room
  takes the place of a pile of books that led nowhere.
- 2026-12-25 · **Every finished book brings something to wear** (0.12). (1) 24 pieces for the head, the eyes and the neck (`CLOTHES`); codes
  and order are locked in `released-clothes.json`, and the list grows only at its end. In Finch people dress their pet and stay for it; ours does not buy
  its clothes, because there are no shops and no coins (R5). So each kind of reading has its own reward: a day a find, a level a thing for the room, a book
  something to wear. (2) A book counts as it does for the rewards: read here for five minutes at least, and finished. (3) What each age wears by
  itself, the beanie, the glasses and the laurel, was cut out of the drawings and can be taken off too. All pieces are drawn for one head and are
  moved onto the three. (4) Stored are the choice for each place and how many pieces were seen (`outfit`, storage step 25); both stay when the history is
  deleted. (5) The wardrobe says which book brings which piece. (6) The bed in the room, which only repeated the gramophone, now keeps the clothes.
- 2026-12-25 · The answers and the letter to us are one file of the first visit. · The clothes made the first visit too heavy, and for an hour the
  letter was kept only from its first use on. A test without a connection found it missing; a mail program keeps a letter until it can go.
- 2026-12-25 · A page is moved from below only when its text is read in columns from top to bottom, and the text that stands on the page now is
  asked. · The movement asked the body of the first piece. Each later piece brings a body of its own, the old one has no style any more, and
  so every page after the first piece rose from below. The owner saw it on a phone; the tests had turned pages only in the first piece.
- 2026-12-25 · **Earned rewards hang in the room** (0.13). (1) All 100 can: each is its emblem on a ribbon, on a wall or leaning on a shelf, in the
  places that the gifts have too. (2) Nothing hangs there by itself: the reader chooses, else the room would fill without them. (3) Stored is only where one
  hangs, as `roomThing` with the code `reward-` and that of the reward: no new storage step. (4) The names and emblems moved to `shell.emblems`,
  because two features show them and features do not know each other. The reward is carried over in memory, not in an address: it matters for one moment.
- 2026-12-25 · Settings, the hedgehog and the names of the rewards are one file each. · Many small files weigh more than one, because each is
  packed alone. The first visit went from 375.4 to about 373 of its 375 KB, and the check that drafts a module in every layer fits again.
- 2026-12-25 · **Guests at the window, and the seasons behind it** (0.14). (1) Neko Atsume lives from who comes by, and from the book in which they stand.
  Ours come with every fifth step: 12 animals (`VISITORS`, locked whole in `released-visitors.json`), all out of books that are free of rights, drawn
  by us and not after any film. (2) A guest stays until the next step. Nobody leaves because a day was missed: Neko Atsume makes one afraid to
  miss a visit, and we do not. (3) Nothing is stored; the steps say who was here, and they stay when the history is deleted, because `earlierGrowth` keeps the steps. (4) They lean on the
  sill of the window, which led nowhere until now; the floor is full. (5) The season comes from the month and the time zone, half a year ahead south
  of the equator, always summer in the tropics. It is drawn once and does not move.
- 2026-12-25 · The newest choice of a look wins. Point (1) of 2026-12-24, "the record is the truth", let a choice go that was made
  in the moment before the app was closed: the copy in `localStorage` had it, the record did not, and the next start put the old
  look back. The copy is written first, so it now holds wherever the two differ, `automatic` is written like every other word, and
  the start brings the record in line. `tests/e2e/shipped/chosen-look.spec.ts` closes the page at once and found it.
- 2026-12-25 · **Notes** (0.15). (1) A bookmark, a highlight and a note are one kind of record: a highlight becomes a note as soon as something is
  written to it. It keeps the words beside their place, so it can be read when the book has gone. (2) The colours are drawn with the CSS Custom Highlight
  API: no element comes into the book and no line moves. Firefox before 140 shows the text without them. (3) What is removed goes at once, and "Undo"
  stands in its place for as long as that list or sheet is open. Nothing counts down, so nobody has to be quick. (4) Where the frame of a book is deaf
  (Safari), our own gestures select: hold a word, drag, or click twice with a mouse. (5) The file is Markdown, made on the device, and goes only where
  the reader puts it. (6) Features add to the open book through `shell.reading` and the slots `reader.*`: neither the reader nor the notes know the other.
- 2026-12-25 · Later parts for everybody. · With the notes the first visit would weigh 379.5 KB of its 375. The limit stays: it is what a reader waits
  for. Help, Settings, Notes and what lays out the pages of a book are no part of the first screen, so the worker fetches them right behind it, without being asked (`isForEverybody`, at most
  100 KB together). A reader who loses the connection within the first seconds misses these until the next start with one.
- 2026-12-25 · **Search in the book** (0.16). (1) The words are looked for in the text as it is, without case, accents and signs: "dont" finds "Don’t",
  and so finds the shelf. Two letters are the least, one in a script without spaces. (2) Nothing is stored and no list of words is made ahead: preparing
  135,000 letters takes 30 ms, so the text is read when somebody searches, chapter by chapter. (3) A found place is only seen: a tap on it turns
  the page, as anywhere, because it is no highlight of the reader. (4) A jump from a list begins the page with the **sentence** around the place, when it
  began at most 200 letters before; `goTo(place, "sentence")`. The way back leads to the very page.
- 2026-12-25 · The break before a sentence cuts a text in two, and is taken out with `normalize`. It was a copy of the letters and a removal, which
  threw every range in the second part off its words: a highlight could grow over its line or vanish when the letters or the window changed.
  `tests/e2e/pages/reader/search.spec.ts` resizes the window three times.
- 2026-12-25 · The sentence `what` of a manifest is not in the build (`app/build/module-descriptions.ts`). With the search the first screen had 145.3 KB of
  script and may have 145. Only the source needs the sentence, for people, the map and the checks; without it the script is 143.8 KB, and the limit stays.
- 2026-12-25 · **A thing in the room stays where it is** (0.17), as the owner asked. (1) A tap on a gift or a reward says what it is, what it was given for and
  on which day; nothing moves. It was a tap that took it into the hand, and the words were missed. (2) Below stand “Move”, “Put away” and what else of the
  chest fits there. Only while the whole room is arranged does a tap still take a thing. (3) A thing on a wall is shown on the whole wall, among its
  neighbours, and Back leads to the wall first and then into the room. (4) On a wall from near each free place has a +, when the chest has something for it.
  (5) Sixteen places became twenty-six, side by side. The names of the old ones stay, so everything hangs where it hung; `left-wall-1` moved out from behind the bookcase.
- 2026-12-25 · **What a finger selects is ours** (0.18). The owner had to hold a word and move the finger aside before the handles came. Why Chrome keeps them back
  in the locked frame was not looked for on a phone; its own menu lay over ours too. So a held word is painted with a highlight, two handles stand in the root of the paginator, and
  `selectstart` is refused for a finger, so the browser selects nothing. (1) 400 ms, as Android. (2) Going on without letting go takes whole words; a handle goes letter by letter and
  may pass the other one. (3) While a handle moves, the bar is away. (4) It is the same in Chrome, in the Android app and over the veil of Safari. A mouse still selects as everywhere. (5) Firefox
  before 140 cannot paint highlights and keeps its own way.
- 2026-12-25 · **Read aloud with a voice of the device** (0.19). (1) Only voices that need no server are offered, in the browser and on Android: the text of a book goes to nobody.
  (2) It is the open book that is read, and no player of its own: the page stays, the sentence is marked, and a small row of buttons stands below. Whoever turns the page leads the voice there;
  it begins with the first sentence that begins on that page. (3) The page is turned in the middle of a sentence too. No device says reliably at which word it is, so the time of a letter
  is learned from sentence to sentence. (4) While nobody sees the page it does not move; it is brought to the voice when it is seen. (5) The session is one of listening (`readaloud`): it counts
  for the day and for the hedgehog, and its words do not count as read, so the reading speed stays that of the eyes. The session of the reader rests meanwhile. (6) Voice and speed are kept for
  each language. (7) The sleep timer waits for the end of the sentence. (8) On Android a small plugin speaks (`VoicePlugin.kt`), because the web view has no speech; the service that keeps a
  recording alive keeps the voice alive too. Not verified: an hour with the screen off on a real phone (AC-36), and what a browser does with its voice in the background.
- 2026-12-25 · The way back from a jump is written **before** the jump. It was written after it, when all of the new page was done. The page is seen some milliseconds earlier, and a Back in
  between closed the book. `search.spec.ts` found it once on GitHub, and 3 times in 60 under load here; afterwards 100 of 100 passed.
- 2026-12-25 · **Dictionary and My words** (0.20). (1) **The English dictionary is WordNet 3.1**, in a form of ours (`docs/STACK.md`, "The English dictionary"). Its licence allows a
  paid app; Wiktionary's asks that what is built on it is shared alike. Its notice ships, and "Princeton" stands in no advertising. The small words that WordNet lacks are written by us.
  (2) It lies in the repository and weighs 9.6 MB. A browser fetches it on request, so the first visit grows by nothing; the Android file grows by it. (3) For any other language the reader adds a
  file: StarDict, also in a ZIP, or dictd. Files packed with bzip2 or 7z are refused with a sentence. No English–Bulgarian data with a licence that fits was found. (4) A whole dictionary
  is one file on the device: the list of its words, then its texts as they came. A word is found by halving the list. (5) The markup of a dictionary never reaches the page: it becomes lines
  with three tones. (6) A selection of up to four words can be looked up. Forms are tried by simple rules of English and Bulgarian. (7) A word that is found is saved by itself (S-041), once
  for each book. (8) Undo stays until the list closes, and not for six seconds (S-042, AC-33): so it is in the notes, and nobody has to hurry. (9) "Translate in another app" hands the word to the window of
  the device; an own translation comes with wave 7.
- 2026-12-25 · The privacy page and the question before "Delete my reading history" say now that notes and saved words stay. Since the notes came (0.15) the page said that everything about books
  off the shelf goes, and that was not true of them.
- 2026-12-26 · **Backup into one file** (0.21). (1) It is a plain ZIP: `about.json`, `records.json` and the files under their fingerprints. Any program opens it, so nobody loses
  the own books when we are gone. It is written by us (`lay-out-zip.ts`), because zip.js would have read every book into the memory of a phone; zip.js still reads it. (2) The books are the
  reader's choice, and off at first: the small file has all that cannot be got again. (3) It is not locked with a password. One who forgets it would lose everything, and the sheet says who can
  read the file. (4) Restoring joins and never empties. The rule for each kind: `docs/adr/001-what-a-reader-keeps.md`, "What a backup takes along". (5) After it the app begins anew, because what runs has
  read much of what changed. (6) The file is prepared while the sheet is open, so one tap saves it: a browser lets a file out only right after a tap. (7) The first step of the first run asks for
  it (S-049). (8) The number of the device, planned for the first backup, was not needed.
- 2026-12-26 · Both storage devices refuse a beginning of a key that does not end with a colon. IndexedDB found nothing under an empty one, while the memory of the tests found everything: the first
  backup of the real app was empty, and only the test of the app as it ships saw it.
- 2026-12-26 · The publication stopped at the dictionary of 0.20, because nobody had given a type to `.zip`. A test now looks at every file of `app/public/`.
- 2026-12-26 · The first screen stays below its 145,000 bytes of script. For 0.21 two things left it: the check of the module list, which only tests and development need, because the list is the
  same for every reader (`shell.registry`), and the work that frees the space of a removed book, which comes with the first removal (`feature.library`).
- 2026-12-26 · **The recipes of `EXTENDING.md` are true again.** The nightly check had been red since 2026-12-25: a voice and a dictionary format had no recipe, and those for a way to lay out pages, a
  recorded fact, a kind of record, a settings section and a language had fallen behind the code. All are followed and proved again. · Two rules came out of it: a section in Settings is kept with the
  others by its name alone, and one more language raises the limit of the first visit by the 9 KB of its words. When a third one comes, think first about keeping only the words that a reader has
  chosen.
- 2026-12-26 · **FB2, TXT, Markdown, HTML and SFB open** (0.22). (1) What EPUB shared with them moved out of its engine into `engine.books`: archives, encodings, markup, the way of
  a chapter into HTML and the count of its text. A new format is only what is its own. (2) **Chapters.** FB2 is cut at its sections, a text at its titles, at the smallest size of title that gives
  two chapters or more; a chapter above 100,000 characters is cut once more. These numbers are in the records of every reader, so the rules do not change any more. (3) The pictures of an FB2 are
  read one by one when a page shows them; its text is read at the start. (4) A text without marks is guessed: whether its lines are broken shows in their lengths, and a title in its words
  ("Chapter", „Глава“, a number alone). A wrong guess costs a line that looks like a title, and never a word. (5) An encoding that no file names is UTF-8 when it can be, else Windows-1251 or
  1252 by the share of Cyrillic letters. (6) No official description of SFB was found. Its marks were learned from 27 texts of the public domain in it. (7) From a page of the web only the pictures inside
  the file are shown: the app fetches nothing. (8) A folder of the phone offers FB2 and SFB by itself, but not TXT and HTML, which are mostly lists and saved pages. (9) Each of these engines is a part
  that is fetched and kept with the first book of its kind.
- 2026-12-26 · What knows the files of an engine left the first screen (`opens.knows` loads it), because with two more formats the scripts had 145.6 KB of their 145. It is one small script for all engines
  and comes with the first book that is added. · The parts that are kept when they are first used may now weigh 1,200 KB together and not 1,100: each format is one, and nobody gets them all.
- 2026-12-26 · One more language may raise the limit of the first visit by 20 KB and not by 9. · Measured with the recipe "A language": its words come as 26 small files and weigh 19 KB on their way; the 9 were
  those of the first modules. The limit for the two languages stays at 375 KB, of which 366 are used. Joining the words of a language into one file was tried: it saves 6 KB of the first visit and costs the first screen one more round of requests, so it was left.
- 2026-12-26 · Kindle books open (0.23): `engine.mobi` for MOBI and AZW3 without a lock. · (1) The code is our own and not `mobi.js` of foliate-js, although its licence fits (MIT): that file does everything in one class with the
  elements of a browser, reads a link in the wrong place when letters have two bytes, and has no limits for a hostile file. The order of the fields was learned from it. (2) Of a file with both kinds of book the new one is read, because only it has styles; a broken new one gives way to the old one. (3) The whole text is unpacked at
  the start and stays in memory: only so can a link, which counts bytes, be found, and a text is small beside its pictures. (4) An old book is cut into chapters where a page has to end, and a part of over 200 KB also at its headings. (5) Without a list of contents the page that the book names for them is read, and else its headings.
  (6) Fonts of a book are left out, as in an EPUB. (7) Tried on six files of three books of Project Gutenberg, which are not in the repository; no file made by Amazon's own program was at hand, only by calibre.
- 2026-12-26 · Comics open (0.24): `engine.comic` for CBZ and CBT, and `engine.fixed`, a second renderer for pages that are pictures. · (1) A page is a chapter without a letter. So a place, a bookmark, the contents and the shelf work as they are, and nothing that is
  stored has changed. Where no chapter has a letter, each counts as one (`lengthsOf`), so the per cent counts pages; no time is guessed, and the quiet line says the page instead. (2) A renderer of its own and not the one for text: that one lays out letters in columns, and a page here is moved, made larger and laid beside
  another. Both stand behind the same `PageRenderer`; the reader chooses by `fixedPages`. (3) The format draws the page for the room it gets. A comic gives its picture as it is, and a PDF will draw it as sharp as it is seen. (4) The cover stands alone, so that the halves of a picture over two pages stand beside each other. (5) Two
  quick taps make a page larger, so a tap in the middle waits 280 ms for the second one; a tap at the edge, which turns, never waits. (6) Three spreads are in memory, and a page has at most 80 million points. (7) Half a tar is refused and not opened as a shorter comic. (8) CBR and CB7 come later: no browser can unpack them.
  (9) `fit` is a new choice of a book, whole or as wide as the window. A missing field needs no storage step. (10) Tried on made-up comics; no comic of a publisher was at hand.
- 2026-12-26 · PDF opens (0.25): `engine.pdf` through pdf.js 6.5.438 (Apache-2.0), shown by `engine.fixed`. · (1) A page is a chapter with its letters as text, so the search, the voice, the statistics and the places work as in any book. The paragraphs are
  found by the gaps between the lines (`page-text.ts`); a scan without letters is only pictures. (2) The build for older browsers: the modern one needs functions that Chrome 119 and Safari 17.4 do not have. (3) The security policy stays without WebAssembly. pdf.js ships the same decoders for old scans as plain JavaScript; JBIG2,
  JPEG 2000 and CCITT were drawn with them, a page in 20 to 140 ms. (4) The worker, the decoders and ten letters files lie beside the scripts (`app/build/pdf-helpers.ts`) under names that end with ".js". Left out: the four LiberationSans files, because they stand under the GPL, and the tables for old Chinese and Japanese texts
  (1.7 MB). (5) The file is read piece by piece; one that is out of reach for a while goes on when it is back. (6) `LATER_PARTS_LIMIT` goes from 1.2 to 2 MB: PDF alone weighs 770 KB, and only who opens one gets it. (7) A file with a password is refused with a sentence of its own, `READER_FILE_PASSWORD`. (8) A page is drawn anew
  whenever it is seen larger; until now one that was bounded by the height of the window stayed blurred. (9) In a wide window the line says both pages, "Pages 2–3 of 4". (10) Not yet: asking for the password, links on a page, holding a word on a page, and the text of a page in the letters of the reader. (11) Tried on some 50 test files of the
  project pikepdf, which are not in this repository, and on a book printed by Chromium; not on a scanned book of a library.
- 2026-12-26 · CBR and CB7 open (0.26): `engine.comic` through a build of our own of libarchive 3.8.11 and xz 5.8.4 (BSD-2-Clause, 0BSD). · (1) Not the package `libarchive.js` 2.0.2, which `ARCHITECTURE.md` named: it is from January 2024, needs WebAssembly, which our
  security policy does not allow, weighs 490 KB on its way to the reader, and has an old OpenSSL inside. Ours is plain JavaScript, 113 KB, without anything for encryption; `src/vendor/libarchive/build/` makes it again from sources whose sums are checked. (2) The programs that unpack every RAR (unrar) have a licence that is not free, so
  they are left out. What stays closed for it: a "solid" RAR of version 3 or 4 and a RAR from before 2002. They are refused with a sentence of their own, `READER_FILE_NOT_UNPACKED`, that says how to help oneself. (3) A worker unpacks, so the app stays awake, and it ends with the book. (4) Such an archive lies in the memory as a
  whole, so it may have 512 MB. (5) In a solid archive the pages passed on the way are kept, and are not unpacked twice. (6) A RAR 5 without its last block is refused: half a download would open as a shorter comic. (7) Every RAR and 7z is taken for a comic, because no other book lies in one. (8) `LATER_PARTS_LIMIT` goes from 2 to
  2.25 MB; only who opens a comic gets this part. (9) Measured with made-up comics of 60 pages and 25 MB in Chromium: the first page after 0.6 s, 2.3 s from a solid RAR, 1.1 s from a 7z packed with PPMd, whose further pages take 0.8 s each. Not tried: a real comic, and a phone.
- 2026-12-26 · DOCX, ODT and RTF open (0.27): `engine.office`, with own small readers. · (1) Not `mammoth` 1.13.1, which `ARCHITECTURE.md` named: it brings eight packages, among them a second ZIP reader and a second XML reader, 1.7 MB unpacked, and reads only one
  of the three formats. Ours stands on the ZIP and the markup that EPUB already has. (2) What a look means is kept (bold, a quotation, the middle of the line), and the look itself is not: letters, colours and margins were made for a sheet of paper. (3) What a text without
  files of its own shares, from the cut at the headings to the contents, moved from `engine.plain` into `engine.books` (`written/`). (4) Numbers of lists are counted, because a DOCX does not hold them. A label that HTML would not write, such as "Article I", stands in the text. (5) A
  document says the language to which its program was set; Cyrillic letters without a foreign one among them are Bulgarian all the same. (6) Without headings the chapters are found by their titles, as in a TXT. (7) An RTF is read as a whole, up to 64 MB, because its pictures stand in
  the middle of the text; a DOCX or an ODT gives its pictures when a page asks for them. (8) An old DOC, and a new file with a password, which is wrapped like one, get a sentence of their own, `FORMAT_OLD_OFFICE`. With these three the app opens every format of P10, so `FORMAT_LATER` is
  gone. (9) Not shown: drawings of Windows (EMF, WMF), charts, headers and footers, remarks, and the list of contents that Word has made. (10) Tried on some 170 test files of python-docx, odfpy and Apache Tika, which are not in this repository, and on files written by LibreOffice and pandoc; not
  on one written by Word today, and not on one from Google Docs. A text of 670 000 letters opens in 0.1 s in Node. (11) A script no longer stands in its own list of
  what is fetched ahead: the first screen had grown 59 bytes over its limit, and is now 0.9 KB lighter than in 0.26.
- 2026-12-26 · The hedgehog brings a new book (0.28), on a rope or with a rod, by chance and never the same twice in a row. · Asked for by Moni, who saw both as a prototype and chose both, with all three sets of words. (1) The per cent is real: a book is
  read once from its beginning to its end while it is kept, 4 MB at a time, copied or only measured, so the import counts what was read (`watch-reading.ts`); the platform needed no change. Several books count by their bytes. What Android does before it hands a file over cannot be seen. (2) The rope goes in ten steps on a phone and in a
  hundred on a wide window. The number never runs ahead of the raft, and 100 is said only for a book that is on the shelf. Steps that came together are pulled together, so a small book is there within three seconds. (3) With the rod there is no number: nobody knows when a fish bites. (4) It is a screen of the layer `alert`, for the
  blur and the shade, but no question: a tap beside it, Back and Escape put it away, and the book comes all the same. It opens after 0.4 s, so not for a book that is there at once, and never for what the app has found in the folder by itself (`Delivery.isUnasked`). (5) `shell.import` says to all what is under way (`useUnderWay`), because a
  feature may not know another. (6) A drawing in SVG that a script moves, and no video and no library: it wears the clothes of the reader, has the colours of the look, weighs 14 KB and is kept for everybody; the drawings of the later ages come when they are needed. (7) With less motion it is a still picture.
- 2026-12-26 · The hedgehog opens every book that is taken off the shelf (0.29), instead of a cover that swings open by itself. · Asked for by Moni. (1) It takes about 1.2 s: the book flies to the middle, the hedgehog hops in, takes the edge and leaps with it, and
  the page grows until it is the real one. A tap or a key ends it at once, and the tap counts on the page. The book is unpacked meanwhile, so most of it is no waiting. (2) A book that takes longer is waited for: the hedgehog pulls at the cover, for six seconds at the most. (3) The browser moves whole layers (Web Animations) and no script does,
  because the script is busy with the book in that second; so the hedgehog has three poses and no arms that follow. (4) `shell.motion` lets another module show the flight (`playFlightsWith`), because features may not know each other. Without the hedgehog, or before its part is fetched, the plain flight is there. (5) The shelf goes out of
  sight first and the reading screen opens 0.15 s after the tap: until now the shelf was gone in one frame. (6) `FOR_EVERYBODY_LIMIT` goes from 100 to 110 KB: everybody opens books, and it has 3 KB of its own. (7) An audiobook opens its player as before. (8) With less motion the book is there at once. (9) `book-opener.tsx` may import `react-dom`, as the only file beside `show-app.tsx`: the cover has to fly in the frame after the tap (`flushSync`), over all layers of the app (`createPortal`).
- 2026-12-26 · The scenes that bring a book keep up with the clock, and their window leaves nine seconds after the book is there at the latest. · Found by CI, where four tests share a slow machine: a scene moved by 0.05 s for each frame, however late that came, so with three frames a second a scene of six seconds took forty,
  and the window stood in the way of the shelf. Now a late frame is made up for in short steps (`frame-steps.ts`), and the clock ends it in any case. 0.28 was therefore never published by itself; it goes out together with 0.29.
- 2026-12-26 · The hedgehog rolls itself up (0.30): when a book is closed, and after a week without one. · Asked for by Moni: "instead of having died". (1) **Closing:** the page becomes a book again, the hedgehog shuts it, rolls itself up and bounces into its boat on the shelf, while the book flies to its cover: 1.2 s. The shelf below can be used from the first
  moment, and a touch ends it. It is shown only for a text of which a page was there, and only when the reader comes back to the shelf itself. (2) **The mood `curled`:** hungry from the third day, asleep from the fifth (it was the seventh), rolled up from the seventh. It is no punishment: nothing is lost, and one minute of reading unrolls it. A rolled up hedgehog comes
  to the next book as a ball and unrolls there. (3) It wears its clothes rolled up as well; the drawing has the same coat and the same sleeping face, so a test can compare them. One drawing does for the young and the grown one, because only the coat is seen. (4) The way back is told by the shelf (`landCover`), which alone knows the covers; the reader only leaves the colour of
  its page. (5) To pay for it on the first screen, the answers of an import (`library/ui/import-answers.tsx`) and what frees the space of a removed book are fetched when they are needed; the limit of 145,000 bytes stays. (6) Known and left so: on a folded window with the room beside the shelf the book is put back without the scene. (7) `book-closer.tsx` may import `react-dom` as `book-opener.tsx` does.
- 2026-12-26 · What adds a book comes right behind the first screen, and what reads a dictionary only with a dictionary. · With everything that the recipes add, the first visit was 0.2 KB over its limit, so the next feature would have been stopped by it. The limits stay. What puts a book on the shelf is now a part for everybody ("import"): it is there before anybody has
  chosen a file, also without a connection. What reads a dictionary (5 KB) is kept when it is first used, and to add a dictionary uses it. The first visit has 367 of 375 KB now, the parts for everybody 107 of 110 KB.
- 2026-12-26 · The file window of the Android app offers every file (0.31). · Every recording was grey there, reported from a real phone. The list of kinds in `web-pick.ts` is a way around a question of Chrome, and a web view hands it to the phone as it stands. The Android body says nothing now. The test on the emulator opens the real window with a finger, because handing
  a file to the page goes past the very thing that was broken.
- 2026-12-26 · The hedgehog starts a recording and puts it back, with headphones; a recording that is taken off the shelf begins by itself (0.32). · Moni's wish: it puts them on, plays, stops, takes them off, and goes back up to where it sits. It would press the button in vain if the reader had to press it once more, so the sound begins as the button gives way. That holds only for a book from the shelf: the way back from the bar changes nothing, and Escape before the sound leaves it silent. While the sound goes on, it listens in its boat. All of it is fetched with the first recording, not by everybody: 107 of 110 KB are used there.
- 2026-12-26 · Who removes a book ends its sound first. · The bar kept a recording open, and the shelf said that another window had it. It was so since the bar came (0.4), and no test had removed a book that played. A session that has just ended is waited for, or it would count as open.
- 2026-12-26 · The hedgehog goes into its room through the round door of a burrow, and leaps back into its boat when the room is left (0.33). · Moni's wish: the room said "Opening…" for a moment, and he wants to see it go in and sit down in the middle. The door is a small part of its own and is the screen; the room with its 26 pictures loads behind it. So every way in has it: the shelf, the menu, a reward, an address. It knocks as long as the room is not there; after 1.5 s an X stands over it. Outside it is as light as in the window of the room. With the room at hand it takes 1.1 s, and a tap goes past it. With less motion the room is just there.
- 2026-12-26 · A screen that is still loading leaves in sight where the reader comes from. · Until now its empty page hid that for as long as a second. The heading "Opening…" still comes after that second, with its own ground.
- 2026-12-26 · The hedgehog celebrates (0.34): the goal of the day, a new level, and a book that was read or heard to its end. · Moni chose these from a list, the first three of seven. (1) **When:** as soon as the shelf is on top again and no cover is on its way, one feast after the other. It compares what is reached with what was reached a moment ago, and nothing is stored for it. So an app that was closed over a book does not make up for it later: the heart is full and the gift waits all the same. (2) **The goal** takes no touch; a new level covers the shelf for four seconds, and a touch ends it. (3) **A finished book** is held up as it is put back, only when it was finished in this reading: a book that is marked by hand on the shelf has no such moment. (4) The words stand in a `status`, so a screen reader says them. With less motion there are only the words. (5) `FOR_EVERYBODY_LIMIT` goes from 110 to 120 KB: everybody reaches these, also without a connection, and the scenes have 6 KB. (6) `feasts.tsx` may import `react-dom`: it lies over all layers of the app.
- 2026-12-26 · Pages that were taken out of the window keep what they showed last. · A book of one page never counted as read: closing it takes the page away first, and one without a size has no last page. Found by trying the feast on a short story.
- 2026-12-26 · The hedgehog carries a removed book away, and hangs up a gift or a reward (0.35). · The fourth and the fifth of Moni's seven. (1) **A removed book:** it leaps to the cover, lifts it over its head and hops out of the nearer side of the window; with "Undo" it comes in again and puts the book into its place. What the shelf does has not changed: the book is off the shelf at once, "Undo" can be pressed all the while, and the scene only shows it. The shelf tells it through `carryCover` of `shell.motion`; a cover out of sight, or less motion, has no scene. (2) **A gift or a reward:** a ladder, a hammer, three hits and a swing on the nail for what hangs; what stands is put down with a little bounce. It plays each time the reader puts something somewhere, because it takes two seconds and a touch ends it. The change is written down first, and the scene waits for it, so what is seen is what is kept. While a wall faces the reader the rug is not in sight, and it comes up from below.
- 2026-12-26 · The hedgehog looks with a magnifying glass, and the statistics grow (0.36). · The last two of Moni's seven. (1) **A search** in a book and in the dictionary has the hedgehog beside its answer: waiting, looking from eye to eye, glad, or shaking its head. An answer is there with nearly every letter, so the picture looks for at least 900 ms after each while the words are right at once: nobody waits for it. It is drawn by a part of the new slot `app.seeker`, because features never import features, and says nothing to a screen reader. (2) **The numbers** of "Your reading" and of the page of the hedgehog count up in 900 ms, and the days, months and spines grow. The text is the whole number from the start, so a screen reader and the lines beside it notice nothing; a time of the day is not counted. With less motion all of it stands still at once.
- 2026-12-26 · A recording plays and stops only with its button (0.37). · Moni: "Човека трябва да може сам да си контролира с play pause. Така става объркано." This takes back the second half of the decision of 0.32. A recording that is taken off the shelf is opened at its place and waits; leaving the player changes nothing, so what plays goes on in the bar and what is paused stays paused. The hedgehog puts its headphones on and sways with the cover while the recording is loaded, and takes them off, or keeps them on while the sound goes on. It presses no button any more, because a picture of a press says that something was switched. `shell.motion` knows nothing of sound now: `landInPlayer` only brings the cover to its place.
- 2026-12-26 · No scene begins before all of it is drawn (0.37). · Seen in a film from a real phone: right after the start of the app only the sleeves, the hat and a yellow disc leapt through the air, and the hill with its door came 0.7 seconds later. What is drawn by our own lines is there at once, and what is a file is not. (1) `wings/when-drawn.ts` tells when every picture and every sheet of a scene can be drawn. (2) `wings/wings.tsx` fetches what the scenes share as soon as the shelf stands there, so usually nobody waits. (3) A book that is opened or closed before that has the plain flight of its cover, or none. The way into the room waits with the hedgehog still in its boat, for 1.5 seconds at most; then the room is there without it. A feast has only its words then.
- 2026-12-26 · The hedgehog greets whoever opens the app (0.38). · Moni: "като отваряш приложението, искам да вкараме същата анимация или подобна на тази, която е като се затваря книга". It leaps out of its boat into the middle, hops twice, rolls itself up and bounces home, in two seconds. (1) It leaves its boat only when all of it is drawn, so nobody sees an empty boat, nor a hedgehog that comes twice. (2) It plays at the start of the app, and after half an hour in another app: the phone keeps the app then, but the reader opens it. It plays only over the shelf, and not for a start on another screen. (3) It takes no touch. A tap, a key or a scroll ends it at once and does what it always does. A feast waits until it is over. (4) With less motion it stays in its boat.
- 2026-12-26 · The icon is the baby hedgehog (0.38). · Moni about the first icon: "изглежда прекалено basic". It was a placeholder of T-16. The new one is the drawing that every reader meets first, line for line, with its book and the sea of the shelf; a test compares both. Its spines come close to the edge, whatever the shape, and the paws may be cut: Moni asked for as little empty room around it as possible. A ground stays behind it, because Android wants one. The signs in one colour, for the bar of the phone and for phones that paint all icons alike, are the outline of the same head.
- 2026-12-26 · Only the first screens fetch their scripts ahead (0.38). · The first script held, for every part of the app, the numbers of all scripts that the part needs: 2 KB for something that helps once, in the seconds before the service worker has every part on the device. The shelf, the hedgehog on it and the first run keep their lists; all others name only their style files, which nothing else loads. The first visit went from 373.1 to 370.2 KB, the first script from 145.0 to 142.7. The Android app had grown 0.3 KB over the limit.
- 2026-12-26 · Signing in with Google, the server's part. · (1) **What Google is asked for** is its proof of who somebody is (an ID token) with the scope `openid` alone: no name, no email, no picture. Nothing of Google's is loaded into the app; the app opens Google's page and gets the proof back. (2) **The proof is checked by us** as Google asks for it: the signature with Google's public keys, who made it, for which app, and that it is not old. `hono/jwt` does the signature, because it is there already and is used by many. (3) **A proof that is found is worth nothing:** the app tells Google the scrambled form of a text only it knows (`nonce`), and the server wants the text itself. (4) **The number of the account** is scrambled with a key of our own (HMAC, `ACCOUNT_KEY`) and forgotten. That key must never change or be lost: with another one every reader would be somebody else. (5) **A session** is a text of 32 random bytes; the database holds only its scrambled form, so a copy of the database lets nobody in. It lasts 180 days from the last use, on each phone by itself, and signing out ends it at once. No cookie. (6) An address that changes something takes only JSON named as such, which no foreign page can send unasked. (7) Which part of a proof was wrong is told to nobody.
- 2026-12-26 · The profile on the server: how two phones catch up. · (1) **The server joins nothing.** Each record has the number of its last change. A phone names the last number it has seen, sends what is new on it, and gets what came later. A record is taken only from a phone that has seen the one it replaces; any other phone gets the newer one, joins the two by the rules that a backup has already, and sends the result. So no rule stands in two places, and nothing is undone unseen. (2) **A list of kinds** says what is kept: sessions and facts, books and editions, growth, rewards, finds, clothes, the room, the name, the daily goal. Everything else is refused, so a book file or a key cannot be sent by mistake. Places, highlights and notes come with Pro. (3) **Impossible reading** is refused: a day in the future, more than 24 hours in one session. (4) What was deleted stays as an empty record, so that the other phones delete it too. (5) **"My data"** and **"Delete my profile"** have an address each; the second deletes the sessions as well, and nothing says afterwards that there was a reader. (6) One reader may send 50 MB in all; a busy year is below one.
- 2026-12-26 · The clients at Google are made by hand, one for each app that signs in. · The project is `hoglit`. The web client
  has one return address, `https://app.hoglit.com/signed-in`; its secret is not used and is kept nowhere. The trial for Android
  is `com.hoglit.app.trial` and gets a client of its own; the app from the store will need another, with the key of the store.
  None is marked for AI agents: that mark is for agents that reach a person's data at Google.
- 2026-12-26 · One rule for each kind joins two devices, and a backup too. · The rules stood in `feature.backup`; the profile needs the
  same ones, so they moved to `core.sync`, which also says what never leaves the device. (1) **Only one side has changed a record:**
  the other one takes it as it is, so a book that was taken off the shelf goes everywhere. Both have: they are joined as before.
  (2) **The server does not keep the snippet of text beside a place,** whatever an app sends: a session names its two
  places, and a place carries up to 200 characters around it. Neither the book nor what the device keeps is changed. The home page promised that places stay on the device without Pro; the
  sentence has to name these two before sign-in opens. (3) **A device tells what has changed by a mark** of 53 bits for each record.
- 2026-12-26 · Sign-in opens to one reader first, the owner. · `MOST_READERS` in `edge/wrangler.jsonc` is 1, and the first who signs in has
  the place. R9 asks for a lawyer before the server stores anything of readers; `forge:legal-reviewer` looked at it today and
  found no obstacle to a trial of the owner with the owner's own data. Before `all` stands there, a lawyer answers: contract or
  consent, and the age (14 in Bulgaria for consent); whether titles of books are a special category; the terms; the impact assessment;
  whether a paid app has to show a postal address. Google's list of test users does not help: it does not hold for an app that
  asks for `openid` alone.
- 2026-12-26 · The trial of sign-in is for up to 20 people, not for the owner alone. · The owner decided it ("Искам и други хора"), which
  replaces the one place of the entry above; `MOST_READERS` is 20, a number of ours that holds the owner, the family and the 12
  testers that Google Play asks for. It is an exception to R9 for this trial only. Since these are other people's data, three
  things are finished before the server is opened to them: the privacy page says what is kept and why, everybody can delete
  the own profile in the app, and the app asks for the age (14 or older) before signing in. The owner signs in first. Before `all`, the
  questions for a lawyer in the entry above still stand.
- 2026-12-26 · The questions on law are settled by our own research and by a design that is safe in every reading; no lawyer is asked. · The
  owner decided it ("за да го направим и без адвокат"), which replaces R9. The rules, the assessment and what has to be done before the first
  tester are in `docs/PROFILE.md`. New by it: signing in is for readers from **16** (the trial: adults), not 14; the list of
  books is a **switch that is off at first**, with a consent of its own, and without it the server gets a random number for each
  book, not even the fingerprint of the file; sign-in opens in the EU and EEA first. An accountant is still asked before Pro is
  sold: that is a question of money and of an address, not of privacy.
- 2026-12-26 · The Bulgarian text on privacy for the time with sign-in is approved by Moni ("За правния текст одобрявам всичко"). · It lies in `site/drafts/privacy-with-sign-in.bg.md` and goes to the public page in the same commit that opens sign-in, together with its English translation: before that it would be untrue. Whatever is built has to do what it says: the switch for the list of books, the question about the year of birth, "Моите данни", "Изтрий профила ми" in the app and on the web.
- 2026-12-26 · A book has a random number on the server, and the list of books goes there only with consent. · Built as the approved text on privacy says it. (1) **`bookNumber`:** an app sends a session or a fact with a random number in place of the id of the book, because that id is the fingerprint of the file. The server refuses any session that names a book otherwise, so an app with a mistake cannot break the promise either. (2) **`bookListChoice`** goes with the profile, so all devices follow one answer. The server takes `book`, `edition` and `bookNumber` only while it says yes, and a no deletes them in the same step of the database. It leaves no mark of a deletion, because another phone would follow it and take its books off the shelf. Of two answers at once the no holds. (3) **The reading of another device keeps its number for ever,** because a fact never changes; whoever counts asks `withKnownBooks` first, in one place, `read-kept-reading.ts`. Without the list the same book read on two devices counts as two books: that is the price of not knowing, and no reward is lost by it. (4) **A fact that both sides have is never sent again,** or two devices with a number each for one book would correct each other without end. (5) A backup brings no consent along, and "Delete my reading history" takes the numbers along.
- 2026-12-26 · The first visit may weigh 345 KB instead of 375, and what everybody gets behind the first screen 155 instead of 120. · With the
  profile, a draft of a module in every layer no longer fitted. What unpacks a book (35 KB) now comes behind the first screen, together with
  what puts it on the shelf and lays out its pages, without which it was of no use before. The first visit weighs 338.7 KB. Both limits
  together are 5 KB more than before.
- 2026-12-26 · `feature.profile` sleeps in the app as it ships. · It is finished and tried against the real server in the browser
  (`tests/e2e/pages/prepared-app/feature.profile.spec.ts`). It wakes in the commit that opens the server and changes the privacy page. Three
  choices in it: (1) what comes from another device is shown when the app begins anew, after a tap or when the profile is left, because the
  screens have read what was there before; (2) somebody who turns 16 this year waits until the next, because only the year is asked;
  (3) a new event `history.deleted` lets the server lose the history a few seconds after the device.
- 2026-12-26 · The app begins with the rolled-up hedgehog, and no icon is seen. · Moni had asked for a movement at the opening and got one
  after the icon and after the shelf. Now `app/index.html` itself has the ball, on the colour of the look, before any script; Android shows the
  same ball, rocking, in place of its icon and goes over to the page without a gap. Three choices in it: (1) it is always the young ball without
  clothes, because nothing is read from the storage yet; the hedgehog that comes out of it has its age and its clothes; (2) it covers the
  shelf for three and a half seconds at the most after the first drawing, on a slow phone, a touch ends it, and less motion or another first screen ends it at once; (3) Android
  begins in the colour of the last start, so the first one after sunset may still have that of the day for a moment.
- 2026-12-26 · What opens with the sign-in, all in one commit. · (1) The privacy page has the approved text, in both languages. (2) Beside
  it stand two pages of plain text: `/terms/` for the free profile, which Pro will not share, and `/delete-profile/`, because Google
  Play wants an address where somebody without the app can delete a profile; it leads into the web app, where that is one tap.
  (3) `pnpm publish:server` runs before `pnpm publish:app`, so no app ever asks a server older than itself. (4) The policy of the pages
  names one address outside, `https://api.hoglit.com`.
- 2026-12-26 · The Android app may use the internet, which replaces (4) of T-22. · The profile cannot be reached otherwise. The policy of
  its pages lets them talk to our server alone, and nothing is asked before the reader signs in; a test on the emulator lists every
  permission. Google's window comes from `androidx.credentials` with `googleid`, and `credentials-play-services-auth` for phones before
  Android 14: without it Android 8 to 13 could not sign in. They are under the licence of the Android SDK, which every app with this
  button accepts, and bring notices of what is in them; `pnpm android:notices` collects those for the page "Licences". Their right to
  ask for a finger is taken out. · Not checked: a real phone, and one without Google's services.
- 2026-12-26 · The screen of a book comes right behind the first visit; that may weigh 330 KB instead of 345, what everybody gets behind it
  170 instead of 155, and all later parts 2,360 instead of 2,250. · With the sign-in awake the Android app was 3.6 KB over the first limit.
  The sum of the first two is what it was. Nobody needs the screen of a book before the first book, and that is there without a connection
  as before. What shows a comic or a PDF comes with the first of them, as its engine does. The third limit grew by those 23 KB and by the
  licences of Google's libraries.
  One more language may raise the first limit by 24 KB and not by 20: the recipe "A language" weighed 23 KB with the words of the profile.
- 2026-12-27 · The menu has a row for the profile, right above Settings, also for somebody who is not signed in (0.41, CF-4). · The owner looked for
  the way to sign in on the first screen and in the menu and did not find it: it stood only in Settings. The row says "Profile and sign-in", so
  that it is found by both words. The section in Settings stays.
- 2026-12-27 · The age is asked as "Are you 16 or older?" with Yes and No, and no longer as a year of birth (0.41). · The owner did not like to
  write the year. For a trial with invited adults a word of one's own is enough, and less is asked. Whoever says No reads what works without a
  profile, which is everything else. A profile for children, opened by a parent, is a question of its own (`docs/PROFILE.md`).
- 2026-12-27 · From 56rem of width the first two covers stand beside the book to continue, all in one grid of five columns (0.41). · On a computer
  the right half of the home screen was empty beside that book, and the owner found it ugly. One grid keeps every edge in line.
- 2026-12-27 · What the opened profile says has word files of its own, loaded with it (0.41). · With two more lines about the news the first
  visit weighed its 330 KB as soon as the recipes added their modules. The long texts of the consent and the deletion are for those who open
  the profile, and who does that has a connection. It is 2.5 KB less for everybody, and the limit stays.
- 2026-12-27 · From 60rem of width the home screen stands on one line down the middle: the hedgehog with its name on the left and the day on
  the right, the book to continue, large and without a card, then the other books (0.42). It replaces the grid of five columns from 0.41. ·
  The owner found that disproportionate and wanted no boxes around the books either, and chose this one of two drawn proposals ("вариант А").
  Distance shows what belongs together: a frame is needed only where distance is not enough ([proximity](https://www.nngroup.com/articles/gestalt-proximity/),
  [common region](https://www.nngroup.com/articles/common-region/)). Up to six covers stand in the middle; from the seventh on they are a
  grid of six columns whose last row begins at the left edge, because a list is read from there.
- 2026-12-27 · The profile and the files from outside are checked more strictly (0.43). · (1) **A new profile needs an invitation**, one code for
  the trial (`INVITE_CODE`): the number of places alone does not choose who gets them. Who has a profile is never asked. (2) **One account has
  limits**: 200 records in a request, 5,000 in a day, 8 KB for each, and numbers that a life of reading can reach. All readers share what D1
  writes in a day. (3) **Only four facts belong to the profile**: a book added, removed or finished, and a reward earned. Which look somebody
  chose and earlier names of the hedgehog stay on the device; no other phone needs them. (4) **A sign-in ends after a year** at the latest, ten
  devices are the most, and one tap signs all of them out. (5) **A signed-out device forgets the consent** to the list of books: the next one who
  signs in there has not given it. (6) **A cover from a backup** has to pass what the cover of a new book passes, a comic in one block keeps at
  most 1 GB of what it unpacked on the way, and a picture of more than 80 million points in a PDF is left out.
- 2026-12-27 · Books stay on the device where they are; the profile carries the hedgehog, the rewards and the reading, never the list of
  books. · Decided by Moni after the tablet showed the books of the phone, none of which it could open. (1) **No switch**: the section "The list
  of my books" is gone from the profile, and `book`, `edition` and `bookNumber` neither leave a device nor come in. (2) **The server** takes none
  of the three from any version, and deletes what it has of them at the next exchange of a reader, without marks, so no phone takes its own
  books off the shelf. (3) **A device that was asked** by a version before 0.45 takes the books without a file off its shelf once, they came from
  another device, and writes a no. Their records stay, as for every book that leaves the shelf. (4) **A backup** carries books as before. (5) No
  special data reaches the server any more, so the consent under Art. 9 is not needed.
- 2026-12-27 · The short way: while the app is being built up, a change goes to `main` after the quick checks, and is published and built
  for Android at once; the long checks run beside it and block nothing. · Decided by Moni: a change took too long to reach the phone, and
  the app has no readers yet but its owner. `publish.yml` starts on a push to `main`, `android.yml` offers the file before the emulators have
  answered. Nothing of the tests is deleted. The long way, in which `main` gets only what CI has passed, comes back before the app is opened
  to readers, with the whole run of all browsers and phones. What is never left out stands in `docs/STACK.md`, "CI".
- 2026-12-27 · The first screen of the first run signs in with Google; "Go on without a profile" stands beside it. · Asked for by Moni: as in
  every other app, with the terms and the privacy page accepted there. The profile stays a choice. On that screen the age is no question: the
  line below the button says that who signs in is 16 or older and accepts the terms, with both pages one tap away. The screen of the profile
  still asks. A browser that comes back from Google goes on with the first run.
- 2026-12-27 · The trial of sign-in is for up to 100 people: `MOST_READERS` is 100. · Asked for by Moni, to be sure that there are enough
  places for the test. It is also the most that Google lets into an app in testing. The invitation code stays.
- 2026-12-27 · On Android the books that a reader adds are copied into the folder for books; the first "Add book" asks once whether they
  live in a folder or inside the app. · Asked for by Moni: books in the storage of a browser are lost with its data, and no other app sees
  them. The folder is chosen in the window of the system, with leave to read and to write; the app writes there only the copy of a file that
  the reader picks, and never changes or removes anything (this replaces "reading only" of 2026-12-25). A file that lies there already is not
  copied again. A folder chosen before 0.47 is for reading only and is asked for once more. Still copied inside the app: what another app
  shares or opens with ours, and the books that were added before; moving those is a later step.
- 2026-12-27 · On Android a book that the reader picks stays where it lies, without a question and without a copy; the question about a
  folder and the copying into it (the entry before) are not built. · Decided by Moni the same evening: simpler for the reader. The app opens
  the file window of the phone itself and asks Android for lasting leave to read each picked file; with it the book keeps its place, as a
  book in the folder does. Copied into the app as before: a file that does not lie on the phone (a cloud would send it again for every
  page; it is fetched one time), one whose app lends it only for the moment, and what another app shares or opens with ours. Android
  remembers 512 such files for an app (128 before Android 11); we stop at 500 (120) and copy from then on. Known and left for later: the
  leave for a book that was removed is not given back. The folder in Settings stays, for reading only: it is one leave for any number of books.
- 2026-12-27 · Stop ends an import at once: the file that is under way is let go of and gets no answer, and nothing of it stays. · Seen
  by a tester: with a PDF of 500 MB "stops after this one" meant minutes in which the X did nothing. From the stop on, the file answers
  every read with a failure, so the engine, the count and the copy all end with their next part.
- 2026-12-27 · The part of the profile is kept on every device as soon as the app stands, and the parts that everybody gets behind the
  first screen may weigh 180 KB instead of 170. · Since 0.46 the first screen offers the profile, so a first run without a connection
  asked for a part that was not on the device and wrote an error. The part weighs 7.6 KB; the first visit itself stays as light as it was.
- 2026-12-27 · The script of the first screen may weigh 160 KB instead of 145; the whole critical path stays at 180. · Since 0.46 the
  first screen signs in with Google, and the part of the profile comes with it: 157 KB, found by the check of the shipped app, which runs
  beside a release on the short way. To get back under 145, the first screen would take only the button and the store, not the screen of
  the profile; left for the full checks before the app is opened.
- 2026-12-27 · The menu has no row for the shelf. · Asked for by Moni: the menu only opens over the shelf, so the row did what its X does.
- 2026-12-27 · One piece of text has one highlight. A colour chosen for words that are highlighted already changes that highlight when
  it is exactly these words; else the new highlight takes the place of every one that it shares a letter with, and what the reader wrote to
  them goes over to it. The bar of selected words then offers "Remove" where "Share" stands otherwise. · Seen by a tester: two colours lay on
  top of each other, and "Remove" was only behind a tap on the highlight, which nobody found after holding a finger on the words.
- 2026-12-28 · The first run is drawn anew, as the pictures that Moni approved on 2026-12-28 ("Да, направи го така"): the heading is
  short and in the middle with its sentence below it, the progress is a row of dots, the way back an arrow beside them, the language a
  small strip in the corner, the buttons stand one below the other and are as wide as each other, and the small print of the sign-in
  stands below all of them (slot `first-run.small-print`). "Sign in with Google" is white with a dark word in every look, as Google asks
  (`--look-brand`, `--look-on-brand`). · The old first screen had a heading of five lines on a phone, buttons of three sizes, and scrolled.
- 2026-12-28 · A step fills its page and never more ("да се променят динамично като големина всички елементи, без да се препокриват или
  да се скрива текст"): the picture takes the height that the words and buttons leave (its box is a size container, the drawing measures
  itself by it), the letters of the heading grow with the width of the page, and a lying page puts the picture beside the heading and
  the ways on beside each other. Only when the smallest picture, 6.5rem, has no room does the page scroll. Checked from 320 by 568 to
  1440 by 900, standing and lying, in both languages. · One layout for every device, and nothing may lie on anything else.
- 2026-12-28 · The first run has no button "I already have a hedgehog" any more (it changes SPEC S-049 and answer 17 of 2026-12-23). A
  backup is restored in Settings. · Moni: with a profile the hedgehog comes back by signing in, so the button only made the first screen
  fuller; whoever has no profile finds the same in Settings, and Help says so.
- 2026-12-28 · Words are not divided at the end of a line unless the reader switches it on: `usesHyphens` of `readingSettings`, an
  optional field (no storage step), a line of the sheet "Text", for every book. Off, it holds against the book too (`hyphens: none`). It
  changes SPEC S-015 and AC-12, where Bulgarian text was always hyphenated. · Moni, reading a Bulgarian book: "като чета ми идва леко
  трудно така да разбирам думите", then "по дефаут искам опцията за пренасяне да е изключена". Other readers have the same switch.
- 2026-12-28 · "Translate" stands in the bar of selected words and in that of a highlight. It shows the words in Google Translate: on
  Android in the window of its app (`ACTION_PROCESS_TEXT`, which is how every app there does it), on a phone without it and in a browser on
  the page translate.google.com, to be read in the language of the app. The address carries 1500 letters at most. The words leave the app
  with that press and never before, as with "Share"; the privacy page says so ("Who else is involved"). · Moni: "тряба да има опцията и
  за превод и да ползва Гугъл преводач директно както са си всички апликации". A translation of our own would need a server or a key.
- 2026-12-28 · A link inside a book works. The cleaning keeps the name that the engine of the book gave it (`data-link`: letters,
  digits, "-" and "_", never an address), and a tap on it is told through `onLink`. The mark of a note, a number, a star or a letter,
  alone or in brackets or raised, or a link that the book calls a note, shows the words at its goal on a sheet over the page: the
  paragraph there, and the next one when the first holds only the number, 600 letters at most, with "Go to the note". A finger that
  lands up to 14 px beside such a mark means it, because the mark is smaller than any finger. Every other link leads to its place, and
  Back returns, as from a line of the contents. A link out of the book stays a text. No book has to say what its notes are, and most
  do not, so the app goes by the look of the mark; a mark that is none shows the beginning of its goal, one press from the place.
  · Moni, with a note of "The Hobbit": "като чета EPUB през Kindle или през друг четец, като има такава, ми отваря някакъв вид линк
  или нещо свързано с тази дума, а тук в нашата апликация това не се случва". Until now a chapter named its links and nothing heard them.
- 2026-12-28 · The parts that everybody gets behind the first screen may weigh 185 KB instead of 180. · The links and notes of a
  book belong to the screen of a book, which every reader needs, and brought it to 180.6 KB. The first visit itself stays as it was.
- 2026-12-28 · Every sign of a book stands on the page as it was written, and the page of a book is marked `translate="no"`. The
  list of fonts of a page ends with "serif", the font of the device, so a sign that our four reading fonts lack (they hold Latin and
  Cyrillic) is drawn by the device: more Latin and Cyrillic, Greek, Chinese, Japanese, Korean, Arabic, Hebrew, Hindi, Thai, pictures,
  dashes, tildes and the signs of a printer. `tests/e2e/pages/reader/signs.spec.ts` holds a book with them and fails when one is
  changed, left out or takes no room. Known and left: such a sign stands in another typeface than its neighbours; the files of fonts
  inside a book are still not used (the cleaning, ADR 002), so a book that draws invented letters with its own font shows plain ones.
  · Moni: "всичко да може да се визуализира както е било написано в книгата. Не да се автопревежда"; "ако тире си има да си е тире,
  ако има тилта да си е тилта".
- 2026-12-28 · "Removed" with "Undo" over the page of a book leaves by itself after six seconds, and at once with a tap on the page;
  that tap does nothing else. A mouse that rests on it holds it. In a list the same line stays until the list closes, as before: there
  it hides nothing. After it has left, the highlight cannot come back, and a note that was written to it is lost with it. · Moni, with
  a picture of it over the first lines of a page: "Това съобщение обаче не се маха доста време и се седи на екрана. Може би го направи
  с някакъв доста по-бейсик период, да кажем от няколко секундички, или ако кликнеш на друго място на екрана, също да изчезва."
- 2026-12-28 · To do with the store: the Android app from Google Play brings itself up to date, always and in time, and the reader is
  never left to do it. Play does that for whoever has automatic updates on; for whoever has switched them off, the app asks Play itself
  at its start (in-app updates) and shows that a newer version is there. Until the store, a newer trial file is put over the older one
  by hand, and no note in the app says so. · Moni: "като имаме андроидовата версия качена в стора, да си се апдейтва самичко и винаги
  на време. Не да оставяме човека да го апдейтва. Ако няма такъв вариант или може да се изключва това, тогава вече ще трябва да го
  добавим това съобщение."
- 2026-12-28 · The Android app asks for the display mode with the most pictures a second at the size the screen has
  (`preferredDisplayModeId`, in `MainActivity`). The pages and their movement are the same files as on the web, and the build is a
  release build, so the only known difference is the screen: phones of Xiaomi and OnePlus give an app that does not ask 60 Hz and
  their browser 120. Not measured on a phone: no device is attached here. If it still moves less smoothly, the next thing to look at
  is the blur behind sheets, which the web view of an app draws inside the window of the app. · Moni, on the Poco: "откакто ползвам
  повече андроидовото приложение, отколкото web версията, сякаш самите анимации са малко по-накъсващи".
- 2026-12-28 · The room becomes the first cabin of a boat, and the boat grows with the level: five sizes, eight cabins and a lookout, at
  the levels 1, 10, 20, 27, 38, 52, 66, 80 and 92 (`CABINS`). A new cabin opens at once, with a short scene. The highest level that
  was ever reached is kept (`voyage`) and never becomes less, whatever happens to the records or to the curve. · Moni approved the 21
  recommendations of the report on companions, and asked for all of it in one night: "супер сладък и красив детайл", a full screen on
  every device, gentle ways between the cabins, one theme, and a hint at the first visit of how large it can become.
- 2026-12-28 · Furniture comes with every sixth step from a fixed list, never by luck: 84 pieces in 14 sets of six (`FURNITURE`). The
  paints for it come from the rewards for hours, so there is no currency. The levels 52 to 100 give 49 new gifts. Every thing has one
  permanent code, `family.set.name` (`fullCodeOf`). The list ends at step 1547; between the steps 351 and 459, and between the late
  sets, a level brings its gift and the sea only finds. Counted, not played: nobody has lived with this curve yet.
- 2026-12-28 · No sentence speaks of lack: "hungry for a story" is now "fishing, and waiting for the next one". The stored mood keeps its
  name. The whole ship is free; Pro sells tools for reading. Nothing about the ship is measured or sent.
- 2026-12-28 · The ship is one drawing in cross-section, and a tap flies into the cabin; both are SVG that the phone scales, so one
  drawing serves every screen. `LATER_PARTS_LIMIT` goes from 2,360,000 to 2,580,000 bytes for it (the Android app has 100 KB more than
  the web, the licences of Google's libraries among them): the ship, its 84 pieces and its words weigh 170 KB, and come only when a
  reader goes aboard. The first visit stays below its 330 KB: the answers of Help, 6 KB, now come behind the first screen, so
  `FOR_EVERYBODY_LIMIT` goes from 185,000 to 192,000. Both the web and the Android build are weighed before a release.
- 2026-12-28 · The sea around the ship moves for at most a minute after it appears, and then lies still, so that a ship left open costs no
  battery. Such scenery is marked with `data-scenery`; the check "rest" lets it end, and finds what goes on for longer.
- 2026-12-28 · The door of the ship stays shut until every drawing behind it is there, for 8 seconds at most. · The very first time, while the
  app still stores itself, the hedgehog sat on the sea without its ship for a moment.
- 2026-12-28 · To do before the store: a switch in Settings that hides the companion, and a lawyer's look at it (decision 17 of the 21).
- 2026-12-28 · 0.55: the hedgehog goes in from the deck of its ship; every cabin has a round porthole and walls up to the edge of the page; the
  main mast carries a large dark flag with an abstract hedgehog and crossed bones, at every size of the ship. · Moni looked at the ship.
- 2026-12-28 · Seven taps on the sign of the app in About, or the address `#main.tour`, open the finished ship with everything in it. It has
  a storage of its own that forgets; the progress of the reader stays as it is. · Moni wants to see all cabins at once. No name and no
  e-mail address may stand in a public repository, so everybody who knows the taps can look; nobody can keep anything.
- 2026-12-28 · While the door of the deck opens, the cabin itself is seen behind it from afar, and as long as it loads a drawing of it (4 KB).
  The way to the whole ship and the chest are small buttons below the X; at the bottom only the arrows with the name of the cabin are
  left. · Moni: behind the door there was nothing but light, and the button of the ship looked like the most important thing.
- 2026-12-28 · In its short words the hedgehog speaks itself ("Look what washed up!"), in both languages. Every sentence still says what
  happens or what to do; numbers and rules stay exact. · Moni wants the texts sweet and playful.
- 2026-12-28 · `LATER_PARTS_LIMIT` goes from 2,580,000 to 2,600,000 bytes: the drawing of the cabin behind the door and the longer words
  need 2.6 KB, and all drawings together could be written only 0.5 KB shorter without a visible change.
- 2026-12-28 · The field to find a book stands below the book that is being read, and no longer above it. · Asked for by Moni: what one reads is the accent of the shelf. While something is typed, that book makes room, so the field and what is found stand at the top of the page.
- 2026-12-28 · Both scenes in which the hedgehog brings a book ask to wait, in one small line on the sky, and both show the per cent. · Asked for by Moni. The line says "loading" and not "downloading", because most books come from the device itself. It is no `status`: the window has its name and its caption for a voice. At the rod the number runs up to what is there by at most 60 points a second, and 100 comes with the book out of the water, as at the rope. With very large letters the line stands below the picture, so that it covers nothing. A lying phone now has water up to both edges.
- 2026-12-28 · Of a cabin only the page and a third of a page around it are drawn (`drawn-part.ts`), more only while its things are arranged. Since the walls go up to the edge (0.55) the picture was 3732 by 4741 pixels, more than 50 pages of a phone, and a phone that moves it drops pieces and pictures. What moves on the way in (the deck, the cabin, the hedgehog) is drawn once and then only moved (`will-change`), and the deck waits 180 ms for the cabin before the reader goes through the door. Clouds behind closed walls stand still. · Measured in Chromium with the screen of the Poco: from 82 pages of layers to 11 during the way in, drawing work down by more than half, and in the resting cabin from a new drawing in every picture to none. Not measured on a phone: no device is attached here. · Moni, with a video: "Самото видео насича адски много, особено влизането в кораба."
- 2026-12-28 · What moves in a scene is an HTML box, and each box has one animation for each property. · Read in the source of Chromium 158 (`compositor_animations.cc`) and measured: at a device scale factor other than 1, which every phone has, Chromium refuses to run a `transform`, `translate`, `rotate` or `scale` animation on the compositor when its target is an SVG element, the outermost `svg` included; it also refuses every animation of a property while another animation of the same property on the same element is pending, running or waiting out its `delay`. A refused animation runs on the main thread, with style, paint and raster in each frame, exactly while that thread loads a book or draws the shelf. So the hedgehog is a `span` around its drawing (`hedgehog.tsx`), the water moves two boxes and no paths (`water.tsx`), and the stages of a scene on one element are one animation. 0.58 was measured with an emulated scale factor, where none of this shows; the measure is now a browser started with `--force-device-scale-factor`, and the list of refused animations (`blink.animations`, `compositeFailed`).
- 2026-12-28 · The way into the ship is two parts, and the second begins only when the first is over and the cabin is drawn. No timer leads it. · Animations that are created in one task start together on the first frame after their tiles are rastered, so a passage that is created with the cabin waits for the cabin unseen, and nothing is drawn while anything moves. The front is rastered once at the scale it ends with (a placeholder animation far in the future gives Chromium that scale), the cabin waits at opacity 0.002 so that it is rastered ahead, and the box around the cabin moves, not the scaled camera in it: a transform animation that ends on an element with a scale of its own makes Chromium choose a new raster scale and draw the whole picture a second time. · Measured in Chromium with a real scale factor of 3.15 and software raster, 386 by 858: raster during the whole second entry 1254 ms before and 719 ms after, of which none while the passage runs (before: the cabin three times, and the front again as the passage began); leaving 36–46 ms. Not measured on a phone.
- 2026-12-28 · A passing note ("off the shelf" with "Undo", "Removed", "1 book added", a font taken away) counts its seconds with a timer of the script (`usePassingNote`: five seconds, two and a half for "added"), fades with a blur, and goes at once with a touch anywhere else. Three things hold it, and none of them can stick on a phone: a mouse that rests on it, a reader without a pointer (keys, or a screen reader, whose press is a click with no pointer before it) who stands in it, and "Undo" once it is pressed, until the thing is back or the reason why not is shown. A touch in its first half second does not count, so that the second tap of a double tap takes no "Undo" away. "Removed" in a list passes too, and then the thing is gone for good at once (`forgetRemoved(id)`, `endRemovals(id)`): a line that has passed must not mean "still kept". Notes of failures and news with an X stay until they are closed. · Asked for by Moni: the note stayed "super long" on the phone. Its time was a CSS animation that pauses on `:hover` and `:focus-visible`, and a style can be held for ever by a phone that reports a pointer or by a button that a script has focused.
- 2026-12-28 · After a book is closed the shelf glides to its top in 400 ms (`glideToTop`), at once with less motion; a touch, the wheel or a key ends the glide where it is. It glides whenever nothing lies over the shelf, also beside the hinge of an open phone. One reader is left where they are: who moves with keys or a screen reader and has only looked into a book far down, because the focus stands on that cover and the glide would take it out of sight. · Asked for by Moni. The book that was just read and the hedgehog stand at the top, and the scene that puts the book back asks where they are only after 480 ms.
- 2026-12-28 · A group of browser tests, `smooth`, runs the scenes in a Chromium with a real device scale factor of 3 and fails when an animation is refused by the compositor because its target is an SVG element or because its element has another animation of the same property. It runs before a release and at night, not at a push. · Version 0.58 was measured with the scale that Playwright sets for a page, where Chromium refuses nothing of this, and so the stutter on the phone was not found. The trace `blink.animations` says for every animation whether it runs on the compositor; a test can read it. Not at a push, because on a slow computer of GitHub a late first frame could make two stages of a scene overlap and the test red without a fault (seen in no run here: 115 of 115 passed twice, and the one red test between them was a fault of the test itself, now repaired). One element is accepted: a thing that is hung trembles inside the drawing of its wall (`g.room-put`), shaded with it and between its layers, for less than a second. Left on the main thread on purpose as well: the outline of a cover that lights up, the bar of an import, the dots of the ship's story, the rings of a porthole when a wall turns.
- 2026-12-28 · The Android app asks for the most pictures a second always, whenever it comes to the front and whenever the screen becomes another one (`screen/ScreenRate.kt`). It asks for the rate alone (`preferredRefreshRate`) where the screen has one size, for a whole mode only where it has several, and from Android 15 on also for the web view (`requestedFrameRate`, category "high"). It replaces the question of 0.53, which was asked once at the start and was left out when the screen was fast at that moment: right after a tap on the icon it is, so the phone may have heard nothing and gone down to 60. · Android advises the rate and not the mode, and ignores the rate when a mode is named (developer.android.com, "Frame rate"; `WindowManager.LayoutParams`). The switch that turns the saving of Android 15 off is not used: Android advises against it, and the web view votes for itself. Not measured on a phone. · Moni: the web app is smooth on the Poco and the app is not, and phones raise their rate only for some apps.
- 2026-12-28 · The build for trying the app can measure itself: a hold on its icon offers "Measure", which writes over the app, for each second with movement, the rate of the screen, how many pictures were ours and how long the slowest took. It lies in `android/app/src/trial` and is in no other build; it sends nothing. · Two guesses about the stutter were wrong because no phone is attached here. One screenshot now tells a screen that the phone keeps slow from pictures that take too long.
- 2026-12-28 · The way into the cabin takes about 2.4 seconds and no longer one: the hedgehog lands first, the door swings open in 700 ms (before: 340), the hedgehog leans to it and looks in for half a second, and the way through takes 860 ms (before: 560). A tap still goes past it. · Asked for by Moni: from the second visit on it was too fast to see anything.
- 2026-12-28 · The proof after a publication has four minutes of patience and no longer one (`look-again.ts`), and its job 26 minutes. · Version 0.60 was published and taken back twice, because one or two of 592 files still answered 404 after more than a minute, each time others; Cloudflare says that a change needs "up to a few seconds" to reach every location. Taking a good version back costs every reader two changes instead of one.
- 2026-12-28 · "Warm light" of 0 to 100 percent lies over the pages of an open book, with the marks weak (25), medium (50) and strong (100), free, and the same for every book (`warmLight` of `readingSettings`, an optional field without a storage step). It is one layer in the reading screen that multiplies what is below it (`ui/warm-light.tsx`), its opacity is the strength, and at 0 it does not exist. The bar of the phone goes with it. · Asked for by Moni, for reading only and not for the whole app. A layer reaches pictures, comics, PDF and the colours of a book, and moves no word; black stays black. The app promises nothing about eyes or sleep, because nothing of that is proven. Left for later: switching on by itself in the evening, and the brightness of the screen.
- 2026-12-29 · There is no switch that hides the companion. It replaces the plan to build one before the store. · Moni: the hedgehog is what the app is sold with. What the drafts of the home page say about such a switch has to go before they are published.
- 2026-12-29 · A book can be read by scrolling down, without an end between the chapters, instead of page by page. It is chosen in the sheet "Text" ("How you read"), it is off until then, it holds for every book (`flow` of `readingSettings`, an optional field without a storage step), and it works for texts, PDF and comics. A tap anywhere then shows the bars, and keys and the voice go on as before. · Asked for by Moni ("as when you open a PDF and simply scroll down"). For every book, because it is a habit of the reader and not a property of a book.
- 2026-12-30 · A converter for books (`feature.converter`, with `core.convert` and `engine.convert`): a file or a book of the shelf becomes EPUB, KEPUB, FB2, DOCX, HTML, TXT, Markdown or, for comics, CBZ, and its pictures and cover are made right for a small, a medium or a large screen. It is reached from the menu and from the sheet of a book. How and why so: `docs/adr/004-how-a-book-is-converted.md`. · Asked for by Moni. Recordings come next, AZW3 and PDF later.
- 2026-12-30 · The converter is free for now. It becomes Pro with one row in `TIERS` (`packages/core/src/entitlements/tiers.ts`), and sleeps with one line in `app/src/dormant.ts`; both were tried. It replaces F5, where it was Pro. · Moni wants to decide that later, and as often as they like; the app cannot take money yet, so a Pro part would be seen by nobody.
- 2026-12-30 · All parts of the app that are fetched later may weigh 2,680 KB together and no longer 2,600 (`LATER_PARTS_LIMIT`). · The converter is 27 KB, and with it the Android app has 2,626. The first visit is as light as before.
- 2026-12-30 · One more language may raise the parts that everybody gets behind the first screen by 12 KB (`FOR_EVERYBODY_LIMIT`), as it already may raise the first visit by 24. · The recipe "A language" found 192.1 KB against 192 with a third one, which is only its words; with two languages the limit is as before.
- 2026-12-30 · The converter takes recordings too (0.64): MP3 files become one MP3 with chapters or a ZIP with one for each chapter, and M4B and M4A the same as M4B and M4A. Their sound is never packed anew, so an M4B does not become an MP3. · Nothing is lost and it takes seconds. A good MP3 encoder (LAME) is LGPL, which is a decision of Moni; how and why: `docs/adr/004-how-a-book-is-converted.md`.
- 2026-12-30 · A picture in the text of a book has a small glass in its top right corner. It opens the picture alone over the page, where two fingers, a double tap, the wheel or the keys + and − make it larger; the X, a tap beside it, Back and Escape close it. The hedgehog unfolds its monocle first and the reader goes through it (about 1.3 seconds, a tap goes past it, none of it with less motion). Pictures smaller than 96 by 72 pixels have no glass: they are signs in a line. Comics and PDF have none, their pages are made larger as before. · Asked for by Moni. The glass lies beside the frame of the book and not in it, so nothing of the book is changed, and it is a real button for keys and a screen reader.
- 2026-12-30 · The parts that everybody gets behind the first screen may weigh 202 KB together and no longer 192 (`FOR_EVERYBODY_LIMIT`), and the first visit lost 2.6 KB. · Code that only an open book or an import needs had come along with the first visit, which one more change had brought to 330.1 KB against 330; it waits in the later parts now. The monocle, its drawing and the glasses are about 4 KB of the rest.
- 2026-12-30 · A tap anywhere on a picture that has a glass opens it, not only one on the glass. A picture that takes more than 70 percent of the height of the page, such as a cover, opens only from the middle of the page; at its edges a tap still turns, or nobody could leave the page with a tap. Links, marks and a selection go before the picture. · Asked for by Moni.
- 2026-12-30 · The picture that is looked at closely is drawn once into a canvas and then only moved (`picture-sheet.ts` of `engine.fixed`), in two drawings: one for the whole picture, one with all its pixels, at most 12 million. An SVG stays an `img`, laid out three times as large. · Moni saw the screen go dark for a moment while moving a larger picture. In 0.65 the picture became a layer of its own at every movement and lost it 180 ms after, so all of it was drawn anew each time: in Chromium at the pixel ratio of a phone about 2,100 pieces for twelve movements, and none now. The dark moment itself was not seen here, only this work; the phone has the last word.
- 2026-12-30 · On Android every record has a second copy in a small database of the app itself (`copy/`, `second-copy.ts`). Each change goes there right after it is kept, a deletion too; the app reads it back only when it finds its own database completely empty, and never writes over one that holds something. It holds the same as the first, the session of the profile too, lies in the same private folder, is part of no backup of Android and goes with the app. Books and covers are not copied: a lost cover is read from its book again, and a book that lay only in the app has to be added again. · The web view may be emptied when the phone runs out of space and answers "no" when asked to promise otherwise. What was read cannot be had again, a book can. A second copy and not another first one: the storage of the web app stays the one that is tried by all tests, and nothing had to be moved.
- 2026-12-30 · When the page ends in the Android app (its process crashed, or Android ended the app in the background less than half an hour ago), the app begins with the screens that were open. When it ends twice within a minute, it begins with the shelf; a book that ended it while opening is held back as before. · Without an answer to that Android closes the whole app under the reader. After a longer pause the shelf with the hedgehog is the better beginning.
- 2026-12-30 · The Android app has a widget: the hedgehog as it is today, what was read, its level and the button "Continue" (`android/README.md`, `widget/`). The page draws the pictures and writes down today and the days ahead, in which nothing is read yet, so the phone shows the right day after midnight without starting the app; the widget asks nobody and sends nothing. It lies in the private folder of the app, and names no book. `feature.companion` feeds it through the slot `app.widget`, and the composition root of Android carries it over; `platform.system` is not needed for that (DEF-10 of `docs/SPEC.md`). · Asked for by Moni. A hedgehog on the home screen is seen every day, also when the app is not opened. Titles stay out, because anybody who sees the phone sees the widget.
- 2026-12-30 · The limit of the first visit (330 KB) holds for the web alone (`app/build/offline.ts`). · The Android app has all its files with it, and nobody waits for one. What the two share is weighed in the build for the web.
- 2026-12-30 · The lists of the free books come with the app (`app/src/features/catalogues/lists/`, made by `pnpm lists:write`): 3,000 texts of Project Gutenberg and 2,000 recordings of LibriVox in English, those that most people take, and all in Bulgarian, which are 5 and 4. So searching is instant, works without a connection and tells nobody what somebody looks for. They weigh 165 KB, and only who opens them loads them; the limit of the later parts went from 2,680 to 2,860 KB. · Both libraries offer their catalogue as a file for such use, and Gutenberg asks programs not to read its search pages. The lists grow old slowly: once a year is enough.
- 2026-12-30 · A book is in the lists only when everybody who wrote or translated it died more than 70 years ago, by the years that the library names; without a year it stays out. · The libraries check the law of the USA alone. In the European Union a work is free 70 years after the death of its last author. Readers of recordings gave theirs to the public domain.
- 2026-12-30 · The website brings no file from Project Gutenberg: it opens the page of the book, and the reader adds the file. The Android app brings it with one touch, through Kotlin. No relay on our server, which S-074 had planned. · Gutenberg lets no other page read its files. A relay would make us the one who hands out the books, would show our server what somebody reads, and would come from one address, which Gutenberg blocks when it takes much. Standard Ebooks was left out: it asks everybody who downloads to prove that he is a human, and we do not work around that.
- 2026-12-30 · The pages may talk to `https://archive.org` and its file servers `https://*.archive.org` (`connect-src`), and `BringPlugin.kt` to these and to `www.gutenberg.org`, each only when the reader puts such a book on the shelf. The question carries no session, no cookie and no address of the page; from Android it names the app and its website, because Gutenberg wants to know whom to write to. The privacy page says who sees what. · The first connection of the app that is not to our own server.
- 2026-12-30 · A pause between two sentences is played four times as fast, and not cut out. · A cut has to be made ahead of time in a file of hours, and a place in it would no longer be a place in the recording. Played faster, every second stays where it was, and the first word after the pause loses at most 65 thousandths of a second (measured with a made-up voice).
- 2026-12-30 · The sound goes through a graph (Web Audio) only in a recording for which somebody has asked for it, from the next Play on. · The plain element is sure to go on with the screen off. The emulator proves the same for the graph on Android; an iPhone may stop it, and nobody has tried.
- 2026-12-30 · A louder voice is a compressor, a lift of 6 or 12 decibels and a limiter, and it holds for one recording. · A plain lift distorts the loud words. Recordings differ in loudness, and one that is loud enough must not be lifted because another was quiet. The equalizer of S-032 waits until somebody misses it.
- 2026-12-30 · A bookmark in a recording is the same record as in a text, with the seconds in its place. The player knows nothing of it: `feature.notes` puts the ribbon into the slot `player.button`. · One list, one file and one backup for all bookmarks, and either feature can be taken out.
- 2026-12-30 · The picture for sharing (`feature.companion`, `card/`) shows the hedgehog, its name, its level and its ship, and nothing of what was read. It is drawn on the device, the reader sees it first, and it leaves the app only with "Share" or "Save". · Asked for by Moni. A picture that others see is how a reader tells of the app; what somebody reads is theirs alone.
- 2026-12-30 · On Android the picture is lent to the chosen app through a `FileProvider` that can hand out one folder of the cache and nothing else. · Android lets no app read the files of another, and a permission for the storage would open far more than one picture.
- 2026-12-30 · A file of a library is asked for up to three times, as long as nothing of it has come. · On that evening a third of all connections to archive.org ended without an answer. A reader would have to press again and again.
- 2026-12-30 · Time with a book of paper, or in another app, is written down in the cabin and counts like everything else: the day, the hedgehog, the rewards, the statistics. It is a normal session with one fixed name in the place of its book, 5 minutes to 4 hours at once and 16 hours a day at the most, for today or yesterday. It has no hour, and makes no sitting and no started book. · Asked for by Moni: who reads on paper would leave the hedgehog hungry. A kind of its own would have needed a step of the storage, a change of the server and a second sum in every number.
- 2026-12-30 · What was written down by hand can be taken back, today's and yesterday's, and nothing else can. · A slip of the finger would stay for ever; a session that a screen has counted is a fact.
- 2026-12-30 · A recording of a library is called as the list of the library calls it, and not as its file does. · The files of LibriVox name the author in many ways, and the Bulgarian ones often in Latin letters.
- 2026-12-30 · The picture of a year has the hours, the days, the finished books and the twelve months, and no title. In January it begins with the year that has just ended. Whoever has finished no book sees the longest row of days in its place. · Asked for by Moni, and the same rule as for the picture of the hedgehog: what somebody reads is theirs alone. A nought is nothing to show.
- 2026-12-30 · Android Auto lists the recordings and plays what is chosen or said there. The page still plays the sound, so the app has to be open on the phone, in front or behind; without it the car says so in one sentence and shows no list. · Asked for by Moni. A second player in Kotlin would keep the place, the speed and the sleep timer twice (the decision of 2026-12-25 on the lock screen). It can come when drivers ask for it.
- 2026-12-30 · The list is made with `androidx.media` 1.8.0 (Apache 2.0), one of the two shapes that https://developer.android.com/training/cars/media names. The other one, Media3, wants to own the player. · Only Android itself and apps that came with the phone may read the list: it says what somebody reads. No covers in the list yet: a car takes them only from a content provider.
- 2026-12-30 · Not proven in a car yet. The emulator has no Android Auto, so `CarLook` asks in its place, as a car does. Android Auto shows an app that is not from the store only after "Unknown sources" is on in its developer settings, and its documentation asks for a build from Google Play for a real car (https://developer.android.com/training/cars/testing).
- 2026-12-30 · A browser takes a free recording at `https://archive.org/cors/…` and not at `/download/…`, which the Android app keeps. · The usual address leads on without letting a page of another site read it, so since 0.69 no free recording came to the shelf in a browser. The made-up library of the test had allowed it. A night check now asks the real one.
- 2026-12-30 · The app has the whole screen by default: on Android the clock and the bar of gestures are hidden from the start, and the web app from the home screen has `"display": "fullscreen"`. Settings, Look turns it off on Android, and on in a tab of a browser. · Asked for by Moni, whose readers had asked. An iPhone knows no such app and shows it as before; a tab may only take the whole screen at a touch. By the table of MDN (`@mdn/browser-compat-data` 8.1.14) Chrome, Edge, Firefox and Samsung Internet on Android know the word.
- 2026-12-30 · A swipe brings the bars as `BEHAVIOR_DEFAULT` does, and the app hides them again after three seconds. · With the "transient" bars, which go by themselves, the first gesture of Back or Home only brings the bars. Android promises for the default that "the system gestures can be triggered regardless the visibility of system bars" (https://developer.android.com/reference/android/view/WindowInsetsController, read on 2026-12-30).
- 2026-12-30 · The layout that the widget offers as its smallest is the one for the size that the home screen has reported, and not the one with the fewest words. · Seen by Moni on HyperOS: after pulling the widget small and wide again it kept the small look. Android takes the smallest one whenever the home screen does not know the size (`AppWidgetHostView`, `RemoteViews`, source of API 36, read on 2026-12-30).
- 2026-12-30 · The shelf has three planks at the most: started, want to read, finished. A sign on the cover puts a book among the wishes, the sheet of the book puts it on any of the three, and reading moves it by itself. New books lie above them until something is done with them. No plank can be made or named by a reader. · Asked for and approved by Moni in two drawings: themed shelves are work that nobody keeps up. A row shows twelve books, and its arrow all of them.
- 2026-12-30 · The hedgehog chooses what to read by the time that the reader has: 15 minutes, an evening, a long trip. A wish goes before a new book, and one that nobody has counted may be chosen too. "Cast the line again" gives another. · Approved by Moni. Nothing of it leaves the device, and there is no list of what others read.
- 2026-12-30 · Whoever finishes a book may give it 1 to 5 paws and one sentence, asked once, on the shelf and never over the last page. Both lie in the record of the book, for the reader alone. · Approved by Moni. A question that comes back is a nuisance; the sheet of the book has the way to it.
- 2026-12-30 · The goal of a year is a kind of its own (`core.library`, step 033), one record for each year, and counts the finished books as the statistics do. A missed goal is never spoken of. · Approved by Moni.
- 2026-12-30 · A book of paper is a book without an edition: a title, no file, no place. The reader says when it is begun and finished. · Approved by Moni. Time with it is written down in the cabin (0.73).
- 2026-12-30 · The parts that everybody gets behind the first screen may weigh 228 KB together and no longer 204 (`FOR_EVERYBODY_LIMIT`), while the first screen went from 159.8 to 157.9 KB and the first visit to 327 of 330. · The planks, the signs on the covers and their words belong to every shelf with a book on it. An empty shelf does not wait for them.
- 2026-12-31 · A drawn cover never grows for its title. `fitWords` (`shell.look`) sets the title as a browser does, around the sign in the corner, and takes the largest of eight sizes in which all of it stands above the dots; what is too long for the smallest is cut. · Seen by Moni: a recording with a long title stood higher than the books beside it. "The text gets smaller and not the cover larger: I want them equal."
- 2026-12-31 · A phone without a voice for the language of a book gets the button "Add a voice", in the note and in the sheet of the voice. It opens the voices of the speech app (`ACTION_INSTALL_TTS_DATA`), else the speech page of Android, else its settings (`voice/VoiceSettings.kt`). After the return the app asks for the voices again and reads on by itself. A browser has no such door, so there the note stays as it was. · Asked for by Moni. To name the place in words was not enough: nobody finds it.
- 2026-12-31 · What records an open book (6 KB) and the drawn covers left the first visit, which weighs 324.5 of 330 KB; `FOR_EVERYBODY_LIMIT` goes from 228 to 232. · Moved, not added. The recipes of `docs/EXTENDING.md` add 3 KB to the first visit and had no room left.
- 2026-12-31 · In a browser on a phone the choice of the full screen holds until the reader says no: after Chrome has left it with Back, the next touch brings it back (`platform.window`, `full-screen.ts`). At a computer, Escape and "F11" still end it for good. · Seen by Moni: Back from a book brought all the bars. Chromium gives the first Back to the full screen, before any page hears of it (`BackPressHandler.Type`: FULLSCREEN above TAB_HISTORY, source read on 2026-12-31), and gives the whole screen only at a touch.
- 2026-12-31 · The Android app hides the bars at once after Back and after every new colour of the page, and no longer three seconds later. Where they are still in sight three seconds later, it shows and hides them, because Android does nothing for bars that it takes for hidden. · The same report. Swiped into sight on purpose they still stay three seconds.
- 2026-12-31 · "Want to read" is the last plank of the shelf: started, new, finished, want to read. · Asked for by Moni.
- 2026-12-31 · Time by hand has a day and an hour: any day of the last ten years, and a beginning in steps of 15 minutes that never ends in the future. It takes the place of "for today or yesterday" and "It has no hour" of 2026-12-30, and all of it can be taken back. The chosen hour counts for the favourite hour and the rewards of the times of day; records up to 0.79 kept only the moment of writing, end where they begin, and go on counting without an hour (`knowsHour`). · Asked for by Moni: only today and yesterday was too narrow. No storage step: both moments were kept from the start.
- 2026-12-31 · A sheet can have pages: `Sheet` takes `onBack`, an arrow before the heading, and Escape and the Back of the phone go one page back while the X closes all. · Three questions on one page would not fit a phone.
- 2026-12-31 · In the calendar the month stands first and both of its arrows at the end; it always has room for six weeks; an arrow that can do nothing rests in its place and keeps the focus. A line below says what the dots mean. · Two equal arrows stood below each other, one for back and one for the month before, and the arrows moved under the finger from a month of five weeks to one of six.
- 2026-12-31 · After Back in a browser the first tap brings the full screen back, a quarter of a second later (`platform.window`, `full-screen.ts`). · Until 0.80 the page only asked the browser whether it had been touched, and a touch counts there for five seconds: whoever tapped more often never got the full screen back. The quarter of a second is for the button under the finger: taking the screen uses up the touch, and the window of the files needs it first.
- 2026-12-31 · The part that talks to Google is not loaded to look for an answer when none waits (`platform.identity`, `late.ts`). · Every first run loaded it, against its own card; without a connection that failed, and the first run could speak of a sign-in that nobody had tried.
- 2026-12-31 · Where a book lies that is not copied is kept by Kotlin (`KeptPlaces.kt`), written to the disk before the book comes onto the shelf. What older versions have in `localStorage` is still read. · A web view writes `localStorage` down only some seconds later. Whoever added a book and swiped the app away at once had it on the shelf without its file (seen in the Android test of the bars, 2026-12-31). The rule from here on: nothing that a book needs stands in `localStorage` alone.
- 2026-12-31 · The app is always on the whole screen, on the web and on Android, and Settings has no choice for it (Moni: "просто да няма въобще такава отметка, а винаги да е фулскрин"). What a phone had kept as "off" counts no more. In a tab of a phone or tablet the first touch takes it (`keepFullScreen`), since a browser gives it only then; the app from the home screen has it by its web manifest. · A choice that nearly everybody wants the same way is only one more thing to understand. Not at a computer: there it would hide the other tabs, and Escape closes windows of the app. An iPhone gives it to no page. This takes the place of the choice of 2026-12-30.
- 2026-12-31 · `isInstalled` no longer takes a tab on the whole screen for the app from the home screen. · Both answer to `(display-mode: fullscreen)`. Now that every tab on a phone takes the whole screen, the browser would have been asked for its promise "in the installed app", and never again in the real one.
- 2026-12-31 · The scripts and styles of earlier versions stay at the address for 14 days (`scripts/publish/earlier-files.ts`). · A friend added an MP3 in an app that was still open from before the release, and read "The part of the app that opens this book did not load. Check the connection". Tried again here with 0.82 open and 0.83 on the server: the same words. An open app keeps its version until the reader takes the new one, and what it had not used yet was gone from the server.
- 2026-12-31 · A reader makes shelves of their own (`ownShelf`, step 34), from the sheet of a book and without a new button on the first screen (Moni). They are collections: a book can stand on several and keeps its usual place, but a new book that was put on one leaves "New". This changes the decision of 2026-12-30 that there are three planks and no others. · What was read and what a reader means by a book are two questions. "New" is what nobody has given a place yet.
- 2026-12-31 · Removing an own shelf asks nothing: the sheet says that it is gone and brings it back whole with one touch, and a book that was taken out keeps its line and its way back until the sheet closes. · No book is lost by it, and a question before every touch teaches people to say yes.
- 2026-12-31 · Two own shelves never have the same name: a new one with a known name puts the book on the one that is there, and a rename to it is refused in words. · They could not be told apart.
- 2026-12-31 · What everybody gets behind the first screen may weigh 238 KB (`FOR_EVERYBODY_LIMIT`), 6 more than before. · The sheets of the own shelves weigh about 4 KB, and a reader without a connection must be able to make the first shelf too.
- 2026-12-31 · What removes a book altogether is called "Remove from the library", no longer "from the shelf". · Beside shelves that a reader makes, "from the shelf" would mean only one of them, and whoever wanted to tidy a shelf would lose the file.
- 2026-12-31 · Six Bulgarian voices of our own stand beside those of the device (bgmtts3-fast, `engine.narrator`), for whoever downloads them. They run on the device. Once they are there the first of them reads, unless the reader has chosen another voice. · Asked for by Moni: "I want a very good voice as a choice beside the built-in one." Many phones have no Bulgarian voice or a poor one, a voice from a server costs money for every page, and the text of a book would leave the device.
- 2026-12-31 · CC BY 4.0 is accepted for these voices, and for nothing else that ships. The program that runs them (ONNX Runtime Web, MIT) holds Eigen, which is MPL-2.0, unchanged. · Moni wanted the voices and knows that their authors have to be named; both licences allow a paid app. The names stand among the licences. Before the app is sold we ask the author whose voices they are.
- 2026-12-31 · English books have no voice of ours. · What turns English letters into sounds for this model, espeak-ng, is GPL.
- 2026-12-31 · The files of the voices, 45 MB, lie on our own server and not in the app or at Hugging Face, and on the device in a Cache Storage of their own. · In the app everybody would carry them; from another server that one would see who takes them, and could change or lose them. Among the files of books they would be thrown away as files that no record names.
- 2026-12-31 · The header allows workers to run WebAssembly (`'wasm-unsafe-eval'`), and the page itself does not. · Without it there are no voices on the device. It runs no text as a script, which is what the policy is there to stop.
- 2026-12-31 · What everybody gets behind the first screen may weigh 242 KB (`FOR_EVERYBODY_LIMIT`), 4 more than before, and all later parts 2,960 KB, 100 more. · The joining of our voices with those of the device belongs to every reading aloud. The rest is what makes the sound, and six samples of 20 KB, which only who opens the voices loads.
- 2026-12-31 · The six voices are a part of the Android app, and no button deletes them, on Android or in a browser. This replaces "not in the app" and "the first of them reads" above: whoever has chosen no voice hears the one that the phone brings, and ours where it brings none. In a browser the download chooses the first of ours. · Asked for by Moni: somebody could delete them by mistake and not know how to get them back. The app for Android grows from 15 to about 60 MB. A page in a browser cannot bring 45 MB to everybody, so there the button for the download stays.
- 2026-12-31 · A Bulgarian book is read by "Woman 1", the first of our own voices, wherever they are on the device, also where the phone brings a Bulgarian voice. A voice that the reader has chosen stays. This replaces "hears the one that the phone brings" above. · Asked for by Moni. In a browser this holds after the download, and in a language that ours do not speak the voice of the phone reads as before.
- 2026-12-31 · On a roll a line of which more than half is cut off counts as not seen (`packages/engines/src/pages/roll/roll-viewer.ts`), as for the place of the reader. The voice begins with the first sentence that begins in the window. · Counted as seen, the beginning of a sentence stayed cut off above the window until the next one came.
- 2027-01-01 · The website has its English pages at `/` and the Bulgarian ones at `/bg/`; the page that only led on from `/` is gone. · An address that answers at once is better for people and for search engines than one that sends them on.
- 2027-01-01 · The home page moves with the scroll by CSS alone (`animation-timeline`), with no script. Browsers without it, low windows and whoever asked for less movement get the same page standing still, with the cabins as a row to swipe. · Asked for by Moni: a very modern page on which things also move sideways. Without a script the strict content policy stays and nothing can break the words.
- 2027-01-01 · Colours and sizes that the website has for itself stand in one file, `site/styles/values.css`. · A page that fills a whole window needs larger letters and deeper colours than the app, and one place keeps them together.
- 2027-01-01 · Pro is not on the website until something is sold. · The page says only what is there today.
- 2027-01-01 · The comparison names other apps, and everything about them comes from their own pages in Google Play, read on the day that stands below the table (`site/pages/compare/others.ts`). Where a page is silent, so are we. · A claim that nobody can check would be unfair and against the law on comparative advertising.
- 2027-01-01 · The website is public at `hoglit.com`, and each push to `main` publishes it after the app. It replaces the sentence of 2026-12-23 that it stays unpublished. · Moni saw it twice and said yes. What it promises is built, and its foot leads to the privacy page and the terms.
- 2027-01-01 · The publishing code takes a target, the app or the website, and is not written twice. `www` leads to the address without it through a Worker of its own. · One way to publish is proved and put back in one way. A rule in Cloudflare's dashboard would do the same and stand in no repository.
- 2027-01-01 · A visitor whose computer asks for less movement gets the calm website with a button, "Set it in motion", that starts all of it; pressed again it stops. One value, `--motion`, decides, and the styles ask for it with `@container style()`. · On Windows 11 with "Animation effects" off, Chrome asks for less movement, and many have it off without knowing: to Moni and a friend the site looked plain. Moving all the same would make some people ill, so the visitor decides.
- 2027-01-01 · The home page goes on by itself to the next picture after a light push, with a small script of our own (`site/motion/`). This replaces "with no script" above; without the script the page scrolls as before. · Asked for by Moni: to stop by hand exactly where a picture stands whole is hard. Large libraries for this (GSAP's `ScrollTrigger`) go on in the direction of the push too; 2 KB of our own do it without them. The browser's own snapping was built first and fails with a wheel and with moving waves.
- 2027-01-01 · The comparison shows only what Hoglit does better, or as well as the best of the others; the part "When another app is the better choice" and the numbers of downloads are gone. Every line stays true and from their own pages, and "the best" is not written. · Asked for by Moni: the page is there to win readers. The law on comparative advertising asks for facts that can be checked, not for the strengths of others.
- 2027-01-01 · The app opens what the other readers open and it did not: DOC, CHM, DjVu and MHTML, one after another. It replaces what P10 says of DjVu and CHM. · Asked for by Moni: "we support more than all the others". What stood in the way was the licence of the one library for DjVu (GPL). The formats are described in public, so we write the readers ourselves, and no library comes in.
- 2027-01-01 · DOC is read by `engine.office`, from Word 97 on (`packages/engines/src/formats/office/doc/`). A document of an older Word, and a file of Excel or PowerPoint, which begins like one of Word, get `FORMAT_OLD_OFFICE`, which belongs to this engine now; one with a password says so. · A DOC is a text with the same headings, lists and notes as its three relatives, and shares their blocks. Only the opener can tell Word from Excel: the first bytes are those of the box around both.
- 2027-01-01 · CHM is read by `engine.chm`, a module of its own. It makes an archive of the file, and the way from there is the one of EPUB: `makePages`, `collectPictures` and `collectStyles` moved from `engine.epub` to `engine.books`, where both use them. · A CHM is a folder of HTML pages, so nothing of it is new but its box and its packing (LZX). What is unpacked was compared, file by file, with what two other programs give out, for a real help file and for one of a million Bulgarian letters.
- 2027-01-01 · Whether a text without an encoding is Cyrillic is told by letters that stand side by side, and no longer by how many there are (`guess-encoding.ts`). · The marks of a page are Latin and outnumber its text, and an old Bulgarian page came out as "Ãëàâà".
- 2027-01-01 · DjVu is read by `engine.djvu`, a module of its own, written from the published description of the format ("Lizardtech DjVu Reference", November 2005) and without a look at the code of the one library (GPL-2). Its pages are drawn in a worker. · A library would bring its licence. What ours draws was compared with what that library's program draws, point by point: the letters of ten real pages are the same to the last point, and the photos differ by less than can be seen.
- 2027-01-01 · A page of a DjVu whose photo or letters are packed as JPEG, JPEG 2000 or fax, and a book whose pages lie in files of their own, are refused with a reason. · No file that we found has them, and each would be a packing more.
- 2027-01-01 · `findParagraphs`, `cleanTitle`, `splitAuthors` (from `engine.pdf`) and `openLine` (from `engine.comic`) moved to `engine.books`. · DjVu is the second format that needs them.
- 2027-01-01 · MHTML is read by `engine.plain` (`saved-page/`): the page is read like any HTML, and its pictures and style sheets come out of the file; nothing is fetched. A folder of the phone does not list it, as it lists no HTML and no TXT. · It is a page with its files beside it, so no second reader of pages is needed; a folder of downloads is full of pages that are no books.
- 2027-01-01 · PRC is named among the kinds of files, next to MOBI. · The app has opened it since MOBI came; the other readers name it too, so the numbers are counted in the same way.
- 2027-01-01 · All later parts together may weigh 3,000 KB (`LATER_PARTS_LIMIT`), 40 more than before. · The readers of DOC, CHM, DjVu and MHTML bring it over the old limit; the one of DjVu, the largest, is 45 KB. Each comes with the first book of its kind, and the first visit is as light as before.
- 2027-01-01 · What tells the kind of a file (`knows-*.ts`, 2.5 KB) left the first visit for the part "import", and `FOR_EVERYBODY_LIMIT` goes from 242 to 246. · Moved, not added: nobody needs it before a book is added. The new readers had brought the first visit to 329.1 of 330 KB, and the recipes of `docs/EXTENDING.md` add 3.
- 2027-01-01 · The volume keys turn pages only in a text that is read in silence. While a voice has the book, playing or paused, they change the volume, and a switch in Settings, "Reading", leaves them to the volume always (`turnsWithVolume` of `readingSettings`, missing: on). · Moni: a listener had no way to make the book louder. The pause counts too, or the same key would do two things within one minute.
- 2027-01-01 · `KeysPort` has the volume keys apart from the others (`volume`), and a browser has none. · A keyboard and a page turner turn also while a voice reads, and the switch must not take them away; where there are no such keys, Settings show no switch.
- 2027-01-02 · An Android phone reminds the reader once a day, on from the start at 20:00; Android asks once on the home screen after the first run, and Settings turn it on and off or move the hour. Replaces "notifications opt-in" of S-002, S-068 and D10. · Moni: the other apps do it, and who does not want it says no to Android. At most one a day, never while the goal is reached or the app is in use, and after four weeks without the app no more: it invites and never insists.
- 2027-01-02 · The reminder is a module with a port of its own (`feature.reminder`, `platform.reminder`) and about 200 lines of Kotlin, without `@capacitor/local-notifications`. The page plans the days ahead with finished words, as it does for the widget; Android wakes at about that minute (`setAndAllowWhileIdle`). · All rules stay in one place that a test without a phone proves. The exact minute would need a right of its own, and the library brings far more than one reminder.
- 2027-01-02 · The reminder says the name of the hedgehog and the minutes left, never the title of a book. · It stands on the lock screen, where others read it too.
- 2027-01-02 · What everybody gets behind the first screen may weigh 248 KB in place of 246. · Settings of a browser load the section of the reminder too, and it then shows nothing; its words come only on a phone that can remind.
- 2027-01-02 · The menu has four groups on plates of their own: the books, what one sets, the hedgehog with the rarer things, and what explains the app. Settings stands in the second one, above the profile (CF-4, 0.90). · The owner found Settings too low and the rows without an order; on a phone it is now seen without scrolling.
- 2027-01-02 · In "Reading" of Settings the two choices for a wide window show only in a wide window, and the sentence that explained them is gone. · They did nothing on a phone, and had to explain why they stood there. The sheet "Text" already did so.
