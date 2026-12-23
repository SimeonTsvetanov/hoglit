// Builds the test pages: small pages that hold one part of the app and nothing else, for what only a browser can show.
// Each is a folder here with its `index.html`, its script and its specs. A new page is a new folder and a line below.
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: "es2024", // as in app/vite.config.ts
    rolldownOptions: { input: ["storage/index.html"] },
  },
});
