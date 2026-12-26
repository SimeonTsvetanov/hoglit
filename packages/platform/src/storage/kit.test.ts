// The test of the kit itself: it has to catch what it promises to catch. That the memory body passes is in memory.test.ts.
import { listBrokenPromises } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { WRONG_ABOUT_BUGS } from "./test/broken/bugs.ts";
import { WRONG_ABOUT_CARRIES } from "./test/broken/carries.ts";
import { WRONG_ABOUT_CLAIMS } from "./test/broken/claims.ts";
import { WRONG_ABOUT_THE_DEVICE } from "./test/broken/device.ts";
import { WRONG_ABOUT_ERASURES } from "./test/broken/erasures.ts";
import { WRONG_ABOUT_FACTS } from "./test/broken/facts.ts";
import { WRONG_ABOUT_RECORDS } from "./test/broken/records.ts";
import { WRONG_ABOUT_TURNS } from "./test/broken/turns.ts";
import { WRONG_ABOUT_UNREAD } from "./test/broken/unread.ts";
import { WRONG_ABOUT_VERSIONS } from "./test/broken/versions.ts";
import { createMemoryBench } from "./test/memory-bench.ts";
import { STORAGE_KIT } from "./test/kit.ts";

const BROKEN_BODIES = [
  ...WRONG_ABOUT_RECORDS,
  ...WRONG_ABOUT_FACTS,
  ...WRONG_ABOUT_TURNS,
  ...WRONG_ABOUT_CLAIMS,
  ...WRONG_ABOUT_ERASURES,
  ...WRONG_ABOUT_CARRIES,
  ...WRONG_ABOUT_VERSIONS,
  ...WRONG_ABOUT_UNREAD,
  ...WRONG_ABOUT_BUGS,
  ...WRONG_ABOUT_THE_DEVICE,
];

describe("the storage kit", () => {
  it.each(BROKEN_BODIES)("catches a body that $fault", async ({ open, breaks }) => {
    expect(await listBrokenPromises(STORAGE_KIT, () => createMemoryBench(open))).toEqual(breaks);
  });

  it("has no promise that no broken body breaks", () => {
    const proven = new Set(BROKEN_BODIES.flatMap(({ breaks }) => breaks));
    const unproven = STORAGE_KIT.map(({ promise }) => promise).filter((it) => !proven.has(it));
    expect(unproven).toEqual([]);
  });

  it("says every promise once", () => {
    const promises = STORAGE_KIT.map(({ promise }) => promise);
    expect(new Set(promises).size).toBe(promises.length);
  });
});
