// The test of the kit itself: it has to catch what it promises to catch. The web body runs it in web.test.ts, and a reader
// presses real keys in tests/e2e/pages/reader/keys.spec.ts.
import { listBrokenPromises } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { KEYS_KIT } from "./test/kit.ts";
import { createMadeUpKeys, type Fault } from "./test/made-up-keys.ts";

const [TELLS, HELD, ENDS] = KEYS_KIT.map(({ promise }) => promise);

describe("the kit for keys", () => {
  it("accepts a body that keeps every promise", async () => {
    expect(await listBrokenPromises(KEYS_KIT, () => createMadeUpKeys())).toEqual([]);
  });

  it.each<[Fault, readonly unknown[]]>([
    ["loses the way", [TELLS, ENDS]],
    ["repeats a held key", [HELD]],
    ["never ends", [ENDS]],
  ])("catches a body that %s", async (fault, broken) => {
    expect(await listBrokenPromises(KEYS_KIT, () => createMadeUpKeys(fault))).toEqual(broken);
  });
});
