// The test of the kit itself: it has to catch what it promises to catch. That the memory body passes is in
// memory-files.test.ts, that the browser's body does in tests/e2e/pages/storage.
import { describe, expect, it, vi } from "vitest";
import { WRONG_ABOUT_COPIES } from "./test/broken/copies.ts";
import { WRONG_ABOUT_FAILURES } from "./test/broken/failures.ts";
import { WRONG_ABOUT_THE_FOLDER } from "./test/broken/folder.ts";
import { STORED_FILES_KIT } from "./test/kit.ts";
import { createMemoryFilesBench, type OpenOverDisk } from "./test/memory-files-bench.ts";

// Each test runs the whole kit, whose files have several megabytes: about a second, and more on a busy computer.
vi.setConfig({ testTimeout: 30_000 });

const BROKEN_BODIES = [...WRONG_ABOUT_COPIES, ...WRONG_ABOUT_FAILURES, ...WRONG_ABOUT_THE_FOLDER];

/** Runs the whole kit, every promise on a disk of its own, and returns the broken ones. */
async function brokenPromises(open: OpenOverDisk): Promise<readonly string[]> {
  const broken: string[] = [];
  for (const { promise, run } of STORED_FILES_KIT) {
    await run(createMemoryFilesBench(open)).catch(() => broken.push(promise));
  }
  return broken;
}

describe("the kit of the stored files", () => {
  it.each(BROKEN_BODIES)("catches a body that $fault", async ({ open, breaks }) => {
    expect(await brokenPromises(open)).toEqual(breaks);
  });

  it("has no promise that no broken body breaks", () => {
    const proven = new Set(BROKEN_BODIES.flatMap(({ breaks }) => breaks));
    const unproven = STORED_FILES_KIT.map(({ promise }) => promise).filter((it) => !proven.has(it));
    expect(unproven).toEqual([]);
  });

  it("says every promise once", () => {
    const promises = STORED_FILES_KIT.map(({ promise }) => promise);
    expect(new Set(promises).size).toBe(promises.length);
  });
});
