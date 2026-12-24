// Builds the web app into app/dist, with the privacy page beside it.
// The target equals "target" in tsconfig.base.json, so the code that is type-checked is the code that ships.
// The browsers that can run it: docs/STACK.md, How the workspace is set up.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { moduleFolder } from "../scripts/shared/module-folders.ts";
import { addFirstLook } from "./build/first-look.ts";
import { addLicenceTexts } from "./build/licence-texts.ts";
import { keepLater } from "./build/later-parts.ts";
import { addNotKeptNote } from "./build/not-kept-note.ts";
import { namesToFetchAhead, nameChunk, RECORDING_FILES } from "./build/recording-chunks.ts";
import { addServiceWorker } from "./build/offline.ts";
import { addPrivacyPages } from "./build/privacy-pages.ts";
import { addSecurityPolicy } from "./build/security-policy.ts";
import { addLoadAgain } from "./build/load-again.ts";
import { addStartNote } from "./build/start-note.ts";
import { leaveOutZipPasswords } from "./build/zip-passwords.ts";
import { DORMANT } from "./src/dormant.ts";

const REPOSITORY = join(import.meta.dirname, "..");

/** The screens of the hedgehog and of the months, with what only they share. The months have the hedgehog on their water. */
const NUMBERS_FILES =
  /^\/assets\/(hedgehog-(grown|old)|companion-screen|growth-now|trail|room|stats-screen|measure|write-date)-/;

/**
 * Keeps the screens of the hedgehog and of the months apart from the first visit, with the drawings of its later ages. What the
 * shelf shows of the hedgehog is kept at once, or a reader who loses the connection right after the first visit would have a
 * shelf without the hedgehog. A build without both modules has no such part, and to name one without files is an error.
 */
function keepHedgehogLater(): Plugin[] {
  const modules = ["feature.companion", "feature.stats"] as const;
  if (!modules.some((id) => existsSync(join(REPOSITORY, moduleFolder(id))))) return [];
  return [keepLater({ name: "hedgehog", files: NUMBERS_FILES })];
}

/** Keeps the screen for a report apart from the first visit: it ends in a letter, which needs a connection anyway. */
function keepReportLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.help")))) return [];
  return [keepLater({ name: "report", files: /^\/assets\/report-screen-/ })];
}

/** The reading fonts, each a part of its own: a reader fetches only the one that he has chosen. A new font is one line here. */
const READING_FONTS = [
  keepLater({ name: "font-source-serif", files: /^\/assets\/source-serif-4-/ }),
  keepLater({ name: "font-merriweather", files: /^\/assets\/merriweather-/ }),
  keepLater({ name: "font-lora", files: /^\/assets\/lora-/ }),
  // Its upright letters are those of the app, so they are here from the first visit on.
  keepLater({ name: "font-sofia-sans", files: /^\/assets\/sofia-sans-.*-italic-/ }),
];
/** Keeps all that only a listener needs apart from the first visit. It comes with the first recording. */
function keepRecordingsLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.player")))) return [];
  return [keepLater({ name: "recordings", files: RECORDING_FILES })];
}

const SMALL_FILES =
  /\/app\/src\/.*\/(words|has-book|choose-opening|first-run|privacy-path)\.ts$|\/platform\/src\/(files|media|storage)\/port\.ts$|\/subscribers\.ts$/;

export default defineConfig({
  build: {
    target: "es2024",
    // Vite would write a small font or picture into the style file as a `data:` address, which the security policy refuses.
    assetsInlineLimit: 0,
    modulePreload: { resolveDependencies: namesToFetchAhead },
    rolldownOptions: {
      output: {
        chunkFileNames: nameChunk,
        // Files of a line or two that the first screen needs anyway: where the texts of a module are, a port, a small answer.
        // Alone each weighs 100 to 200 bytes, together hardly more than one.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [{ name: "small", test: SMALL_FILES }],
        },
      },
    },
  },
  plugins: [
    leaveOutZipPasswords(),
    addPrivacyPages(),
    addNotKeptNote(),
    addStartNote(),
    addLoadAgain(),
    addFirstLook(),
    addSecurityPolicy(),
    addLicenceTexts(),
    keepLater({ name: "privacy", files: /^\/privacy\// }),
    ...keepHedgehogLater(),
    ...keepReportLater(),
    ...READING_FONTS,
    ...keepRecordingsLater(),
    addServiceWorker([...DORMANT].map((id) => join(REPOSITORY, moduleFolder(id)))),
  ],
});
