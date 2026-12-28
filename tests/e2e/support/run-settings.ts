// What can be chosen for one run of the browser tests, and the ports and folders that follow from it. Every run has its
// own, so that two of them can go on at the same time.
import { fileURLToPath } from "node:url";

/** Every browser that the app is tested in. */
export const BROWSERS = ["chromium", "firefox", "webkit"] as const;

/** Names one of them, as Playwright does. */
export type Browser = (typeof BROWSERS)[number];

/** A browser beside Chromium, which runs every test and has to pass them all. */
export type OtherBrowser = Exclude<Browser, "chromium">;

/**
 * The specs that the other browsers run too. They hold what depends on the browser most: how a screen is drawn, how records
 * are kept, how files are picked and dropped, how a book is unpacked, whether it is locked in and its reader still heard, the
 * window that all start from, and the proof that a
 * test hears a page which complains.
 */
export const SPECS_FOR_EVERY_BROWSER: readonly string[] = [
  "**/matrix/*.spec.ts",
  "**/pages/*/kit.spec.ts",
  "**/pages/storage/*.spec.ts",
  "**/pages/book-pages/*.spec.ts",
  "**/pages/files/drag.spec.ts",
  "**/pages/bad-screens/page-errors.spec.ts",
];

/**
 * The tag of a test in those specs that Chromium alone runs, because the other two would add minutes of GitHub and find
 * hardly more. Each use says what they still see. Not for a test that a browser cannot pass: that is an exception.
 */
export const CHROMIUM_ALONE = "@chromium-alone";
/** The mark of a test that a push does not wait for: `--grep-invert` leaves it out in ci.yml, and nightly.yml runs it. */
export const AT_NIGHT = "@at-night";

/**
 * The group of tests that runs in a browser which draws as a phone does, and fails when an animation would not run on the
 * compositor (./refused-animations.ts). `pnpm e2e --project smooth` runs it, and so does the run of the night.
 */
export const SMOOTH = "smooth";

/** The specs of that group: those in which something moves, and which pass in a window as narrow as a phone. */
export const SPECS_WITH_SCENES: readonly string[] = [
  "**/prepared-app/feature.companion*.spec.ts",
  "**/prepared-app/feature.rewards.spec.ts",
  "**/prepared-app/start-scene.spec.ts",
  "**/prepared-app/shelf-top.spec.ts",
  "**/shelf/adding.spec.ts",
  "**/shelf/removing.spec.ts",
];

/** One run of `pnpm e2e`. */
export interface RunSettings {
  readonly browsers: readonly Browser[];
  /** Where the test pages of ../pages are served, and into which folder they are built. */
  readonly testPages: ServedFolder;
  /** The same for the app as it ships. */
  readonly shippedApp: ServedFolder;
  /**
   * How many times slower the processor is made for pages/book-pages/speed.spec.ts, which then writes its numbers down and
   * checks no line. 1 measures at full speed. Without it the lines are checked.
   */
  readonly slowed: number | undefined;
  /** Where Playwright writes pictures. It empties this folder at the start. */
  readonly results: string;
}

/** A folder that a run builds, and the port it serves it at. */
export interface ServedFolder {
  readonly port: number;
  /** What a browser opens to reach that port. */
  readonly address: string;
  readonly folder: string;
}

const FIRST_PORT = 4290;
/** Below it only the administrator may open a port. */
const LOWEST_PORT = 1024;
/** One less than the last there is, because a run takes two. */
const HIGHEST_PORT = 65_534;
/**
 * Where a browser opens no page, because another service usually listens there: the "bad ports" of the Fetch standard above
 * the lowest one, read on 2026-12-23. Chromium opens two of them all the same, 4190 and 6679, Firefox and WebKit none. So
 * a run on such a port could work here and fail on CI.
 */
const BLOCKED_PORTS: ReadonlySet<number> = new Set([
  1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669,
  6679, 6697, 10_080,
]);

const pathOf = (relative: string): string =>
  fileURLToPath(new URL(`../${relative}`, import.meta.url));

/**
 * Reads what was chosen in the environment. Without a choice a run takes Chromium alone, or all browsers on CI.
 *
 * @throws {@link Error} when a value cannot be used. The message says which one can.
 */
export function readRunSettings(environment: NodeJS.ProcessEnv): RunSettings {
  const port = readPort(environment["E2E_PORT"]);
  const run = String(port);
  return {
    browsers: readBrowsers(environment["E2E_BROWSERS"]) ?? usualBrowsers(environment["CI"]),
    testPages: serveAt(port, pathOf(`dist/${run}/pages`)),
    shippedApp: serveAt(port + 1, pathOf(`dist/${run}/app`)),
    slowed: readSlowed(environment["E2E_SLOWED"]),
    results: pathOf(`../../test-results/${run}`),
  };
}

/** The settings of this run: the workers of Playwright have the same environment as the command. */
export const RUN: RunSettings = readRunSettings(process.env);

function serveAt(port: number, folder: string): ServedFolder {
  return { port, address: `http://localhost:${String(port)}`, folder };
}

function readPort(text = String(FIRST_PORT)): number {
  const port = Number(text);
  if (!Number.isInteger(port) || port < LOWEST_PORT || port > HIGHEST_PORT) {
    throw new Error(
      `E2E_PORT is "${text}". Give a whole number from ${String(LOWEST_PORT)} to ${String(HIGHEST_PORT)}: ` +
        "the run takes this port and the next one.",
    );
  }
  const blocked = [port, port + 1].find((one) => BLOCKED_PORTS.has(one));
  if (blocked === undefined) return port;
  throw new Error(
    `E2E_PORT is "${text}". The run takes this port and the next one, but not every browser opens a page ` +
      `at port ${String(blocked)}. Give another number, such as ${String(FIRST_PORT + 100)}.`,
  );
}

function readSlowed(text: string | undefined): number | undefined {
  if (text === undefined) return undefined;
  const times = Number(text);
  if (Number.isFinite(times) && times >= 1) return times;
  throw new Error(
    `E2E_SLOWED is "${text}". Give a number from 1, how many times slower the processor shall be: 4, or 1 to measure ` +
      "at full speed.",
  );
}

function readBrowsers(text: string | undefined): readonly Browser[] | undefined {
  if (text === undefined) return undefined;
  const names = text.split(/[\s,]+/).filter((name) => name !== "");
  const chosen = BROWSERS.filter((browser) => names.includes(browser));
  // Also when a name stands there twice: the message shows how to write it.
  if (chosen.length > 0 && chosen.length === names.length) return chosen;
  throw new Error(
    `E2E_BROWSERS is "${text}". Name one or more of ${BROWSERS.join(", ")}, each once, with a space between them.`,
  );
}

/** A developer has Chromium, and a cloud session may download no other. CI has them all, and nobody has to think of it. */
function usualBrowsers(ci: string | undefined): readonly Browser[] {
  return ci === undefined ? ["chromium"] : BROWSERS;
}
