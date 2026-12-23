// The test of the kit itself: it has to catch what it promises to catch. That the web body passes is shown in a browser,
// in tests/e2e/pages/window.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BROKEN_BODIES } from "./test/broken-bodies.ts";
import { WINDOW_KIT } from "./test/kit.ts";
import { type BreakBody, createMadeUpWindow } from "./test/made-up-window.ts";

// The kit waits two seconds before it gives up; no test has to wait with it.
beforeEach(() => {
  vi.useFakeTimers();
  return () => {
    vi.useRealTimers();
  };
});

/** Runs the whole kit, every promise on a window of its own, and returns the broken ones. */
async function brokenPromises(breakIt?: BreakBody): Promise<readonly string[]> {
  const results = await Promise.all(
    WINDOW_KIT.map(async ({ promise, run }) => {
      const kept = run(createMadeUpWindow(breakIt)).then(
        () => true,
        () => false,
      );
      await vi.runAllTimersAsync();
      return { promise, isKept: await kept };
    }),
  );
  return results.filter(({ isKept }) => !isKept).map(({ promise }) => promise);
}

describe("the window kit", () => {
  it("accepts a body that keeps every promise", async () => {
    expect(await brokenPromises()).toEqual([]);
  });

  it.each(BROKEN_BODIES)("catches a body that $fault", async ({ breakIt, breaks }) => {
    expect(await brokenPromises(breakIt)).toEqual(breaks);
  });

  it("has no promise that no broken body breaks", () => {
    const proven = new Set(BROKEN_BODIES.flatMap(({ breaks }) => breaks));
    expect(WINDOW_KIT.map(({ promise }) => promise).filter((it) => !proven.has(it))).toEqual([]);
  });

  it("says every promise once", () => {
    const promises = WINDOW_KIT.map(({ promise }) => promise);
    expect(new Set(promises).size).toBe(promises.length);
  });
});
