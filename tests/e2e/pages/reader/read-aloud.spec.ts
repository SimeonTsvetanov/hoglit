// The voice reads the open book: the sentence it says is marked, the page follows it, and the reader leads it (S-046).
import type { Page } from "@playwright/test";
import { readerOf, readShownWords, tapAt, turnPage } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { openBook, openShelfWithBook, waitForPage } from "./open-book.ts";

const saying = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => window.readerPage.voice.saying());
const marked = (page: Page): Promise<string> =>
  page.evaluate(() => window.readerPage.markedWords());
const setPace = (page: Page, ms: number): Promise<void> =>
  page.evaluate((pace) => {
    window.readerPage.voice.setPace(pace);
  }, ms);
const barOf = (page: Page) => readerOf(page).getByRole("group", { name: "Reading aloud" });
const press = (page: Page, name: string): Promise<void> =>
  barOf(page).getByRole("button", { name, exact: true }).click();
/** The letters alone: what is said has other blanks than the page. */
const lettersOf = (text = ""): string => text.replace(/[^\p{L}\p{N}]/gu, "");

/** Begins on the open page. */
async function readAloud(page: Page): Promise<void> {
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page
    .locator('[data-screen="sheet.more"]')
    .getByRole("button", { name: /^Read aloud/ })
    .click();
  await expect(barOf(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => saying(page)).toBeDefined();
}

test.beforeEach(async ({ page }) => {
  await openShelfWithBook(page);
  await openBook(page);
  await waitForPage(page);
  for (let turned = 0; turned < 3; turned += 1) await turnPage(page);
});

test("begins with the first sentence of the page, marks it, and goes on by itself", async ({
  page,
}) => {
  await readAloud(page);
  const first = lettersOf(await saying(page));
  // Polled, because the page may still slide in.
  await expect
    .poll(async () => lettersOf(await readShownWords(page)))
    .toContain(first.slice(0, 20));
  await expect
    .poll(async () => {
      const now = lettersOf(await saying(page));
      return now !== "" && lettersOf(await marked(page)) === now;
    })
    .toBe(true);
  await page.evaluate(() => {
    window.readerPage.voice.finish();
  });
  await expect.poll(async () => lettersOf(await saying(page))).not.toBe(first);
});

test("turns the pages for the voice, and keeps the place for the next time", async ({ page }) => {
  const before = await readShownWords(page);
  await setPace(page, 2);
  await readAloud(page);
  await expect.poll(() => readShownWords(page)).not.toBe(before);
  await setPace(page, 200);
  await expect
    .poll(async () => {
      const now = lettersOf(await saying(page)).slice(0, 12);
      return lettersOf(await readShownWords(page)).includes(now);
    })
    .toBe(true);
  await press(page, "Pause");
  const kept = await readShownWords(page);
  await press(page, "Stop reading aloud");
  await expect(barOf(page)).toHaveCount(0);
  await expect.poll(() => marked(page)).toBe("");
  await page.reload();
  await waitForPage(page);
  expect(await readShownWords(page)).toBe(kept);
});

test("goes to the page that the reader turns to", async ({ page }) => {
  await readAloud(page);
  const before = await saying(page);
  await turnPage(page);
  await turnPage(page);
  await expect.poll(() => saying(page)).not.toBe(before);
  await expect
    .poll(async () => {
      const now = lettersOf(await saying(page)).slice(0, 12);
      return now !== "" && lettersOf(await readShownWords(page)).includes(now);
    })
    .toBe(true);
  const said = await page.evaluate(() => window.readerPage.voice.said().length);
  expect(said).toBeLessThanOrEqual(5);
});

test("the buttons go by sentences, and hold the voice", async ({ page }) => {
  await readAloud(page);
  const first = await saying(page);
  await press(page, "Next sentence");
  await expect.poll(() => saying(page)).not.toBe(first);
  await press(page, "Sentence before");
  await expect.poll(() => saying(page)).toBe(first);
  await press(page, "Pause");
  await expect.poll(() => saying(page)).toBeUndefined();
  await press(page, "Go on reading aloud");
  await expect.poll(() => saying(page)).toBe(first);
  await page.evaluate(() => {
    window.readerPage.voice.interrupt();
  });
  await expect(barOf(page).getByRole("button", { name: "Go on reading aloud" })).toBeVisible();
});

test("another voice and another speed are heard at once and kept", async ({ page }) => {
  await readAloud(page);
  await press(page, "Voice, speed and sleep timer");
  const sheet = page.locator('[data-screen="sheet.voice"]');
  await sheet.getByRole("button", { name: /^United States/ }).click();
  await sheet.getByRole("button", { name: "1.5×" }).click();
  const last = () => page.evaluate(() => window.readerPage.voice.said().at(-1));
  await expect.poll(last).toMatch(/^en-us-x-tpf-local 1\.5 /);
  // The voice changes at once, and the storage a moment later: a reload in between would cut it off.
  await expect
    .poll(() => page.evaluate(() => window.readerPage.keptVoice("en")))
    .toEqual({ voiceId: "en-us-x-tpf-local", speed: 1.5 });
  await page.reload();
  await waitForPage(page);
  await readAloud(page);
  expect(await last()).toMatch(/^en-us-x-tpf-local 1\.5 /);
});

test("counts as listening, and not as reading", async ({ page }) => {
  await setPace(page, 5);
  await readAloud(page);
  await expect
    .poll(() => page.evaluate(() => window.readerPage.voice.said().length))
    .toBeGreaterThan(8);
  await page.waitForTimeout(1500);
  await press(page, "Stop reading aloud");
  await expect
    .poll(async () => {
      const { sessions } = await page.evaluate(() => window.readerPage.heard());
      return sessions.filter(({ mode }) => mode === "readaloud").map(({ words }) => words);
    })
    .toEqual([0]);
});

test("a device without a voice says so, leads to its voices, and reads on by itself after that", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.readerPage.voice.removeVoices();
  });
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page
    .locator('[data-screen="sheet.more"]')
    .getByRole("button", { name: /^Read aloud/ })
    .click();
  await expect(
    readerOf(page).getByText("This device has no voice for the language of this book."),
  ).toBeVisible();

  await readerOf(page).getByRole("button", { name: "Add a voice: English" }).click();
  expect(await saying(page)).toBeUndefined();
  // The way back from the settings of the phone.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => saying(page)).not.toBeUndefined();
  await expect(readerOf(page).getByText("This device has no voice")).toHaveCount(0);
});

test("falls silent at the end of the chapter when it was told to", async ({ page }) => {
  await readAloud(page);
  await press(page, "Voice, speed and sleep timer");
  await page
    .locator('[data-screen="sheet.voice"]')
    .getByRole("button", { name: "At the end of the chapter" })
    .click();
  await setPace(page, 0);
  await press(page, "Next sentence"); // the one that is said keeps the pace with which it began
  await expect(barOf(page).getByRole("button", { name: "Go on reading aloud" })).toBeVisible({
    timeout: 30_000,
  });
  expect(await page.evaluate(() => window.readerPage.heard())).toMatchObject({
    endedChapters: 1,
    finished: 0,
  });
  // The next chapter is open, at its first sentence.
  await expect.poll(() => readShownWords(page)).toMatch(/CHAPTER II/i);
});

test("a book that was read aloud to its last word is finished", async ({ page }) => {
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "Contents", exact: true }).click();
  await page.locator('[data-screen="sheet.contents"]').getByRole("button").last().click();
  await waitForPage(page);
  await readAloud(page);
  await setPace(page, 0);
  await press(page, "Next sentence");
  await expect
    .poll(() => page.evaluate(async () => (await window.readerPage.heard()).finished), {
      timeout: 40_000,
    })
    .toBe(1);
});

test("our own voices are heard, fetched and chosen, and stay", async ({ page }) => {
  await page.evaluate(() => {
    window.readerPage.voice.removeVoices();
    window.readerPage.voice.offerMore();
  });
  const letCome = (tenths: number): Promise<void> =>
    page.evaluate((more) => {
      window.readerPage.voice.letCome(more);
    }, tenths);
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page
    .locator('[data-screen="sheet.more"]')
    .getByRole("button", { name: /^Read aloud/ })
    .click();
  // The book has no voice: the way to ours stands where the reader looks.
  await expect(readerOf(page).getByText("We have six.")).toBeVisible();
  await readerOf(page).getByRole("button", { name: "Choose a Bulgarian voice" }).click();
  const sheet = page.locator('[data-screen="sheet.voice"]');
  await expect(sheet.getByText("This device looks slow for them")).toBeVisible();

  // The page of this spec has no files beside it.
  await page.route("**/voices/hello-man2.mp3", (route) =>
    route.fulfill({ path: "app/public/voices/hello-man2.mp3" }),
  );
  const sample = page.waitForRequest(/hello-man2\.mp3$/);
  await sheet.getByRole("button", { name: "Listen: Man 2" }).click();
  await sample;
  await expect(sheet.getByRole("button", { name: "Woman 1", exact: true })).toHaveCount(0);

  const get = sheet.getByRole("button", { name: "Download the voices · 43.1 MB" });
  await get.click();
  await letCome(4);
  await expect(sheet.getByText("Downloading… 40%")).toBeVisible();
  await sheet.getByRole("button", { name: "Stop the download" }).click();
  await get.click();
  await expect(sheet.getByText("Downloading… 40%")).toBeVisible();
  await letCome(6);

  // They are here, and the book begins with the first of them.
  await expect(sheet.getByRole("button", { name: "Woman 1", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const last = () => page.evaluate(() => window.readerPage.voice.said().at(-1));
  await expect.poll(last).toMatch(/^own:woman 1 /);
  await sheet.getByRole("button", { name: "Man 2", exact: true }).click();
  await expect.poll(last).toMatch(/^own:man2 1 /);

  // Nobody can lose them by a wrong press.
  await expect(get).toHaveCount(0);
  await expect(sheet.getByText(/Delete/)).toHaveCount(0);
});
