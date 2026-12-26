// Builds what the browser tests open: the test pages, small pages that hold one part of the app and nothing else, and
// the checks that run inside a page. Each page is a folder here with its `index.html`, its script and its specs.
// A new page is a new folder and a line below.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { addPdfHelpers } from "../../../app/build/pdf-helpers.ts";

/** Loaded by a test into any page, so its name in the browser has to stay the same. */
const BROWSER_CHECKS = "browser-checks";

const LINE = "=".repeat(72);

/** The file that the screen Licences reads, in the form of app/build/licence-texts.ts. The real one is in the shipped app. */
const madeUpLicences: Plugin = {
  name: "made-up-licences",
  generateBundle() {
    const packages = ["@made-up/a-package-with-a-long-name 1.0.0: MIT", "short 2.0.0: OFL-1.1"];
    const blocks = packages.map((title) => `${LINE}\n${title}\n${LINE}\n\nA made-up licence.`);
    const source = ["This app contains the packages below.", ...blocks].join("\n\n");
    this.emitFile({ type: "asset", fileName: "third-party-licenses.txt", source });
  },
};

/** The icon of the app, which the screen About shows. The app has it from its public folder. */
const appIcon: Plugin = {
  name: "app-icon",
  generateBundle() {
    const source = readFileSync(join(import.meta.dirname, "../../../app/public/icon.svg"));
    this.emitFile({ type: "asset", fileName: "icon.svg", source });
  },
};

export default defineConfig({
  plugins: [madeUpLicences, appIcon, addPdfHelpers()],
  build: {
    target: "es2024", // as in app/vite.config.ts
    assetsInlineLimit: 0, // likewise: `use` takes no drawing out of a `data:` address
    rolldownOptions: {
      input: [
        "app/index.html",
        "bad-screens/index.html",
        "book-pages/index.html",
        "epub/index.html",
        "files/index.html",
        "fixed/index.html",
        "import/index.html",
        "layers/index.html",
        "pdf/index.html",
        "prepared-app/index.html",
        "reader/index.html",
        "recorder/index.html",
        "shelf/index.html",
        "sound-screen/index.html",
        "storage/index.html",
        "window/index.html",
        `../matrix/browser/${BROWSER_CHECKS}.ts`,
      ],
      output: {
        entryFileNames: ({ name }) =>
          name === BROWSER_CHECKS ? "[name].js" : "assets/[name]-[hash].js",
      },
    },
  },
});
