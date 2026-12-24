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
import { addServiceWorker } from "./build/offline.ts";
import { addPrivacyPages } from "./build/privacy-pages.ts";
import { addSecurityPolicy } from "./build/security-policy.ts";
import { addLoadAgain } from "./build/load-again.ts";
import { addStartNote } from "./build/start-note.ts";
import { DORMANT } from "./src/dormant.ts";

const REPOSITORY = join(import.meta.dirname, "..");

/**
 * Keeps the hedgehog apart from the first visit: its drawings and its screen come together with the button on the shelf. A
 * build without the module has no such part, and to name one without files is an error.
 */
function keepHedgehogLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.companion")))) return [];
  const files =
    /^\/assets\/(hedgehog-(young|grown|old)|boat|drawing|shelf-button|companion-screen)-/;
  return [keepLater({ name: "hedgehog", files })];
}

export default defineConfig({
  build: {
    target: "es2024",
    // Vite would write a small font or picture into the style file as a `data:` address, which the security policy refuses.
    assetsInlineLimit: 0,
  },
  plugins: [
    addPrivacyPages(),
    addNotKeptNote(),
    addStartNote(),
    addLoadAgain(),
    addFirstLook(),
    addSecurityPolicy(),
    addLicenceTexts(),
    keepLater({ name: "privacy", files: /^\/privacy\// }),
    ...keepHedgehogLater(),
    addServiceWorker([...DORMANT].map((id) => join(REPOSITORY, moduleFolder(id)))),
  ],
});
