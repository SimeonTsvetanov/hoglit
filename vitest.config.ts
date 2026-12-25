// Unit tests of every layer. A test sits beside the file it tests (docs/PLAN.md §3); the server also keeps
// tests in edge/test (T-21), the built app in app/test, the repository's own scripts in scripts/, the sample shelf in
// samples/src and the browser tests what they are run with in tests/e2e/support.
// A file named *.spec.ts is a browser flow for Playwright (tests/e2e) and is never run here.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "{packages/*,app,edge,samples}/{src,test}/**/*.test.{ts,tsx}",
      "scripts/**/*.test.ts",
      "tests/e2e/support/*.test.ts",
    ],
    // Every test starts clean: mocks, stubbed globals and stubbed env are undone after each one.
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
    // How much of the rules is tested (docs/PLAN.md §8). `pnpm test:core` measures it, with the tests of core alone.
    coverage: {
      provider: "v8",
      include: ["packages/core/src/**/*.ts"],
      // The kits are for tests.
      exclude: ["**/*.test.ts", "**/test/**", "**/kit.ts"],
      reporter: ["text-summary"],
      thresholds: { lines: 90 },
    },
  },
});
