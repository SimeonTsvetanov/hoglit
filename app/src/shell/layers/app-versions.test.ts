// What a window does about a new version. That real workers and windows agree: tests/e2e/shipped/new-version.spec.ts.
import { describe, expect, it, vi } from "vitest";
import { createAppVersions } from "./app-versions.ts";
import { MadeUpVersions, MadeUpWorker } from "./test/made-up-versions.ts";

const MESSAGES = {
  useNewVersion: "made up: use it",
  loadAgain: "made up: load again",
  keepUsed: "made up: keep these",
  keepForEverybody: "made up: keep the rest",
};
const HOUR = 60 * 60 * 1000;

/** Starts a window on a device that has a version already, or on one that has none. `prepare` runs before that. */
async function start({
  isFirstVisit = false,
  prepare,
}: { isFirstVisit?: boolean; prepare?: (made: MadeUpVersions) => void } = {}) {
  const made = new MadeUpVersions();
  if (!isFirstVisit) made.registration.active = new MadeUpWorker();
  prepare?.(made);
  const versions = createAppVersions({ ...made.browser, messages: MESSAGES });
  await versions.keep();
  return { made, registration: made.registration, versions };
}

describe("a new version waits for the reader", () => {
  it("when all its files are here, and not before", async () => {
    const { registration, versions } = await start();
    const onChange = vi.fn();
    versions.subscribe(onChange);
    registration.find();
    expect(versions.waiting()).toBeUndefined();
    registration.finish();
    expect(versions.waiting()).toBe(registration.waiting);
    expect(onChange).toHaveBeenCalled();
  });

  it("at once, when it has waited since the last visit", async () => {
    const made = new MadeUpVersions();
    made.registration.active = new MadeUpWorker();
    made.registration.waiting = new MadeUpWorker();
    const versions = createAppVersions({ ...made.browser, messages: MESSAGES });
    const onChange = vi.fn();
    versions.subscribe(onChange);
    expect(versions.waiting()).toBeUndefined();
    await versions.keep();
    expect(versions.waiting()).toBe(made.registration.waiting);
    expect(onChange).toHaveBeenCalled();
  });

  it("when a window that is open already was fetching it at the start of this one", async () => {
    const { registration, versions } = await start({
      prepare: (made) => {
        made.registration.installing = new MadeUpWorker();
      },
    });
    const onChange = vi.fn();
    versions.subscribe(onChange);
    registration.finish();
    expect(versions.waiting()).toBe(registration.waiting);
    expect(onChange).toHaveBeenCalled();
  });

  it.each([
    [
      "came while this one was open",
      ({ registration }: MadeUpVersions) => {
        registration.find();
        registration.finish();
      },
      () => undefined,
    ],
    [
      "waited before this one opened",
      () => undefined,
      ({ registration }: MadeUpVersions) => {
        registration.waiting = new MadeUpWorker();
      },
    ],
  ])("no longer, when another window has taken it: it %s", async (_, arrive, prepare) => {
    const { made, registration, versions } = await start({ prepare });
    arrive(made);
    expect(versions.waiting()).toBeDefined();
    const onChange = vi.fn();
    versions.subscribe(onChange);
    registration.takeOver();
    expect(versions.waiting()).toBeUndefined();
    expect(onChange).toHaveBeenCalled();
  });

  it("never on a first visit, whose version waits for a moment too", async () => {
    const { registration, versions } = await start({ isFirstVisit: true });
    registration.find();
    registration.finish();
    expect(versions.waiting()).toBeUndefined();
  });
});

describe("the page is loaded again", () => {
  it("when the worker says so, also before the first screen is there", () => {
    const made = new MadeUpVersions();
    createAppVersions({ ...made.browser, messages: MESSAGES });
    made.say(MESSAGES.loadAgain);
    expect(made.reloads).toBe(1);
  });

  it("not by itself: the press only tells the version that waits", async () => {
    const { made, registration, versions } = await start();
    registration.find();
    registration.finish();
    versions.use();
    expect(registration.waiting?.heard).toEqual([MESSAGES.useNewVersion]);
    expect(registration.active?.heard).toEqual([]);
    made.say("another word");
    expect(made.reloads).toBe(0);
  });
});

describe("a new version is asked for", () => {
  it("at the start, but not on a first visit, which has just fetched the newest", async () => {
    expect((await start()).registration.timesAsked).toBe(1);
    expect((await start({ isFirstVisit: true })).registration.timesAsked).toBe(0);
  });

  it.each([
    ["comes to the front after an hour", "visible", HOUR, 2],
    ["comes to the front sooner", "visible", HOUR - 1, 1],
    ["goes away after an hour", "hidden", HOUR, 1],
    ["comes to the front and the clock was set back by an hour", "visible", -HOUR, 2],
  ] as const)("when the app %s: %s, %i ms → %i", async (_, visibility, passed, times) => {
    const { made, registration } = await start();
    made.now = passed;
    made.show(visibility);
    expect(registration.timesAsked).toBe(times);
  });

  it("an hour after the last time, and not after the start", async () => {
    const { made, registration } = await start();
    for (const now of [HOUR, 1.5 * HOUR]) {
      made.now = now;
      made.show("visible");
    }
    expect(registration.timesAsked).toBe(2);
  });

  it("an hour after a first visit too, by a clock that shows any time", async () => {
    const { made, registration } = await start({
      isFirstVisit: true,
      prepare: (device) => {
        device.now = 5 * HOUR;
      },
    });
    made.now = 5.5 * HOUR;
    made.show("visible");
    expect(registration.timesAsked).toBe(0);
    made.now = 6 * HOUR;
    made.show("visible");
    expect(registration.timesAsked).toBe(1);
  });

  it("in vain without a connection: nothing is said, and it is tried again later", async () => {
    const { made, registration } = await start();
    const told = vi.spyOn(console, "error");
    registration.answer = () => Promise.reject(new TypeError("Failed to fetch"));
    for (const now of [HOUR, 2 * HOUR]) {
      made.now = now;
      made.show("visible");
      await Promise.resolve();
    }
    expect(registration.timesAsked).toBe(3);
    expect(told).not.toHaveBeenCalled();
  });
});

it("tells a worker that begins to serve the page what the page has loaded without it", () => {
  const made = new MadeUpVersions();
  createAppVersions({ ...made.browser, messages: MESSAGES });
  made.load("https://app.example/assets/a.js");
  made.load("https://app.example/assets/b.woff2");
  const worker = new MadeUpWorker();
  made.serve(worker);
  // Still on its way when the worker began, so the worker has not seen it either.
  made.load("https://app.example/assets/late.woff2");
  made.load("https://app.example/assets/seen.woff2", "after");
  expect(worker.heard).toEqual([
    MESSAGES.keepForEverybody,
    [MESSAGES.keepUsed, "https://app.example/assets/a.js", "https://app.example/assets/b.woff2"],
    [MESSAGES.keepUsed, "https://app.example/assets/late.woff2"],
  ]);
});

it("tells the developer when the app cannot be kept, and the app goes on", async () => {
  const made = new MadeUpVersions();
  const cause = new TypeError("made up");
  made.register = () => Promise.reject(cause);
  const told = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const versions = createAppVersions({ ...made.browser, messages: MESSAGES });
  await versions.keep();
  expect(told).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining("Look for /service-worker.js"),
    cause,
  );
  expect(versions.waiting()).toBeUndefined();
});
