import { afterEach, beforeEach, expect, it, type MockInstance, vi } from "vitest";

const MINUTE = 60_000;

/** The page, as far as this looks at it. */
class PageOfTest extends EventTarget {
  visibilityState = "visible";

  show(next: "hidden" | "visible"): void {
    this.visibilityState = next;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

let page: PageOfTest;
let sinceStart: MockInstance<() => number>;

/** A fresh one each time, as after a start of the app. */
async function start() {
  vi.resetModules();
  return (await import("./when-opened.ts")).whenOpened;
}

beforeEach(() => {
  vi.useFakeTimers();
  sinceStart = vi.spyOn(performance, "now").mockReturnValue(1000);
  page = new PageOfTest();
  vi.stubGlobal("document", page);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("tells one start of the app once, however often the shelf is drawn", async () => {
  const whenOpened = await start();
  const act = vi.fn();
  whenOpened(act)();
  whenOpened(act);
  expect(act).toHaveBeenCalledTimes(1);
});

it("does not call it a start when the shelf comes long after it", async () => {
  const whenOpened = await start();
  sinceStart.mockReturnValue(16_000);
  const act = vi.fn();
  whenOpened(act);
  expect(act).not.toHaveBeenCalled();
});

it("tells of a return after half an hour, and of none that is sooner", async () => {
  const whenOpened = await start();
  const act = vi.fn();
  const stop = whenOpened(act);
  act.mockClear();
  for (const [minutes, times] of [
    [29, 0],
    [30, 1],
    [1, 1],
  ] as const) {
    page.show("hidden");
    vi.advanceTimersByTime(minutes * MINUTE);
    page.show("visible");
    expect(act).toHaveBeenCalledTimes(times);
  }
  stop();
  page.show("hidden");
  vi.advanceTimersByTime(60 * MINUTE);
  page.show("visible");
  expect(act).toHaveBeenCalledTimes(1);
});
