// Which browser runs which test, as Playwright itself lists it. No browser starts, so this is a part of `pnpm verify`.
import { execFileSync } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOOKS } from "../../../app/src/shell/look/index.ts";
import { EXCEPTIONS, findException } from "./exceptions.ts";
import { BROWSERS, SPECS_FOR_EVERY_BROWSER } from "./run-settings.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
/** One line of the list: `  [firefox] › matrix/matrix.spec.ts:27:11 › en › main.shelf, glass, phone`. */
const LINE = /^ {2}\[(\w+)\] › (\S+):\d+:\d+ › (.+)$/gm;
/**
 * What has to run in every browser at least. A second list on purpose: taking a line out of `SPECS_FOR_EVERY_BROWSER` has
 * to turn a test red.
 */
const AT_LEAST =
  /^(matrix\/|pages\/storage\/|pages\/window\/kit\.|pages\/files\/(kit|drag)\.|pages\/bad-screens\/page-errors\.)/;

/** A screen of the matrix in a look that is not the first one: `… › en › main.shelf, dusk, phone`. */
const OTHER_LOOK = new RegExp(`^matrix/matrix\\.spec.*, (${LOOKS.slice(1).join("|")}), [^,]+$`);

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
    const here = sharedTests(browser);
    expect(inChromium.length).toBeGreaterThan(100); // or the list could not be read
    const left = inChromium.filter((test) => !here.includes(test));
    // Only the screens in another look than the first may be left out, and each of them is still seen in three windows.
    const ofOtherLooks = (tests: readonly string[]) =>
      tests.filter((test) => OTHER_LOOK.test(test));
    expect(here.filter((test) => !inChromium.includes(test))).toEqual([]);
    expect(ofOtherLooks(left)).toEqual(left);
    const screensOf = (tests: readonly string[]) =>
      ofOtherLooks(tests).map((test) => test.replace(/, [^,]*$/, "")); // without the window
    expect(screensOf(here)).toEqual(
      [...new Set(screensOf(inChromium))].flatMap((screen) => [screen, screen, screen]),
    );
  });

  it.each(SPECS_FOR_EVERY_BROWSER)("have a spec that fits %s", (pattern) => {
    expect(globSync(pattern, { cwd: `${ROOT}/tests/e2e` })).not.toEqual([]);
  });
});

describe("an exception", () => {
  it.each(EXCEPTIONS)("names one test of each of its browsers: $test", (exception) => {
    const { test, browsers } = exception;
    for (const browser of browsers) {
      const named = TESTS.filter(
        ({ project, title }) =>
          project === browser && findException(title.split(" › "), browser) === exception,
      );
      expect(named, `The line in exceptions.ts for ${browser}: "${test}"`).toHaveLength(1);
    }
  });

  it("holds for its browsers and for no other", () => {
    for (const exception of EXCEPTIONS) {
      const { group = "any group", test, browsers } = exception;
      const titles = ["a.spec.ts", group, test];
      for (const browser of browsers) expect(findException(titles, browser)).toBe(exception);
      expect(findException(titles, "chromium")).toBeUndefined();
      expect(findException([...titles, "another test"], "webkit")).toBeUndefined();
    }
  });

  it("with a group holds for no test of the same title in another one", () => {
    const [grouped] = EXCEPTIONS.filter(({ group }) => group !== undefined);
    expect(findException(["another group", grouped?.test ?? ""], "webkit")).toBeUndefined();
  });
});
