// A browser that is ended in the middle of an import, as a phone ends it, and opened again with the same profile. Which step
// it was in is up to the moment; every single one is a unit test in app/src/shell/import/left-arrivals.test.ts.
import { createHash } from "node:crypto";
import type { BrowserContext, Page } from "@playwright/test";
import { coverOf } from "../../support/cover-of.ts";
import { openWithProfile } from "../../support/profile.ts";
import { expect, test } from "../../support/test.ts";

const sha256Of = (text: string): string => createHash("sha256").update(text).digest("hex");

const COUNT = 30;
/** So much text that keeping a book takes a few moments, in which the end can come. */
const FILLING = "A long, long story. ".repeat(40_000);

/** The books of one import, by the names of their files. Each has a cover of its own. */
const TALES: ReadonlyMap<string, string> = new Map(
  Array.from({ length: COUNT }, (_, index) => {
    const title = `Tale ${String(index + 1)}`;
    const cover = { picture: coverOf(title), mediaType: "image/png" };
    return [`${title}.tale`, `TALE\n${JSON.stringify({ title, cover, filling: FILLING })}`];
  }),
);

/** Ends the process of the browser at once: nothing in it hears of that, and nothing is written any more. */
async function kill(browser: BrowserContext, page: Page): Promise<void> {
  const session = await browser.browser()?.newBrowserCDPSession();
  if (session === undefined) throw new Error("This browser cannot say which process it is.");
  const { processInfo } = await session.send("SystemInfo.getProcessInfo");
  const main = processInfo.find(({ type }) => type === "browser");
  if (main === undefined) throw new Error("The browser lists no process of its own.");
  const gone = page.waitForEvent("close");
  process.kill(main.id, "SIGKILL");
  await gone;
}

async function addAll(page: Page): Promise<void> {
  const opened = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add" }).click();
  const files = [...TALES].map(([name, text]) => ({
    name,
    mimeType: "",
    buffer: Buffer.from(text),
  }));
  await (await opened).setFiles(files);
}

for (const books of [1, 7, 19]) {
  test(`every book that was called added is whole after the browser was killed at book ${String(books)}`, async ({
    playwright,
    browserName,
    launchOptions,
    baseURL,
  }, testInfo) => {
    const open = () =>
      openWithProfile(
        { playwright, browserName, launchOptions, baseURL },
        testInfo.outputPath("profile"),
      );
    const today = await open();
    const added: string[] = [];
    const enough = Promise.withResolvers<undefined>();
    await today.exposeFunction("tellAdded", (bookId: string) => {
      added.push(bookId);
      if (added.length === books) enough.resolve(undefined);
    });
    const page = await today.newPage();
    await page.goto("/import/");
    await addAll(page);
    await enough.promise;
    await kill(today, page);
    expect(added.length).toBeLessThan(COUNT);

    const tomorrow = await open();
    const next = await tomorrow.newPage();
    await next.goto("/import/");
    const { told, arrivals, fingerprints } = await next.evaluate(() =>
      window.importPage.lookAfterStart(),
    );
    const shelf = await next.evaluate(() => window.importPage.listShelf());
    await tomorrow.close();

    const whole = shelf.map(({ id, title }) => ({ id, title }));
    expect(whole.map(({ id }) => id)).toEqual(expect.arrayContaining(added));
    for (const { id, title, original, cover } of shelf) {
      const text = TALES.get(`${title}.tale`) ?? "none";
      expect(original === text, `${title} is there byte for byte`).toBe(true);
      expect({ id, cover }).toEqual({ id: sha256Of(text), cover: coverOf(title) });
    }
    // Every other one is named, once, and nothing of it is left.
    const missing = [...TALES.keys()].filter(
      (name) => !whole.some(({ title }) => name === `${title}.tale`),
    );
    const names = told.map((failure) =>
      failure.code === "BOOKS_NOT_ARRIVED" ? failure.values.names.toSorted() : failure,
    );
    expect(names).toEqual([missing.toSorted()]);
    expect(arrivals).toBe(0);
    const kept = shelf.flatMap(({ id, cover = "" }) => [id, sha256Of(cover)]);
    expect(fingerprints.toSorted()).toEqual(kept.toSorted());
  });
}
