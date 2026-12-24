// Builds what the browser tests open: the test pages, small pages that hold one part of the app and nothing else, and
// the checks that run inside a page. Each page is a folder here with its `index.html`, its script and its specs.
// A new page is a new folder and a line below.
import { defineConfig } from "vite";

/** Loaded by a test into any page, so its name in the browser has to stay the same. */
const BROWSER_CHECKS = "browser-checks";

export default defineConfig({
  build: {
    target: "es2024", // as in app/vite.config.ts
    rolldownOptions: {
      input: [
        "app/index.html",
        "bad-screens/index.html",
        "book-pages/index.html",
        "epub/index.html",
        "files/index.html",
        "import/index.html",
        "layers/index.html",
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
