import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { YEAR_GOAL } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { expect, it } from "vitest";
import { keepYearGoal } from "./year-goal.ts";

it("keeps one goal for each year, and drops it again", async () => {
  const storage = createMemoryStorage();
  const context = {
    bodyOf: (port: unknown) => (port === storagePort ? storage : undefined),
  } as unknown as ModuleContext;
  const goalOf = async (year: string) => valueOf(await storage.read(YEAR_GOAL, year))?.books;

  expect(await keepYearGoal(context, "2026", 12)).toBeUndefined();
  expect(await keepYearGoal(context, "2027", 20)).toBeUndefined();
  expect(await keepYearGoal(context, "2026", 15)).toBeUndefined();
  expect([await goalOf("2026"), await goalOf("2027")]).toEqual([15, 20]);

  expect(await keepYearGoal(context, "2026", undefined)).toBeUndefined();
  expect([await goalOf("2026"), await goalOf("2027")]).toEqual([undefined, 20]);
});
