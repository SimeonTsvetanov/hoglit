// Builds the web app into app/dist, with the privacy page beside it.
// The target equals "target" in tsconfig.base.json, so the code that is type-checked is the code that ships.
// The browsers that can run it: docs/STACK.md, How the workspace is set up.
import { join } from "node:path";
import { defineConfig } from "vite";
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
    addServiceWorker([...DORMANT].map((id) => join(REPOSITORY, moduleFolder(id)))),
  ],
});
