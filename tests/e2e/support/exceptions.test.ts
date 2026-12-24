// Which browser runs which test, as Playwright itself lists it. No browser starts, so this is a part of `pnpm verify`.
import { execFileSync } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOOKS } from "../../../app/src/shell/look/index.ts";
import { EXCEPTIONS, findException, isHarmless } from "./exceptions.ts";
import { BROWSERS, SPECS_FOR_EVERY_BROWSER } from "./run-settings.ts";
import { TEST_WINDOWS } from "./windows.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
/** One line of the list: `  [firefox] › matrix/matrix.spec.ts:27:11 › en › main.shelf, glass, phone`. */
const LINE = /^ {2}\[(\w+)\] › (\S+):\d+:\d+ › (.+)$/gm;
/**
 * What has to run in every browser at least. A second list on purpose: taking a line out of `SPECS_FOR_EVERY_BROWSER` has
 * to turn a test red.
 */
const AT_LEAST =
  /^(matrix\/|pages\/storage\/|pages\/window\/kit\.|pages\/files\/(kit|drag)\.|pages\/bad-screens\/page-errors\.)/;

/** A test of the matrix: `matrix/matrix.spec.ts › en › main.shelf, dusk, phone`. */
const SCREEN = /^matrix\/matrix\.spec\.ts › \w+ › (?<screen>[^,]+), [^,]+, [^,]+$/;
/** What each screen is seen in at least, in every browser: all windows in one language and look, and a part of the others. */
const VIEWS: readonly (readonly [language: string, look: string, windows: number])[] = [
  ["bg", LOOKS[0], TEST_WINDOWS.length],
  ...LOOKS.slice(1).map((look) => ["bg", look, 3] as const),
  ["en", LOOKS[0], 1],
];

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
    expect(here.filter((test) => !inChromium.includes(test))).toEqual([]);
    const left = inChromium.filter((test) => !here.includes(test));
    expect(left.filter((test) => !SCREEN.test(test))).toEqual([]); // only a screen may be left out, in some of its views

    const screens = new Set(
      inChromium.flatMap((test) => SCREEN.exec(test)?.groups?.["screen"] ?? []),
    );
    expect(screens.size).toBeGreaterThan(0);
    for (const screen of screens) {
      for (const [language, look, windows] of VIEWS) {
        const view = `matrix/matrix.spec.ts › ${language} › ${screen}, ${look}, `;
        expect(
          here.filter((test) => test.startsWith(view)),
          view,
        ).toHaveLength(windows);
      }
    }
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
      const { test, browsers } = exception;
      const titles = ["a.spec.ts", "any group", test];
      for (const browser of browsers) expect(findException(titles, browser)).toBe(exception);
      expect(findException(titles, "chromium")).toBeUndefined();
      expect(findException([...titles, "another test"], "webkit")).toBeUndefined();
    }
  });
});

describe("a harmless complaint", () => {
  // As WebKit 27.2 wrote it on GitHub, 2026-12-24. The second one is told by WebKitGTK 2.52.6 in these words.
  const text =
    "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src " +
    "directive of the Content Security Policy.";
  const address = "http://localhost:4290/book-pages/";

  it.each([text, "ResizeObserver loop completed with undelivered notifications."])(
    "is not told, in its browser and on its page: %s",
    (said) => {
      expect(isHarmless(said, address, "webkit")).toBe(true);
    },
  );

  it.each([
    ["in another browser", text, address, "chromium"],
    ["on another page", text, "http://localhost:4290/window/", "webkit"],
    ["in other words", "Refused to execute a script because …", address, "webkit"],
  ] as const)("is told %s", (_, said, where, browser) => {
    expect(isHarmless(said, where, browser)).toBe(false);
  });
});
