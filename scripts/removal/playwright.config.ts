// The browser check of the removal test, run in the copy: the app as it was just built, served from app/dist.
import { defineConfig } from "@playwright/test";
import settings from "../../playwright.config.ts";

/** A port of its own, so that `pnpm e2e` can run at the same time. */
const PORT = "4192";
const APP = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "../../tests/e2e/removed",
  // The copy is deleted, so nothing but the lines on the screen would be left of a report.
  reporter: "list",
  use: { ...settings.use, baseURL: APP },
  webServer: {
    command: `pnpm -F @app/app exec vite preview --port ${PORT} --strictPort`,
    url: APP,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
