// Builds the web app into app/dist, with the privacy page beside it, and the pages of the Android app into android/dist
// (`pnpm -F @app/app build:android`). The mode of the build names the composition root: app/index.html.
// The target equals "target" in tsconfig.base.json, so the code that is type-checked is the code that ships.
// The browsers that can run it: docs/STACK.md, How the workspace is set up.
import { join } from "node:path";
import { defineConfig } from "vite";
import { moduleFolder } from "../scripts/shared/module-folders.ts";
import { addFirstLook } from "./build/first-look.ts";
import { addLicenceTexts } from "./build/licence-texts.ts";
import { keepFeaturesLater } from "./build/feature-parts.ts";
import { keepLater } from "./build/later-parts.ts";
import { addNotFoundPage } from "./build/not-found-page.ts";
import { addNotKeptNote } from "./build/not-kept-note.ts";
import { FILE_NAMES, FORMAT_PARTS, namesToFetchAhead, nameWorker } from "./build/name-chunks.ts";
import { READING_FONTS } from "./build/reading-fonts.ts";
import { addSignedInPage } from "./build/signed-in-page.ts";
import { addServiceWorker } from "./build/offline.ts";
import { addPdfHelpers } from "./build/pdf-helpers.ts";
import { addPrivacyPages } from "./build/privacy-pages.ts";
import { addSecurityPolicy } from "./build/security-policy.ts";
import { addLoadAgain } from "./build/load-again.ts";
import { addStartNote } from "./build/start-note.ts";
import { leaveOutDescriptions } from "./build/module-descriptions.ts";
import { demandVoiceFiles, leaveOutVoiceRuntime } from "./build/voice-runtime.ts";
import { leaveOutZipPasswords } from "./build/zip-passwords.ts";
import { SHELF_CHUNKS, SHELF_LATER_FILES } from "./build/shelf-chunks.ts";
import { DORMANT } from "./src/dormant.ts";

const REPOSITORY = join(import.meta.dirname, "..");

/** What asks whose file it is. All engines are asked together, when the first book is added. */
const KNOWS_FILES =
  /\/engines\/src\/formats\/\w+\/(knows-\w+|sound-types)\.ts$|\/core\/src\/contracts\/beginning\.ts$/;

/** What the shell, and what the engines for texts share, have for later screens alone. Their doors name these files, so without this list they would come with the first screen. */
const FOR_LATER_SCREENS =
  /\/engines\/src\/books\/(?!index|module).*\.ts$|\/shell\/(look\/(ui\/)?drawn-cover\.tsx?|look\/ui\/(action|entry|news-note|row|search-field|slider|section|text-link)\.tsx|motion\/ui\/.*\.tsx|emblems\/(?!index|module).*\.tsx?|recorder\/(open-book|delete-history|read-kept-reading|add-by-hand|remove-by-hand)\.ts|layers\/(hints\.ts|use-menu-rows\.ts|use-sheet-drag\.ts|ui\/(monocle|removed-line|seeker|sheet|work-scene)\.tsx)|import\/(keep-with-files|look-into-folder|unnamed-files)\.ts|reading\/(?!index|module).*\.ts|sound\/(?!index|module|words).*\.tsx?)|\/platform\/src\/(profile|identity|net)\/(?!index|module|late|port).*\.ts$|\/core\/src\/(sync\/(?!index|module|records).*|library\/pick-book|sessions\/write-by-hand)\.ts$/;

/**
 * What the app loads at once is one script and not thirty: they come together anyway, and weigh 11 KB less so. What starts it
 * stays by itself, because the version of the app is the name of that file, and so do the styles, whose order counts.
 */
const FIRST_SCREEN = {
  name: "first-screen",
  tags: ["$initial" as const],
  includeDependenciesRecursively: false,
  test: (id: string) =>
    !KNOWS_FILES.test(id) &&
    !FOR_LATER_SCREENS.test(id) &&
    !/(\.html|\/main\.\w+\.ts|\/show-app\.tsx|\.css)$/.test(id),
};

/** The screen of the open book with the sheets above it: who opens a book needs the first, and the rest are a few lines each. */
const READER = {
  name: "reader",
  includeDependenciesRecursively: false,
  test: /\/features\/reader\/(?!.*(module|words|find-held-back|tell-open-book|font-files|add-fonts|own-colours|new-books|page-sample|sample-letters|own-font-rows|colour-slider|tone-sliders|keep-own-pair|bring-font|colour-names|reading-section|picture-screen|use-picture)).*\.tsx?$/,
};

/** The answers and the letter to us. Both have to open without a connection, and as one file they weigh less. */
const HELP = {
  name: "help",
  includeDependenciesRecursively: false,
  test: /\/features\/help\/ui\/(help|report)-screen\.tsx$/,
};

/**
 * The screen Settings with the sections that every module adds to it: it shows all of them at once. The language is asked on the
 * first screen of all, and the section of the reader brings the reader with it: both stay apart, or the first screen would load everything.
 */
const SETTINGS = {
  name: "settings",
  includeDependenciesRecursively: false,
  test: /\/features\/(settings\/ui\/.*|help\/(deletion|ui\/history-deletion)|\w+\/ui\/(?!folder|language|reading|profile)\w+-section)\.tsx?$|\/shell\/look\/ui\/(?!folder)\w+-section\.tsx$/,
};

/** Every section but those that {@link SETTINGS} leaves out, so that a new one is here by itself, and what the reminder shares with its own. */
const SETTINGS_FILES =
  /^\/assets\/(settings|settings-screen|reminder|plan-anew|(?!folder|language|reading)[a-z]+(-[a-z]+)*-section)-[\w-]{7}\.(js|css)$/;

/** What the section of the reminder shares with what reminds. */
const REMINDER = {
  name: "reminder",
  includeDependenciesRecursively: false,
  test: /\/features\/reminder\/(reminder-choice|messages\/message-words)\.ts$/,
};

/** The hedgehog with its name, as the first run shows it to a new reader. */
const FIRST_MEETING = {
  name: "meeting",
  includeDependenciesRecursively: false,
  test: /\/features\/companion\/((name|tell-companions|drawing)\.ts|wardrobe\/(worn|drawn-clothes)\.ts|ui\/(first-hello|hedgehog|hedgehog-scene|companion-name)\.tsx|wardrobe\/clothes\.svg|pictures\/beanie\.svg)$|\/core\/src\/companion\/clothes\.ts$/,
};

/** The hedgehog as it is seen on the shelf, above the menu and on its own page. The room and the rest load when they are opened. */
const HEDGEHOG = {
  name: "companion",
  includeDependenciesRecursively: false,
  test: /\/features\/companion\/((companion-store|use-companion|today|things|medal-codes|next-step|tour\/kept-by)\.ts|wardrobe\/wardrobe\.ts|ui\/(hero|later-opener|companion-screen|growth-now|day-bar)\.tsx)$/,
};

/** The names of the rewards and the way to their emblems: small, and shared by the shelf, the cabinet and the room. */
const EMBLEMS = {
  name: "emblem-names",
  includeDependenciesRecursively: false,
  test: /\/shell\/emblems\/(?!(index|module)\.ts).*\.ts$/,
};

/** The notes of a reader: the bar over what is selected, the sheets, the list, and the file that they go out in. */
const NOTES = {
  name: "notes",
  includeDependenciesRecursively: false,
  test: /\/features\/notes\/(?!(module|words)\.ts).*\.tsx?$|\/core\/src\/notes\/(?!(index|module|records)\.ts)/,
};
/** The sheet of a word, the list My words, and what keeps both. The engine that reads a dictionary is a file of its own. */
const LOOKUP = {
  name: "lookup",
  includeDependenciesRecursively: false,
  test: /\/features\/lookup\/(?!(module|words)\.ts|ui\/dictionaries-section).*\.tsx?$|\/core\/src\/lookup\/(?!(index|module|records)\.ts)/,
};

/** The sheets that save and restore a backup. */
const BACKUP = {
  name: "backup",
  includeDependenciesRecursively: false,
  test: /\/features\/backup\/(?!(module|words|drawings)\.ts|ui\/backup-section).*\.tsx?$|\/shell\/import\/keep-with-files\.ts$|\/engines\/src\/backup\/(?!(index|module)\.ts).*\.ts$/,
};

/** The sheet of the converter. */
const CONVERTER = {
  name: "converter",
  includeDependenciesRecursively: false,
  test: /\/features\/converter\/(?!(module|words)\.ts).*\.tsx?$/,
};
/** The two screens of the free books. The lists are files of their own. */
const CATALOGUES = {
  name: "free-books",
  includeDependenciesRecursively: false,
  test: /\/features\/catalogues\/(?!(module|words)\.ts).*\.tsx?$/,
};
/** What the sheet and the writers both go by. Apart from both, so that a sheet which sleeps is not woken by the writers. */
const CONVERT_RULES = {
  name: "convert-rules",
  includeDependenciesRecursively: false,
  test: /\/core\/src\/convert\/(?!(index|module)\.ts)/,
};
/** What cuts and joins recordings. It comes with the first recording that is opened there. */
const CONVERT_SOUND = {
  name: "make-sound",
  includeDependenciesRecursively: false,
  test: /\/engines\/src\/convert\/sound\/.*\.ts$/,
};
/** What writes a book in another format. It comes with the first book that is opened there. */
const CONVERT = {
  name: "convert-book",
  includeDependenciesRecursively: false,
  test: /\/engines\/src\/convert\/(?!(index|module|load-converter)\.ts|sound\/).*\.ts$/,
};

/** How two devices with the same reader become one. A backup asks for it, and the profile. */
const JOIN_RULES = {
  name: "join-rules",
  includeDependenciesRecursively: false,
  test: /\/core\/src\/(sync\/(?!(index|module|records)\.ts)|companion\/join-growth\.ts)/,
};

/** The screen of the profile, and what talks to our server. Only who wants to sign in loads it. */
const PROFILE = {
  name: "profile",
  includeDependenciesRecursively: false,
  test: /\/features\/profile\/(?!(module|words|when-to-catch-up)\.ts|words\/|ui\/(shelf-news|profile-section)).*\.tsx?$|\/platform\/src\/profile\/(?!(index|module|records|server-address)\.ts|words\/).*\.ts$/,
};

/** The search in the open book, with the list of what it found. */
const SEARCH = {
  name: "search",
  includeDependenciesRecursively: false,
  test: /\/features\/search\/(?!(module|words)\.ts).*\.tsx?$|\/core\/src\/text\/find-in-text\.ts$/,
};

/** One script for the files of {@link KNOWS_FILES}: each has a few lines. */
const KNOWS = {
  name: "knows",
  includeDependenciesRecursively: false,
  test: KNOWS_FILES,
};

/** What every engine for texts needs. */
const BOOKS = {
  name: "books",
  includeDependenciesRecursively: false,
  test: /\/engines\/src\/books\/(?!module\.ts)/,
};

/** What shows the pages of a comic. */
const FIXED = {
  name: "fixed",
  includeDependenciesRecursively: false,
  test: /\/engines\/src\/fixed\/(?!(index|module|fixed-renderer|open-picture|picture-sheet|hands|follow-fingers|from-middle|taps|zoom)\.ts).*\.ts$/,
};

/** One picture of a book over the window, with the hands that make it larger. They do the same for the pages of a comic. */
const PICTURE = {
  name: "picture",
  includeDependenciesRecursively: false,
  test: /\/features\/reader\/picture\/(picture-screen|use-picture)\.tsx?$|\/layers\/ui\/monocle\.tsx$|\/engines\/src\/fixed\/(open-picture|picture-sheet|hands|follow-fingers|from-middle|taps|zoom)\.ts$/,
};

/** What the player and the voice share. Whoever loads one of them loads this. */
const SOUND = {
  name: "sound",
  includeDependenciesRecursively: false,
  test: /\/shell\/sound\/(?!(index|module|words)\.ts).*\.tsx?$|\/engines\/src\/player\/(open-sound|speeds)\.ts$/,
};

/** The voice that reads the open book aloud: its buttons, its sheet, and what lets the page follow. */
const READALOUD = {
  name: "readaloud",
  includeDependenciesRecursively: false,
  test: /\/features\/readaloud\/(?!(module|words)\.ts).*\.tsx?$|\/engines\/src\/(speech|narrator)\/(?!(index|module)\.ts).*\.ts$|\/platform\/src\/voice\/(app-files|joined|kept-files|voice-file)\.ts$|\/src\/own-voices\.ts$/,
};

/** The hedgehog that brings a book, with a rope or a rod, and the frame in which other screens show it. The first book can be added without a connection. */
const BRINGING = {
  name: "bringing",
  includeDependenciesRecursively: false,
  test: /\/features\/companion\/(monocle\/|bringing\/(?!words\/)|opening\/|feasts\/(?!feast-scene|play-|finished-now))|\/layers\/ui\/work-scene\.tsx$/,
};

/** The deck with the door through which the hedgehog goes into its cabin. It is there long before the room itself. */
const DECK = {
  name: "deck",
  includeDependenciesRecursively: false,
  test: /\/features\/companion\/(entering\/|room\/(room-colours|room-light)\.ts|room\/ui\/(sky|use-room-light)\.tsx?|room\/ui\/drawings\/shade\.tsx)|\/shell\/daylight\/(?!(index|module|moment)\.ts)/,
};

/** What puts a file on the shelf. Its parts are loaded one after the other for every book. */
const IMPORT = {
  name: "import",
  includeDependenciesRecursively: false,
  test: /\/shell\/import\/(import-file|import-in-turn|gather-books|shelve-book|read-book|left-arrivals|unnamed-files)\.ts$/,
};

/** What only a reader needs who adds a font or colours of his own. */
const OWN_PAGES = [
  // The sheets that show a sample of a page in the place of the book.
  keepLater({
    name: "page-sample",
    files: /^\/assets\/(own-colours-sheet|new-books-sheet|page-sample)-/,
  }),
  keepLater({ name: "own-fonts", files: /^\/assets\/add-fonts-/ }),
];

/** What earns a reward. Everybody keeps it: a session without a connection earns as well. */
const EARNING = {
  name: "earning",
  includeDependenciesRecursively: false,
  test: /\/features\/rewards\/keep-earned\.ts$|\/core\/src\/rewards\/(?!(index|module|records|year-seals)\.ts)/,
};

/** The cabinet, without what the shelf and the menu need of its module. */
const CABINET = {
  name: "cabinet",
  includeDependenciesRecursively: false,
  test: /\/features\/rewards\/(?!(module|words|follow-rewards|keep-earned|mark-seen|use-unseen)\.ts|ui\/shelf-news).*\.tsx?$|\/core\/src\/rewards\/year-seals\.ts$/,
};

/** What the ship and the picture of it share, and the furniture and the paints. Without a group they would come with the goal of a day. */
const SHIP = {
  name: "room-things",
  includeDependenciesRecursively: false,
  test: /\/core\/src\/companion\/(furniture|paints|full-codes)\.ts$|\/companion\/ship\/(ship-map\.ts|pictures\/ship-boat\.svg)$/,
};

export default defineConfig({
  mode: "web",
  build: {
    target: "es2024",
    // Vite would write a small font or picture into the style file as a `data:` address, which the security policy refuses.
    assetsInlineLimit: 0,
    // Without the script for browsers that cannot fetch ahead: none of them runs this app (`target`).
    modulePreload: { resolveDependencies: namesToFetchAhead, polyfill: false },
    rolldownOptions: {
      treeshake: {
        moduleSideEffects: [
          { test: FOR_LATER_SCREENS, sideEffects: false },
          { test: KNOWS_FILES, sideEffects: false },
        ],
      },
      output: {
        ...FILE_NAMES,
        codeSplitting: {
          groups: [
            FIRST_SCREEN,
            ...SHELF_CHUNKS,
            READER,
            HELP,
            SETTINGS,
            REMINDER,
            FIRST_MEETING,
            HEDGEHOG,
            CATALOGUES,
            SHIP,
            EMBLEMS,
            BRINGING,
            DECK,
            IMPORT,
            EARNING,
            CABINET,
            NOTES,
            LOOKUP,
            BACKUP,
            CONVERTER,
            CONVERT_RULES,
            CONVERT_SOUND,
            CONVERT,
            JOIN_RULES,
            PROFILE,
            SEARCH,
            KNOWS,
            BOOKS,
            PICTURE,
            FIXED,
            SOUND,
            READALOUD,
          ],
        },
      },
    },
  },
  worker: {
    plugins: () => [leaveOutVoiceRuntime()],
    rolldownOptions: { output: { entryFileNames: nameWorker } },
  },
  plugins: [
    demandVoiceFiles(),
    leaveOutZipPasswords(),
    leaveOutDescriptions(),
    addPrivacyPages(),
    addNotKeptNote(),
    addNotFoundPage(),
    addSignedInPage(),
    addStartNote(),
    addLoadAgain(),
    addFirstLook(),
    addSecurityPolicy(),
    addPdfHelpers(), // before the licences, which name what is in the build
    addLicenceTexts(),
    keepLater({ name: "privacy", files: /^\/(privacy|terms|delete-profile)\// }),
    // The screen of a book with its sheets, and what lays out its pages: nobody needs it before the first book, which comes long after this part.
    keepLater({
      name: "pages",
      files:
        /^\/assets\/(open-book|wanted-place|open-pages|when-shown|find-place|renderers|roll-scroller|swipe|reader|reader-screen|contents-sheet|text-sheet|more-sheet|book-note-sheet|own-font-rows|bring-font|reading-section|picture|picture-screen|sentences|slider|write-locator)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    }),
    // A book as one long roll, for whoever has chosen it. Without it the book stands in pages (by-flow.ts).
    keepLater({ name: "roll", files: /^\/assets\/open-roll-/ }),
    // What shows the pages of a comic or a PDF, whose engines come late too.
    keepLater({ name: "fixed-pages", files: /^\/assets\/(open-fixed|fixed)-/ }),
    // What tells of which kind a book is, what puts it on the shelf and unpacks it, and what the shelf says then. The first one can be added without a connection.
    keepLater({
      name: "import",
      files:
        /^\/assets\/(import|formats|knows|knows-[a-z0-9]+|import-in-turn|left-arrivals|read-book|put-on-shelf|import-answers|import-line|describe-book|copy-worker|zip-core-custom|opener|books)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    }),
    // The sheet of a book with its question, and what the shelves open: the choice of a book, what the reader says of one, the
    // wishes and the goal of the year. Nobody needs them before there is a book, and then also without a connection.
    keepLater({
      name: "book-sheet",
      files: SHELF_LATER_FILES,
      isForEverybody: true,
    }),
    keepLater({ name: "folder", files: /^\/assets\/folder-section-/ }), // the Android app alone shows it, and loads nothing
    keepLater({
      name: "delete-history",
      files: /^\/assets\/(delete-history-alert|what-goes)-/,
    }),
    keepLater({ name: "help", files: /^\/assets\/(help|report-screen)-/, isForEverybody: true }),
    keepLater({ name: "settings", files: SETTINGS_FILES, isForEverybody: true }),
    // Whoever opens a first book of such a kind gets its engine then, and keeps it.
    ...FORMAT_PARTS.map(({ name, files }) => keepLater({ name, files })),
    ...keepFeaturesLater(),
    keepLater({
      name: "licences",
      files: /^\/(third-party-licenses\.txt|assets\/licences-screen-)/,
    }),
    ...READING_FONTS,
    ...OWN_PAGES,
    addServiceWorker([...DORMANT].map((id) => join(REPOSITORY, moduleFolder(id)))),
  ],
});
