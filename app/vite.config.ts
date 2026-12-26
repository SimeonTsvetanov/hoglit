// Builds the web app into app/dist, with the privacy page beside it, and the pages of the Android app into android/dist
// (`pnpm -F @app/app build:android`). The mode of the build names the composition root: app/index.html.
// The target equals "target" in tsconfig.base.json, so the code that is type-checked is the code that ships.
// The browsers that can run it: docs/STACK.md, How the workspace is set up.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { moduleFolder } from "../scripts/shared/module-folders.ts";
import { addFirstLook } from "./build/first-look.ts";
import { addLicenceTexts } from "./build/licence-texts.ts";
import { keepLater } from "./build/later-parts.ts";
import { addNotFoundPage } from "./build/not-found-page.ts";
import { addNotKeptNote } from "./build/not-kept-note.ts";
import {
  FORMAT_PARTS,
  namesToFetchAhead,
  nameChunk,
  nameWorker,
  RECORDING_FILES,
} from "./build/name-chunks.ts";
import { addServiceWorker } from "./build/offline.ts";
import { addPdfHelpers } from "./build/pdf-helpers.ts";
import { addPrivacyPages } from "./build/privacy-pages.ts";
import { addSecurityPolicy } from "./build/security-policy.ts";
import { addLoadAgain } from "./build/load-again.ts";
import { addStartNote } from "./build/start-note.ts";
import { leaveOutDescriptions } from "./build/module-descriptions.ts";
import { leaveOutZipPasswords } from "./build/zip-passwords.ts";
import { DORMANT } from "./src/dormant.ts";

const REPOSITORY = join(import.meta.dirname, "..");

/** The room of the hedgehog, its way through the levels and the months, its finds and its clothes, with the drawings of its later ages. */
const NUMBERS_FILES =
  /^\/assets\/(hedgehog-(grown|old|young-(asleep|hungry|proud))|bodli-(grown|old)-(body|head)|trail|room|gift|use-later-texts|finds|find-(grid|icon)|clothes|wardrobe-sheet|guests?|tile-grid|stats-screen)-/;

/**
 * Keeps them apart from the first visit. What stands beside the shelf is kept at once, also the page of the hedgehog in a wide
 * window, or a reader who loses the connection right after the first visit would not see it. A build without both modules has no such part, and to name one without files is an error.
 */
function keepHedgehogLater(): Plugin[] {
  const modules = ["feature.companion", "feature.stats"] as const;
  if (!modules.some((id) => existsSync(join(REPOSITORY, moduleFolder(id))))) return [];
  return [keepLater({ name: "hedgehog", files: NUMBERS_FILES })];
}

/** The scenes in which it brings a book: kept for everybody, because a book from the device can be added without a connection. */
function keepBringingLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.companion")))) return [];
  const files = /^\/assets\/(bringing|book-opener|bodli-(young|eyes|face)|faces|things)-/;
  return [keepLater({ name: "bringing", files, isForEverybody: true })];
}

/** The reading fonts, each a part of its own: a reader fetches only the one that he has chosen. A new font is one line here. */
const READING_FONTS = [
  keepLater({ name: "font-source-serif", files: /^\/assets\/source-serif-4-/ }),
  keepLater({ name: "font-merriweather", files: /^\/assets\/merriweather-/ }),
  keepLater({ name: "font-lora", files: /^\/assets\/lora-/ }),
  // Its upright letters are those of the app, so they are here from the first visit on.
  keepLater({ name: "font-sofia-sans", files: /^\/assets\/sofia-sans-.*-italic-/ }),
];

/** What asks whose file it is. All engines are asked together, when the first book is added. */
const KNOWS_FILES =
  /\/engines\/src\/formats\/\w+\/(knows-\w+|sound-types)\.ts$|\/core\/src\/contracts\/beginning\.ts$/;

/** What the shell, and what the engines for texts share, have for later screens alone. Their doors name these files, so without this list they would come with the first screen. */
const FOR_LATER_SCREENS =
  /\/engines\/src\/books\/(?!index|module).*\.ts$|\/shell\/(look\/ui\/(action|entry|news-note|row|search-field|slider|section|text-link)\.tsx|emblems\/(?!index|module).*\.tsx?|recorder\/(open-book|delete-history|read-kept-reading)\.ts|layers\/(hints\.ts|use-menu-rows\.ts|use-sheet-drag\.ts|ui\/(removed-line|sheet)\.tsx)|import\/(keep-with-files|look-into-folder)\.ts|reading\/(?!index|module).*\.ts|sound\/(?!index|module|words).*\.tsx?)$/;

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

/**
 * The shelf with all that its own files share with the menu, the sheet of a book and the hedgehog: the shelf is always there
 * before them, and apart these files of a few lines weigh more.
 */
const SHELF = {
  name: "shelf",
  includeDependenciesRecursively: false,
  test: /\/src\/(text\/folded-text|library\/(shelf|shelf-search))\.ts$|\/shell\/look\/ui\/search-field\.tsx$|\/features\/library\/(?!.*(module|words|hear-events|has-book|menu-sheet|book-sheet|book-rows|removal-alert|space-section|folder-section|close-recording)).*\.tsx?$/,
};

/** The screen of the open book with the sheets above it: who opens a book needs the first, and the rest are a few lines each. */
const READER = {
  name: "reader",
  includeDependenciesRecursively: false,
  test: /\/features\/reader\/(?!.*(module|words|find-held-back|tell-open-book|font-files|add-fonts|own-colours|new-books|page-sample|sample-letters|own-font-rows|colour-slider|tone-sliders|keep-own-pair|bring-font|colour-names|reading-section)).*\.tsx?$/,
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
  test: /\/features\/(settings\/ui\/.*|help\/(deletion|ui\/history-deletion)|\w+\/ui\/(?!folder|language|reading)\w+-section)\.tsx?$|\/shell\/look\/ui\/(?!folder)\w+-section\.tsx$/,
};

/** Every section but those that {@link SETTINGS} leaves out, so that a new one is here by itself. */
const SETTINGS_FILES =
  /^\/assets\/(settings|settings-screen|(?!folder|language|reading)[a-z]+(-[a-z]+)*-section)-[\w-]{8}\.(js|css)$/;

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
  test: /\/features\/companion\/((companion-store|use-companion|today|things|thing-codes|next-step)\.ts|wardrobe\/wardrobe\.ts|ui\/(hero|later-opener|companion-screen|growth-now|day-bar)\.tsx)$/,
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
const NOTES_FILES =
  /^\/assets\/(notes|notes-([a-z]{2}|screen|sheet)|note-sheet|follow-book|selection-bar|bookmark|bookmark-(button|ribbon)|colour-choice)-[\w-]{8}\.(js|css)$/;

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
  test: /\/features\/backup\/(?!(module|words|drawings)\.ts|ui\/backup-section).*\.tsx?$|\/shell\/import\/keep-with-files\.ts$|\/core\/src\/companion\/join-growth\.ts$|\/engines\/src\/backup\/(?!(index|module)\.ts).*\.ts$/,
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
  test: /\/engines\/src\/fixed\/(?!(index|module|fixed-renderer)\.ts).*\.ts$/,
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
  test: /\/features\/readaloud\/(?!(module|words)\.ts).*\.tsx?$|\/engines\/src\/speech\/(?!(index|module)\.ts).*\.ts$/,
};

/** The hedgehog that brings a book, with a rope or a rod. The first book can be added without a connection. */
const BRINGING = {
  name: "bringing",
  includeDependenciesRecursively: false,
  test: /\/features\/companion\/(bringing\/(?!words\/)|opening\/)/,
};

/** What puts a file on the shelf. Its parts are loaded one after the other for every book. */
const IMPORT = {
  name: "import",
  includeDependenciesRecursively: false,
  test: /\/shell\/import\/(import-file|shelve-book|read-book|left-arrivals)\.ts$/,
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

/** Keeps what few readers open apart from the first visit: the screen About, the steps to install the app, the licences. */
function keepSmallPrintLater(): Plugin[] {
  const licences = keepLater({
    name: "licences",
    files: /^\/(third-party-licenses\.txt|assets\/licences-screen-)/,
  });
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.about")))) return [licences];
  const files = /^\/assets\/(about|about-screen|versions|install-sheet)-[\w-]{8}\.(js|css)$/;
  return [licences, keepLater({ name: "about", files })];
}

/** Keeps all that only a listener needs apart from the first visit. It comes with the first recording. */
function keepRecordingsLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.player")))) return [];
  return [keepLater({ name: "recordings", files: RECORDING_FILES })];
}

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

/** Keeps the notes apart from the first visit: nobody makes one before a book is open. */
function keepNotesLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.notes")))) return [];
  return [keepLater({ name: "notes", files: NOTES_FILES, isForEverybody: true })];
}

/** Keeps the dictionary apart from the first visit, for the same reason. What it reads is no file of the app (app/build/offline.ts). */
function keepLookupLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.lookup")))) return [];
  const files =
    /^\/assets\/(lookup|lookup-[a-z]{2}|word-action|word-sheet|words-list|dictionary-reader)-[\w-]{8}\.(js|css)$/;
  return [keepLater({ name: "lookup", files, isForEverybody: true })];
}

/** Keeps the backup apart from the first visit. Everybody gets it then: whoever moves to another phone may have no connection. */
function keepBackupLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.backup")))) return [];
  const files =
    /^\/assets\/(backup|backup-(file|sheet|[a-z]{2})|restore-sheet|carry)-[\w-]{8}\.(js|css)$/;
  return [keepLater({ name: "backup", files, isForEverybody: true })];
}

/** Keeps the search apart from the first visit, for the same reason. */
function keepSearchLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.search")))) return [];
  const files = /^\/assets\/(search|open-searches|search-sheet)-[\w-]{8}\.(js|css)$/;
  return [keepLater({ name: "search", files, isForEverybody: true })];
}

/** Keeps the voice apart from the first visit, for the same reason. */
function keepReadaloudLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.readaloud")))) return [];
  // "web" and "android" are the bodies of the voice, which the composition roots load late.
  const files =
    /^\/assets\/(web|android|readaloud|readaloud-[a-z]{2}|sound|sound-[a-z]{2}|start-row|voice-bar|voice-sheet)-[\w-]{8}\.(js|css)$/;
  return [keepLater({ name: "readaloud", files, isForEverybody: true })];
}

/** Keeps the cabinet with its emblems from its first opening on. */
function keepRewardsLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.rewards")))) return [];
  const files =
    /^\/assets\/(cabinet|cabinet-[a-z]{2}|emblems-[a-z]{2}|rewards-screen|reward-sheet|emblems|progress-bar)-[\w-]{8}\.(js|css|svg)$/;
  return [keepLater({ name: "rewards", files })];
}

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
        chunkFileNames: nameChunk,
        codeSplitting: {
          groups: [
            FIRST_SCREEN,
            SHELF,
            READER,
            HELP,
            SETTINGS,
            FIRST_MEETING,
            HEDGEHOG,
            EMBLEMS,
            BRINGING,
            IMPORT,
            EARNING,
            CABINET,
            NOTES,
            LOOKUP,
            BACKUP,
            SEARCH,
            KNOWS,
            BOOKS,
            FIXED,
            SOUND,
            READALOUD,
          ],
        },
      },
    },
  },
  worker: { rolldownOptions: { output: { entryFileNames: nameWorker } } },
  plugins: [
    leaveOutZipPasswords(),
    leaveOutDescriptions(),
    addPrivacyPages(),
    addNotKeptNote(),
    addNotFoundPage(),
    addStartNote(),
    addLoadAgain(),
    addFirstLook(),
    addSecurityPolicy(),
    addPdfHelpers(), // before the licences, which name what is in the build
    addLicenceTexts(),
    keepLater({ name: "privacy", files: /^\/privacy\// }),
    // What lays out the pages of a book, and what shows those of a comic: nobody needs it before the first book, which comes long after this part.
    keepLater({
      name: "pages",
      files: /^\/assets\/(open-(pages|fixed)|fixed|swipe)-/,
      isForEverybody: true,
    }),
    // The sheet of a book and its question: nobody needs them before there is a book.
    keepLater({ name: "book-sheet", files: /^\/assets\/(book-sheet|removal-alert)-/ }),
    keepLater({ name: "folder", files: /^\/assets\/folder-section-/ }), // the Android app alone shows it, and loads nothing
    keepLater({
      name: "delete-history",
      files: /^\/assets\/(delete-history-alert|what-goes)-/,
    }),
    keepLater({ name: "help", files: /^\/assets\/(help|report-screen)-/, isForEverybody: true }),
    keepLater({ name: "settings", files: SETTINGS_FILES, isForEverybody: true }),
    // Whoever opens a first book of such a kind gets its engine then, and keeps it.
    ...FORMAT_PARTS.map(({ name, files }) => keepLater({ name, files })),
    ...keepNotesLater(),
    ...keepLookupLater(),
    ...keepBackupLater(),
    ...keepSearchLater(),
    ...keepReadaloudLater(),
    ...keepHedgehogLater(),
    ...keepBringingLater(),
    ...keepSmallPrintLater(),
    ...READING_FONTS,
    ...OWN_PAGES,
    ...keepRecordingsLater(),
    ...keepRewardsLater(),
    addServiceWorker([...DORMANT].map((id) => join(REPOSITORY, moduleFolder(id)))),
  ],
});
