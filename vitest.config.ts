// Unit tests of every layer. A test sits beside the file it tests (docs/PLAN.md §3); the server also keeps
// tests in edge/test (T-21), the built app in app/test and the repository's own scripts in scripts/ (T-05).
// A file named *.spec.ts is a browser flow for Playwright (tests/e2e) and is never run here.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{packages/*,app,edge}/{src,test}/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    // Every test starts clean: mocks, stubbed globals and stubbed env are undone after each one.
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
  },
});
