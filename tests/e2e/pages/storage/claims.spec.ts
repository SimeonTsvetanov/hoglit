// What the storage kit cannot try about a claim: that a window which is gone holds nothing. No code of ours runs then.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

const claim = (tab: Page) => tab.evaluate(() => window.storagePage.claimPlace());

test("a record that a tab holds is free as soon as that tab is gone, or has loaded again", async ({
  context,
}) => {
  const [first, second, third] = await Promise.all([1, 2, 3].map(() => context.newPage()));
  if (!first || !second || !third) throw new Error("Three tabs were asked for.");
  await Promise.all([first, second, third].map((tab) => tab.goto("/storage/")));
  expect(await claim(first)).toBe(true);
  expect(await claim(second)).toBe(false);
  await first.close();
  await expect.poll(() => claim(second)).toBe(true);
  expect(await claim(third)).toBe(false);
  await second.reload();
  await expect.poll(() => claim(third)).toBe(true);
});
