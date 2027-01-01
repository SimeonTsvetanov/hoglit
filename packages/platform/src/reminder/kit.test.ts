// The test of the kit itself: it has to catch what it promises to catch.
import { listBrokenPromises } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { REMINDER_KIT } from "./test/kit.ts";
import { createMadeUpPhone, type Fault } from "./test/made-up-phone.ts";

const [PLANS, ASKS] = REMINDER_KIT.map(({ promise }) => promise);

describe("the kit for reminders", () => {
  it("accepts a body that keeps every promise", async () => {
    expect(await listBrokenPromises(REMINDER_KIT, () => createMadeUpPhone())).toEqual([]);
  });

  it.each<[Fault, readonly unknown[]]>([
    ["adds to the plan", [PLANS]],
    ["asks again and again", [ASKS]],
  ])("catches a body that %s", async (fault, broken) => {
    expect(await listBrokenPromises(REMINDER_KIT, () => createMadeUpPhone(fault))).toEqual(broken);
  });
});
