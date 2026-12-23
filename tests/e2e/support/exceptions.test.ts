// Which browser runs which test, as Playwright itself lists it. No browser starts, so this is a part of `pnpm verify`.
import { execFileSync } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EXCEPTIONS, whyItFails } from "./exceptions.ts";
import { BROWSERS, SPECS_FOR_EVERY_BROWSER } from "./run-settings.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
/** One line of the list: `  [firefox] › matrix/matrix.spec.ts:27:11 › en › main.shelf, glass, phone`. */
const LINE = /^ {2}\[(\w+)\] › (\S+):\d+:\d+ › (.+)$/gm;
/**
 * What has to run in every browser at least. A second list on purpose: taking a line out of `SPECS_FOR_EVERY_BROWSER` has to
 * turn a test red.
 */
const AT_LEAST =
  /^(matrix\/|pages\/storage\/|pages\/window\/kit\.|pages\/bad-screens\/page-errors\.)/;

const list = execFileSync("pnpm", ["exec", "playwright", "test", "--list"], {
  cwd: ROOT,
  encoding: "utf8",
  env: { ...process.env, E2E_BROWSERS: BROWSERS.join(" ") },
});
const TESTS = [...list.matchAll(LINE)].map(([, project = "", file = "", title = ""]) => ({
  project,
  file,
  title,
}));

const sharedTests = (...projects: readonly string[]): readonly string[] =>
  TESTS.filter(({ project, file }) => projects.includes(project) && AT_LEAST.test(file))
    .map(({ file, title }) => `${file} › ${title}`)
    .toSorted();

describe("the browser tests", () => {
  it.each(["firefox", "webkit"])("run the matrix and the kits in %s as in Chromium", (browser) => {
    const inChromium = sharedTests("pages", "matrix");
    expect(inChromium.length).toBeGreaterThan(100); // or the list could not be read
    expect(sharedTests(browser)).toEqual(inChromium);
  });

  it.each(SPECS_FOR_EVERY_BROWSER)("have a spec that fits %s", (pattern) => {
    expect(globSync(pattern, { cwd: `${ROOT}/tests/e2e` })).not.toEqual([]);
  });
});

describe("an exception", () => {
  it.each(EXCEPTIONS)("names one test of each of its browsers: $test", ({ test, browsers }) => {
    for (const browser of browsers) {
      const named = TESTS.filter(
        ({ project, title }) => project === browser && title.split(" › ").at(-1) === test,
      );
      expect(named, `The line in exceptions.ts for ${browser}: "${test}"`).toHaveLength(1);
    }
  });

  it("holds for its browsers and for no other", () => {
    for (const { test, browsers, reason } of EXCEPTIONS) {
      for (const browser of browsers) expect(whyItFails(test, browser)).toBe(reason);
      expect(whyItFails(test, "chromium")).toBeUndefined();
    }
    expect(whyItFails("another test", "webkit")).toBeUndefined();
  });
});
