// What the kit for files does not try: a large file, the browser closed and opened again, two windows, a disk that is
// really full, and a browser or a worker that does not play along.
import { createHash } from "node:crypto";
import { rm } from "node:fs/promises";
import type { Page } from "@playwright/test";
import {
  FOUR_MB,
  madeUpBytes,
} from "../../../../packages/platform/src/storage/files/test/made-up-files.ts";
import { openWithProfile, test } from "../../support/profile.ts";
import { expect } from "../../support/test.ts";

/** As large as an EPUB may be, by the page of W1-03. */
const LARGE = 300 * 1024 * 1024;
const END = 64 * 1024;
const FINGERPRINT = /^[0-9a-f]{64}$/;

const keep = (page: Page, size: number) =>
  page.evaluate((it) => window.storedFilesPage.keep(it), size);
const count = (page: Page) => page.evaluate(() => window.storedFilesPage.count());

/** Opens another window of the same browser. Nobody listens there for errors. */
async function openWindow(page: Page): Promise<Page> {
  const other = await page.context().newPage();
  await other.goto("/storage/");
  return other;
}

/** Computes with Node what the page has to answer for its made-up file. */
function expectedOfLarge() {
  const hash = createHash("sha256");
  const pieces = LARGE / FOUR_MB;
  for (let piece = 0; piece < pieces; piece += 1) hash.update(madeUpBytes(FOUR_MB, piece));
  const end = madeUpBytes(FOUR_MB, pieces - 1).subarray(-END);
  return {
    fingerprint: hash.digest("hex"),
    end: createHash("sha256").update(end).digest("hex"),
  };
}

test("a file of 300 MB is still there the next day, and its end is read without the rest", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}, testInfo) => {
  const profile = testInfo.outputPath("profile");
  test.slow(); // because a computer of GitHub needs its time for 300 MB
  const openBrowser = async () => {
    const context = await openWithProfile(
      { playwright, browserName, launchOptions, baseURL },
      profile,
    );
    const page = await context.newPage();
    await page.goto("/storage/");
    return { context, page };
  };
  const expected = expectedOfLarge();
  const today = await openBrowser();
  expect(await keep(today.page, LARGE)).toBe(expected.fingerprint);
  await today.context.close();

  const tomorrow = await openBrowser();
  const found = await tomorrow.page.evaluate(
    ([fingerprint, length]) => window.storedFilesPage.readEnd(fingerprint, length),
    [expected.fingerprint, END] as const,
  );
  expect(found).toEqual({ size: LARGE, end: expected.end, readings: [END] });
  expect(await count(tomorrow.page)).toEqual({ files: 1, bytes: LARGE });
  await tomorrow.context.close();
  await rm(profile, { recursive: true }); // because Playwright would leave the 300 MB on the disk
});

test("two windows that keep the same bytes twice at once keep them once", async ({ page }) => {
  test.slow(); // because its rounds copy 400 MB, and a computer of GitHub needs its time for that
  await page.goto("/storage/");
  const windows = [page, await openWindow(page)];
  const ROUNDS = 20; // because one round often passes by luck
  for (let round = 1; round <= ROUNDS; round += 1) {
    const size = 5_000_000 + round;
    const answers = await Promise.all([...windows, ...windows].map((window) => keep(window, size)));
    const [first] = answers;
    expect(first).toMatch(FINGERPRINT);
    expect(answers).toEqual(answers.map(() => first));
  }
  const bytes = ROUNDS * 5_000_000 + (ROUNDS * (ROUNDS + 1)) / 2;
  expect(await count(page)).toEqual({ files: ROUNDS, bytes });
});

test("what a closed window leaves half copied is removed by the next one", async ({ page }) => {
  await page.goto("/storage/");
  const closing = await openWindow(page);
  await closing.evaluate(() => window.storedFilesPage.keepForEver());
  expect(await count(page)).toEqual({ files: 0, bytes: FOUR_MB });
  await closing.close();
  // More than once, because the browser needs a moment to end the worker of the closed window.
  await expect
    .poll(async () => {
      await page.evaluate(() => window.storedFilesPage.removeUnfinished());
      return count(page);
    })
    .toEqual({ files: 0, bytes: 0 });
});

test("a disk with too little room answers STORAGE_FULL, keeps nothing half, and takes a file that fits", async ({
  page,
}) => {
  await page.goto("/storage/");
  const devTools = await page.context().newCDPSession(page);
  const { origin } = new URL(page.url());
  await devTools.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 6_000_000 });
  expect(await keep(page, 9_000_000)).toBe("STORAGE_FULL");
  expect(await count(page)).toEqual({ files: 0, bytes: 0 });
  expect(await keep(page, 1_000_000)).toMatch(FINGERPRINT);
});

test("a browser without a private folder answers STORAGE_BLOCKED", async ({ context }) => {
  // A window of its own, because Firefox writes into the console that it refuses the worker.
  const page = await context.newPage();
  // A sandboxed page belongs to no web address, so the browser gives it no folder. Its script then counts as foreign.
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    const headers = {
      ...response.headers(),
      "access-control-allow-origin": "*",
      "content-security-policy": "sandbox allow-scripts",
    };
    await route.fulfill({ response, headers });
  });
  await page.goto("/storage/");
  expect(await keep(page, 1)).toBe("STORAGE_BLOCKED");
  expect(await count(page)).toEqual({ files: "STORAGE_BLOCKED", bytes: "STORAGE_BLOCKED" });
});

test("a worker that does not start answers STORAGE_BLOCKED, and the next file gets a new one", async ({
  context,
}) => {
  // A window of its own, because the browser rightly writes the missing file into the console.
  const page = await context.newPage();
  await page.goto("/storage/");
  await page.route("**/copy-worker*", (route) => route.abort());
  const both = await page.evaluate(() =>
    Promise.all([window.storedFilesPage.keep(1), window.storedFilesPage.keep(2)]),
  );
  expect(both).toEqual(["STORAGE_BLOCKED", "STORAGE_BLOCKED"]);
  await page.unroute("**/copy-worker*");
  expect(await keep(page, 1)).toMatch(FINGERPRINT);
});
