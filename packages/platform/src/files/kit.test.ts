// The test of the kit itself: it has to catch what it promises to catch. That the web body passes is shown in a browser,
// in tests/e2e/pages/files.
import { listBrokenPromises } from "@app/core/contracts/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BROKEN_BODIES } from "./test/broken-bodies.ts";
import { FILES_KIT } from "./test/kit.ts";
import { type BreakBody, createMadeUpFiles } from "./test/made-up-files.ts";

// The kit waits two seconds before it gives up; no test has to wait with it.
beforeEach(() => {
  vi.useFakeTimers();
  return () => {
    vi.useRealTimers();
  };
});

/** Returns the promises of the kit that a body breaks. */
async function brokenPromises(breakIt?: BreakBody): Promise<readonly string[]> {
  const broken = listBrokenPromises(FILES_KIT, () => createMadeUpFiles(breakIt));
  await vi.runAllTimersAsync();
  return broken;
}

describe("the files kit", () => {
  it("accepts a body that keeps every promise", async () => {
    expect(await brokenPromises()).toEqual([]);
  });

  it.each(BROKEN_BODIES)("catches a body that $fault", async ({ breakIt, breaks }) => {
    expect(await brokenPromises(breakIt)).toEqual(breaks);
  });

  it("has no promise that no broken body breaks", () => {
    const proven = new Set(BROKEN_BODIES.flatMap(({ breaks }) => breaks));
    expect(FILES_KIT.map(({ promise }) => promise).filter((it) => !proven.has(it))).toEqual([]);
  });

  it("says every promise once", () => {
    const promises = FILES_KIT.map(({ promise }) => promise);
    expect(new Set(promises).size).toBe(promises.length);
  });
});
